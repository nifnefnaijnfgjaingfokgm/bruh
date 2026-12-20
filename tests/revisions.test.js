import {test,eq,ok,load} from './t.js';
import {keyFixture} from './key-fixture.js';
import {BLUEPRINT,spectralBlueprint} from '../js/course.js';
import {cardId} from '../js/card-id.js';
import {rankCardId} from '../js/course-cards.js';
import {makeSummary,readSummary} from '../js/today.js';
import {counterpart,firstInversion,rankingNote,keepReport} from '../js/answer-key.js';
import {rankCorrect,rankText,distractors,placed} from '../js/rank-policy.js';
import {createRegister,keyDetails,reviewFor} from '../js/key-records.js';
import {corrections,priorItems,revisionNotice} from '../js/corrections.js';
import {decisions} from '../js/review-ledger.js';

test('all mock-eligible items and mixed questions have a traceable source, current check and rationale',async()=>{
  const {cards,register,trends,guide}=await keyFixture();
  const decks=new Set([...BLUEPRINT,...spectralBlueprint].map(x=>x.deck));
  const all=cards.filter(c=>decks.has(c.deck));
  const seen=new Set();
  function inspect(record){
    ok(record?.source?.every(Boolean) && record.scope && record.rationale,record?.id);
    ok(guide.chapters.some(ch=>ch.number===record.ch),record.id);
    eq(record.status,'current',record.id);
    ok(keyDetails(record).includes('Study Topic '+record.ch));
    ok(!seen.has(record.id),record.id);
    seen.add(record.id);
  }
  eq(all.length,807);
  for(const c of all) inspect(register.get(c.id));
  for(const t of trends) for(const id of t.items){
    const rec=register.mixed(id);
    inspect(rec);
    eq(rec.rule.status,'current',t.id);seen.add(rec.rule.id);
    if (!id.startsWith('concept:')) eq(rec.linked.id,cardId(id));
  }
  eq([...seen].sort(),Object.keys(decisions).sort());
  eq(register.get('own'),null);
});

test('an edited key, accepted alternative or shared rule invalidates only the relevant check',async()=>{
  const {cards,register,trends,notes,paths}=await keyFixture();
  for (const deck of ['guide','mech','rxn','reagent','synth','evidence','rank']){
    const c=structuredClone(cards.find(x=>x.deck===deck));
    const {id,version}=register.get(c.id);
    const event={[id]:{type:'independent',reviewer:'Test fixture',version}};
    ok(reviewFor(id,version,event).independent);
    if (deck==='mech') c.m.steps[c.i].arrows=[];
    else if (deck==='rxn') c.x.alts.push('CC');
    else if (deck==='rank') c.set.scope='Different solvent';
    else if (deck==='evidence') c.x.answer=1-c.x.answer;
    else if (deck==='synth') c.x.steps[0].r='Different reagent';
    else if (deck==='reagent') c.reagent.conditions='Different solvent';
    else c.back='Different answer';
    const r=createRegister([c],[],notes,paths).get(id);
    eq(r.status,'changed',deck);
    ok(!reviewFor(id,r.version,event).independent);
    eq(register.get(id).status,'current');
  }
  const [t,other]=structuredClone(trends);
  t.rule+=' Revised rule';
  const changed=createRegister(cards,[t,other],notes,paths);
  for(const item of t.items) {
    eq(changed.mixed(item).status,'changed');
    eq(changed.mixed(item).rule.status,'changed');
  }
  eq(changed.mixed(other.items[0]).status,'current');
});

function* orders(ids) {
  if (!ids.length) yield [];
  for(const id of ids) for(const rest of orders(ids.filter(x=>x!==id))) yield [id,...rest];
}
test('all ranking permutations agree across scoring, comments, equivalence bands and pair repair',async()=>{
  const sets=await load('../data/rankings.json');
  eq(sets.filter(x=>x.tie).length,5);
  for(const set of sets){
    let accepted=0;
    const ids=set.items.map((_,i)=>i);
    for(const order of orders(ids)){
      const correct=rankCorrect(set,order),pair=firstInversion(order,set);
      if (correct) accepted++;
      eq(!pair,correct,set.id);
      eq(!rankingNote(set,order),correct,set.id);
      if (pair) ok(!placed(set,pair.before,pair.after));
      if (correct && set.tie) ok(rankText(set,order).includes(' ≈ '));
    }
    eq(accepted,set.tie?2:1,set.id);
    ok(!rankCorrect(set,ids.slice(1)));
    ok(!rankCorrect(set,[0,0,...ids.slice(2)]));
    if(set.tie){
      const i=set.tie.start;[ids[i],ids[i+1]]=[ids[i+1],ids[i]];
      ok(rankCorrect(set,ids),set.id);
    }
  }
});

test('every ranking offers a reason and distinct distractors with stated conditions',async()=>{
  const notes=await load('../data/notes.json');
  const sets=await load('../data/rankings.json');
  eq(Object.keys(notes.rankwhy).sort(),sets.map(x=>x.id).sort());
  for (const x of sets){
    ok(x.scope?.length>25 && x.why.length>25,x.id);
    const others=distractors(x).filter(k=>!notes.rankwhy[x.id].includes(k));
    ok(new Set(others).size>=2 && others.every(k=>notes.factors[k]),x.id);
  }
  eq(notes.rankwhy.acidity10[0],'acidscale');
  eq(notes.rankwhy.sn1sn2e17[0],'basepath');
});

test('earlier attempts keep first scores and explain missing or changed key versions',async()=>{
  const {register}=await keyFixture(),id=rankCardId('leavingg3'),r=register.get(id);
  const state={cards:{},rank:{acidity10:false},practiceHist:[{right:0}]};
  const attempt={ids:[id],answers:{[id]:{given:'answer',result:'miss'}},keyVersions:{[id]:'old'}};
  keepReport(state.practiceHist,attempt);
  attempt.keyVersions[id]=r.version;
  eq(state.practiceHist[0].report.keyVersions[id],'old');
  ok(revisionNotice(r,'old').includes('original result'));
  ok(revisionNotice(r).includes('no saved key'));
  ok(!revisionNotice(r,r.version).includes('original result'));
  eq([...priorItems(state,[[1,rankCardId('stabilit2')]])].sort(),['acidity10','leavingg3','stabilit2']);
  eq(state.practiceHist[0].right,0);
  for(const c of corrections) ok(register.get(rankCardId(c.id)) && c.before && c.now);
  eq(corrections.filter(c=>c.kind==='Grading').length,5);
});

test('another ranking always offers a new set of compounds in the same category',async()=>{
  const {cards}=await keyFixture();
  const names=c=>c.set.items.map(x=>x[0]).sort().join('|');
  for(const c of cards.filter(c=>c.kind==='rank')){
    const choices=cards.filter(x=>x.kind==='rank' && x.set.cat===c.set.cat && names(c)!==names(x));
    const other=counterpart(c,cards,[c.id]);
    if(!choices.length) eq(other,null);
    else {
      eq(other.id,choices[0].id);
      if(choices.length>1) eq(counterpart(c,cards,[c.id,other.id]).id,choices[1].id);
    }
  }
});

test('Today matches the full roster, topics, mixed set membership and personal cards',async()=>{
  const fixture=await keyFixture(), file=await load('../data/today.json');
  eq(file,makeSummary(fixture),'Rebuild with node tools/build_today.mjs');
  const own={front:'A personal question',ch:1}, slim=readSummary(file,[own,own]);
  const ids=xs=>xs.map(c=>c.id+'/'+c.ch).sort();
  eq(ids(slim.cards),ids(fixture.cards.concat({id:cardId(own.front),ch:1})));
  for(const t of fixture.trends) for(const id of t.items) ok(slim.hasQuestion(id),id);
  ok(!slim.hasQuestion('invalid'));
  file.data.topics={};
  let failed=false;
  try { readSummary(file); } catch { failed=true; }
  ok(failed,'Stale index must fall back to the full roster');
});
