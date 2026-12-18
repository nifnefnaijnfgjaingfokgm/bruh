import { test, eq, ok } from './t.js';
import { makePlan, addDays, toICS, paceByDeck } from '../js/schedule.js';
import { shortForm, BLUEPRINT, parseMap } from '../js/course.js';

const today = '2027-01-01'; // Friday
const list = (n,fn) => Array.from({length:n}, (_,i) => fn(i));
const opts = { today, exam: addDays(today,10), minutes: 30 };
test('planner: reviews can exceed capacity, be spread without duplication or remain explicitly unscheduled', () => {
  const reviews = list(103,i => ({id:'x'+i, due: today, seconds: 60}));
  const o = {...opts, minutes: 25, weekend: 0, buffer: 5, blocked:['2027-01-04'], reviews};
  const a = makePlan(o), b = makePlan({...o, spread:true});
  eq(a.shortage,83); eq(a.days[0].over,83);
  eq(b.shortage,3);
  eq(b.days.map(d=>d.mins), [20,0,0,0,20,20,20,20,0,0]);
  eq([...b.days.flatMap(d => d.blocks),...b.unplaced].flatMap(x=>x.ids),reviews.map(r=>r.id));
  eq(makePlan({...o,minutes:0}).shortage,103);
  const late = makePlan({...opts, weekend:0, reviews:[{id:'late',due:'2027-01-10'}]});
  eq(late.unplaced[0].ids,['late']);
});
test('planner: rounded work, weak spots, manual moves and mocks always reconcile with totals', () => {
  const fresh = list(111,i => ({key:'f'+i,mins: i%3 ? .75 : 15, kind:i%3 ? 'guide':'read', ch:i%5, ids:['f'+i]}));
  for (const minutes of [0,8,30,75,110]) {
    const p = makePlan({...opts,minutes,weekend:0, fresh, moved:{f0:'2027-01-02'},weak:list(15,i=>'w'+i)});
    const blocks = p.days.flatMap(d => d.blocks);
    eq(p.scheduled,blocks.reduce((sum,b)=>sum+b.mins,0));
    ok(p.days.every(d=>d.mins<=d.budget && d.blocks.every(b=>b.mins>0 && Number.isInteger(b.mins))));
    eq([...blocks,...p.unplaced].filter(b=>['read','guide'].includes(b.kind)).flatMap(b=>b.keys || [b.key]).sort(),fresh.map(f=>f.key).sort());
    ok(p.days.filter(d=>!d.budget).every(d=>!d.blocks.length));
  }
});
test('planner: revisiting on the last day preserves Form B and its time allowance', () => {
  const { mockDates } = makePlan(opts);
  const p = makePlan({...opts,today:mockDates.B,mockDates});
  eq(p.days[0].blocks.map(b=>[b.form,b.mins]),[['B',30]]);
});
test('planner: short mocks retain a balanced subset of the corresponding full form', () => {
  const full = BLUEPRINT.flatMap(s=>list(s.n,i=>({sec:s.id,id:s.id+i})));
  const short = shortForm(full,30);
  eq(short.length,9); eq(new Set(short.map(x=>x.sec)).size,6);
  ok(short.every(x=>full.includes(x)));
  for (const m of [0,75,110]) eq(shortForm(full,m),full);
  eq(shortForm(full.slice(0,2),30).length,2);
});
test('planner: pace separates task types and filters interruptions, new items and outliers', () => {
  const entry = (ms, extra = {st:2})=>[0,'','q',3,ms,null,null,extra];
  const p = paceByDeck([...list(8,i=>entry(20000+i*1000)),entry(50000,{st:2,interrupted:true}),entry(40000,{st:0}),entry(600000)]);
  eq(p.guide,{n:8,seconds:29}); eq(p.mech,{n:0,seconds:60});
});
test('calendar: UID is scoped to plan and date, links survive folding and Unicode', () => {
  const days = [{date:today,blocks:[{label:'π'.repeat(55)+' 🧪, test;\nα',mins:20}],mins:20}];
  const exportAs = (id,revision) => toICS(days,'20270101T000000Z',{id,revision,base:'https://example.com/orgo/'});
  const one = exportAs('plan1',1), uid = s => s.match(/UID:(.*)/)[1];
  eq(uid(one),uid(exportAs('plan1',2))); ok(uid(one)!==uid(exportAs('plan2',1)));
  ok(one.split('\r\n').every(s=>new TextEncoder().encode(s).length<=75));
  const raw = one.replace(/\r\n /g,'');
  ok(raw.includes('URL:https://example.com/orgo/#/plan/day/plan1/2027-01-01'));
  ok(raw.includes('π'.repeat(55)+' 🧪\\, test\\;\\nα'));
});
test('course: repeated lesson identifiers remain unique even when a fallback collides',()=>{
  const {map} = parseMap({lessons:[{id:'L2'},{id:'L2'},{id:'L3'}]},{});
  eq(new Set(map.lessons.map(x=>x.id)).size,3);
});
test('planner: an oversized review cannot block the short cards behind it',()=>{
  const p = makePlan({...opts, minutes:1,spread:true, reviews:[{id:'long',due:today,seconds:90},{id:'short',due:today,seconds:10}]});
  eq(p.days[0].blocks[0].ids,['short']); eq(p.unplaced[0].ids,['long']);
});
test('course: unknown exam references never widen to the entire course',()=>{
  const {map,problems} = parseMap({lessons:[{id:'one'}],exams:[{title:'Midterm',lessons:['missing']}]},{});
  eq(map.exams,[]); ok(problems.length>0);
});
test('planner: one available form gets the last study day even on a short plan',()=>{
  const p = makePlan({...opts,exam:addDays(today,3),availableForms:{A:3,B:0}});
  eq(p.days[2].blocks[0].form,'A');
});
