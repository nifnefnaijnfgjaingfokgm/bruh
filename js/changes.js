// Render fixed coordinates for all acetate drawings. Changing contributor
// swaps only electron bookkeeping. The independent rotation view uses the
// same Newman geometry as the energy lesson.
import { projection } from './butane.js';

const modes=['Resonance','Bond rotation','Chemical equilibrium'];
const reasons=['One H changes its bonding partner.','Only the electron assignment changes.','Groups move around a bond. All neighbors stay the same.'];
export const examples=[
  {mode:2,reason:0,title:'Water and ammonia',pair:['HO–H + NH₃','HO⁻ + NH₄⁺'],
    why:'The transferred H was bonded to O and is now bonded to N. The two sides are different sets of chemical species.'},
  {mode:0,reason:1,title:'Formate ion',pair:['H–C(=O<sub>a</sub>)–O<sub>b</sub>⁻','H–C(–O<sub>a</sub>⁻)=O<sub>b</sub>'],
    why:'Both O atoms stay attached to the same carbon. The drawings assign the π bond and the negative charge differently. There is one delocalized ion.'},
  {mode:1,reason:2,title:'Butane along C2–C3',angles:[180,300],
    why:'C4 moves around the C2–C3 axis. The dihedral angle changes from 180° to 300°. Every atom keeps its neighbors.'}
];
export function classify(example,mode,reason) {
  const type=mode===example.mode,why=reason===example.reason;
  return {type,why,ok:type&&why};
}
function acetate(form,arrows=false) {
  const hybrid=form==='hybrid';
  const negative=form==='A'?'upper':'lower',double=form==='A'?'lower':'upper';
  const alt=hybrid?'Acetate with two equivalent carbon–oxygen bonds. The negative charge is shared.':
    `Acetate contributor ${form}. The ${negative} oxygen is single bonded with three lone pairs and charge minus one. The ${double} oxygen is double bonded with two lone pairs.${arrows?' Both electron-pair moves are listed below.':''}`;
  const oxygen=upper=>{
    const single=!hybrid && (form==='A')===upper;
    const pair=x=>`<circle cx="${x}" cy="35" r="2.35"/><circle cx="${x}" cy="42" r="2.35"/>`;
    return `<g transform="${upper?'':'translate(0 216) scale(1 -1)'}">
      <path d="M140 94L164 51"/>
      ${!single?`<path d="M150 100L174 57" ${hybrid?'stroke-dasharray="5 6"':''}/>`:''}
      ${hybrid?'':`<g fill="currentColor">${pair(198)}<circle cx="174" cy="18" r="2.35"/><circle cx="181" cy="18" r="2.35"/>${single?pair(157):''}</g>`}
      ${single?'<path d="M205 22h13"/>':''}
      ${arrows?`<path class="book-arrow" marker-end="url(#pair-head)" d="${single?'M153 38 Q116 38 148 72':'M163 77 Q209 85 194 53'}"/>`:''}
    </g>`;
  };
  return `<svg class="acetate" viewBox="0 0 251 216" role="img" aria-label="${alt}">
    ${arrows?'<defs><marker id="pair-head" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><polygon fill="var(--acc)" points="0,0 10,5 0,10"/></marker></defs>':''}
    <text x="47" y="116">H₃C</text><path d="M78 108H116"/><text x="134" y="116">C</text>
    <text x="178" y="46">O</text><text x="178" y="186">O</text>
    ${oxygen(true)}${oxygen(false)}
    ${hybrid?'<path d="M16 12H7V204H16 M217 12H226V204H217 M231 12H245"/>':''}
  </svg>`;
}
const topics=['Acetate','Butane','Acid and water'];
function panel(i) {
  if (i===0) return `<h2>Resonance · one ion, two drawings</h2>
    <p>Keep your eye on the upper oxygen. Switch between A and B and compare each with the hybrid.</p>
    <div class="change-pair">
      <figure>${acetate('hybrid')}<figcaption>Hybrid · equal C–O bonds</figcaption></figure>
      <figure id="contributors"></figure>
    </div>
    <div class="row change-controls"><button data-form="A" aria-pressed="true">Drawing A</button>
      <button data-form="B" aria-pressed="false">Drawing B</button>
      <label><input type="checkbox" id="show-pairs" checked> Show curved arrows</label></div>
    <div id="pair-reading" aria-live="polite"></div>
    <p>The dashed lines show partial double-bond character. Acetate has a single delocalized structure. The ↔ symbol connects ways to draw that same ion. The arrows describe how to rewrite a Lewis structure.</p>
    <a href="#/mech/intro">Practice drawing electron-pair arrows</a>`;
  if (i===1) return `<h2>Rotation · same bonds, different positions</h2>
    <p>Look down C2–C3. The solid lines on the front carbon stay fixed. Track the rear methyl group C4 as you change the angle.</p>
    <div class="change-pair"><figure>${projection(60)}<figcaption>Reference · 60°</figcaption></figure>
      <figure><div id="rear"></div><figcaption id="rear-label"></figcaption></figure></div>
    <label for="turn-angle">Angle from C1 to C4 around C2–C3</label>
    <input type="range" id="turn-angle" min="0" max="360" step="5" value="180">
    <div class="row">${[0,60,180,300].map(d=>`<button data-turn="${d}">${d}°</button>`).join('')}</div>
    <p>Turning the central single bond changes the dihedral angle. There is still a bond between the same two central carbons. These are conformations of butane.</p>
    <a href="#/butane">Compare their energies</a>`;
  return `<h2>Equilibrium · a proton changes partners</h2>
    <p>Track the circled H in this reaction of acetic acid with water. Follow the forward reaction from the acid to the acetate ion.</p>
    <div class="proton-path" role="img" aria-label="Acetic acid and water reversibly form acetate and hydronium. The marked H leaves the acid oxygen and attaches to the oxygen of water.">
      <div><span>CH₃COO–<b>H</b></span> + <span>H₂O</span></div>
      <div class="both-ways" aria-hidden="true">⇌</div>
      <div><span>CH₃COO⁻</span> + <span>H₂O⁺–<b>H</b></span></div>
    </div>
    <p>The O–H bond of the acid breaks and a new O–H bond forms on water. In the reverse direction, acetate takes a proton from hydronium.</p>
    <p>The opposed arrows ⇌ represent reversible reactions. At equilibrium the two rates are equal. The concentrations can differ.</p>
    <a href="#/workshop/acid">Predict which side is favored</a>`;
}
export const render=()=>`<p class="crumbs"><a href="#/practice">Practice</a> · Structures and arrows</p>
  <h1>What changed?</h1>
  <p>Compare the atoms, their neighbors and the electrons. Then classify three new pairs.</p>
  <div class="row change-controls">${[...topics,'Test yourself'].map((t,i)=>`<button data-view="${i}" aria-pressed="${i===0}">${t}</button>`).join('')}</div>
  <section class="card change-panel" id="change-panel"></section>`;
export function mount(host,record) {
  const $=s=>host.querySelector(s), container=$('#change-panel'),answers=[];
  function quiz() {
    const fields=(name,label,opts)=>`<fieldset data-pin="${name}"><legend>${label}</legend>${opts.map((t,i)=>
      `<label><input type="radio" name="${name}" value="${i}" required><span>${t}</span></label>`).join('')}</fieldset>`;
    const n=answers.length,x=examples[n];
    if (!x) {
      container.innerHTML=`<h2 tabindex="-1">${answers.filter(a=>a.ok).length} of 3 fully supported</h2>
        ${examples.map((e,i)=>`<h3>${e.title} · ${answers[i].ok?'Correct':'Review'}</h3><p><b>${modes[e.mode]}</b> · ${e.why}</p>`).join('')}
        <button id="change-reset">Try these pairs again</button>`;
      $('#change-reset').onclick=()=>{answers.length=0;quiz();};
      return;
    }
    container.innerHTML=`<h2 tabindex="-1">${n+1} of 3 · ${x.title}</h2>
      ${x.pair?`<div class="change-pair formula-pair">${x.pair.map(s=>`<figure>${s}</figure>`).join('')}</div>`:
      `<div class="change-pair">${x.angles.map(d=>`<figure>${projection(d)}<figcaption>${d}°</figcaption></figure>`).join('')}</div>`}
      ${n===1?'<p class="note">Subscripts a and b identify the same two oxygen atoms across the drawings.</p>':''}
      <form id="change-form">${fields('kind','Which relationship do the drawings illustrate?',modes)}
        ${fields('reason','What changed between the drawings?',reasons)}<button class="pri">Check both choices</button></form>
      <div id="change-note" role="status" tabindex="-1"></div>`;
    $('#change-form').onsubmit=e=>{
      e.preventDefault();
      if (answers.length!==n) return;
      const data=new FormData(e.target),r=classify(x,+data.get('kind'),+data.get('reason'));
      answers.push(r);
      record({id:'changes:'+n,kind:'concept',score:r.ok,extra:{result:r.ok?'right':'miss'}});
      for (const el of e.target.elements) el.disabled=true;
      $('#change-note').innerHTML=`<p><b>${r.type?'Relationship correct':'Review the relationship'} · ${r.why?'Reason correct':'Review the reason'}</b></p>
        <p>${modes[x.mode]} · ${x.why}</p><button id="change-next">${n===2?'See results':'Next pair'}</button>`;
      $('#change-next').onclick=()=>{quiz();container.querySelector('h2').focus();};
      $('#change-note').focus();
    };
  }
  function open(i) {
    for (const b of host.querySelectorAll('[data-view]')) b.setAttribute('aria-pressed',+b.dataset.view===i);
    if (i===3) {quiz();return;}
    container.innerHTML=panel(i);
    if (i===0) {
      let form='A';
      const redraw=()=>{
        const arrows=$('#show-pairs').checked,from=form==='A'?'upper':'lower',to=form==='A'?'lower':'upper';
        for (const b of host.querySelectorAll('[data-form]')) b.setAttribute('aria-pressed',b.dataset.form===form);
        $('#contributors').innerHTML=acetate(form,arrows)+`<figcaption>Drawing ${form} · ${from} O carries −1</figcaption>`;
        $('#pair-reading').innerHTML=arrows?`<p>To draw ${form==='A'?'B from A':'A from B'}, make both changes together.</p>
          <ol><li>Use a lone pair on the ${from} oxygen to form a C=O π bond.</li>
          <li>Place the other π pair on the ${to} oxygen as a lone pair.</li></ol>`:'<p>The atoms occupy the same positions in A and B.</p>';
      };
      for (const b of host.querySelectorAll('[data-form]')) b.onclick=()=>{form=b.dataset.form;redraw();};
      $('#show-pairs').onchange=redraw;redraw();
    }
    if (i===1) {
      const slider=$('#turn-angle');
      slider.oninput=()=>{
        const angle=Number(slider.value);
        $('#rear').innerHTML=projection(angle);$('#rear-label').textContent='Rear carbon · '+angle+'°';
        slider.setAttribute('aria-valuetext',angle+' degrees');
      };
      for (const b of host.querySelectorAll('[data-turn]')) b.onclick=()=>{slider.value=b.dataset.turn;slider.oninput();};
      slider.oninput();
    }
  }
  for (const b of host.querySelectorAll('[data-view]')) b.onclick=()=>open(+b.dataset.view);
  open(0);
}
