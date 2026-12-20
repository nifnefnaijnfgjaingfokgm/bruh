import { esc } from './md.js';

// These are authored, idealized exercises, not digitized measurements.
// Peaks below are illustrative. Each item is restricted to the two candidates.
// Use stable opaque codes for persistence. Never put answer keys in a live form.
const ir=(id,c,h,candidates,target,why,alkene=false)=>{
  const oh=target==='alcohol';
  return {id,ch:14,c,h,o:1,candidates,answer:oh?0:1,why,
    bands:[oh?[3350,'broad']:[1715,'strong'],[2940,'medium'],...(oh && alkene?[[3080,'weak'],[1645,'medium']]:[])],
    evidence:[
      ['IR','Which feature supports your choice?',oh?'Broad O–H stretch':'Strong C=O stretch',
        oh?'Strong C=O stretch':'Broad O–H stretch','Sharp C≡N stretch',
        oh?'The wide trough around 3350 cm⁻¹ fits a hydrogen-bonded alcohol.':'A strong absorption near 1715 cm⁻¹ fits a saturated ketone.'],
      ['Exclusion','What is missing for the other candidate?',oh?'Strong C=O near 1715':'Broad O–H around 3350',
        oh?'Broad O–H around 3350':'Strong C=O near 1715','C–H just below 3000',
        oh?'A ketone would need a strong carbonyl band. The region near 1715 cm⁻¹ lacks one.':'The alcohol would need an O–H stretch. The C–H bands below 3000 cm⁻¹ cannot stand in for it.']
    ]};
};
const ketone=['Strong carbonyl band','Broad alcohol O–H','Neither C=O nor O–H',
  'A strong trough near 1715 cm⁻¹ is consistent with a ketone. Both choices are ketones, so compare the proton patterns.'];
const alcohol=['Broad alcohol O–H','Sharp carbonyl band','Neither C=O nor O–H',
  'A broad absorption near 3350 cm⁻¹ supports an alcohol. It does not distinguish these two alcohols.'];
const ester=['Strong carbonyl band','Broad alcohol O–H','Neither C=O nor O–H',
  'Both candidates are esters. Both have a strong C=O absorption near 1740 cm⁻¹.'];
const nmr=(id,c,h,o,candidates,answer,bands,signals,group,contrast)=>({
  id,ch:15,c,h,o,candidates,answer,bands:[...bands,[2940,'medium']],signals,why:contrast[3],
  evidence:[['IR','What does the IR support?',...group],
    ['¹H NMR','Which observation distinguishes the candidates?',...contrast]]
});
export const cases=[
  ir('ir01',4,8,[['Cyclobutanol','OC1CCC1'],['Butan-2-one','CC(=O)CC']],'alcohol',
    'The ring supplies the one degree of unsaturation. A carbonyl is unnecessary.'),
  ir('ir02',5,10,[['Cyclopentanol','OC1CCCC1'],['Pentan-3-one','CCC(=O)CC']],'ketone',
    'The double bond to oxygen accounts for the one degree of unsaturation.'),
  ir('ir03',6,12,[['Hex-4-en-1-ol','OCCCC=CC'],['Hexan-3-one','CCC(=O)CCC']],'ketone',
    'The ketone places the double bond at oxygen. The alkene alcohol should also have an O–H band.',true),
  ir('ir04',6,12,[['Hex-5-en-1-ol','OCCCCC=C'],['Hexan-2-one','CC(=O)CCCC']],'alcohol',
    'The 1645 cm⁻¹ band fits the C=C in the unsaturated alcohol. It is below the expected band for the saturated ketone.',true),
  nmr('h01',5,10,1,[['Pentan-2-one','CC(=O)CCC'],['Pentan-3-one','CCC(=O)CC']],1,[[1715,'strong']],
    [[2.4,4,'quartet'],[1.0,6,'triplet']],ketone,
    ['A 4H quartet paired with a 6H triplet','A 3H singlet beside C=O','An aldehyde H near 10 ppm',
    'Two equivalent ethyl groups account for all ten H. Pentan-2-one would have a separate three-proton singlet from CH₃–C=O.']),
  nmr('h02',3,8,1,[['Propan-2-ol','CC(O)C'],['Propan-1-ol','CCCO']],0,[[3350,'broad']],
    [[3.9,1,'septet'],[2.2,1,'broad'],[1.2,6,'doublet']],alcohol,
    ['One doublet integrating to 6H','One triplet integrating to 3H','An O–CH₂ triplet integrating to 2H',
    'Two equivalent methyl groups couple to one CH. Propan-1-ol would instead have an O–CH₂ group and a terminal methyl triplet.']),
  nmr('h03',4,8,2,[['Methyl propanoate','CCC(=O)OC'],['Ethyl acetate','CC(=O)OCC']],1,[[1740,'strong']],
    [[4.1,2,'quartet'],[2.1,3,'singlet'],[1.3,3,'triplet']],ester,
    ['A 2H quartet near 4.1 ppm','A 3H singlet near 3.7 ppm','A 2H quartet near 2.3 ppm',
    'The quartet is far downfield because the CH₂ is next to oxygen. Methyl propanoate would have an O–CH₃ singlet near 3.7 ppm and a less downfield CH₂ quartet.']),
  nmr('h04',4,10,1,[['2-Methylpropan-2-ol','CC(C)(C)O'],['Butan-1-ol','CCCCO']],0,[[3350,'broad']],
    [[2.3,1,'broad'],[1.2,9,'singlet']],alcohol,
    ['One 9H singlet','A terminal 3H triplet','Two separate CH₂ multiplets',
    'Three equivalent methyl groups have no vicinal H on the central carbon. Butan-1-ol would give several distinct CH₂ signals and a terminal methyl triplet.'])
];
const sub=n=>n===1?'':String(n).replace(/\d/g,v=>'₀₁₂₃₄₅₆₇₈₉'[v]);
export const formula=x=>'C'+sub(x.c)+'H'+sub(x.h)+'O'+sub(x.o);
export const unsaturation=x=>x.c+1-x.h/2;
export const title=x=>(x.ch===14?'Infrared':'IR and proton NMR')+' · '+formula(x)+' · '+x.id.toUpperCase();
export function fields(x) {
  const d=unsaturation(x);
  return [
    {key:'candidate',label:'Structure',prompt:'Which candidate fits all the data?',options:x.candidates.map(a=>a[0]),answer:x.candidates[x.answer][0],why:x.why},
    {key:'dou',label:'Formula',prompt:'How many degrees of unsaturation?',options:['0','1','2','3'],answer:String(d),
      why:`Oxygen does not change the H limit. (${2*x.c+2} − ${x.h}) ÷ 2 = ${d}. ${d?'One ring or one double bond fits.':'There is no ring or π bond.'}`},
    ...x.evidence.map(([label,prompt,answer,b,c,why],i)=>({key:i?'exclude':'ir',label,prompt,answer,options:[answer,b,c],why}))
  ];
}
export const keyText=x=>fields(x).map(f=>f.label+' · '+f.answer+'. '+f.why).join(' ');
export const cardsFor=cardId=>cases.map(x=>({id:cardId('evidence:'+x.id),deck:'evidence',kind:'evidence',x,ch:x.ch,
  front:title(x),back:keyText(x)}));

export function assess(fields,answers) {
  const absent=fields.find(f=>!f.options.includes(answers[f.key]));
  if (absent) return {error:'Complete the '+absent.label+' choice before submitting.',key:absent.key};
  const missed=fields.filter(f=>answers[f.key]!==f.answer);
  const structure=answers.candidate===fields[0].answer;
  const supported=fields.slice(1).filter(f=>answers[f.key]===f.answer).length;
  const given=fields.map(f=>f.label+' · '+answers[f.key]).join(' / ');
  const note=`Structure ${structure?'correct':'incorrect'}. Evidence ${supported} of ${fields.length-1} supported.`+
    (missed.length?' Revisit '+missed.map(f=>f.label).join(', ')+'.':'');
  return {result:missed.length?'miss':'right',given,note,structure,supported,missed:missed.map(f=>f.key)};
}

// Spectra and numeric tables are generated from the same observations.
// Only the diagnostic IR region is drawn. No fingerprint region is implied.
export function irPanel(bands) {
  const pos=n=>26+((4000-n)/2500)*400;
  const curve=Array.from({length:401},(_,i)=>{
    const v=4000-i*6.25;
    const y=bands.reduce((s,[at,shape])=>{
      const width=shape==='broad'?140:shape==='medium'?28:16;
      const height={strong:91,broad:75,medium:45,weak:22}[shape];
      return s+height*Math.exp(-.5*((v-at)/width)**2);
    },16);
    return (i?'L':'M')+(i+26)+' '+y.toFixed(1);
  }).join('');
  return `<section class="spectral-plot"><h3>IR · 4000 to 1500 cm⁻¹</h3>
    <svg viewBox="0 0 454 149" aria-hidden="true" focusable="false">
    ${[4000,3500,3000,2500,2000,1500].map(n=>`<path class="ev-grid" d="M${pos(n)} 6v111"/><text x="${pos(n)}" y="139">${n}</text>`).join('')}
    <path class="ev-grid" d="M26 117h400"/><path class="ev-line" d="${curve}"/></svg>
    <p>${[...bands].sort((a,b)=>b[0]-a[0]).map(([n,shape])=>`<b>${n}</b> ${shape}`).join(' · ')} cm⁻¹</p>
    <small>Absorptions point down. The bands shown include the clues needed to compare these candidates.</small></section>`;
}
function protonPanel(signals) {
  const intensities={singlet:[1],doublet:[1,1],triplet:[1,2,1],quartet:[1,3,3,1],septet:[1,6,15,20,15,6,1]};
  const pos=n=>26+((5-n)/5)*400;
  const lines=signals.map(([ppm,n,pattern])=>{
    if (pattern==='broad') return `<path class="ev-line" d="M${pos(ppm)-18} 108q7 0 11 -14t14 0q4 14 11 14"/>`;
    const values=intensities[pattern];
    return values.map((v,i)=>`<path class="ev-line" d="M${pos(ppm)+4*(i-(values.length-1)/2)} 108 v-${(80*v/Math.max(...values)).toFixed(1)}"/>`).join('');
  }).join('');
  return `<section class="spectral-plot"><h3>¹H NMR · 5 to 0 ppm</h3>
    <svg viewBox="0 0 454 149" aria-hidden="true" focusable="false">
    ${[5,4,3,2,1,0].map(n=>`<path class="ev-grid" d="M${pos(n)} 6v102"/><text x="${pos(n)}" y="139">${n}</text>`).join('')}
    <path class="ev-grid" d="M26 108h400"/>${lines}</svg>
    <table><thead><tr><th>ppm</th><th>Area</th><th>Pattern</th></tr></thead><tbody>
    ${signals.map(([v,n,p])=>`<tr><td>${v.toFixed(1)}</td><td>${n}H</td><td>${p}</td></tr>`).join('')}</tbody></table>
    <small>Peaks are scaled separately. Use the areas in the table. Splitting is enlarged. Exchangeable OH shifts can vary.</small></section>`;
}
export function promptHTML(x,molImg) {
  return `<section class="evidence" aria-label="Spectral evidence">
    <h2>Which structure fits ${formula(x)}?</h2>
    <p>Choose one of the two candidates, then support it with three clues. All four choices must agree for credit.</p>
    <p class="note">Idealized teaching data for one pure compound. Assume all listed bands are resolved.</p>
    <div class="evidence-panels">${irPanel(x.bands)}${x.signals?protonPanel(x.signals):''}</div>
    <div id="ev-fields"></div>
    ${molImg?`<template id="ev-models">${x.candidates.map(([name,smi])=>`<span data-model="${esc(name)}">${molImg(smi,name,124)}</span>`).join('')}</template>`:''}<div id="ev-feedback" role="status" tabindex="-1"></div></section>`;
}
export function bindChoices(host,fs,draft,save,shuffle) {
  const saved=draft.pins ||= {}, order=draft.pinOrder ||= {};
  host.innerHTML=fs.map((f,i)=>{
    // Persist the display order. Only restore choices offered by this question.
    if (!Array.isArray(order[f.key]) || f.options.length!==order[f.key].length ||
        !f.options.every(v=>order[f.key].includes(v))) order[f.key]=shuffle([...f.options]);
    return `<fieldset data-pin="${f.key}"><legend>${i+1}. ${esc(f.prompt)}</legend>
      ${order[f.key].map(v=>`<label><input type="radio" name="ev-${f.key}" value="${esc(v)}" ${saved[f.key]===v?'checked':''}><span>${esc(v)}</span></label>`).join('')}</fieldset>`;
  }).join('');
  for (const input of host.querySelectorAll('input')) input.onchange=()=>{
    saved[input.closest('fieldset').dataset.pin]=input.value;save();
  };
  save();
  return saved;
}
export function mountEvidence(root,x,{draft,save,shuffle}) {
  const fs=fields(x),answers=bindChoices(root.querySelector('#ev-fields'),fs,draft,save,shuffle);
  const models=root.querySelector('#ev-models')?.content;
  if (models) for (const label of root.querySelectorAll('[data-pin=candidate] label')) {
    const name=label.querySelector('input').value;
    const model=Array.from(models.children).find(e=>e.dataset.model===name);
    if (model) label.append(model);
  }
  return ()=>assess(fs,answers);
}
export function explain(root,x,result) {
  const feedback=root.querySelector('#ev-feedback');
  const fs=fields(x);
  for (const input of root.querySelectorAll('#ev-fields input')) input.disabled=true;
  feedback.innerHTML=`<h3>${esc(result.note)}</h3>${fs.map(f=>
    `<p><b>${result.missed.includes(f.key)?'Review':'Supported'} · ${esc(f.label)}</b><br>${esc(f.answer)}. ${esc(f.why)}</p>`).join('')}
    <p><a href="#/ch/${x.ch}">Review Topic ${x.ch}</a></p>`;
  feedback.focus();
}
export function coach(root,x,done,work,shuffle) {
  const collect=mountEvidence(root,x,{draft:work?.draft || {},save:()=>work?.save(),shuffle});
  const button=root.querySelector('#ev-check');
  button.onclick=()=>{
    const result=collect();
    if (result.error) {
      root.querySelector('#ev-feedback').textContent=result.error;
      root.querySelector(`[data-pin="${result.key}"] input`).focus();return;
    }
    button.disabled=true;
    work?.record(result.result,result.given,result.note);
    explain(root,x,result);
    done(result.result==='right'?3:1,result.note,result);
  };
}


export function indexHTML(cards) {
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · Spectral evidence</p>
    <h1>Rule out a structure</h1>
    <p>Both candidates have the same formula. Decide which one fits, then name the evidence that argues against the other one.</p>
    ${[14,15].map(ch=>`<h2>${ch===14?'IR · present and missing bands':'IR and ¹H NMR · compare isomers'}</h2>
      <div class="grid">${cards.filter(c=>c.deck==='evidence' && c.ch===ch).map(c=>
        `<a class="tile" href="#/review/item/${c.id}"><b>${title(c.x)}</b><small>${c.x.candidates.map(a=>esc(a[0])).join(' or ')}</small></a>`).join('')}</div>`).join('')}
    <h2>Try a drawing</h2><p><a href="#/spec/sid">Structure ID puzzles</a> give you a formula and spectra without candidate names.</p>
    <p class="note">These are authored teaching examples. Positions are approximate. Read the
    <a href="https://openstax.org/books/organic-chemistry/pages/12-8-infrared-spectra-of-some-common-functional-groups">IR reference</a> or
    <a href="https://openstax.org/books/organic-chemistry/pages/13-6-spin-spin-splitting-in-1h-nmr-spectra">¹H splitting reference</a> online.</p>`;
}
