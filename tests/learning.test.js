import { test, eq, ok, load, loadText } from './t.js';
import { scores, answerSet, trendStats } from '../js/mix.js';
import { reviewParts, recentMistakes } from '../js/learning.js';
import { buildIndex, lookup, activityInfo } from '../js/discovery.js';
import { readiness } from '../js/insights.js';

test('mixed practice: successful follow-ups never change an 8/10 initial score',()=>{
  const items = Array.from({length:14}, (_,i)=>'question'+i);
  const trends = [{id:'t',items}], stats = trendStats(trends,[]);
  const set = { items:items.slice(0,10), got:[], extra:[] };
  for (let i=0;i<12;i++) {
    const { initial,repair } = scores(set);
    eq(initial.n,10);
    eq(repair,i===3 || i===4);
    answerSet(set,trends,stats,i<2?1:3);
  }
  eq(scores(set),{initial:{n:10,done:10,ok:8},repairs:{n:2,done:2,ok:2},repair:false});
});
test('reviews: due, new, pending and untried cards have disjoint membership',()=>{
  const deck = [{id:'a',deck:'mech'},{id:'b',deck:'mech'},{id:'c',deck:'guide'},{id:'d',deck:'guide'}];
  const parts = reviewParts(deck,{a:{reps:1,due:101},d:{reps:1,due:501}},id=>id==='a',new Set(['mech']));
  eq(parts,{due:[deck[0]],locked:[deck[1]],fresh:[deck[2]],scheduled:[deck[3]]});
});
test('mistakes: a small sample offers a repair but does not unlock pattern claims',()=>{
  const answers = Array.from({length:5},(_,i)=>({id:'item'+i,t:1700000000000+i,wrong:i===0}));
  ok(!readiness(answers).ready);
  const html = recentMistakes(answers,id=>({id}),()=>'<compound>');
  ok(html.includes('1 missed or assisted out of your last 5'));
  ok(html.includes('#/review/item/item0') && html.includes('&lt;compound&gt;'));
});
test('discovery: activity links, glossary, aliases and spelling suggestions use the same index',async()=>{
  const index=buildIndex({guide:await load('../guide/index.json'),glossary:await loadText('../guide/glossary.md'),
    pages:[],mechs:[],rxn:await load('../data/reactions.json'),ranks:[],reagents:[],cards:[],spectra:[]});
  for (const [query,href] of [['inversion','#/mech/sn2'],['chair flip','#/chairs'],['signal count','#/spec/count']]) {
    const {hits} = lookup(index,query);
    eq(hits[0].href,href);
    ok(hits.some(x=>x.type==='Worked example'));
  }
  ok(lookup(index,'aldol').hits.some(x=>x.type==='Definition' && x.href==='#/ch/21'));
  eq(lookup(index,'grignrad').suggestion,'grignard');
  eq(lookup(index,'Fe3+').suggestion,null);
});
test('navigation: bookmark the exact reaction and avoid naming a puzzle answer',()=>{
  const hbr = activityInfo('rxn',['predict','8'],{reaction:{sname:'1-methylcyclohexene',reagents:'HBr',id:'hbr'}});
  eq(hbr.href,'#/rxn/predict/hbr'); ok(hbr.title.includes('1-methylcyclohexene + HBr'));
  const sid = activityInfo('spec',['sid','butanal'],{spectra:[{id:'butanal',name:'butanal',use:'puzzle'}]});
  eq(sid.title,'Structure ID · Puzzle 1');
});
