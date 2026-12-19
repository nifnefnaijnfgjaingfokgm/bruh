import { centerFigure,centers,centerReason,lewisFigure,chargeCases,chargeReason } from './skill-figures.js';

const problems=[
  ['Formal charge',lewisFigure(chargeCases.sheet),
    'The central O has six valence electrons as a free atom. Count its lone pairs and bond lines, then assign its formal charge.',chargeReason(chargeCases.sheet).join(' ')],
  ['Proton transfer','CH₃CO₂H + CH₃NH₂ ⇌ CH₃CO₂⁻ + CH₃NH₃⁺',
    'Use pKₐ ≈ 4.8 for acetic acid and 10.6 for methylammonium. Circle the weaker acid. Which side is favored? Estimate log₁₀ K.',
    'Methylammonium has the higher pKₐ, so it is the weaker acid. Products are favored. On the given scale log₁₀ K ≈ 10.6 − 4.8 = 5.8.'],
  ['Absolute configuration',centerFigure(centers.sheet),
    'Rank the four letters. Mark the direction of group 4 and trace 1 → 2 → 3. Assign R or S. A solid wedge projects toward you.',
    centerReason(centers.sheet).join(' ')],
  ['Carbonyl addition','CH₃CH₂CH₂CHO     or     CH₃CH₂COCH₃',
    'Sketch both carbonyl groups. Mark the carbon a nucleophile attacks. Under similar conditions, which would you expect to react faster? Give a structural reason.',
    'Mark the carbon of C=O on each structure. Butanal usually reacts faster. The aldehyde carbonyl has a hydrogen where the ketone has another alkyl group. The aldehyde is less crowded and receives less electron donation from alkyl groups.']
];
const footer=`<p class="sheet-id">Isomentor · Worksheet 01 · Revision 2026-12-19 · nifnefnaijnfgjaingfokgm.github.io/bruh/#/workshop</p>`;
export function sheet() {
  return `<div class="sheet-controls"><a href="#/workshop">Guided lessons</a>
    <p>Print on US Letter or A4 at actual size. Turn off browser headers and footers. Page 1 has the questions and page 2 has the answer key.</p>
    <div class="row"><button class="pri" id="print-sheet">Print worksheet and key</button><button aria-expanded="false" aria-controls="sheet-key" id="toggle-key">Show answer key</button></div></div>
    <div id="worksheet"><section class="paper"><h1>Organic chemistry practice</h1>
      <p class="name-line">Name ___________________________ &nbsp; Date ______________</p>
      ${problems.map(([name,figure,q],i)=>`<article class="sheet-question"><div><h2>${i+1} · ${name}</h2><p>${q}</p>${figure.startsWith('<svg')?'':`<strong>${figure}</strong>`}<div class="write-space"></div></div>${figure.startsWith('<svg')?figure:''}</article>`).join('')}${footer}</section>
    <section class="paper" id="sheet-key" hidden><h2 class="sheet-title">Answer key</h2>
      ${problems.map(([name,,q,a],i)=>`<article><h2>${i+1} · ${name}</h2><p>${a}</p></article>`).join('')}
      <h2>Review your reasoning</h2><p>Write down the first step where your reasoning differed. Draw the corrected structure or explain the change in one sentence.</p>${footer}</section></div>`;
}
export function bindSheet() {
  const key=document.querySelector('#sheet-key'),toggle=document.querySelector('#toggle-key');
  document.querySelector('#print-sheet').onclick=()=>window.print();
  toggle.onclick=()=>{
    key.hidden=!key.hidden;
    toggle.setAttribute('aria-expanded',String(!key.hidden));
    toggle.textContent=key.hidden?'Show answer key':'Hide answer key';
    if (!key.hidden) key.scrollIntoView({block:'start'});
  };
}
