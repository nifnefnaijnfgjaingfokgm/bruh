import { test, eq, ok, load } from './t.js';
import { loadRDKit, inchiKey, readMol } from '../js/spec.js';
import { capabilities, parseStructure, inspectGraph, validDraft } from '../js/structure.js';
import { examine, judgePrediction, mismatch } from '../js/drawing-check.js';
const connectivity = (rd, text) => inchiKey(rd,text).slice(0,14);

test('all accepted drawing paths fit the palette, round-trip with the same formula and match their keys', async () => {
  const rd = await loadRDKit();
  const check = (smi, key, label) => {
    const parsed = parseStructure(rd, smi, { connectivityOnly:true });
    eq(parsed.status, 'valid', label + ' ' + smi);
    eq(parsed.net, 0, label);
    eq(parsed.formula, readMol(rd, smi).formula.text, label);
    eq(connectivity(rd, parsed.smiles), key.slice(0,14), label);
  };
  for (const x of (await load('../data/reactions.json')).predict) {
    if (x.geometry) ok(capabilities.separateGeometry.includes(x.geometry), x.id + ' geometry');
    const forms = [x.product, ...(x.alts || [])];
    eq(forms.length, x.keys.length, x.id + ' untested response');
    forms.forEach((s,i) => check(s, x.keys[i], x.id));
  }
  for (const x of await load('../data/names.json')) check(x.smiles, x.key, x.name);
  for (const x of await load('../data/spectra.json')) if (x.use === 'puzzle') check(x.smiles, x.key, x.id);
  for (const x of (await load('../data/synth.json')).retro)
    for (const route of x.routes) for (const s of route.steps) check(s.mid, s.key, x.id);
});

test('Lewis structures preserve charges, implied hydrogens, sulfur valence and nitro resonance', async () => {
  const rd = await loadRDKit();
  const parse = text => parseStructure(rd,text);
  const nitro = parse('C[N+](=O)[O-]'), other = parse('C[N+]([O-])=O');
  eq(nitro.net,0); eq(nitro.formula,'CH3NO2');
  eq(connectivity(rd,nitro.smiles),connectivity(rd,other.smiles));
  eq(parse('CS(=O)(=O)C').formula,'C2H6O2S');
  eq(parse('CS(=O)C').formula,'C2H6OS');
  eq(parse('CSC').formula,'C2H6S');
  eq(parse('C[NH3+]').smiles,'C[NH3+]');
  eq(parse('[NH3+]CC(=O)[O-]').formula,'C2H5NO2');
  for (const s of ['[13CH4]','P','[CH3]','C.C','F/C=C/F','N[C@H](C)O','C'.repeat(101)]) eq(parse(s).status,'unsupported',s);
  eq(parse('C1C').status,'invalid');
  const g = nitro.graph;
  g.atoms[1].charge = 0;
  eq(inspectGraph(g).status,'invalid');
  ok(/Atom 2.*nitro/.test(inspectGraph(g).message));
  const bond = g.bonds[0];
  for (const b of [{ a:bond.b,b:bond.a,order:1 }, { a:0,b:0,order:1 }, { a:0,b:5,order:1 }, { a:0,b:1,order:4 }])
    ok(!validDraft({ ...g,bonds:[bond,b] }));
  ok(!validDraft({ atoms:[{x:NaN,y:0,el:'C'}], bonds:[] }));
  eq(inspectGraph({ atoms:[],bonds:[] }).status,'empty');
  eq(inspectGraph({ atoms:g.atoms,bonds:[] }).status,'disconnected');
});

test('failed or stale checks never count as a graded response and preserve the draft', async () => {
  const rd = await loadRDKit();
  let rev = 0;
  const info = parseStructure(rd,'CCC'), before = JSON.stringify(info);
  const sk = { inspect:() => info, revision:() => rev };
  for (const [status,load] of [['timeout',() => new Promise(()=>{})],['unavailable',async () => { throw Error('503'); }],
    ['changed',async () => { rev++; return rd; }]]) {
    const outcome = await examine(sk,{load,timeout:5});
    eq(outcome.status,status);
    eq(judgePrediction({},outcome).correct,undefined);
    ok(outcome.message); eq(JSON.stringify(info),before);
  }
  eq((await examine({ inspect:() => parseStructure(rd,'[NH4+]') })).status,'charge');
  const checked = await examine(sk);
  const x = { keys:[connectivity(rd,'CCCC')],product:'CCCC', startKey:connectivity(rd,'CCC') };
  const graded = judgePrediction(x,checked);
  eq(graded.correct,false); eq(graded.status,'mismatch'); ok(/starting material/.test(graded.note));
  eq(judgePrediction({...x,geometry:'Z'},checked).status,'incomplete');
  ok(/carbon skeleton/.test(mismatch(rd,'CCC',['CCCC'])));
  ok(/functional group/.test(mismatch(rd,'COC',['CCO'])));
  ok(/rings/.test(mismatch(rd,'C=C',['CC'])));
  ok(/position/.test(mismatch(rd,'CC(O)C',['CCCO'])));
});
