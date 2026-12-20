import { test,eq,ok,load } from './t.js';
import * as SP from '../js/spec.js';
import { puzzles,puzzleClues,checkClues } from '../js/specpage.js';
import * as E from '../js/evidence.js';
import { formsFor,shortForm,spectralBlueprint,blueprintMax,mockScore } from '../js/course.js';
import { firstOutcomes,wrong } from '../js/log.js';
import { sectionFor,titleFor } from '../js/routes.js';
import { visitPath } from '../js/visits.js';
import { examples,classify } from '../js/changes.js';
import { followUp } from '../js/skill-model.js';

const key=fs=>Object.fromEntries(fs.map(f=>[f.key,f.answer]));
const alternate=f=>f.options.find(v=>v!==f.answer);
function choices(fs) {
  eq(new Set(fs.map(f=>f.key)).size,fs.length);
  for (const f of fs) {
    eq(new Set(f.options).size,f.options.length,f.key);
    ok(f.options.includes(f.answer) && alternate(f) && f.why,f.key);
  }
}
test('evidence · both candidates have the stated formula and integrals account for every H', async()=>{
  const rd=await SP.loadRDKit();
  eq(new Set(E.cases.map(x=>x.id)).size,8);
  for (const x of E.cases) {
    for (const [,smi] of x.candidates) {
      const {C,H,O}=SP.readMol(rd,smi).formula.count;
      eq([C,H,O],[x.c,x.h,x.o],smi);
    }
    if (x.signals) eq(x.signals.reduce((n,s)=>n+s[1],0),x.h);
    else eq(x.bands.some(([v])=>v===3350),x.answer===0);
  }
});
test('evidence · even one unsupported clue prevents full credit without erasing the structure verdict',()=>{
  for (const x of E.cases) {
    const fs=E.fields(x),answer=key(fs);
    choices(fs);
    eq(E.assess(fs,answer).result,'right');
    for (const f of fs) {
      eq(E.assess(fs,{...answer,[f.key]:'invalid'}).key,f.key);
      const a=E.assess(fs,{...answer,[f.key]:alternate(f)});
      eq(a.result,'miss');eq(a.missed,[f.key]);eq(a.structure,f.key!=='candidate');
      eq(a.supported,a.structure?2:3);
    }
  }
});
test('structure ID · each drawing has three answerable clues and detects a wrong integral',async()=>{
  const rd=await SP.loadRDKit(),xs=puzzles(await load('../data/spectra.json'));
  eq(xs.length,25);
  for (const x of xs) {
    const fs=puzzleClues(SP.readMol(rd,x.smiles));
    choices(fs);eq(fs.length,3);
    eq(checkClues(fs,{}).missing.key,'dou');
    eq(checkClues(fs,key(fs)).count,3);
    eq(checkClues(fs,{...key(fs),protons:alternate(fs[2])}).missed.map(f=>f.key),['protons']);
  }
});
test('mocks · one scoped spectrum per form, including short subsets, no shared question and unchanged total',()=>{
  const cards=E.cardsFor(x=>x),ctx={cards};
  eq(blueprintMax(spectralBlueprint),100);
  eq(spectralBlueprint.reduce((n,s)=>n+s.n,0),23);
  for (const topics of [[14],[15],[14,15],[13]]) {
    const f=formsFor(ctx,{chapters:new Set(topics),cats:new Set(),mechs:new Set()});
    if (topics[0]===13) {eq(f.A.length,0);continue;}
    const a=f.A[0];eq(f.A.length,1);eq(f.B.length,1);
    ok(a.id!==f.B[0].id);
    for (const it of [a,f.B[0]]) eq(cards.find(c=>c.id===it.id).ch,topics.at(-1));
    eq(shortForm([...Array.from({length:15},(_,i)=>({id:'item'+i,sec:'prod'})),a],10).at(-1),a);
    for (const result of ['right','miss','assisted','revealed',null]) {
      const score=mockScore([a],new Map([[a.id,result]]),r=>r!=='right');
      eq(score.max,4);eq(score.score,result==='right'?4:0);eq(score.rows[0].skipped,result?0:1);
    }
  }
});
test('outcomes · an Easy rating cannot promote an assisted solve or a reveal',()=>{
  const now=Date.now(),entry=(result,g=4,t=now,k='m')=>[t,'x',k,g,0,null,null,{result}];
  ok(wrong(entry('assisted')) && wrong(entry('revealed')) && !wrong(entry('right',1)));
  eq(firstOutcomes([entry('right'),entry('assisted'),entry('revealed'),entry('miss',0,now,'spec'),
    entry('self'),entry('right',1,now-31*86400000),entry('right',1,now,'guided'),entry(undefined)],now),
    {right:1,miss:1,revealed:1,assisted:1,rated:3,total:4});
});
test('follow-up · denominator includes completed and overdue lessons, excludes checks still waiting',()=>{
  const a={seen:'2026-01-02',compare:{},near:{}};
  eq(followUp({1:{...a,far:{},due:null},3:{...a,due:'2026-02-01'},5:{...a,due:'2026-02-03'},19:{seen:'2026-01-03'}},'2026-02-01'),
    {opened:4,compared:3,submitted:3,eligible:2,returned:1,waiting:1,unfinished:1,outstanding:1});
});

test('navigation · legacy pages, active simulations and unknown routes map to fixed categories only',()=>{
  eq(sectionFor('review',['practice'],true),'#/exams');
  eq(sectionFor('review',['practice'],false),'#/practice');
  eq(sectionFor('review',['item']),'#/');
  eq(visitPath(sectionFor('spec',['sid','private-structure'])),'/practice');
  eq(visitPath(sectionFor('results')),'/exams');
  eq(visitPath(sectionFor('__proto__')),undefined);
  eq(visitPath('#/search/typed-text'),undefined);
  const ctx={chapter:()=>({title:'A'}),PATHS:{paths:[]},skills:[]};
  eq(titleFor('ch',['3'],ctx),'A');
  eq(titleFor('mol',['smiles%3ACCO'],ctx),'Your drawing');
  eq(titleFor('mol',['%broken'],ctx),'Molecules');
});
test('change of representation · only one classification and reason pair passes for each case',()=>{
  for (const e of examples) {
    const attempts=[0,1,2].flatMap(i=>[0,1,2].map(j=>classify(e,i,j)));
    eq(attempts.filter(a=>a.ok).length,1);
    eq(attempts.filter(a=>a.type && !a.why).length,2);
  }
});

test('ranking · first adjacent inversion exists for every nontrivial swap and no sorted key',async()=>{
  const {firstInversion}=await import('../js/answer-key.js');
  const sets=await load('../data/rankings.json');
  eq(firstInversion([3,0,2,1]),{start:0,before:3,after:0});
  for (const set of sets) {
    const order=set.items.map((_,i)=>i);
    eq(firstInversion(order),null);
    for (let i=0;i<order.length-1;i++) {
      const xs=order.slice();[xs[i],xs[i+1]]=[xs[i+1],xs[i]];
      eq(firstInversion(xs),{start:i,before:i+1,after:i},set.id);
    }
  }
});
