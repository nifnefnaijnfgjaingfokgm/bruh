import { diagramKey } from './diagram-key.js';
import { createMech } from './mech.js';
import { explainCheck } from './why.js';

// A compact formal acid-base step. Use the same source and target identifiers,
// grading and drawing controls as the independent mechanism cards.
export function transfer(coached = false) {
  const base = coached ? {id:'N',t:'H₃N',lp:1} : {id:'O',t:'HO',lp:3,c:'-',ca:-100};
  return {
    w:420,h:188,
    atoms:[{...base,x:90,y:97,lpa:coached?[-25]:[-50,35,95]},
      {id:'H',t:'H',x:213,y:97},{id:'Cl',t:'Cl',lp:3,x:310,y:97}],
    bonds:[['H','Cl']],arrows:[['lp:'+base.id,'H'],['b:H-Cl','Cl']],
  };
}
const link=(mode,text)=>`<a class="btn" href="#/mech/intro${mode?'/'+mode:''}">${text}</a>`;
const exit = '<a class="btn pri" href="#/mech/sn2">Draw the SN2 arrows on your own</a>';
const cases = [
  ['CH₃CH(Br)CH₃', 'NaI in acetone, room temperature', 'SN2 favored',
    'Iodide is a good nucleophile and weak base. Acetone is polar aprotic. Even at this secondary center, substitution can compete well.'],
  ['CH₃CH(Br)CH₃', 'Potassium tert-butoxide in tert-butanol, heat', 'E2 favored',
    'The substrate stayed the same. The bulky strong base favors removing a β hydrogen over attacking carbon. Rotation can place a C–H bond anti to C–Br. Heat also favors elimination here.'],
  ['(CH₃)₃C–CH₂Br', 'Potassium tert-butoxide in tert-butanol, heat', 'E2 blocked',
    'Only the substrate changed. The only β carbon is the central C, bonded to four carbons. It has no hydrogen to remove. Neopentyl crowding also slows SN2. A blocked E2 does not guarantee substitution.']
];
export function intro(mode) {
  const compare=mode==='compare', tryIt=mode==='try';
  const title=compare?'When can a base eliminate?':tryIt?'Finish a proton transfer':'Where do the electrons go?';
  return `<p class="crumbs"><a href="#/mech">Arrow pushing</a> · First steps</p>
    <h1>${title}</h1><nav class="row" aria-label="Arrow lesson">${link('','Show me one')}${link('try','Let me try')}${link('compare','Compare conditions')}</nav>
    ${compare ? '<div id="compare-case" class="card"></div>' : `<div class="electron-lesson">
      <section class="card mechcard">
        <h2>${tryIt?'NH₃ + HCl':'HO⁻ + HCl'}</h2><div id="transfer"></div>
        ${tryIt ? `<div class="row"><button id="check-transfer" class="pri">Check arrows</button><button id="restart-transfer">Start over</button></div>` :
        `<div class="row"><button id="before-transfer">Before</button><button id="both-transfer" class="pri">Show both arrows</button><button id="after-transfer">Products</button></div>`}
        <p id="transfer-response" role="status"></p>
        ${tryIt ? diagramKey('mech') : ''}
      </section>
      <section class="card">
      ${tryIt ? `<span class="tag">Guided practice</span><h2>One arrow is in place</h2>
        <p>Nitrogen donates its lone pair to H. Where do the two electrons in the old H–Cl bond go?</p>
        <p>Tap the source, then the destination. You can also choose both by name below the drawing. Remove a mistaken arrow from the list and try again.</p>
        <div id="charge-question" hidden><h3 tabindex="-1">Which charges balance?</h3>
          <p>The reactants have zero total charge. Choose the products.</p>
          <div class="row"><button data-charge="0">NH₄ + Cl⁻</button><button data-charge="1">NH₄⁺ + Cl⁻</button></div>
          <p role="status" id="charge-note"></p></div>` :
        `<span class="tag">Worked example</span><h2>Follow each pair</h2>
        <p>A curved arrow starts where an electron pair is and ends where that pair will be used.</p>
        <ol><li><b>Make O–H.</b> Start at an oxygen lone pair and point to the hydrogen of HCl.</li>
          <li><b>Break H–Cl.</b> Start in the bond and end on chlorine. It keeps both electrons.</li></ol>
        <p>Both arrows describe the same proton transfer. Oxygen becomes neutral, chlorine becomes negative and the total stays −1.</p>
        <details><summary>Why can’t the first arrow start on H?</summary><p>This H has no lone pair. Its two shared electrons are in the H–Cl bond. Hydrogen can accept the new pair as that bond breaks.</p></details>
        <p>${link('try','Finish a different example')}</p>`}
      <div id="transfer-next" ${tryIt?'hidden':''}>${exit}</div>
      </section></div>`}`;
}
function compareCases() {
  const box=document.querySelector('#compare-case');
  function show(i) {
    const [formula,conditions,answer,why]=cases[i];
    box.innerHTML=`<span class="tag">Case ${i+1} of 3</span><h2 tabindex="-1">${formula}</h2>
      <p>${conditions}</p><p>Which prediction fits these conditions?</p>
      <div class="row">${['E2 favored','E2 blocked','SN2 favored'].map(x=>`<button data-case="${x}">${x}</button>`).join('')}</div>
      <p role="status"></p><div id="case-next" hidden>${i<2?'<button class="pri">Change '+(i?'the substrate':'the conditions')+'</button>':
      `<p>For ordinary E2 on a cyclohexane chair, look for a trans-diaxial H and leaving group. A ring by itself gives no resonance stabilization. An allylic or benzylic center is directly next to a π system.</p>
        <div class="row"><a class="btn pri" href="#/mech/e2">Draw an E2 step</a><a class="btn" href="#/chairs">Inspect a chair</a><button>Repeat comparison</button></div>`}</div>`;
    for (const b of box.querySelectorAll('[data-case]')) b.onclick=()=>{
      box.querySelector('[role=status]').textContent=(b.dataset.case===answer?'Correct. ':'Review the prediction. '+answer+'. ')+why;
      box.querySelector('#case-next').hidden=false;
    };
    box.querySelector('#case-next button').onclick=()=>{show((i+1)%3);box.querySelector('h2').focus();};
  }
  show(0);
}
export function mountIntro(mode) {
  if (mode==='compare') return compareCases();
  const $=s=>document.querySelector(s);
  const host=$('#transfer'), note=$('#transfer-response');
  if (mode!=='try') {
    const draw=phase=>{
      const st=transfer(), product=phase===2;
      if (product) {
        st.atoms[0]={id:'O',t:'HO',x:112,y:97,lp:2};
        Object.assign(st.atoms[2],{c:'-',lp:4,ca:-45});
        st.bonds=[['O','H']];
      }
      note.textContent=['Find the dots on O and the bond between H and Cl.','O donates a pair as the H–Cl electrons move onto Cl.','H₂O + Cl⁻. Both atoms now have full octets.'][phase];
      createMech(host,st,{interactive:false,shown:phase===1?2:0,label:note.textContent});
    };
    for(const [i,name] of ['before','both','after'].entries()) $('#'+name+'-transfer').onclick=()=>draw(i);
    draw(1);
    return;
  }
  const st=transfer(true);
  const start=()=>{
    $('#transfer-next').hidden=$('#charge-question').hidden=true;
    $('#charge-note').textContent=note.textContent='';
    $('#check-transfer').disabled=false;
    const sim=createMech(host,st,{initial:[st.arrows[0]],onEdit:()=>note.textContent=''});
    $('#check-transfer').onclick=()=>{
      if(sim.resumeEdit())return;
      const r=sim.check();
      if (r.wrong || r.missing) {
        const x=explainCheck(r,{steps:[st]},0,{arrows:[{miss:['Start with the nitrogen pair.','The H–Cl bond has a pair to move.']}]});
        note.textContent=[x.title+'.',...x.bad,x.next].filter(Boolean).join(' ');
        return;
      }
      note.textContent='Both pairs accounted for. The N–H bond forms as H–Cl breaks.';
      $('#check-transfer').disabled=true;
      $('#charge-question').hidden=false;
      $('#charge-question h3').focus();
    };
  };
  $('#restart-transfer').onclick=start;
  for (const b of document.querySelectorAll('[data-charge]')) b.onclick=()=>{
    const correct=b.dataset.charge==='1';
    $('#charge-note').textContent=correct?'Correct. Four bonds and no lone pair give nitrogen a +1 charge. Chloride has −1. The total stays zero.':'That gives −1 overall. Count four bonds around nitrogen and try again.';
    $('#transfer-next').hidden=!correct;
  };
  start();
}
