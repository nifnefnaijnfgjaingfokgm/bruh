import { esc } from './md.js';
import { skills,route,statusText,recordFirst } from './skill-model.js';
import { centers,configuration,centerFigure,centerReason,fischer,chargeCases,countCharge,lewisFigure,chargeReason } from './skill-figures.js';

const stages={worked:'Worked example',compare:'Change one thing',near:'On your own',far:'Seven-day check'};

// In each acid comparison the given values use a common approximate scale.
const transfers={
  worked:['CH₃CO₂H','NH₃','CH₃CO₂⁻','NH₄⁺',4.8,9.3],
  compare:['CH₃CH₂OH','NH₃','CH₃CH₂O⁻','NH₄⁺',16,9.3],
  near:['HCO₂H','CH₃NH₂','HCO₂⁻','CH₃NH₃⁺',3.8,10.6],
  far:['C₆H₅OH','CH₃CO₂⁻','C₆H₅O⁻','CH₃CO₂H',10,4.8]
};
const carbonyls={
  worked:['CH₃CHO','CH₃COCH₃','Left','The aldehyde has H where the ketone has a second methyl group. The H takes up less room and the carbonyl receives less electron density from alkyl groups.'],
  compare:['CH₃CHO','HCHO','Right','The right aldehyde has H where the left one has a methyl group. Methanal has two hydrogens, so both approaches to the carbonyl are relatively open.'],
  near:['CH₃CH₂COCH₃','CH₃CH₂CHO','Right','The ethyl group is shared. The aldehyde has H in place of the methyl group and usually offers an easier approach.'],
  far:['CH₃COCH₃','(CH₃)₃CCOCH₃','Left','Both are ketones. Hold the methyl on the right fixed. Replacing the other methyl with tert-butyl crowds the incoming nucleophile.']
};
const choice=(key,label,options,answer,reason,starter)=>({key,label,options,answer:String(answer),reason,starter});
const options=n=>Array.from({length:n},(_,i)=>String(i));
const signed=x=>x>0?'+'+x:String(x).replace('-','−');
export function exercise(id,stage) {
  if (id==='charge') {
    const c=chargeCases[stage],a=countCharge(c),r=chargeReason(c);
    return {title:c.name,visual:lewisFigure(c),cue:`Assign the formal charge on ${c.symbol}. The symbol’s charge is hidden. Neutral ${c.symbol} has ${c.valence} valence electrons.${stage==='compare'?' Replace one N–H bond in ammonium with a lone pair.':''}`,
      fields:[choice('pairs','Lone pairs on '+c.symbol,options(5),a.pairs,r[0],stage==='compare'),
        choice('lines','Bond lines at '+c.symbol,options(5),a.lines,r[1]),choice('charge','Formal charge',['−2','−1','0','+1','+2'],signed(a.charge),r[2])]};
  }
  if (id==='stereo') {
    const c=centers[stage],a=configuration(c),r=centerReason(c);
    return {title:c.name,visual:centerFigure(c),cue:'A solid wedge comes toward you. A hashed wedge points away. The letters stay with the groups as you turn the drawing.',
      fields:[choice('order','Rank the groups, highest first',[],a.order,r[0],stage==='compare'),
        choice('view','Where is priority 4?',['Toward','Away'],a.view,r[1]),
        choice('turn','Trace 1 → 2 → 3',['Clockwise','Counterclockwise'],a.turn,r[2].split('.')[0]+'.'),
        choice('hand','Configuration',['R','S'],a.hand,r[2].split('. ').slice(1).join('. '))]};
  }
  if (id==='acid') {
    const [ah,b,a,bh,p,q]=transfers[stage],side=p<q?'Products':'Reactants';
    return {title:'Which way does the equilibrium lean?',
      visual:`<div class="acid-reaction"><span>${ah} + ${b}</span> ⇌ <span>${a} + ${bh}</span></div>
        <p class="molecule-facts">${ah} &nbsp; pKₐ ≈ ${p}<br>${bh} &nbsp; pKₐ ≈ ${q}</p>`,
      cue:stage==='compare'?'Keep ammonia and change the acid from acetic acid to ethanol. Use the pKₐ values shown.':'Use the approximate pKₐ values for these two acid–base pairs on the same scale.',
      fields:[choice('donor','Proton donor on the left',[ah,b],ah,ah+' loses H⁺ to form '+a+'.'),
        choice('weaker','Weaker acid',[ah,bh],p>q?ah:bh,'The acid with the higher pKₐ is weaker. Here it is '+(p>q?ah:bh)+'.'),
        choice('side','Favored side',['Reactants','Products'],side,`Equilibrium favors the side with the weaker acid. log₁₀ K ≈ ${q} − ${p} = ${Number((q-p).toFixed(1))}. ${side} are favored.`)]};
  }
  const [l,r,winner,why]=carbonyls[stage];
  const ketones=stage==='far';
  return {title:'Where is addition easier?',
    visual:`<div class="carbonyl-pair"><div><small>Left</small><b>${l}</b></div><div><small>Right</small><b>${r}</b></div></div>`,
    cue:'Compare initial nucleophilic attack at the carbonyl under the same conditions. Use the usual steric and electronic trends for these simple compounds.',
    fields:[choice('site','Which site accepts the electron pair?',['Carbonyl carbon','Oxygen','Alkyl carbon'],'Carbonyl carbon','Oxygen polarizes the C=O bond. The carbon is electron-poor.',stage==='compare'),
      choice('groups','How many of these carbonyls are ketones?',options(3),ketones?2:stage==='compare'?0:1,'An aldehyde has at least one H bonded directly to the carbonyl carbon. A ketone has two carbon groups there.'),
      choice('side','Which reacts more readily?',['Left','Right'],winner,why)]};
}
export function evaluate(fields,answers) {
  const errors=fields.filter(f=>f.answer!==answers[f.key]);
  return {ok:errors.length===0,errors:errors.map(f=>f.key),feedback:errors.map(f=>f.label+' · '+f.reason)};
}
export function overview(S,day) {
  return `<h1>Guided lessons</h1>
    <p>Watch one example, compare a small change and try a fresh problem. Come back seven days later for a different structure.</p>
    <div class="grid">${skills.map(s=>`<a class="tile" href="${route(s)}"><span class="tag">Topic ${s.ch}</span><b>${s.title}</b><span>${s.goal}</span><small>${statusText(S.workshop?.[s.ch],day)}</small></a>`).join('')}</div>
    <div class="row"><a class="btn" href="#/workshop/sheet">Print a four-question sheet</a><a class="btn" href="#/path/7">Substitution and elimination</a></div>`;
}
const description=(f,c)=>f.key==='order'?[...f.answer].join(' › '):f.answer;
function fieldHTML(f,i,c) {
  if (f.starter) return `<p class="given"><b>Given · ${f.label}</b><br>${description(f,c)}</p>`;
  const select=(name,label,items)=>`<select required name="${name}" aria-label="${label}"><option value="">Choose</option>${items.map(([key,text])=>`<option value="${key}">${text}</option>`).join('')}</select>`;
  return `<div class="skill-field" data-field="${f.key}"><span>${i+1}. ${f.label}</span>${f.key==='order'?
    `<div class="priority-inputs">${[...'ABCD'].map((_,k)=>`<label>${k+1}${select('rank'+k,'Priority '+(k+1),c.groups.map((group,j)=>['ABCD'[j],'ABCD'[j]+' · '+group]))}</label>`).join('')}</div>`:
    select(f.key,f.label,f.options.map(o=>[o,o]))}</div>`;
}
export function mount(host,skill,{S,save,day,record,flag}) {
  const {id,ch,title}=skill;
  const st=(S.workshop ||= {})[ch] ||= {};
  if (!st.seen) {st.seen=day();save();}
  const $=sel=>host.querySelector(sel);
  let stage=st.due && st.due<=day() ? 'far' : st.stage || 'worked';
  let turns=0, retry=false;
  const canReturn=()=>!!st.far || (st.due && st.due<=day());
  if (!Object.hasOwn(stages,stage) || (stage==='far' && !canReturn())) stage='worked';
  function go(next) {
    stage=next;turns=0;retry=false;st.stage=next;save();paint();
    $('#case-title').focus();
  }
  function paint() {
    const c=centers[stage],task=exercise(id,stage);
    const isWorked=stage==='worked',show=isWorked || (st[stage] && !retry);
    const results=task.fields.map(f=>`<li><b>${f.label} · ${description(f,c)}</b><br>${f.reason}</li>`).join('');
    const next=isWorked?'compare':stage==='compare'?'near':stage==='near' && canReturn()?'far':null;
    const recordText=st[stage]?.ok?'Correct on the first attempt':'First attempt needs work';
    const done=`<div class="row">${next?`<button class="pri" id="skill-next">${next==='compare'?'Compare one change':next==='near'?'Try on your own':'Open delayed example'}</button>`:'<a class="btn pri" href="#/stats">See your progress</a>'}
      ${!isWorked?'<button id="skill-retry">Try this again</button>':''}</div>`;
    host.innerHTML=`<p class="crumbs"><a href="#/workshop">Guided lessons</a> · <a href="#/ch/${ch}">Topic ${ch}</a></p>
      <h1>${title}</h1>
      <nav class="skill-stages" aria-label="Lesson steps">${Object.entries(stages).map(([k,label],i)=>{
        const disabled=k==='far'?!canReturn():k==='near'&&!st.compare;
        return `<button data-stage="${k}" ${stage===k?'aria-current="step"':''} ${disabled?'disabled':''}>${i+1} · ${label}</button>`;
      }).join('')}</nav>
      <div class="skill-grid"><section class="card skill-model"><h2 id="case-title" tabindex="-1">${task.title}</h2>
      <div id="case-visual">${task.visual}</div>
      ${id==='stereo'?`<div class="row"><button id="turn-model">Rotate 90°</button><button id="orient">Reset view</button><button id="trace-model" hidden aria-pressed="false">Show 1 → 2 → 3</button><span id="angle" role="status">0°</span></div>`:''}
      <p>${task.cue}</p>${id==='stereo'?'<p class="note">A turn in the plane moves the entire drawing together. It preserves the configuration.</p>':''}
      ${flag('Guided '+id+' '+stage)}</section>
      <section class="card skill-task"><span class="tag">${stages[stage]}${retry?' · Practice retry':''}</span>
        ${show?`<h2>${isWorked?'Follow the reasoning':recordText}</h2>
          <ol class="skill-reasons">${results}</ol>${!isWorked && st[stage].errors?.length?`<p>Review · ${task.fields.filter(f=>st[stage].errors.includes(f.key)).map(f=>f.label).join(' · ')}</p>`:''}
          ${done}`:`<form id="skill-form">${task.fields.map((f,i)=>fieldHTML(f,i,c)).join('')}
          <button class="pri" type="submit">Check reasoning</button></form><div id="skill-result" tabindex="-1" role="status"></div>`}
        <p class="note" id="skill-date">${st.far?'Delayed check completed on '+esc(st.far.day)+'.':st.due?'New problem available on '+esc(st.due)+'.':'The independent question schedules a new example seven days later.'}</p>
      </section></div>
      ${id==='stereo'?mesoHTML():''}
      <p><a href="#/workshop/sheet">Practice on paper</a></p>`;
    const bindNext=()=>{
      if ($('#skill-next')) $('#skill-next').onclick=()=>go(next);
      if ($('#skill-retry')) $('#skill-retry').onclick=()=>{retry=true;paint();$('#case-title').focus();};
    };
    bindNext();
    host.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>go(b.dataset.stage));
    let revealTrace=()=>{};
    if (id==='stereo') {
      const traceButton=$('#trace-model');
      let tracing=false;
      revealTrace=()=>{traceButton.hidden=false;};
      if (show) revealTrace();
      traceButton.onclick=()=>{
        tracing=!tracing;
        traceButton.textContent=tracing?'Hide trace':'Show 1 → 2 → 3';
        traceButton.setAttribute('aria-pressed',String(tracing));
        turn(turns);
      };
      function turn(value) {
        turns=value%4;
        $('#case-visual').innerHTML=centerFigure(c,turns,tracing);
        $('#angle').textContent=turns*90+'°';
      }
      $('#turn-model').onclick=()=>turn(turns+1);
      $('#orient').onclick=()=>turn(0);
      bindMeso(host);
    }
    if (show) return;
    const form=$('#skill-form');
    const collect=()=>Object.fromEntries(new FormData(form));
    if (!retry && st.draft?.stage===stage) for(const [key,value] of Object.entries(st.draft.values)) {
      const input=form.elements.namedItem(key);
      if (input?.tagName==='SELECT') input.value=value;
    }
    form.onchange=()=>{
      if (!retry) {st.draft={stage,values:collect()};save();}
      $('#skill-result').textContent='';
    };
    form.onsubmit=e=>{
      e.preventDefault();
      const a=collect();
      for(const f of task.fields) if (f.starter) a[f.key]=f.answer;
      if (id==='stereo' && !a.order) {
        a.order=options(4).map(k=>a['rank'+k]).join('');
        if (new Set(a.order).size!==4) {
          $('#skill-result').textContent='Use each letter once. Check for a repeated group before submitting.';return;
        }
      }
      const result=evaluate(task.fields,a);
      if (!retry && recordFirst(st,stage,result.ok,day())) {
        st[stage].errors=result.errors;
        delete st.draft;
        save();
        record({id:'skill:'+id+':'+stage,kind:'guided',score:result.ok,extra:{result:result.ok?'right':'miss',variant:stage}});
      }
      for (const input of form.querySelectorAll('button,select')) input.disabled=true;
      for (const key of result.errors) $(`[data-field="${key}"]`)?.classList.add('needs-work');
      const fb=$('#skill-result');
      const title=result.ok?'Correct reasoning':id==='stereo' && !result.errors.includes('hand')?'Right letter, check the reasoning':'Review your reasoning';
      fb.innerHTML=`<h3>${title}</h3><ul>${(result.ok?task.fields.map(f=>f.reason):result.feedback).map(x=>`<li>${x}</li>`).join('')}</ul>
        ${retry?'<p>The original score stays on your record.</p>':''}${done}`;
      if (stage==='near' && st.due) $('#skill-date').textContent='New problem available on '+st.due+'.';
      if (stage==='far') $('#skill-date').textContent='Delayed check complete. See both first attempts in Progress.';
      revealTrace();
      form.onchange=null;bindNext();fb.focus();
    };
  }
  paint();
}
function mesoHTML() {
  return `<details class="card meso"><summary>Can two stereocenters still give an achiral molecule?</summary>
    <p>Compare these Fischer projections of tartaric acid. Horizontal bonds point toward you. Vertical bonds point away. Both ends are CO₂H.</p>
    <div class="fischer-pair"><figure>${fischer(true)}<figcaption>A · Same side</figcaption></figure>
      <figure>${fischer(false)}<figcaption>B · Opposite sides</figcaption></figure></div>
    <p>Which single molecule is meso?</p><div class="row"><button data-meso="A">Molecule A</button><button data-meso="B">Molecule B</button></div>
    <div id="meso-response" role="status"></div></details>`;
}
function bindMeso(host) {
  for(const b of host.querySelectorAll('[data-meso]')) b.onclick=()=>{
    host.querySelector('#meso-response').innerHTML=`<p>${b.dataset.meso==='A'?'Correct.':'Look at the horizontal symmetry line in A.'} In A, the OH groups are on the same side of the Fischer projection. The two centers have opposite configurations and the molecule is achiral. In B the centers have the same configuration and its mirror image is distinct.</p>
    <p>Here is A beside its mirror image. Turn either drawing 180° in its plane to superimpose the two. A 90° turn of a Fischer projection changes its interpretation.</p>
    <div class="fischer-pair">${fischer(true)}${fischer(true,true)}</div>`;
  };
}
