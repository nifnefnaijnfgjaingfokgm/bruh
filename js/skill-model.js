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
export function progress(states,day) {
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
    <details><summary>Results and dates by skill</summary>${rows.map(skill=>{
      const s=states[skill.ch];
      return `<article><h3><a href="${route(skill)}">${skill.title}</a></h3><p>Opened ${esc(s.seen)} · ${statusText(s,day)}</p>
        <p>First independent problem · ${detail(s,'near')}<br>Delayed problem · ${detail(s,'far')}</p></article>`;
    }).join('')}</details></section>`;
}
