import { test,eq,ok,load } from './t.js';
import { stats } from '../js/store.js';
import { reconcile } from '../js/reconcile.js';
import { readableAccent } from '../js/prefs.js';
import { transfer } from '../js/electron-lesson.js';
import { points,questions,stepNotes } from '../js/energy.js';
import { explainCheck } from '../js/why.js';

test('energy: distinguish an absolute level from each local rise',async()=>{
  const {energy}=await load('../data/notes.json');
  const pr=energy.find(p=>p.id==='barriers'), q=questions(pr);
  eq(q.slice(0,2).map(x=>x.number),[50,25]);
  eq(q[2].ids,['a3']);eq(q[3].answer,'No');eq(q[4].ids,['a2']);
  for (const p of energy) {
    const ps=points(p),qs=questions(p);
    eq(qs.length,ps.filter(x=>x.kind==='TS').length+p.qs.length);
    for(const a of qs) {
      ok(a.number>0 || a.ids?.length || a.choices?.includes(a.answer));
      ok(!/undefined|NaN/.test(a.why));
      for(const id of a.ids || []) ok(ps.some(x=>x.id===id));
    }
  }
});
test('energy: linked structures correspond to the minima, including both SN1 intermediates',async()=>{
  const {energy}=await load('../data/notes.json'), ms=await load('../data/mechanisms.json');
  for(const [id,phrases] of Object.entries(stepNotes)) {
    const ps=points(energy.find(p=>p.id===id));
    eq(phrases.length,ps.length);eq(ps.filter(x=>x.kind!=='TS').length,ms.find(m=>m.id===id).steps.length);
  }
  eq(points(energy.find(p=>p.id==='sn2')).filter(x=>x.kind==='TS').length,1);
});
test('arrows: distinguish source, destination, extra, omission and alternative',()=>{
  const m={steps:[transfer(true)]};
  const feedback=(arrow,ok=false,missing=2)=>explainCheck({items:[{arrow,ok}],missing,missAt:0,right:+ok,total:2},m,0);
  ok(feedback(['lp:Cl','H']).bad[0].includes('change the source'));
  ok(feedback(['lp:N','Cl']).bad[0].includes('change the destination'));
  const items=[...m.steps[0].arrows.map(arrow=>({arrow,ok:true})),{arrow:['lp:N','Cl'],ok:false}];
  ok(explainCheck({items,right:2,total:2,missing:0},m,0).bad[0].includes('extra arrow'));
  ok(feedback(['lp:N','H'],true,1).next.includes('bond'));
  m.steps[0].alts=[[['lp:N','H']]];
  const good=explainCheck({items:[{arrow:['lp:N','H'],ok:true}],right:1,total:1,missing:0,answerIndex:1},m,0);
  eq([good.bad,good.next],[[],'']);
});

test('progress: today includes later reviews and overdue cards, with a separate next day',()=>{
  const now=+new Date(2026,2,7,23,30);
  const c=due=>({due,reps:1,ivl:1});
  const state={cards:[c(now-5000),c(now+60000),c(now+3600000),c(now+20*86400000)],
    hist:[[now-1000,1,0],[now-2000,3,0],[now-3000,4,1],[now-35*86400000,3,0]]};
  const s=stats(now,state);
  eq(s.forecast.slice(0,2),[2,1]);eq([s.recalled,s.reviews30,s.retention],[1,2,.5]);
  eq(s.days.at(-1),s.dueDays[0]);eq(new Set(s.days).size,30);eq(new Set(s.dueDays).size,14);
});
test('storage: retain equal-time grades for distinct cards and resolve a shared schedule atomically',()=>{
  const base={cards:{},hist:[],newLog:{},flags:[]};
  const grade=id=>({cards:{[id]:{reps:1,due:20}},hist:[[1,3,1]],newLog:{today:1},flags:[{where:id}]});
  const x=grade('one'), y=grade('two');
  const both=reconcile(base,x,y,()=>{throw Error('unnecessary prompt');},'today');
  eq([both.hist.length,both.newLog.today,both.flags.length],[2,2,2]);
  y.cards={one:{reps:1,due:35,step:1}};
  for(const useLocal of [true,false]) {
    const merged=reconcile(base,x,y,()=>useLocal,'today');
    eq(merged.cards,useLocal?x.cards:y.cards);eq(merged.newLog.today,1);
  }
});
test('appearance: adapt extreme accents to dark and light themes',()=>{
  ok(readableAccent('#ffffff',['#ffffff'])!=='#ffffff');
  ok(readableAccent('#10171a',['#10171a','#192629'])!=='#10171a');
  eq(readableAccent('#006633',['#ffffff','#fffdf6']),'#006633');
});
