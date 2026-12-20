import { test,eq,ok,load } from './t.js';
import { loadRDKit } from '../js/spec.js';
import { nameKey,recordIndex } from '../js/collection.js';
import { aligned } from '../js/molecule-view.js';
import { numbering,cases } from '../js/numbering.js';
import { describe } from '../js/notation.js';
import { arrowCue } from '../js/study-controls.js';

const data=()=>load('../data/structures/index.json');
const batch=(key,i)=>load('../data/structures/'+key+'-'+i+'.json');
test('collection · every naming target, game and builder row has a local record',async()=>{
  const index=await data(), game=await load('../data/fun.json');
  const rows=[...await load('../data/names.json'),...await load('../data/spectra.json'),...(await load('../data/build.json')).mols];
  for (const x of rows) {
    eq(index.models[recordIndex(index,x.name)].key,x.key,x.name);
    ok(Object.hasOwn(index.figures,x.smiles),x.name);
  }
  for (const n of [...game.motd,...game.seek].map(([name])=>name).concat(game.memory)) ok(recordIndex(index,n)>=0,n);
  eq(nameKey(' 2, 2 – dimethylbutane '),'2,2-dimethylbutane');
  eq(recordIndex(index,'isopropyl alcohol'),recordIndex(index,'propan-2-ol'));
  eq(index.models[recordIndex(index,'menthol')].key,'NOOLISFMXDJSKH-KXUCPTDWSA-N');
  eq(index.models[recordIndex(index,'sucrose')].key,'CZMRCDWAGMRECN-UGDNZRGBSA-N');
  eq(recordIndex(index,'(R)-2-butanol'),recordIndex(index,'(R)-butan-2-ol'));
  ok(recordIndex(index,'(R)-2-butanol')!==recordIndex(index,'2-butanol'));
  eq(recordIndex(index,'__proto__'),-1);eq(recordIndex(index,'  '),-1);
});
test('models · source keys, atom order, topology, coordinates and formula survive generation',async()=>{
  const index=await data(),rd=await loadRDKit();
  const chunks=await Promise.all(Array.from({length:Math.ceil(index.models.length/16)},(_,i)=>batch('model',i)));
  const figures=await Promise.all(Array.from({length:Math.ceil(Object.keys(index.figures).length/16)},(_,i)=>batch('figure',i)));
  eq(chunks.flat().length,index.models.length);
  for (const [i,x] of index.models.entries()) {
    const {sdf,formula}=chunks[Math.floor(i/16)][i%16];
    const m=rd.get_mol(x.smiles),sample=rd.get_mol(sdf);
    try {
      ok(m?.is_valid() && sample?.is_valid() && formula,x.name);
      eq(rd.get_inchikey_for_inchi(m.get_inchi()),x.key,x.name);
      eq(rd.get_inchikey_for_inchi(sample.get_inchi()).slice(0,14),x.key.slice(0,14),x.name);
      const lines=sdf.split('\n'),atoms=lines.slice(4,4+Number(lines[3].slice(0,3)));
      const heavy=atoms.map(line=>line.trim().split(/\s+/)[3]).filter(e=>e!=='H');
      const block=m.get_molblock().split('\n');
      eq(heavy,block.slice(4,4+m.get_num_atoms()).map(line=>line.trim().split(/\s+/)[3]),x.name);
      ok(atoms.every(l=>l.trim().split(/\s+/).slice(0,3).every(v=>Number.isFinite(+v))),x.name);
      const id=index.figures[x.smiles];
      eq(figures[Math.floor(id/16)][id%16].xy.length,heavy.length,x.name);
    } finally {m?.delete();sample?.delete();}
  }
  eq(figures.flat().length,Object.keys(index.figures).length);
  for (const figure of figures.flat()) {
    ok(figure.svg.startsWith('<svg') && figure.svg.includes('</svg>') && !/<script|<image|onload=/i.test(figure.svg));
    ok(figure.xy.every(point=>point.every(coord=>coord>=0 && coord<=340)));
  }
});
test('drawings · all prediction and synthesis starting and target structures are prebuilt',async()=>{
  const {figures}=await data(),r=await load('../data/reactions.json');
  for (const x of [...r.predict,...r.synth])
    for (const s of [x.start,x.product || x.target,...(x.alts || [])]) ok(Object.hasOwn(figures,s),x.id);
});
test('models · axis views preserve pivot, zoom and original rotation',()=>{
  const start=[5,1,3,-2,.5,.5,.5,.5];
  for (const axis of ['x','y','z']) {
    const v=aligned(start,axis);
    eq(v.slice(0,4),start.slice(0,4));ok(Math.abs(Math.hypot(...v.slice(4))-1)<1e-8);
  }
  eq(start,[5,1,3,-2,.5,.5,.5,.5]);
});
test('alkanes · all six systematic names follow the path, first difference and branch-count rules',async()=>{
  const index=await data();
  const keys=cases.map(n=>numbering(index.models[recordIndex(index,n)].smiles));
  eq(keys.map(x=>x.name),cases);
  eq(keys[2].first,1);eq(keys[2].reverse,[2,4,5]);eq(keys[3].first,-1);
  eq(keys[4].alternate.path.length,keys[4].path.length);
  eq(keys[4].alternate.locants.length,1);eq(keys[4].groups.ethyl,[3]);
  eq(keys[5].locants,[2,2,4]);
});
test('formula units · semantic subscripts, superscripts, charge, isotope and Greek names',()=>{
  eq(describe('NH₄⁺').parts,[['','NH'],['sub','4'],['sup','+']]);
  eq(describe('OH⁻').parts.at(-1),['sup','−']);
  eq(describe('¹³C').label,'carbon thirteen');eq(describe('β').label,'beta');
  eq(describe('SN2').parts[1],['sub','N']);eq(describe('pKₐ').parts[1],['sub','a']);
  eq(describe('sp²').parts[1],['sup','2']);
});
test('Izzy · one relevant cue for a reversed or duplicated arrow, none for a clean move',()=>{
  const step={arrows:[['lp:a','b:a-b']]};
  eq(arrowCue({items:[{ok:true}]},step),'');
  ok(arrowCue({items:[{ok:false,arrow:['lp:a','b']}]},step).includes('making a bond'));
  ok(arrowCue({items:[{ok:false,arrow:step.arrows[0]}]},step).includes('duplicate'));
});

import { distinctChanges,filters } from '../js/reagent-study.js';
test('reagent games · equivalent transformations never compete and filters keep choices in scope',async()=>{
  const rows=await load('../data/reagents.json');
  const unique=distinctChanges(rows);
  eq(new Set(unique.map(r=>r.does)).size,unique.length);
  eq(unique.filter(r=>r.does.includes('Syn dihydroxylation of an alkene')).length,1);
  eq(distinctChanges(rows,r=>r.ch.toString()).length,new Set(rows.map(r=>r.ch)).size);
  const groups=filters(rows,[{title:'Custom',lessons:[{chapters:[7,8]}]},{title:'Empty',lessons:[]}],[{number:7,title:'Elimination'}]);
  eq(groups[0].items.length,rows.length);
  eq(groups[1].items.length,rows.filter(x=>[7,8].includes(x.ch)).length);
  eq(groups[2].items.length,0);eq(groups[3].items.length,2);
});
