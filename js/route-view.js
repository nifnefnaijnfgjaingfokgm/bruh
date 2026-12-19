import { loadRDKit } from './spec.js';
import { esc } from './md.js';

// Explicit correspondences in SMILES atom order, one string per intermediate.
// Lowercase letters are carbon labels (a = C1). Other labels track attachments.
// These are study labels, not IUPAC locants or claims about isotope provenance.
// Symmetric ends use one consistent orientation. Incoming reagents and departing
// fragments are outside the drawings, so highlight the boundary, not their interiors.
const maps={
  pbracet:'abcdef Xabcdef ghOdefaXbc',
  mbracid:'abcdefg OaPbcdefg OaPbcdefXg',
  pbracid:'abcdefg abcdeXfg OaPbcdeXfg',
  propyl:'abcdef ghiOabcdef ghiabcdef',
  dibromo:'abcdef ONPabcdef ONPabcdeXf NabcdeXf YabcdeXf',
  aniline:'abcdef ONPabcdef Nabcdef',
  cishex:'abcd abcdef abcdef',
  hexyne:'abcdef XabYcdef abcdef',
  mecyclohexanone:'abcdefg abgfedcO abgfedcO',
  hexanal:'abcdef Oabcdef Oabcdef',
  hexanone:'abcdef abOcdef abOcdef',
  cyacid:'Oabcdef Oabcdef Xabcdef PgQabcdef',
  phacetic:'Oabcdefg Xabcdefg Nhabcdefg PhQabcdefg',
  methylstyrene:'abOcdefgh abiOcdefgh abicdefgh',
  mecyclohexene:'Oabcdef gaObcdef gabcdef',
  hexanone2:'abOcPdefQ ihgdefQcPOba ihgdefQ',
  phenylethanol:'abcdef ghOabcdef ghOabcdef',
  diol:'Oabcdef defabc PafedcbQ',
  ether:'abcdO abcdO eObacd',
  amine:'abOcdefgh iNbacdefgh',
  da:'abcd eOfPghabcd eOfPghabcd',
  mbrno2:'abcdef ONPabcdef ONPabcdeXf',
  pbrno2:'abcdef Xabcdef ONPdefaXbc',
  mnba:'abcdefg OaPbcdefg OaPbcdefgNQR',
  pnba:'abcdefg abcdefgNQR OaPbcdefgNQR',
  propylbz:'abcdef ghiOabcdef ghiabcdef',
  protect:'abOcPdefgQ abOcPdefgRhiS jckPdefgRhiS gfTedcjkP',
  benzylamine:'OaPbcdefg PaXbcdefg NaPbcdefg Nabcdefg',
  benzylketone:'Xabcdefg Nhabcdefg ihOabcdefg',
  hexanal2:'OaPbcdef PaXbcdef Pabcdef',
  cumyl:'OaPbcdefg hOaPbcdefg iajPbcdefg',
  hexanoic:'abOcPdeQRfg kjihdcPObaeQRfg kjihdcPO',
  methylcyclohexanone3:'Oabcdef gedcbaOf',
  octalone:'Oabcdef ghPijbcdefaO Phijbcdefag',
  acetone:'abOcdP abOcPdfgQ dfgQ',
  methylcyclopentanone:'abOcPdefghQRij abOcPdefghQ abOcPdkefghQ kdefghQ',
  butene:'abcdN abcdNefg dcba',
  phenethylamine:'Xabcdefg Nhabcdefg Nhabcdefg',
  methylbenzylamine:'OaPbcdefg PaXbcdefg hNaPbcdefg hNabcdefg',
  mbromophenol:'abcdef ONPabcdef ONPabcdeXf NabcdeXf QabcdeXf',
  tribromo:'Nabcdef NabXcdYefZ MNabXcdYefZ XbcdYefZa',
  alagly:'abNcOP abNdQRefghcOP iSjTkMcObaNdQRefgh SjTkMcObaNdQRefgh abNcOMkjTS',
  phpentanone:'Oabcdefg hiPjabcdefg hiPjakbcdefg'
};

// Charged organic fragments omit spectator counterions. Use a stereospecific
// SMILES for the partial reduction even though the connectivity key is achiral.
const drawings={diol:{2:'O[C@H]1CCCC[C@H]1O'},ether:{1:'CC(C)(C)[O-]'},butene:{1:'CCC(C)[N+](C)(C)C'},
  tribromo:{2:'N#[N+]c1c(Br)cc(Br)cc1Br'},cishex:{2:'CC/C=C\\CC'}};
export function routeStages(x) {
  const id=x.id.slice(2),labels=maps[id]?.split(' ');
  return [{mid:x.start,mname:x.sname},...x.steps].map((s,i)=>({
    smiles:drawings[id]?.[i] || s.mid,name:s.mname,labels:labels?.[i],
    // Keep the four-carbon starting fragment on the left through the reduction.
    rotation:id==='cishex' && i<2?180:0
  }));
}
export function displayedRoute(x) {
  const stages=routeStages(x);
  return {...x,target:stages.at(-1).smiles,steps:x.steps.map((s,k)=>({...s,mid:stages[k+1].smiles}))};
}
const number=k=>k.charCodeAt(0)-96;
export function graph(rd,{smiles,labels}) {
  const mol=rd.get_mol(smiles);
  if (!mol) throw Error('Missing structure '+smiles);
  try {
    const json=JSON.parse(mol.get_json()),m=json.molecules[0];
    if (labels?.length!==m.atoms.length || new Set(labels).size!==labels.length) throw Error('Labels for '+smiles+' '+labels+' expected '+m.atoms.length);
    const atoms=m.atoms.map((a,i)=>{
      const z=a.z ?? json.defaults.atom.z, id=labels[i], el={6:'C',7:'N',8:'O',17:'Cl',35:'Br'}[z];
      if (!el || (z===6)!==/[a-z]/.test(id)) throw Error('Label '+id+' on '+el+' in '+smiles);
      return {id,el,i,name:z===6?'C'+number(id):el,charge:a.chg || 0};
    });
    const aromatic=new Set(m.extensions?.find(e=>e.name==='rdkitRepresentation')?.aromaticBonds);
    const bonds=m.bonds.map(({atoms:[a,b],bo},i)=>{
      const ends=[atoms[a],atoms[b]].sort((a,b)=>a.id<b.id?-1:1);
      return {i,ends,key:ends[0].id+ends[1].id,order:aromatic.has(i)?1.5:bo ?? json.defaults.bond.bo};
    });
    return {atoms,bonds};
  } finally {mol.delete();}
}
const glyph={1:'–',1.5:'∶',2:'=',3:'≡'};
const describe=b=>b.ends.map(x=>x.name).join(glyph[b.order]);
export function difference(before,after) {
  const changes=[];
  const compare=(left,right,reverse)=>{
    const bonds=[],atoms=new Set();
    for (const bond of left.bonds) {
      const other=right.bonds.find(b=>b.key===bond.key);
      if (other?.order===bond.order || !bond.ends.some(a=>right.atoms.some(v=>v.id===a.id))) continue;
      bonds.push(bond.i);
      bond.ends.forEach(a=>atoms.add(a.i));
      if (!other) changes.push((reverse?'Form ':'Remove ')+describe(bond));
      else if (!reverse) changes.push(describe(bond)+' → '+describe(other));
    }
    for (const a of left.atoms) {
      const other=right.atoms.find(b=>b.id===a.id);
      if (other && other.el!==a.el) throw Error('Element changed at '+a.id);
      if (other && other.charge!==a.charge) {
        atoms.add(a.i);
        if (!reverse) changes.push(a.name+' charge '+a.charge+' → '+other.charge);
      }
    }
    return {atoms:[...atoms],bonds};
  };
  const sides={before:compare(before,after,false),after:compare(after,before,true)};
  // An attachment also has a site on the side without the new bond.
  const marked=new Set([...sides.before.atoms.map(i=>before.atoms[i].id),...sides.after.atoms.map(i=>after.atoms[i].id)]);
  for (const [key,g] of [['before',before],['after',after]])
    sides[key].atoms=g.atoms.filter(a=>marked.has(a.id)).map(a=>a.i);
  return {...sides,changes:[...new Set(changes)].map(c=>{
    const count=changes.filter(item=>item===c).length;
    return count>1?c+' (×'+count+')':c;
  })};
}
function picture(rd,stage,g,high) {
  const notes=g.atoms.filter(a=>a.el==='C').map(a=>a.i+'.atomNote.'+number(a.id));
  const mol=rd.get_mol(stage.smiles+' |atomProp:'+notes.join(':')+'|');
  try {
    const svg=mol.get_svg_with_highlights(JSON.stringify({...high,rotate:stage.rotation,width:376,height:210,annotationFontScale:.92,
      highlightColour:[.98,.74,.27],backgroundColour:[1,1,1,1]}));
    return `<figure>${svg.replace(/<\?xml[^>]*>/,'').replace('<svg ','<svg aria-hidden="true" ')}
      <figcaption>${esc(stage.name)}</figcaption></figure>`;
  } finally {mol.delete();}
}
export function routeStrip(x,st) {
  return `<details id="route-view"${st.inspect?' open':''}><summary>Inspect bond changes · reveals intermediates</summary>
    <div class="route-select" role="group" aria-label="Compare the two sides of a step">
    ${x.steps.map((_,i)=>`<button data-route-step="${i}">Step ${i+1}</button>`).join('')}</div>
    <div id="route-detail" aria-live="polite"></div></details>`;
}
export function bindStrip(x,st,save) {
  const panel=document.querySelector('#route-view'),host=panel.querySelector('#route-detail');
  const stages=routeStages(x),buttons=[...panel.querySelectorAll('button')];
  let version=0;
  async function paint() {
    const k=buttons[st.selected]?Number(st.selected):0, job=++version;
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
    const left=stages[k],right=stages[k+1];
    host.textContent=left.name+' → '+right.name;
    try {
      const rd=await loadRDKit();
      if (!panel.isConnected || job!==version) return;
      const a=graph(rd,left),b=graph(rd,right),d=difference(a,b);
      host.innerHTML=`<div class="route-pair">${picture(rd,left,a,d.before)}${picture(rd,right,b,d.after)}</div>
        <p><b>Step ${k+1}</b> · ${esc(x.steps[k].r)}</p><ul>${d.changes.map(c=>`<li>${esc(c)}</li>`).join('')}</ul>
        <p class="note">Read left to right or top to bottom. Numbers track the same carbons across steps. They are study labels. Gold marks the main changes to the structure shown. Hydrogens, counterions and departing fragments may be omitted.</p>`;
    } catch {
      if (job===version) host.textContent+=' · '+x.steps[k].r+'. The numbered drawing could not load.';
    }
  }
  panel.ontoggle=()=>{st.inspect=panel.open;save();if (panel.open) paint();};
  buttons.forEach((b,k)=>b.onclick=()=>{st.selected=k;save();paint();});
  if (panel.open) paint();
}


export function variant(ctx) {
  return `<p class="crumbs"><a href="#/ch/11">Topic 11</a> · <a href="#/studio/s_cishex/back">Previous route</a></p>
    <h1>Plan a trans alkene</h1>
    <p>Start with 1-pentyne and use ethyl bromide as the only extra carbon source. Plan backward from trans-3-heptene.</p>
    <div class="route-pair"><figure>${ctx.molImg('CCCC#C','1-pentyne',180)}<figcaption>1-Pentyne</figcaption></figure>
    <figure>${ctx.molImg('CC/C=C/CCC','trans-3-heptene',180)}<figcaption>trans-3-Heptene</figcaption></figure></div>
    <form id="route-variant" class="card">
    <label>Which precursor places the multiple bond correctly?
    <select name="precursor" required><option value="">Choose…</option><option>2-Heptyne</option><option>3-Heptyne</option><option>3-Hexyne</option></select></label>
    <label>How would you set the target geometry?
    <select name="reduction" required><option value="">Choose…</option><option>H₂, Lindlar</option><option>H₂, Pd/C</option><option>Na, liquid NH₃</option></select></label>
    <label>How do you build the carbon chain first?
    <select name="growth" required><option value="">Choose…</option><option>NaOH then ethyl bromide</option><option>NaNH₂ then ethyl bromide</option><option>Ethyl bromide alone</option></select></label>
    <button class="pri">Check my plan</button><div id="variant-feedback" role="status"></div></form>
    <p><a href="#/ch/11">Return to Topic 11</a></p>`;
}
export function bindVariant(st,save) {
  const form=document.querySelector('#route-variant');
  for (const [k,v] of Object.entries(st.plan || {})) {
    const input=form.elements.namedItem(k);
    if (input?.tagName==='SELECT') input.value=v;
  }
  form.onchange=()=>{st.plan=Object.fromEntries(new FormData(form));save();document.querySelector('#variant-feedback').textContent='';};
  form.onsubmit=e=>{
    e.preventDefault();
    const {precursor,reduction,growth}=Object.fromEntries(new FormData(form));
    const errors=[];
    if (precursor!=='3-Heptyne') errors.push('Count seven carbons. The triple bond must occupy the same position as the final double bond.');
    if (reduction!=='Na, liquid NH₃') errors.push(reduction.includes('Lindlar')?'Lindlar gives the cis geometry. Which reduction adds hydrogen anti?':'Pd/C can reduce the alkene further to an alkane. Choose a partial reduction.');
    if (growth!=='NaNH₂ then ethyl bromide') errors.push('First generate the acetylide with a strong enough base. Hydroxide is too weak.');
    if (st.firstVariant==null) {st.firstVariant=!errors.length;save();}
    document.querySelector('#variant-feedback').innerHTML=errors.length?
      `<h3>Check these decisions</h3><ul>${errors.map(t=>`<li>${t}</li>`).join('')}</ul>`:
      '<p class="ok">Correct. The acetylide displaces bromide from a primary carbon. The new seven-carbon chain is 3-heptyne. Dissolving-metal reduction gives trans-3-heptene.</p>';
  };
}
