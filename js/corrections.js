import {rankCardId} from './course-cards.js';
import {keyDetails} from './key-records.js';
import {esc} from './md.js';

// Keep the same public item IDs as the original questions. The retry path
// is independent of the normal ranking queue and never writes a grade.
export const corrections=[
  ['leavingg3','Hydroxide and methoxide','Grading',
    'The exercise required hydroxide before methoxide even though the explanation grouped them together.',
    'Either order earns credit for the two poor leaving groups. Their conjugate acids have very similar reference pKa values.'],
  ['leavingg2','Tosylate and chloride','Grading',
    'The key implied a fixed order for two effective leaving groups without specifying a rate experiment.',
    'Either order within that pair earns credit. A precise comparison depends on the substrate, bond and medium.'],
  ['sn1sn2e12','Branching and SN2','Grading',
    'Ethyl bromide had to come before straight-chain propyl bromide.',
    'Both unbranched primary substrates now share one group. The question tests β branching, which cannot separate that pair.'],
  ['sn1sn2e17','Attack at carbon or removal of a proton','Grading',
    'The question required a strict order for two elimination-favoring alkoxides in different solvents.',
    'Both alkoxides count as E2-favoring here. Explain why a less basic sulfur nucleophile favors substitution. Exact yields would need more data.'],
  ['stabilit7','Trace enol content','Grading',
    'The key required a distinction between two extremely small enol fractions.',
    'Both simple ketones count as trace enol in this model. Temperature, medium and measurement precision matter at that scale.'],
  ['sn1sn2e16','Rate versus product share','Question',
    'The question asked for absolute E2 speed but the rationale used competition with SN2.',
    'Rank the expected share of E2. Suppressing substitution can increase the elimination fraction without increasing its rate.'],
  ['carbonyl3','Hydration equilibrium','Question',
    'The word “reactive” suggested a rate, but the answer key used the amount of hydrate.',
    'Compare the equilibrium fraction of hydrate. Forward speed alone cannot determine an equilibrium composition.'],
  ['carbonyl5','Where an amide takes a proton','Question',
    'The question asked about nitrogen basicity but included a value for an oxygen-protonated amide.',
    'Compare whole molecules at the preferred protonation site. Acetamide commonly accepts the proton on oxygen.'],
  ['stabilit2','The central carbon in an allene','Explanation',
    'The explanation attributed the cumulated diene’s energy to strain at a linear carbon.',
    'The central sp carbon naturally has a linear geometry. Its perpendicular π systems lack the continuous overlap of a conjugated diene.'],
  ['carbonyl2','Reactivity of acyl derivatives','Explanation',
    'The original explanation ruled out the reverse conversion altogether.',
    'The order describes direct acyl substitution. Activation can enable a conversion going the other way.'],
  ['carbonyl8','Leaving ability at an acyl carbon','Explanation',
    'The explanation treated an unfavorable direct conversion as impossible.',
    'A weak base leaves more readily in comparable intermediates. Additional activation changes the pathway.'],
  ['acidity10','Acid strength and solution pH','Explanation',
    'The prompt did not distinguish a reference scale from the measured acidity of a solution.',
    'Rank by reference pKa. Water levels very strong acids, so equal dilute concentrations need not yield distinguishable pH values.'],
  ['nucleoph2','Halides in a polar aprotic medium','Explanation',
    'The explanation treated dissolved anions as entirely free of solvent effects.',
    'The order is a limiting model. Salt solubility, ion pairing and water traces can change measured attack rates.']
].map(([id,title,kind,before,now])=>({id,title,kind,before,now}));

export const changeFor = id => corrections.find(x=>x.id===id);
export function priorItems(state,log) {
  const seen=new Set(log.map(a=>a[1]));
  for (const h of state.practiceHist || []) for (const id of h.report?.ids || [])
    if (Object.hasOwn(h.report.answers,id)) seen.add(id);
  return new Set(corrections.filter(({id})=>{
    const key=rankCardId(id);
    return Object.hasOwn(state.rank || {},id) || !!state.cards[key]?.reps || seen.has(key);
  }).map(x=>x.id));
}
export function notice(state,log) {
  const count=priorItems(state,log).size;
  return count?`<p class="revision-notice"><a href="#/corrections/mine">Review corrections for ${count} ${count===1?'question':'questions'} you’ve practiced</a> · Your previous scores stay as recorded.</p>`:'';
}
export function revisionNotice(rec,version) {
  if (!rec) return '';
  const correction=changeFor(rec.rank);
  const changed=version && rec.version!==version;
  const showChange=changed || (correction && !version);
  const text=changed?'The key changed after this attempt. The original result is preserved.':
    'This attempt has no saved key version. The explanation below uses the current key.';
  return `${showChange?`<p class="revision-notice">${text}</p>`:''}
    ${correction?`<p><a href="#/corrections/${correction.id}">See what changed · ${esc(correction.title)}</a></p>`:''}`;
}
export function correctionsPage(filter,reg,seen) {
  const focus=changeFor(filter);
  const group=filter==='mine'?'mine':filter==='grading'?'grading':'all';
  const subset=focus?[focus]:corrections.filter(x=>group==='mine'?seen.has(x.id):group==='grading'?x.kind==='Grading':true);
  const link=(k,title)=>`<a class="btn" ${!focus && k===group?'aria-current="page"':''} href="#/corrections${k==='all'?'':'/'+k}">${title}</a>`;
  return `<h1>Answer key corrections</h1>
    <p>20 December 2026 · Revision 9</p>
    <p>See why an answer or question changed. Try the revised version without affecting your earlier score, review dates or streak. Your practice filter includes any matching history on this device.</p>
    <nav aria-label="Filter corrections" class="row revision-filter">${link('all','All changes')}${link('grading','Grading changes')}${link('mine','My practice · '+seen.size)}</nav>
    <p role="status" class="note">${subset.length?`${subset.length} ${subset.length===1?'correction':'corrections'}`:'None of the revised questions appear in your saved practice yet.'}</p>
    ${subset.map(x=>{
      const rec=reg.get(rankCardId(x.id));
      return `<article class="card erratum" data-correction="${x.id}">
        <p class="tag">${x.kind} · ${x.id}${seen.has(x.id)?' · In your practice':''}</p>
        <h2>${esc(x.title)}</h2>
        <p><b>Before</b> · ${esc(x.before)}</p>
        <p><b>Now</b> · ${esc(x.now)}</p>
        ${rec?`<div class="row"><a class="btn pri" href="#/rank/retry/${x.id}">Try without scoring</a>
          <a href="#/ch/${rec.ch}">Topic ${rec.ch}</a></div>${keyDetails(rec)}`:'<p>Restore the ranking questions to practice this change.</p>'}
      </article>`;
    }).join('')}
    <a href="#/rank">All rankings</a>`;
}
