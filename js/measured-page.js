import {esc} from './md.js';
import {subscript} from './spec.js';
import {examples,describe,reasons,ratios,feedback,grade,mz,percent,nextCheck} from './measured.js';
import {chartHTML,bindChart} from './peak-plot.js';

const path=id=>'#/spec/measured/'+id;
const checks=data=>data.samples.filter(s=>!examples.includes(s.id));
const progress=(data,state)=>checks(data).filter(s=>state[s.id]?.first).length;
const summary=(data,state)=>`${progress(data,state)} of ${checks(data).length} checks complete`;
const source=(data,s)=>{
  const url=`https://github.com/MassBank/MassBank-data/blob/${data.release}/Empa_Air_Pollution/${s.code}.txt`;
  return `<details class="mp-source">
    <summary>Source and conditions · Empa · ${data.license}</summary>
    <p><b>${esc(s.name)} · ${subscript(s.formula)}</b> · CAS ${s.cas}. ${s.sample?'Sample reference '+esc(s.sample)+'.':'No sample reference listed.'}
    Record dated ${s.date}. <a href="${url}" target="_blank" rel="noopener noreferrer">${s.code}</a></p>
    <p>${esc(data.instrument)} Positive ion mode, ${data.energy} electron ionization. Acquisition range m/z ${data.range}, resolution ${data.resolution}, ${data.scan}. Ion source ${data.source.replace(' C',' °C')}. ${esc(data.carrier)} carrier gas, ${esc(data.column)}, ${data.temperature.replace(' C',' °C')}. Retention index ${s.index}.</p>
    <p>All ${s.peaks.length} published peak positions and intensities are included. The plot rescales the highest intensity to 100% and shows the mass range containing the peaks. These are published peak lists. The raw instrument signal and baseline are unavailable here.</p>
    <p>${esc(data.authors)}. © ${esc(data.rights)}. HALOHUNTER · MassBank ${data.release} ·
      <a href="https://github.com/MassBank/MassBank-documentation/blob/dev/MassBankRecordFormat.md#215-license" target="_blank" rel="noopener noreferrer">${data.license} as marked in the record</a>.
      Isomentor added the model, annotations and questions.</p>
  </details>`;
};

function comparison(d) {
  const ratio=d.relative[1].toFixed(1), first=d.cluster[0], second=d.cluster[1];
  const two=d.model.length>2;
  return `<section class="mp-pattern"><h3>What stays the same?</h3>
    <p>The ${two?'three':'two'} main peaks of the molecular ion follow roughly <b>${ratios[d.key]}</b>. ${two?'The middle peak includes either arrangement of one light and one heavy halogen.':'One heavier halogen isotope gives the M + 2 partner.'}</p>
    <table><caption>Heights relative to the tallest peak in each full spectrum</caption>
    <thead><tr><th scope="col">Ion</th><th scope="col">Model</th><th scope="col">Measured</th></tr></thead>
    <tbody>${d.cluster.map((p,i)=>`<tr><th scope="row">${d.model[i].tag}</th><td>${percent(d.model[i].height)}</td><td>${percent(p.height)}</td></tr>`).join('')}</tbody></table>
    <p>Divide the M + 2 height by the M height. Here ${second.height.toFixed(1)} ÷ ${first.height.toFixed(1)} gives about <b>${ratio}%</b> using unrounded intensities. ${d.base!==first?`The base peak at m/z ${mz(d.base.mass)} sets the 100% scale. M can be shorter.`:''}</p>
    </section>`;
}
function lesson(d) {
  return `<h2 tabindex="-1">Read the differences</h2>
    <p class="note">M marks the nominal molecular ion with light isotopes. Look for its partner two units higher.</p>
    <h3>1 · Extra peaks</h3><p>${feedback(d,'low')}</p>
    <h3>2 · Decimal positions</h3><p>${feedback(d,'position')}</p>
    ${comparison(d)}`;
}

function go(data,d,state) {
  const i=examples.indexOf(d.sample.id), count=progress(data,state);
  const end=count===checks(data).length;
  const next=nextCheck(data,state,d.sample.id);
  return `<div class="mp-advance row">
    ${!d.practice && i<examples.length-1?`<a class="btn pri" href="${path(examples[i+1])}">Next example →</a>`:''}
    <a class="btn ${d.practice||i===examples.length-1?'pri':''}" href="${path(next)}">${end?'Review another check':count?'Next practice spectrum':'Try a new spectrum'} →</a>
    ${d.practice?'<button id="mp-retry">Retry unscored</button>':''}</div>`;
}

function reasonField(name,choices,prompt,draft) {
  const order=[...choices];
  // Keep the chosen value stable when a page is re-opened.
  for(let i=order.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return `<fieldset><legend>${prompt}</legend>${order.map(([id,label])=>`<label class="mp-option">
    <input type="radio" required name="${name}" value="${id}" ${draft[name]===id?'checked':''}><span>${label}</span></label>`).join('')}</fieldset>`;
}
function evidenceField(name,question,values,draft) {
  return `<label class="mp-select"><span>${question}</span>
    <select name="${name}" required><option value="">Pick a peak</option>
    ${values.sort((a,b)=>a-b).map(v=>`<option value="${mz(v)}" ${draft[name]===mz(v)?'selected':''}>m/z ${mz(v)}</option>`).join('')}
    </select></label>`;
}
function form(d,draft={},retry=false) {
  const lighter=d.measured.filter(p=>Math.round(p.mass)<d.M).sort((a,b)=>b.height-a.height).slice(0,4);
  const near=[d.cluster[0].mass,d.cluster[1].mass,d.M+2,d.measured.find(p=>Math.round(p.mass)===d.M+1)?.mass || d.M+1];
  return `<h2 tabindex="-1">Explain two differences</h2>
    <p class="note">${retry?'Unscored retry. Your original result stays saved.':'For each point, choose the evidence and the reason. Your first submission counts.'}</p>
    <form id="mp-form">
    <h3>1 · An extra peak</h3>
    ${evidenceField('low',`Which measured peak is tallest below nominal M (${d.M})? Round m/z to the nearest integer first.`,lighter.map(p=>p.mass),draft)}
    ${reasonField('lowWhy',reasons.low,'Why might it be missing from the model?',draft)}
    <h3>2 · A shifted position</h3>
    ${evidenceField('position',`Find the measured M + 2 partner of M = ${d.M}.`,near,draft)}
    ${reasonField('positionWhy',reasons.position,'Why does the measured position differ from the whole number?',draft)}
    <button class="pri" type="submit">Check both explanations</button></form>`;
}

function results(data,d,state,attempt,retry) {
  const first=grade(d,state[d.sample.id].first);
  const {marks,points}=grade(d,attempt);
  const mark=k=>marks[k]?'✓ Correct':'Review';
  const reason=k=>reasons[k].find(([id])=>id===attempt[k+'Why'])?.[1] || 'Unavailable';
  return `<h2 tabindex="-1">${retry?'Retry':'First attempt'} · ${points} of 2</h2>
    <p class="note">${retry?`First attempt · ${first.points} of 2. Your score is unchanged.`:'Each point needs both an observation and a reason.'}</p>
    ${['low','position'].map((k,i)=>`<section class="mp-review"><h3>${i+1} · ${i?'Decimal positions':'Extra peaks'}</h3>
     <div class="mp-marks"><b>${mark(k)} peak</b> · <b>${mark(k+'Why')} reason</b></div>
     <p class="note">You chose m/z ${esc(attempt[k])}. ${esc(reason(k))}</p>
     <p>${feedback(d,k)}</p></section>`).join('')}
    ${comparison(d)}${go(data,d,state)}`;
}

export function validate(data) {
  if (data.license!=='CC BY' || data.samples.length!==8 || new Set(data.samples.map(s=>s.id)).size!==8)
    throw Error('Incomplete measured spectra');
  for (const s of data.samples) describe(s);
}

export function render(data,site,id) {
  const state=site.S.measured || {};
  const sample=data.samples.find(s=>s.id===(id||examples[0]));
  if (!sample) return '<h1>Spectrum unavailable</h1><a href="#/spec/measured">Open the first example</a>';
  const d=describe(sample), entry=state[sample.id] || {};
  const selectGroup=(name,items)=>`<optgroup label="${name}">${items.map(s=>`<option value="${s.id}" ${s===sample?'selected':''}>${esc(s.name)}${state[s.id]?.first?' · reviewed':''}</option>`).join('')}</optgroup>`;
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · <a href="#/ch/14">Topic 14</a> · Electron ionization</p>
    <div id="peak-lab" data-sample="${sample.id}">
      <header class="mp-heading"><div><h1>Model vs. measured</h1>
        <p>Compare the isotope pattern with an experimental mass spectrum.</p></div>
        <label>Sample<select id="mp-sample">
          ${selectGroup('Worked examples',data.samples.filter(s=>examples.includes(s.id)))}
          ${selectGroup('Practice',checks(data))}</select></label>
      </header>
      <div class="mp-meta"><div><span class="tag">${d.practice?'Practice':'Example '+(examples.indexOf(sample.id)+1)+' of 4'}</span>
        <b>${esc(sample.name)}</b> · ${subscript(sample.formula)} · nominal M = ${d.M}</div>
        <span id="mp-progress">${summary(data,state)}</span></div>
      <div class="mp-columns"><div>
        ${chartHTML(d)}
        <p class="mp-credit">Empa · MassBank ${data.release} · ${data.method} · ${data.energy} · ${data.license}</p>
        ${source(data,sample)}
        <details class="mp-source"><summary>How to read this diagram</summary>
          <p>Horizontal position gives mass divided by charge (m/z). A taller stick means a more intense signal. The tallest peak in each row is its base peak.</p>
          <p>Dashed sticks show the model’s whole-number positions for singly charged molecular ions. Only the main chlorine or bromine isotope combinations are included. Solid sticks are measured peaks, including possible fragments. A ring marks your selection.</p>
          <p>M uses the lighter halogen isotope. Each heavy substitution adds about two mass units. A model ratio is approximate. Other isotopes, ion statistics and measurement conditions can affect the observed heights.</p>
          <a href="#/spec/ms">Practice mass spectrometry</a></details>
      </div><section class="card mp-study" aria-label="${d.practice?'Practice questions':'Worked example'}">
        ${!d.practice?lesson(d)+go(data,d,state):entry.first?results(data,d,state,entry.first,false):form(d,entry.draft)}
      </section></div>
    </div>`;
}
export function mount(data,site) {
  const root=site.app.querySelector('#peak-lab');
  if (!root) return;
  const id=root.dataset.sample, d=describe(data.samples.find(s=>s.id===id));
  root.querySelector('#mp-sample').onchange=e=>{location.hash=path(e.target.value);};
  bindChart(root,d);
  const box=root.querySelector('.mp-study');
  const study=()=>box.querySelector('h2').focus();
  root.querySelector('#mp-to-study').onclick=study;
  function addReturn() {
    box.querySelector('h2').insertAdjacentHTML('afterend','<button class="mp-jump" id="mp-to-chart">↑ Back to spectrum</button>');
    box.querySelector('#mp-to-chart').onclick=()=>root.querySelector('[data-mode][aria-pressed="true"]').focus();
  }
  if (!d.practice) {addReturn();return;}
  function bind(retry=false) {
    addReturn();
    const again=box.querySelector('#mp-retry');
    if (again) {
      again.onclick=()=>{box.innerHTML=form(d,{},true);bind(true);study();};
      return;
    }
    const f=box.querySelector('form');
    const values=()=>Object.fromEntries(new FormData(f));
    if (!retry) f.onchange=()=>{
      const state=site.S.measured ||= {};
      if (!state[id]?.first) {state[id]={draft:values()};site.save();}
    };
    f.onsubmit=e=>{
      e.preventDefault();
      const answers=values(), result=grade(d,answers);
      if(!result || !f.isConnected) return;
      // Another tab may have submitted this same form while it was open here.
      if (!retry) site.save();
      const state=site.S.measured ||= {};
      if (!retry && !state[id]?.first) {
        state[id]={first:answers};
        site.save();
        site.Log.add({id:'spec:measured:'+id,kind:'spec',score:result.points===2,
          given:result.points+' of 2',want:'2 of 2',extra:{points:result.points}});
      } else retry=true;
      const saved=site.S.measured;
      root.querySelector('#mp-progress').textContent=summary(data,saved);
      for (const option of root.querySelectorAll('#mp-sample option'))
        if (saved[option.value]?.first && !option.textContent.endsWith(' · reviewed')) option.textContent+=' · reviewed';
      box.innerHTML=results(data,d,state,answers,retry);
      bind();
      study();
    };
  }
  bind();
}
