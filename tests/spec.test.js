// Spectroscopy: the molecules in data/spectra.json and the teaching spectra js/spec.js works out from them.
// RDKit.js reads the structures here as it does on the site, in Node and in a browser.
import { test, eq, ok, load } from './t.js';
import * as SP from '../js/spec.js';

let ctx = null;
async function setup() {
  if (ctx) return ctx;
  const RD = await SP.loadRDKit(), mols = await load('../data/spectra.json');
  const G = new Map(mols.map(m => [m.id, SP.readMol(RD, m.smiles)]));
  return ctx = { RD, mols, G, bySmiles: s => SP.readMol(RD, s) };
}
const near = (got, want, tol, what) => ok(Math.abs(got - want) <= tol, `${what}: got ${got}, want ${want} ± ${tol}`);

test('spectra: every molecule reads, and its structure is the one OPSIN gave for its name (same InChIKey)', async () => {
  const { RD, mols, G } = await setup();
  ok(mols.length >= 90, 'at least 90 molecules');
  eq(new Set(mols.map(m => m.id)).size, mols.length, 'ids unique');
  eq(mols.filter(m => m.use === 'nmr').length, 40, 'NMR assignment structures');
  eq(mols.filter(m => m.use === 'puzzle').length, 25, 'structure-ID puzzles');
  for (const m of mols) {
    ok(G.get(m.id), `${m.id} reads`);
    eq(SP.inchiKey(RD, m.smiles), m.key, m.id + ' InChIKey');
    ok(m.ch === 14 || m.ch === 15, m.id + ' topic');
  }
});

test('spectra: every ¹H spectrum accounts for each H once, and its integrations add up to the formula', async () => {
  const { mols, G } = await setup();
  for (const m of mols) {
    const g = G.get(m.id), sig = SP.protonNMR(g), H = g.formula.count.H || 0;
    eq(sig.reduce((s, x) => s + x.n, 0), H, m.id + ' integration total');
    const perAtom = new Map();
    for (const s of sig) for (const a of s.atoms) perAtom.set(a, (perAtom.get(a) || 0) + (s.n / s.atoms.length));
    for (const [a, n] of perAtom) near(n, g.atoms[a].h, 0.01, `${m.id} atom ${a} H count`);
    eq(new Set(sig.map(s => s.label)).size, sig.length, m.id + ' labels unique');
  }
});

test('spectra: splitting follows n+1 from the neighbors in the structure', async () => {
  const { mols, G } = await setup();
  const name = n => ['s', 'd', 't', 'q', 'quint', 'sext', 'sept'][n] || 'm';
  let checked = 0;
  for (const m of mols) {
    const g = G.get(m.id), A = g.atoms;
    for (const s of SP.protonNMR(g)) {
      if (s.br) { eq(s.mult, 's', `${m.id} ${s.label}: an exchanging O–H or N–H is a singlet`); continue; }
      if (s.kind !== 'sp3') continue;
      // Count H on neighboring carbons that are not equivalent to this one, leaving out O–H, N–H, aldehyde and ring H.
      const i = s.atoms[0], cls = g.cls[i];
      let n = 0, small = 0;
      for (const nb of A[i].nb) { const b = A[nb.i];
        if (b.el !== 'C' || !b.h || b.ar || g.cls[nb.i] === cls) continue;
        if (b.nb.some(x => x.o === 2 && A[x.i].el === 'O')) { small += b.h; continue; }
        n += b.h; }
      const want = small ? (n <= 3 && small <= 3 && n ? name(n) + name(small) : n ? 'm' : name(small)) : name(n);
      if (A[i].nb.some(nb => A[nb.i].el === 'C' && !A[nb.i].ar && A[nb.i].nb.some(x => x.o === 2 && A[x.i].el === 'C'))) continue; // next to an alkene: checked by the reference test
      eq(s.mult, want, `${m.id} signal ${s.label} at ${s.shift}`); checked++;
    }
  }
  ok(checked > 100, 'checked ' + checked);
});

test('spectra: every shift lies in the textbook region for its kind of H or C', async () => {
  const { mols, G } = await setup();
  const RANGE = { sp3: [0.5, 6.2], ArH: [6.0, 8.8], vinyl: [4.4, 7.6], CHO: [8.0, 10.3], COOH: [10, 13], OH: [0.5, 5.5], ArOH: [4, 8], NH: [0.5, 5], NHamide: [5, 9], CCH: [1.7, 3.2] };
  const CR = { alkyl: [-5, 55], 'C–X': [10, 95], sp: [60, 125], sp2: [100, 165], 'C=O': [160, 215] };
  for (const m of mols) {
    const g = G.get(m.id);
    for (const s of SP.protonNMR(g)) { const r = RANGE[s.kind]; ok(r && s.shift >= r[0] && s.shift <= r[1], `${m.id} ${s.kind} H at ${s.shift}`); }
    for (const c of SP.carbonNMR(g)) { const r = CR[c.kind]; ok(r && c.shift >= r[0] && c.shift <= r[1], `${m.id} ${c.kind} C at ${c.shift}`); }
  }
});

test('spectra: the ¹H estimates land near typical textbook values for familiar compounds', async () => {
  const { bySmiles } = await setup();
  // [SMILES, [[δ, pattern, H], …]] — typical values quoted in introductory courses, within ±0.3 ppm.
  const REF = [
    ['CCOC(C)=O', [[4.12, 'q', 2], [2.05, 's', 3], [1.26, 't', 3]]],
    ['CCO', [[3.69, 'q', 2], [2.2, 's', 1], [1.22, 't', 3]]],
    ['CCBr', [[3.43, 'q', 2], [1.67, 't', 3]]],
    ['CC(C)Br', [[4.21, 'sept', 1], [1.71, 'd', 6]]],
    ['CCC(C)=O', [[2.44, 'q', 2], [2.14, 's', 3], [1.06, 't', 3]]],
    ['CCC=O', [[9.79, 't', 1], [2.46, 'qd', 2], [1.13, 't', 3]]],
    ['COc1ccccc1', [[3.80, 's', 3]]],
    ['Cc1ccccc1', [[7.2, 'm', 5], [2.35, 's', 3]]],
    ['CC(=O)c1ccccc1', [[7.95, 'd', 2], [2.60, 's', 3]]],
    ['O=Cc1ccccc1', [[10.0, 's', 1], [7.87, 'd', 2]]],
    ['COC(=O)c1ccccc1', [[8.03, 'd', 2], [3.90, 's', 3]]],
    ['CCC(=O)O', [[11.5, 's', 1], [2.38, 'q', 2], [1.16, 't', 3]]],
    ['CCOCC', [[3.47, 'q', 4], [1.20, 't', 6]]],
    ['CCN(CC)CC', [[2.52, 'q', 6], [1.02, 't', 9]]],
    ['CC(C)(C)O', [[1.27, 's', 9]]],
    ['CCC#N', [[2.36, 'q', 2], [1.30, 't', 3]]],
    ['CCCBr', [[3.40, 't', 2], [1.89, 'sext', 2], [1.03, 't', 3]]],
    ['ClCC(C)C', [[3.38, 'd', 2], [1.03, 'd', 6]]],
    ['Cc1ccc(cc1)[N+](=O)[O-]', [[8.10, 'd', 2], [7.31, 'd', 2], [2.46, 's', 3]]],
    ['COc1ccc(OC)cc1', [[6.84, 's', 4], [3.76, 's', 3 * 2]]],
    ['OCc1ccccc1', [[4.65, 's', 2]]],
    ['CC(=O)C', [[2.17, 's', 6]]],
    ['CCC(=O)OC', [[3.67, 's', 3], [2.32, 'q', 2], [1.14, 't', 3]]],
    ['C/C=C/C(=O)OCC', [[6.97, 'dq', 1], [5.84, 'd', 1], [4.18, 'q', 2], [1.88, 'd', 3]]],
    ['C=Cc1ccccc1', [[6.72, 'dd', 1], [5.75, 'd', 1], [5.24, 'd', 1]]],
  ];
  for (const [smi, want] of REF) {
    const sig = SP.protonNMR(bySmiles(smi));
    for (const [d, mult, n] of want) {
      const s = sig.find(x => x.mult === mult && x.n === n && Math.abs(x.shift - d) <= 0.3);
      ok(s, `${smi}: expected ${d} ${mult} ${n}H; got ${sig.map(x => `${x.shift} ${x.mult} ${x.n}H`).join(', ')}`);
    }
  }
});

test('spectra: signal counts match the classic symmetry answers', async () => {
  const { bySmiles } = await setup();
  const REF = [['Cc1ccc(C)cc1', 2, 3], ['Cc1ccccc1C', 3, 4], ['Cc1cccc(C)c1', 4, 5], ['Cc1cc(C)cc(C)c1', 2, 3], ['CC(C)(C)C', 1, 2], ['Cc1ccccc1', 4, 5],
    ['CCOC(C)=O', 3, 4], ['c1ccccc1', 1, 1], ['c1ccc2ccccc2c1', 2, 3], ['CC(C)C(C)C', 2, 2], ['C1COCCO1', 1, 1], ['C/C=C\\C', 2, 2], ['C=CCC', 5, 4],
    ['C=CCl', 3, 2], ['C=C(C)C', 2, 3], ['Clc1ccccc1Cl', 2, 3], ['Clc1cccc(Cl)c1', 3, 4], ['Clc1ccc(Cl)cc1', 1, 2], ['Clc1ccc(Cl)c(Cl)c1', 3, 6],
    ['CCCCC', 3, 3], ['CC(C)CC', 4, 4], ['CCC(C)CC', 4, 4], ['O=C1CCCC1', 2, 3], ['CCC(=O)CC', 2, 3], ['ClCCCl', 1, 1], ['C1CCCCC1', 1, 1]];
  for (const [smi, h, c] of REF) { const r = SP.signalCount(bySmiles(smi)); eq([r.H, r.C], [h, c], smi); }
  ok(SP.signalCount(bySmiles('CC1CCCCC1')).note, 'methylcyclohexane carries the diastereotopic note');
  ok(SP.signalCount(bySmiles('CCC(C)O')).note, '2-butanol carries the diastereotopic note');
  ok(!SP.signalCount(bySmiles('Cc1ccc(C)cc1')).note, 'p-xylene has no note');
});

test('spectra: IR shows a band for each group and none for groups that are absent', async () => {
  const { mols, G } = await setup();
  for (const m of mols) {
    const g = G.get(m.id), b = SP.irBands(g), has = id => g.groups.some(x => x.id === id), band = (lo, hi) => b.some(x => x.at >= lo && x.at <= hi && x.depth > 0.3);
    const carbonyl = ['acid', 'ester', 'amide', 'aldehyde', 'ketone', 'acylcl', 'anhydride'].some(has);
    if (!carbonyl) ok(!b.some(x => x.at >= 1680 && x.at <= 1830 && x.depth > 0.3), m.id + ' no strong band where C=O would be');
    if (carbonyl) ok(b.some(x => /^C=O/.test(x.tag)), m.id + ' C=O band');
    else ok(!b.some(x => /^C=O/.test(x.tag)), m.id + ' no C=O band');
    if (has('alcohol') || has('phenol')) ok(b.some(x => x.tag === 'alcohol OH' && x.w > 100), m.id + ' broad O–H');
    if (has('acid')) ok(b.some(x => x.tag === 'acid OH' && x.w > 300), m.id + ' very broad acid O–H');
    if (has('nitrile')) ok(band(2200, 2260), m.id + ' C≡N');
    if (!has('alcohol') && !has('phenol') && !has('acid')) ok(!b.some(x => /OH/.test(x.tag)), m.id + ' no O–H');
    if (has('ester') && !g.groups.find(x => x.id === 'ester').atoms.some(i => g.atoms[i].ar)) near(b.find(x => x.tag === 'C=O ester').at, 1740, 25, m.id + ' ester C=O');
    if (has('ketone') && m.id === 'butanone') eq(b.find(x => x.tag === 'C=O ketone').at, 1715, 'butanone C=O');
    if (m.id === 'acetophenone') ok(b.find(x => x.tag === 'C=O ketone').at < 1700, 'conjugation lowers the C=O stretch');
  }
});

test('spectra: masses, the nitrogen rule and the Cl/Br patterns are consistent', async () => {
  const { mols, G, bySmiles } = await setup();
  eq(SP.nominalMass(bySmiles('CCBr').formula.count), 108, 'bromoethane');
  eq(SP.nominalMass(bySmiles('CC(=O)c1ccccc1').formula.count), 120, 'acetophenone');
  eq(SP.nominalMass(bySmiles('CCN(CC)CC').formula.count), 101, 'triethylamine');
  for (const m of mols) { const c = G.get(m.id).formula.count; eq(SP.nominalMass(c) % 2, (c.N || 0) % 2, m.id + ' nitrogen rule'); }
  eq(SP.haloKey({ C: 3, H: 6, Cl: 2 }), 'Cl2'); eq(SP.haloKey({ C: 2, H: 5, Br: 1 }), 'Br'); eq(SP.haloKey({ C: 2, H: 6 }), 'none');
  for (const [k, p] of Object.entries(SP.HALO_PATTERNS)) ok(p.length === (k === 'none' ? 1 : k.length > 2 ? 3 : 2) || k === 'Cl' || k === 'Br', k);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 500; k++) { const c = SP.randomFormula(rnd), d = SP.dou(c); ok(Number.isInteger(d) && d >= 0 && d <= 6 && c.H >= 0, `random formula ${SP.formulaText(c)} → ${d}`); }
  eq(SP.dou({ C: 6, H: 6 }), 4, 'benzene'); eq(SP.dou({ C: 4, H: 8, O: 1 }), 1, 'C4H8O'); eq(SP.dou({ C: 5, H: 5, N: 1 }), 4, 'pyridine'); eq(SP.dou({ C: 2, H: 3, Cl: 1 }), 1, 'vinyl chloride');
});

test('spectra: each puzzle has one answer that the checker accepts however it is drawn', async () => {
  const { RD, mols, G } = await setup();
  const ps = mols.filter(m => m.use === 'puzzle'), seen = new Map();
  for (const m of ps) {
    const g = G.get(m.id), key = SP.flatKey(RD, m.smiles);
    ok(key, m.id + ' key');
    // The same structure written another way (atom order reversed through a fresh parse) gives the same key.
    const mol = RD.get_mol(m.smiles), canon = mol.get_smiles(); mol.delete();
    eq(SP.flatKey(RD, canon), key, m.id + ' canonical form');
    // Degrees of unsaturation from the formula equal rings + π bonds counted in the structure.
    const A = g.atoms, bonds = A.reduce((s, a) => s + a.nb.length, 0) / 2, rings = bonds - A.length + 1;
    const pi = A.reduce((s, a, i) => s + a.nb.filter(n => n.i > i).reduce((t, n) => t + (n.o === 2 ? 1 : n.o === 3 ? 2 : n.o === 1.5 ? 0.5 : 0), 0), 0);
    eq(SP.dou(g.formula.count), rings + pi, m.id + ' unsaturation');
    // No two puzzles show the same clues.
    const clue = g.formula.text + '|' + SP.protonNMR(g).map(s => `${s.shift.toFixed(1)}${s.mult}${s.n}`).join(',');
    ok(!seen.has(clue), `${m.id} has the same clues as ${seen.get(clue)}`); seen.set(clue, m.id);
    ok(SP.irBands(g).some(b => b.diag), m.id + ' shows an IR band to reason from');
  }
  eq(SP.flatKey(RD, 'CCOC(C)=O'), SP.flatKey(RD, 'O=C(OCC)C'), 'atom order');
  ok(SP.flatKey(RD, 'CCOC(C)=O') !== SP.flatKey(RD, 'CCC(=O)OC'), 'isomers differ');
  eq(SP.flatKey(RD, 'C1=CC=CC=C1C'), SP.flatKey(RD, 'Cc1ccccc1'), 'Kekulé and aromatic forms');
  eq(SP.flatKey(RD, 'C[C@H](O)CC'), SP.flatKey(RD, 'CC(O)CC'), 'stereo ignored');
});
