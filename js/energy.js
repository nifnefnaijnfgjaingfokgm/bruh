import { diagramKey } from './diagram-key.js';
// Values are illustrative relative free energies. The horizontal coordinate
// follows the reaction path. Horizontal distances do not represent time.
import { esc } from './md.js';
import { defineTerms } from './terms.js';
import { createMech } from './mech.js';

export function points(pr) {
  return pr.paths.flatMap((path, pi)=>path.flatMap(([kind,e,label],j)=>{
    if (pi && j < pr.shared) return [];
    const id = (pi ? 'b' : 'a') + j;
    return [{id,kind,e,label,j,pi,from:path[j-1]?.[1],rise:kind==='TS' ? e-path[j-1][1] : null}];
  }));
}
export const stepNotes = {
  sn2: [
    'Hydroxide approaches carbon from the side opposite Br.',
    'The O–C bond is forming as C–Br breaks. The substitution happens in one step. There is no intermediate.',
    'Methanol and bromide remain. The total charge is −1.'
  ],
  sn1: [
    'The C–Br bond is polarized. Water is present as solvent.',
    'The C–Br bond is breaking and electron density shifts toward Br.',
    'The tert-butyl carbocation is a local minimum. Water can now donate a lone pair to carbon. Br⁻ is a spectator.',
    'A water oxygen is forming a bond to the electron-poor carbon.',
    'Protonated tert-butanol has three bonds to oxygen and an oxygen formal charge of +1. Br⁻ is still present.',
    'A second water molecule takes a proton as the old O–H bond breaks.',
    'The organic product is tert-butanol. Hydronium and bromide account for the remaining charges.'
  ],
  hbr: [
    'Propene has a π bond that can donate a pair to H.',
    'A C–H bond is forming while H–Br is breaking.',
    'The positive charge is on the middle carbon. Bromide supplies the next electron pair.',
    'The C–Br bond is forming at the carbocation center.',
    'The product is 2-bromopropane.'
  ]
};

export function questions(pr) {
  const pts = points(pr), main = pts.filter(p=>!p.pi);
  const peaks = main.filter(p=>p.kind==='TS');
  const tasks = pts.filter(p=>p.kind==='TS').map(p=>({
    text:`How high is the local forward barrier at ${p.id.toUpperCase()}? Start at the preceding minimum.`,
    number:p.rise, mark:p.id,
    why:`${p.e} − (${p.from}) = ${p.rise} kJ/mol. Use the level at the start of this step as your reference.`
  }));
  for (const q of pr.qs) {
    const [kind,arg] = q.split(':');
    if (kind==='peak') {
      const top=peaks.reduce((a,b)=>a.e>b.e?a:b);
      tasks.push({text:'Which peak has the highest level relative to the initial reactants?',ids:[top.id],
        why:`${top.id.toUpperCase()} is at ${top.e} kJ/mol. Its local barrier is ${top.rise} kJ/mol. The dominant influence on the overall rate depends on the kinetic model and concentrations.`});
    } else if (kind==='rate') {
      tasks.push({text:'Can the highest peak alone tell you which step controls the overall rate?',choices:['Yes','No'],answer:'No',
        why:'Step 1 rises by 50 kJ/mol. Step 2 rises by only 25 kJ/mol despite reaching 65. For two irreversible first-order steps with equal prefactors, the larger local barrier gives the smaller rate constant. Reversibility and intermediate populations can change which step matters most.'});
    } else if (kind==='int') {
      const ids=main.filter(p=>p.kind==='I').map(p=>p.id);
      tasks.push({text:'Select all intermediate valleys, then check your choices.',ids,multiple:true,
        why:`${ids.join(', ').toUpperCase()} · An intermediate is a local minimum between two transition states.`});
    } else if (kind==='steps') {
      tasks.push({text:'How many elementary steps does path A show?',choices:['1','2','3','4'],answer:String(peaks.length),
        why:`Path A has ${peaks.length} ${peaks.length===1?'peak':'peaks'}. Each corresponds to one step.`});
    } else if (kind==='sign') {
      const delta=main.at(-1).e-main[0].e;
      tasks.push({text:'What is the sign of the overall change in Gibbs energy?',choices:['Negative','Positive'],answer:delta<0?'Negative':'Positive',
        why:`ΔG = ${delta} kJ/mol. The products are ${delta<0?'lower (exergonic)':'higher (endergonic)'}. To determine heat release, you would need enthalpy information.`});
    } else if (kind==='hammond') {
      const p=peaks[Number(arg)-1], late=main[p.j+1].e>p.from;
      tasks.push({text:`Using the Hammond approximation, which side of step ${arg} is ${p.id.toUpperCase()} more likely to resemble?`,
        choices:['Starting side','Product side'],answer:late?'Product side':'Starting side',mark:p.id,
        why:`The step goes ${late?'uphill':'downhill'}. The ${late?'product':'starting'} side of this step is closer in energy to the transition state. This is a qualitative prediction.`});
    } else if (kind==='kin' || kind==='thermo') {
      // Each supplied branch has one elementary step after the shared minimum.
      const kin=kind==='kin', options=pts.filter(p=>p.kind==='P');
      const metric=p=>kin ? pr.paths[p.pi][p.j-1][1]-pr.paths[p.pi][pr.shared-1][1] : p.e;
      const best=options.reduce((a,b)=>metric(a)<metric(b)?a:b);
      tasks.push({text:kin?'From the branch point, which product forms faster if the prefactors are equal?':'Which product is favored at equilibrium under the illustrated conditions?',ids:[best.id],
        why:best.label+' has the '+(kin?'lower barrier from the common starting point.':'lower final Gibbs energy.')});
    }
  }
  return tasks;
}

function chart(pr,pts,current,selected) {
  const min=Math.min(...pts.map(p=>p.e)), max=Math.max(...pts.map(p=>p.e));
  // Keep even nearly coincident competing peaks separately selectable.
  const x=(j,pi)=>64+j*505/(pr.paths[0].length-1)
    +(pr.paths.length===2 && j>=pr.shared ? (pi?13:-13) : 0);
  const y=e=>212-156*(e-min)/(max-min || 1);
  const path = (ps,start,pi)=>{
    let d=`M${x(start,pi)},${y(ps[start][1])}`;
    for (let j=start+1;j<ps.length;j++) {
      const mid=(x(j-1,pi)+x(j,pi))/2, end=y(ps[j][1]);
      d+=` C${mid},${y(ps[j-1][1])} ${mid},${end} ${x(j,pi)},${end}`;
    }
    return d;
  };
  return `<svg viewBox="0 0 630 280" class="ensvg" role="img" aria-label="Relative Gibbs energy versus reaction coordinate. Point values and controls follow the plot.">
    <path class="enaxis" d="M24 30V247H607"/><text x="24" y="18" class="molab">G · kJ/mol</text>
    <text x="600" y="269" text-anchor="end" class="molab">Reaction coordinate →</text>
    ${pr.paths.map((ps,i)=>`<path class="encurve${i?' b':''}" d="${path(ps,i?pr.shared-1:0,i)}"/>`).join('')}
    ${pts.map(p=>{
      const high=p.kind==='TS', other=pts.find(r=>r.j===p.j && r.pi!==p.pi);
      const top=other ? p.e>other.e : high;
      const dx=other ? (p.pi?-7:0) : 0;
      return `<g class="enpt${selected.includes(p.id)?' pick':''}" data-chart-point="${p.id}" transform="translate(${x(p.j,p.pi)} ${y(p.e)})">
        ${current===p.id?'<circle r="14" class="enring"/>':''}${selected.includes(p.id)?'<rect x="-7" y="-7" width="14" height="14"/>':'<circle r="7"/>'}
        <text class="molab" x="${dx}" y="${top?-20:23}" text-anchor="middle">${p.id.toUpperCase()} · ${p.e}</text></g>`;
    }).join('')}</svg>`;
}
const kindName = {R:'Reactants',TS:'Transition state',I:'Intermediate',P:'Products'};
export function lesson(host,profiles,mechs,start,record,flag) {
  let profile,pts,tasks,index,selection,checked,errors,inspect;
  const $ = sel=>host.querySelector(sel);
  function choose(id) {
    profile=profiles.find(p=>p.id===id) || profiles[0];
    pts=points(profile); tasks=questions(profile);
    index=0;selection=[];checked=null;errors=0;inspect=null;
    paint();
  }
  function paint(focus) {
    const draft = host.querySelector('#rise')?.value;
    const task=tasks[index], finished=checked!==null, last=index===tasks.length-1;
    const controls=task.number!=null ? '<form id="barrier"><label>Local rise <input type="number" step="any" required id="rise" aria-label="Local rise in kilojoules per mole"> kJ/mol</label> <button class="pri">Check</button></form>' :
      task.multiple ? '<button class="pri" id="check-points">Check selections</button>' :
      (task.choices || []).map(x=>`<button data-answer="${x}">${x}</button>`).join('');
    const selected=finished && task.ids ? task.ids : selection;
    const point=pts.find(p=>p.id===inspect);
    const detail=point && stepNotes[profile.id]?.[point.j];
    host.innerHTML=`<div class="row settings"><label>Diagram <select id="diagram-select">${profiles.map(p=>`<option value="${p.id}"${p===profile?' selected':''}>${esc(p.title)}</option>`).join('')}</select></label></div>
      <p class="note">Illustrative Gibbs energies in kJ/mol, relative to the reactants. Horizontal position follows bond changes. It does not measure time.</p>
      <div class="energy-grid"><section class="card energy-plot"><h2>${esc(profile.title)}</h2>
      ${chart(profile,pts,inspect || task.mark,selected)}
      <div class="row level-points">${pts.map(p=>`<button data-level="${p.id}" aria-pressed="${selected.includes(p.id)||inspect===p.id}">${p.id.toUpperCase()} · ${p.e}${selected.includes(p.id)?' ✓':''}</button>`).join('')}</div>
      <p class="note">${profile.paths.length>1?'Path A is solid. Path B is dashed. ':''}${task.ids && !finished?'Choose your answer on the plot or with the point buttons.':'Select any point to inspect it.'}</p>
      ${diagramKey('energy',{paths:profile.paths.length>1,open:host.querySelector('.diagram-key')?.open})}</section>
      <section class="card energy-quiz">
      ${point ? `<div class="level-info" role="status"><b>${point.id.toUpperCase()} · ${kindName[point.kind]}</b> ${esc(point.label)}
      ${detail ? `<p>${esc(detail)}</p><div id="step-structure"></div><a href="#/mech/${profile.id}/watch">Watch this mechanism</a>` : ''}</div>` : ''}
      <span class="tag">Question ${index+1} of ${tasks.length}</span><h2 tabindex="-1" id="energy-q">${task.text}</h2>
      ${finished?`<p role="status"><b class="${checked?'ok':'no'}">${checked?'Correct':'Review this step'}</b> ${esc(task.why)}</p>
      ${last?`<p>${errors?'Completed with corrections.':'All correct on the first try.'}</p>`:''}
      <button class="pri" id="next-energy">${last?'Next diagram':'Next question'}</button>`:`<div class="row">${controls}</div>`}
      <details><summary>How to read the plot</summary><p>Start at a valley and move to the next peak. Subtract the valley level from the peak level to find the local forward barrier. For the reverse step use the minimum on the other side.</p>
      <p>Rate control depends on the reaction network, including reversible steps and reactant concentrations. A peak’s height by itself does not settle that question.</p>
      <div class="term-list" data-term-list="transition state,intermediate"><small>Look up</small></div></details>
      <p>${flag('Energy '+profile.id)}</p></section></div>`;
    defineTerms($('.energy-quiz details'));
    if (point && detail && point.kind!=='TS') {
      const step=mechs?.find(m=>m.id===profile.id)?.steps[point.j/2];
      if (step) createMech($('#step-structure'),step,{interactive:false,shown:0,label:detail});
    }
    $('#diagram-select').onchange=e=>{choose(e.target.value);$('#diagram-select').focus();};
    function submit(correct) {
      checked=correct;
      if (!correct) errors++;
      if (last) record({id:'en:'+profile.id,kind:'energy',score:errors===0});
      inspect=null;
      paint('#next-energy');
    }
    function pick(id) {
      if (!task.ids || finished) inspect=inspect===id?null:id;
      else if (task.multiple) selection=selection.includes(id)?selection.filter(x=>x!==id):[...selection,id];
      else return submit(task.ids.includes(id));
      paint(`[data-level="${id}"]`);
    }
    for(const b of host.querySelectorAll('[data-level]')) b.onclick=()=>pick(b.dataset.level);
    for(const g of host.querySelectorAll('[data-chart-point]')) g.onclick=()=>pick(g.dataset.chartPoint);
    for(const b of host.querySelectorAll('[data-answer]')) b.onclick=()=>submit(b.dataset.answer===task.answer);
    if ($('#barrier')) $('#barrier').onsubmit=e=>{e.preventDefault();submit($('#rise').valueAsNumber===task.number);};
    if ($('#check-points')) $('#check-points').onclick=()=>submit(selection.length===task.ids.length && selection.every(id=>task.ids.includes(id)));
    if ($('#next-energy')) $('#next-energy').onclick=()=>{
      if (last) {choose(profiles[(profiles.indexOf(profile)+1)%profiles.length].id);$('#diagram-select').focus();return;}
      index++;checked=null;selection=[];inspect=null;paint('#energy-q');
    };
    if (focus?.startsWith('[data-level') && draft && $('#rise')) $('#rise').value=draft;
    if (focus) $(focus)?.focus();
  }
  choose(start);
}
