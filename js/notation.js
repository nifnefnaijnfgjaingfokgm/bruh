// Only process rendered prose, never identifiers, source strings, SVG or
// controls. The canonical text behind a subscript is a regular digit so a
// plain-text copy still works in a search box or a screen reader.
const pattern=/(?<![\p{Letter}\d])(?:S[Nₙ][12]|sp[23²³]|pK[aₐ]|¹³C|¹H|β|(?:Cl|Br|Na|Li|Mg|Al|Si|Ca|[HCNOSPFBIK])(?:[₀-₉]*(?:Cl|Br|Na|Li|Mg|Al|Si|Ca|[HCNOSPFBIK]))*[₀-₉]*(?:[⁰¹²³⁴⁵⁶⁷⁸⁹]*[⁺⁻])?)(?![\p{Letter}\d])/gu;
const group=/([₀-₉ₐ]+|[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+)/g;
const pronounce={'¹³C':'carbon thirteen','¹H':'hydrogen one','β':'beta','NH₄⁺':'ammonium, N H four, positive one',
  'H₃O⁺':'hydronium, H three O, positive one','OH⁻':'hydroxide, O H, negative one'};
export function describe(s) {
  const normalized=s.normalize('NFKC');
  if (/^SN[12]$/i.test(normalized)) return {label:'S N '+normalized[2],parts:[['','S'],['sub','N'],['',normalized[2]]]};
  if (normalized==='pKa') return {label:'p K a',parts:[['','pK'],['sub','a']]};
  if (/^sp[23]$/.test(normalized)) return {label:'s p '+(normalized[2]==='2'?'squared':'cubed'),parts:[['','sp'],['sup',normalized[2]]]};
  if (!pronounce[s] && normalized===s) return null;
  const parts=s.split(group).filter(Boolean).map(p=>[/^[₀-₉ₐ]/.test(p)?'sub':/^[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]/.test(p)?'sup':'',p.normalize('NFKC')]);
  const label=pronounce[s] || normalized.match(/[A-Z][a-z]?|\d+|[+−]/g)?.map(v=>v==='+'?'positive':v==='−'?'negative':v).join(' ');
  return label?{label,parts}:null;
}
export function markChemistry(root) {
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];
  for (let n=walker.nextNode();n;n=walker.nextNode()) {
    if (n.parentElement.closest('.chem-unit,svg,math,code,pre,button,input,select,textarea,script,style,mol-figure,[contenteditable],[role=img],.sketcher')) continue;
    if (/[₀-₉⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻β]|pK[aₐ]|S[Nₙ][12]|sp[23]/.test(n.data)) nodes.push(n);
  }
  for (const n of nodes) {
    const result=document.createDocumentFragment();
    let end=0;
    for (const match of n.data.matchAll(pattern)) {
      const piece=describe(match[0]);
      if (!piece) continue;
      result.append(n.data.slice(end,match.index));
      const unit=document.createElement('span');
      unit.className='chem-unit';unit.setAttribute('role','img');unit.setAttribute('aria-label',piece.label);
      for (const [tag,text] of piece.parts) {
        if (!tag) unit.append(text);
        else {const el=document.createElement(tag);el.textContent=text;unit.append(el);}
      }
      result.append(unit);
      end=match.index+match[0].length;
    }
    if (end) {result.append(n.data.slice(end));n.replaceWith(result);}
  }
}
export const notationSample=`<details class="notation-sample"><summary>Check how formulas look</summary>
  <p>NH₄⁺ · OH⁻ · sp² · pKₐ · ¹³C · β · SN2</p>
  <p>Reagent line · 1. NaBH₄ in CH₃OH, then 2. H₃O⁺ in H₂O</p>
  <p class="note">Subscripts count atoms. Superscripts show charges or isotopes. In SN2 the subscript N stands for nucleophilic.</p></details>`;
