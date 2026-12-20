import { cardId } from './card-id.js';
import { esc } from './md.js';
import { decisions, issues } from './review-ledger.js';
import { reasonQuestion, distractors } from './rank-policy.js';

const topicOf = {
  'Physical properties':1, Acidity:3, Basicity:3, Stability:8, Nucleophiles:7,
  'Leaving groups':7, Carbocations:7, 'SN1, SN2, E1, E2':7, Radicals:10,
  'Oxidation level':12, 'Diels–Alder':16, 'Aromatic rings':18, Carbonyls:20,
  'α-H acidity':21, 'Amine basicity':22
};
const rankTopic = set => ({
  stabilit4:4,stabilit5:4,stabilit6:4,stabilit7:21,aromatic3:16,carbonyl3:19,
  carbonyl5:22,carbonyl6:14,carbonyl9:19,carbocat5:17,acidity13:17
}[set.id] || topicOf[set.cat]);
const reading = {
  acid:['Acid and base strength','2-8-acid-and-base-strength'],
  pka:['Acidities of water and alcohols','17-2-properties-of-alcohols-and-phenols'],
  transfer:['Proton transfer and pKa','2-9-predicting-acid-base-reactions-from-pka-values'],
  sn2:['SN2 and leaving ability','11-3-characteristics-of-the-sn2-reaction'],
  paths:['Substitution and elimination','11-12-a-summary-of-reactivity-sn1-sn2-e1-e1cb-and-e2'],
  acyl:['Acyl substitution','21-2-nucleophilic-acyl-substitution-reactions'],
  basic:['Basicity of amines','24-3-basicity-of-amines'],
  amide:['Preferred site of amide protonation','https://chem.libretexts.org/Courses/Sonoma_State_University/SSU_Chem_335B/Material_for_Exam_2/Chapter_25%3A_Amines/25.10_Relative_Basicity_of_Amines_and_Other_Compounds'],
  diene:['Conjugation in dienes','14-1-stability-of-conjugated-dienes-molecular-orbital-theory'],
  chair:['Substituted cyclohexanes','4-7-conformations-of-monosubstituted-cyclohexanes']
};
const supports = {
  leavingg3:['pka','sn2'], acidity9:['pka'], acidity10:['acid','transfer'],
  carbonyl2:['acyl'],carbonyl8:['acyl'],carbonyl5:['basic','amide'],basicity2:['amide'],
  aminebas1:['amide'],stabilit2:['diene'],stabilit5:['chair']
};
export function references(id) {
  const keys=supports[id] || (/^(acidity|basicity)/.test(id)?['acid']:
    /^(sn1sn2e1|nucleoph|leavingg)/.test(id)?['sn2','paths']:id.startsWith('aminebas')?['basic']:[]);
  return keys.map(k=>{
    const [title,path]=reading[k];
    return {title,url:path.startsWith('https:')?path:'https://openstax.org/books/organic-chemistry/pages/'+path};
  });
}

// The revision includes diagrams, accepted alternatives, assumptions, and the
// explanation as well as the answer. Stable card IDs continue to own history.
export const versionOf = value => cardId(JSON.stringify(value));
export function reviewFor(id,version,records=decisions) {
  const event=Object.hasOwn(records,id)?records[id]:null;
  const current=event?.version===version;
  return {status:!event?'pending':current?'current':'changed',event,
    independent:current && event.type==='independent' && !!event.reviewer,
    dispute:Object.hasOwn(issues,id)?issues[id]:null};
}
function metadata(c,notes,paths) {
  const x=c.x;
  switch(c.deck) {
    case 'rank': {
      const reasons=notes?.rankwhy?.[c.set.id] || [];
      const labels=[...reasons,...distractors(c.set)].map(id=>[id,notes?.factors?.[id]]);
      return [rankTopic(c.set),['data/rankings.json',c.set.id],c.set.scope,c.set.why,
        [c.set,reasons,reasonQuestion(c.set),labels]];
    }
    case 'mech': {
      const n=notes?.mech?.[c.m.id];
      return [c.ch,['data/mechanisms.json',c.m.id+' · step '+(c.i+1)],
        n?.conditions || 'Use the displayed reactants and the indicated step.',
        [c.back,n?.whynot].filter(Boolean).join(' '),[c.m.steps[c.i],n]];
    }
    case 'rxn': return [c.ch,['data/reactions.json',x.id],
      x.reagents+' · '+(x.geometry?'Connectivity and alkene geometry are scored.':'Only connectivity is scored.'),
      c.back,[x,notes?.predict?.[x.id]]];
    case 'synth': return [c.ch,['data/reactions.json',x.id],
      'Use the listed choices and the provided starting structure. Other synthetic routes may exist.',
      x.why || x.steps.map(s=>s.r).join(' → '),x];
    case 'evidence': return [c.ch,['js/evidence.js',x.id],
      'Idealized spectra, limited to the candidates shown. Compare every assigned clue.',x.why || c.back,x];
    case 'guide': return [c.ch,c.source,
      'Self-assessment. Use the stated conditions and check your conclusion and reasoning against the course response.',c.back,c.back];
    case 'reagent': return [c.ch,c.source,c.reagent.conditions,c.reagent.role+' · '+c.back,c.reagent];
    case 'pair': return [c.ch,['data/paths.json',x.id],x.cond || 'Use the substrate and reagent as drawn.',
      c.back,[x,[x.m].flat().map(id=>paths?.mols?.[id])]];
    default: return null;
  }
}

export function createRegister(cards,trends=[],notes={},paths={}) {
  // Compute full records only on demand. The home page does not need them.
  const byId=new Map(cards.map(c=>[c.id,c]));
  const byItem=new Map(trends.flatMap(t=>t.items.map(id=>[id,t])));
  const get=id=>{
    const c=byId.get(id);
    if (!c) return null;
    const meta=metadata(c,notes,paths);
    if (!meta) return null;
    const [ch,source,scope,rationale,body]=meta;
    const rank=c.set?.id, refs=rank?references(rank):[];
    const version=versionOf([id,ch,source,scope,c.front,c.back,rationale,body,refs]);
    return {id,ch,source,scope,rationale,rank,refs,version,...reviewFor(id,version)};
  };
  const mixed=item=>{
    const t=byItem.get(item);
    if (!t) return null;
    const problem=t.questions?.[item], linked=problem?null:get(cardId(item));
    if (!linked && !problem) return null;
    const ruleId='rule:'+t.id;
    const ruleVersion=versionOf([t.id,t.ch,t.q,t.rule]);
    const source=['data/trends.json',t.id+' · '+item];
    const version=versionOf([ruleVersion,item,problem || linked.version]);
    return {id:item,version,source,ch:t.ch,scope:linked?.scope || 'Use the assumptions in the prompt and the course model.',
      rationale:problem?.why || linked.rationale,refs:linked?.refs || [],linked,
      rule:{id:ruleId,version:ruleVersion,...reviewFor(ruleId,ruleVersion)},...reviewFor(item,version)};
  };
  return {get,mixed};
}

const repo='https://github.com/nifnefnaijnfgjaingfokgm/bruh/blob/codex/isomentor-first-release/';
function statusLine(rec) {
  const event=rec.event;
  if (!event) return 'Independent chemistry review pending.';
  const detail=`${esc(event.reviewer)} · ${esc(event.date)} · version ${esc(event.version)} · ${esc(event.scope)}`;
  if (rec.status==='changed') return `<b>Changed since the last check. A new review is needed.</b> Previously checked by ${detail}`;
  return `${detail}${rec.independent?'':' Independent chemistry review pending.'}`;
}
function sourceLink([path,location]) {
  return `<a href="${repo}${esc(path)}" target="_blank" rel="noopener noreferrer">${esc(path)}</a> · ${esc(location)}`;
}
export function keyDetails(rec) {
  if (!rec) return '';
  const notes=[rec,rec.linked,rec.rule].filter(Boolean);
  const extra=notes.filter(r=>r.dispute).map(r=>`<p class="key-question"><b>Open question</b> · ${esc(r.dispute)}</p>`).join('');
  return `<details class="key-record" data-key="${esc(rec.id)}">
    <summary>Reasoning, sources and review${extra?' · open question':''}${notes.some(r=>r.status==='changed')?' · changed':''}</summary>
    <dl><dt>Reasoning</dt><dd>${esc(rec.rationale)}</dd>
    <dt>Assumptions</dt><dd>${esc(rec.scope)}</dd>
    <dt>Course source</dt><dd>${sourceLink(rec.source)}${rec.linked?'<br>'+sourceLink(rec.linked.source):''}
      ${rec.ch?`<br><a href="#/ch/${rec.ch}">Study Topic ${rec.ch}</a>`:''}</dd>
    ${rec.refs.length?`<dt>Background reading</dt><dd>${rec.refs.map(x=>`<a target="_blank" rel="noopener noreferrer" href="${esc(x.url)}">${esc(x.title)}</a>`).join(' · ')}</dd>`:''}
    <dt>Item and version</dt><dd>${esc(rec.id)} · ${esc(rec.version)}</dd>
    <dt>Review</dt><dd>${statusLine(rec)}${rec.linked?`<br>Underlying question · ${statusLine(rec.linked)}`:''}
      ${rec.rule?`<br>Shared rule · ${statusLine(rec.rule)}`:''}</dd></dl>${extra}
  </details>`;
}
