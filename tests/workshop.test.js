import { test,eq,ok,load } from './t.js';
import { skills,recordFirst,dueSkills,progress } from '../js/skill-model.js';
import { exercise,evaluate } from '../js/workshop.js';
import { centers,configuration,centerFigure,countCharge,chargeCases } from '../js/skill-figures.js';
import { routeStages,graph,difference } from '../js/route-view.js';
import { loadRDKit,readMol,signalCount } from '../js/spec.js';
import { unverified,proposalEntry } from '../js/synth.js';
import { tidy,repairCard,toMarkdown } from '../js/notebook.js';
import { inline } from '../js/md.js';
import { topicsIn,status } from '../js/mix.js';

test('lessons: each skill fades the comparison, tests a new example and reserves another',()=>{
  for (const {id} of skills) {
    const stages=['worked','compare','near','far'].map(s=>exercise(id,s));
    eq(new Set(stages.map(x=>x.visual)).size,4,id);
    for (const [i,{fields}] of stages.entries()) {
      if (i>1) ok(fields.every(f=>!f.starter));
      const answers=Object.fromEntries(fields.map(f=>[f.key,f.answer]));
      ok(evaluate(fields,answers).ok);
      for (const f of fields) {
        if (f.key!=='order') ok(f.options.includes(f.answer));
        eq(evaluate(fields,{...answers,[f.key]:'wrong'}).errors,[f.key]);
      }
    }
  }
});
test('formal charge: dot pairs, double bonds and the assigned totals',()=>{
  eq(Object.values(chargeCases).map(c=>Object.values(countCharge(c))),[[0,4,1],[1,3,0],[3,1,-1],[0,4,1],[1,3,1]]);
});
test('stereo: swap inverts the center, four turns preserve wedge identities',()=>{
  eq(Object.values(centers).map(c=>configuration(c).hand),['S','R','R','S','R']);
  for (const c of Object.values(centers)) {
    const rotated=[0,1,2,3,4].map(i=>centerFigure(c,i));
    eq(rotated[0],rotated[4]);eq(new Set(rotated).size,4);
    for (const svg of rotated) for (const i of [2,3]) {
      const group=c.slots[i],label=group+' '+c.groups['ABCD'.indexOf(group)];
      ok(svg.split(label+', ')[1].split('.')[0].includes(i===2?'toward':'away'));
    }
  }
});
test('recall: seven local calendar days, no early access or replacement of the first score',()=>{
  const st={seen:'2028-02-24'},states={5:st};
  ok(!recordFirst(st,'far',true,'2028-02-24'));
  ok(progress(states,'2028-02-24').includes('No attempts yet'));
  ok(recordFirst(st,'near',false,'2028-02-24'));
  ok(!recordFirst(st,'near',true,'2028-02-25'));
  eq(st.due,'2028-03-02');eq(dueSkills(states,'2028-03-01'),[]);
  ok(!recordFirst(st,'far',true,'2028-03-01'));
  eq(dueSkills(states,st.due).map(s=>s.id),['stereo']);
  ok(recordFirst(st,'far',true,st.due));eq(dueSkills(states,'2028-03-04'),[]);
  const html=progress(states,'2028-03-04');
  ok(html.includes('0 of 1 correct') && html.includes('1 of 1 correct'));
});
test('mixed practice: new questions all have distinct choices and a rationale, scope survives a short draw',async()=>{
  const TRENDS=await load('../data/trends.json');
  const ids=new Set();
  for (const ch of [2,4,5,6,15]) {
    const ts=TRENDS.filter(t=>t.ch===ch);
    eq(topicsIn(TRENDS,[],{[ch]:true}),[ch]);
    eq(ts.flatMap(t=>t.items).length,12);
    for (const t of ts) for (const id of t.items) {
      const {prompt,options,why}=t.questions[id];
      ok(prompt && why && options.length>=3 && new Set(options).size===options.length,id);ids.add(id);
    }
  }
  eq(ids.size,60);
  const scope=[2,5],set={scope,day:'today',items:[[...ids][0]],got:[3],extra:[]};
  const c={S:{mix:{set,chs:scope}},today:()=>'today',TRENDS};
  eq(status(c).state,'done');c.S.mix.chs=[26];eq(status(c).state,'unavailable');
});
test('NMR: counts include OH and flag the possibility of distinct methylene shifts',async()=>{
  const rd=await loadRDKit();
  const a=signalCount(readMol(rd,'CC(C)=O')),b=signalCount(readMol(rd,'CCC(C)O'));
  eq([a.H,a.C,!!a.note,b.H,b.C,!!b.note],[1,2,false,5,4,true]);
});
test('routes: validate atom labels and bond edits against every structure in every route',async()=>{
  const rd=await loadRDKit(),{synth}=await load('../data/reactions.json');
  eq(synth.length,43);
  for (const x of synth) {
    const stages=routeStages(x),gs=stages.map(s=>graph(rd,s));
    const edits=gs.slice(1).map((g,i)=>difference(gs[i],g));
    for (const d of edits) {
      ok(d.changes.length && (d.before.atoms.length || d.after.atoms.length),x.id);
      ok(!d.changes.some(c=>c.includes('∶')),x.id+' changed an aromatic bond');
    }
    if (x.id==='s_cishex') eq(edits[0].before.atoms,[3]);
    if (x.id==='s_cishex') eq(edits.map(d=>d.changes),[['Form C4–C5'],['C3≡C4 → C3=C4']]);
    if (x.id==='s_pbracet') eq(edits.map(d=>d.changes),[['Form Br–C1'],['Form C4–C8']]);
    if (x.id==='s_alagly') eq(edits[1].changes,['Remove O–C3','Form N–C3']);
    if (x.id==='s_methylcyclohexanone3') eq(edits[0].changes,['C5=C6 → C5–C6','Form C5–C7']);
  }
});
test('retrosynthesis: record an unverified proposal and a reference without converting it to a grade',async()=>{
  const p=(await load('../data/synth.json')).retro[0];
  const path=[{card:'My idea',smi:'CO',v:'off'},{card:'Rejoin',smi:'CC',v:'rejoin'}];
  ok(unverified(path));ok(!unverified([{v:'key'}]));
  const e=tidy(proposalEntry({p,path,reason:'Check the substrate',unclear:1,start:p.routes[0].start}));
  ok(e.disc.includes('transformation 2') && e.disc.includes(p.constraint));eq(e.strategy,'Check the substrate');
  ok(toMarkdown(e).includes(p.routes[0].steps[0].mname));
});
test('notebook: correction stays on back, links to the right notebook and survives export',()=>{
  const e=tidy({id:'n101',target:'Alkene',steps:[{p:'Alkyne'},{p:'Alkene'}],
    repair:{step:1,mistake:'Pd/C',fix:'Lindlar',why:'Stops at the alkene'}});
  const c=repairCard(e);
  ok(c.front.includes('Pd/C') && !c.front.includes('Lindlar'));
  ok(inline(c.back).includes('href="#/notebook/n101/repair"'));
  ok(toMarkdown(e).includes('Stops at the alkene'));
  eq(repairCard(tidy({...e,steps:[]})),null);
  ok(!inline('[unsafe](javascript:alert)').includes('href'));
});
