// These definitions stay inside the current lesson. They are deliberately
// absent from graded review, placement, and simulation pages.
export const terms = {
  nucleophile: [
    'An atom or group that supplies an electron pair to form a bond.',
    'In a reaction with bromomethane, hydroxide can donate an oxygen lone pair to carbon.',
    'The carbon receiving that pair is the electrophile in this step.'
  ],
  electrophile: [
    'A site that accepts an electron pair as a new bond forms.',
    'A carbonyl carbon can accept a pair while the C=O π electrons move onto oxygen.',
    'The oxygen of an attacking hydroxide ion supplies the pair.'
  ],
  'lone pair': [
    'Two valence electrons assigned to one atom and outside its bonds.',
    'Ammonia has one lone pair on nitrogen. It can use that pair to accept a proton.',
    'The pair shared in an N–H bond is a bonding pair.'
  ],
  'leaving group': [
    'The fragment that departs with the bonding electron pair in a heterolytic cleavage.',
    'When a C–Br bond breaks toward bromine, bromide leaves with the pair.',
    'A bromide ion attacking a carbocation is acting as a nucleophile in that step.'
  ],
  meso: [
    'A molecule with stereogenic centers that is achiral as a whole. Its mirror image can be superimposed on it.',
    'In (2R,3S)-2,3-dichlorobutane the two ends match. A symmetric conformation shows a plane of symmetry.',
    'The (2R,3R) form is chiral. A mixture of it with its mirror image can have zero net rotation without either molecule being meso.'
  ],
  enolate: [
    'A resonance-stabilized anion formed by removing a proton from a carbon adjacent to a carbonyl.',
    'The acetone enolate can be drawn as CH₃–C(O⁻)=CH₂ or CH₃–C(=O)–CH₂⁻. These are two drawings of the same ion.',
    'CH₃–C(OH)=CH₂ is a neutral enol. Its oxygen still has a hydrogen.'
  ],
  'transition state': [
    'The highest point along the path of one elementary step. Bonds can be partly formed or partly broken.',
    'In SN2, the incoming and outgoing groups are both partly bonded to carbon at the peak.',
    'The carbocation in a typical SN1 diagram occupies a valley and has a finite lifetime.'
  ],
  intermediate: [
    'A species formed in one step and consumed in another. Its energy lies at a local minimum between peaks.',
    'For tert-butyl bromide in water, a carbocation forms before water attacks.',
    'An SN2 transition state sits at a peak. There is no discrete species between attack and departure.'
  ]
};
function openTerm(button,term) {
  const [meaning,example,contrast]=terms[term];
  const dialog=document.createElement('dialog');
  dialog.className='term-dialog';
  dialog.setAttribute('aria-labelledby','term-name');
  dialog.innerHTML=`<h2 id="term-name">${term[0].toUpperCase()+term.slice(1)}</h2>
    <p>${meaning}</p><h3>Example</h3><p>${example}</p>
    <h3>Counterexample</h3><p>${contrast}</p>
    <form method="dialog"><button class="pri" autofocus>Return to my work</button></form>`;
  button.closest('main').append(dialog);
  dialog.addEventListener('close',()=>{
    dialog.remove();
    if (button.isConnected) button.focus({preventScroll:true});
  },{once:true});
  dialog.showModal();
}
function buttonFor(term,text=term) {
  const b=document.createElement('button');
  b.className='define';b.type='button';
  b.textContent=text;b.dataset.term=term;b.setAttribute('aria-haspopup','dialog');
  b.onclick=()=>openTerm(b,term);
  return b;
}
const pattern=new RegExp('\\b('+Object.keys(terms).join('|')+')s?\\b','gi');
export function defineTerms(root) {
  const used=new Set();
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
  const texts=[];
  while (walker.nextNode()) {
    const node=walker.currentNode;
    if (!node.parentElement.closest('button,a,label,code,textarea,select,summary,h1,h2,h3,h4,svg,dialog,script,style')) texts.push(node);
  }
  for (const node of texts) {
    const s=node.data,fragment=document.createDocumentFragment();
    let last=0;
    for (const m of s.matchAll(pattern)) {
      const term=m[1].toLowerCase();
      if (used.has(term)) continue;
      used.add(term);
      fragment.append(s.slice(last,m.index),buttonFor(term,m[0]));
      last=m.index+m[0].length;
    }
    if (last) {fragment.append(s.slice(last));node.replaceWith(fragment);}
  }
  const row=root.querySelector('[data-term-list]');
  if (row) for(const term of row.dataset.termList.split(',')) {
    if (!used.has(term) && Object.hasOwn(terms,term)) row.append(buttonFor(term));
  }
  if (row && !row.querySelector('button')) row.remove();
}
