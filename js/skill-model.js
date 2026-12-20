import { addDays, dueReturns } from './path.js';
import { esc } from './md.js';

// The short lessons use the topic calendar. Each skill keeps the first
// response to a new example separate from its guided comparison and retries.
export const skills = [
  {ch:1,id:'charge',title:'Count formal charge',goal:'Count lone pairs and bond lines before assigning the charge.'},
  {ch:3,id:'acid',title:'Predict a proton transfer',goal:'Identify each acid, then compare their pKₐ values.'},
  {ch:5,id:'stereo',title:'Assign R and S',goal:'Rank the groups, locate priority 4 and read the direction.'},
  {ch:19,id:'carbonyl',title:'Compare carbonyl additions',goal:'Decide which carbonyl is more accessible to a nucleophile.'}
];
export const dueSkills = (states,day)=>dueReturns(skills,states,day).filter(s=>!states[s.ch].far);
export function recordFirst(state,stage,ok,day) {
  if (state[stage] || !['compare','near','far'].includes(stage)) return false;
  if (stage==='far' && (!state.due || state.due>day || !state.near)) return false;
  state[stage]={day,ok};
  if (stage==='near') state.due=addDays(day,7);
  if (stage==='far') state.due=null;
  return true;
}
export const route = skill=>'#/workshop/'+skill.id;
export function statusText(st,day) {
  if (st?.far) return 'Both checks attempted';
  if (st?.due) return st.due<=day?'New example ready':'New example on '+esc(st.due);
  if (st?.near) return 'First check complete';
  return st?.seen?'Continue lesson':'Start lesson';
}
// Count one opening per skill. Incomplete work may still be resumed.
// A completed delayed check clears due, so it stays in the denominator.
export function followUp(states,day) {
  const rows=skills.map(s=>states?.[s.ch]).filter(s=>s?.seen);
  const near=rows.filter(s=>s.near), eligible=near.filter(s=>s.far || (s.due && s.due<=day));
  const returned=eligible.filter(s=>s.far);
  return {opened:rows.length,compared:rows.filter(s=>s.compare).length,submitted:near.length,
    eligible:eligible.length,returned:returned.length,waiting:near.length-eligible.length,
    unfinished:rows.length-near.length,outstanding:eligible.length-returned.length};
}
export function progress(states,day) {
  const flow=followUp(states,day);
  const rows=skills.filter(s=>states?.[s.ch]?.seen);
  if (!rows.length) return `<p><a href="#/workshop">Try a guided lesson</a> to compare a first attempt with another example seven days later.</p>`;
  const summary=stage=>{
    const answers=rows.map(s=>states[s.ch][stage]).filter(Boolean);
    return answers.length?answers.filter(x=>x.ok).length+' of '+answers.length+' correct':'No attempts yet';
  };
  const detail=(s,k)=>s[k] ? (s[k].ok?'Correct':'Missed')+' · '+esc(s[k].day):'Not attempted';
  return `<section class="skill-progress"><h2>Guided lessons</h2>
    <p>${rows.length} of ${skills.length} worked examples opened. Only the first answer on each new problem counts below. Corrections and card ratings stay separate.</p>
    <div class="skill-totals"><div><strong>Immediate practice</strong><br>${summary('near')}</div>
    <div><strong>New example after 7 days</strong><br>${summary('far')}</div></div>
    <details class="follow-up"><summary>Lesson completion and return visits</summary>
      <p>Of ${flow.opened} lessons opened, ${flow.compared} reached a comparison answer and ${flow.submitted} reached a first independent answer. ${flow.unfinished} still have no independent answer.</p>
      <p>${flow.eligible?`You completed ${flow.returned} of ${flow.eligible} delayed checks available to you. ${flow.outstanding} remain open.`:'No delayed checks have come due.'} ${flow.waiting} more are waiting for the seven-day interval.</p>
      <small>One entry per lesson on this device. Unfinished lessons can be resumed. Different problems can have different difficulty.</small>
    </details>
    <details><summary>Results and dates by skill</summary>${rows.map(skill=>{
      const s=states[skill.ch];
      return `<article><h3><a href="${route(skill)}">${skill.title}</a></h3><p>Opened ${esc(s.seen)} · ${statusText(s,day)}</p>
        <p>First independent problem · ${detail(s,'near')}<br>Delayed problem · ${detail(s,'far')}</p></article>`;
    }).join('')}</details></section>`;
}
