import { diagramKey } from './diagram-key.js';
import { esc } from './md.js';
import { load3D, STYLES, formula } from './mol.js';
import { svgURL } from './collection.js';
import { structAlt } from './groups.js';

// Generate an aligned drawing from the same external structure file, never
// from a separately canonicalized SMILES or a provider's unrelated PNG.
async function depict(r) {
  if (r.picture) return r.picture;
  const {loadRDKit}=await import('./spec.js');
  const rd=await loadRDKit();
  let m;
  try {
    m=rd.get_mol(r.sdf || r.smiles,JSON.stringify({removeHs:true}));
    if (!m?.is_valid() || m.get_num_atoms()>120) return null;
    m.set_new_coords();
    const ids=Array.from({length:m.get_num_atoms()},(_,i)=>i);
    const svg=m.get_svg_with_highlights(JSON.stringify({width:340,height:340,padding:.115,
      atoms:ids,bonds:[],atomHighlightsAreCircles:true}));
    const xy=[];
    const plain=svg.replace(/<ellipse cx='([\d.-]+)' cy='([\d.-]+)' [^>]*?class='atom-(\d+)'[^>]*?\/>/g,
      (_,x,y,i)=>{xy[+i]=[+x,+y];return '';});
    const block=m.get_molblock().split('\n');
    const elements=ids.map(i=>block[i+4]?.trim().split(/\s+/)[3]);
    return {svg:plain,xy:ids.every(i=>xy[i])?xy:[],elements};
  } finally {m?.delete();}
}
const styles={stick:'Sticks',ball:'Ball and stick',fill:'Space filling'};
const label=(a,i)=>a.elem+(i+1);
const words={C:'Carbon',O:'Oxygen',N:'Nitrogen',F:'Fluorine',Br:'Bromine',Cl:'Chlorine',S:'Sulfur',P:'Phosphorus',I:'Iodine'};
const full=(a,i)=>(words[a.elem] || a.elem)+' · atom '+(i+1);
export const axes={x:[0,-Math.SQRT1_2,0,Math.SQRT1_2],y:[Math.SQRT1_2,0,0,Math.SQRT1_2],z:[0,0,0,1]};
export const aligned=(view,axis)=>[...view.slice(0,4),...axes[axis]];
function properties(r) {
  const rows=[['Name',r.title],['IUPAC',r.iupac],['Formula',r.formula],['Molar mass',r.mw && r.mw+' g/mol'],['SMILES',r.smiles]];
  return `<dl class="props">${rows.filter(([,v])=>v).map(([k,v])=>`<dt>${k}</dt><dd>${k==='Formula'?formula(v):esc(v)}</dd>`).join('')}</dl>
    <p class="note">${esc(r.how)}${Number.isSafeInteger(r.cid)?` · <a href="https://pubchem.ncbi.nlm.nih.gov/compound/${r.cid}" target="_blank" rel="noopener noreferrer">PubChem record</a>`:''}</p>`;
}
export async function mount(out,r,what,{no3d=false}={}) {
  const picture=await depict(r).catch(()=>null);
  if (!out.isConnected) return;
  const alt=r.smiles?structAlt(r.smiles,r.title):'Structural drawing of '+r.title;
  // Use external images only on an explicitly requested online lookup.
  const src=picture?svgURL(picture.svg):r.img;
  const flat=src?`<div class="atom-flat"><img src="${esc(src)}" alt="${esc(alt)}" width="340" height="340"></div>`:'';
  const only2d=r.dim!=='3d' || !r.sdf;
  let disposed=false,viewer,spinning=false,style='ball',hydrogen=true,labels=false,pick=-1;
  const cleanup=()=>{
    disposed=true;
    if (viewer) {viewer.spin(false);viewer.clear();}
  };
  const $=s=>out.querySelector(s);
  const fallback=(note,offer=false)=>{
    out.innerHTML=`<section class="card mol-static"><h2>${esc(r.title)} · ${flat?'2D drawing':'Structure details'}</h2>
      <p class="note" role="status">${note}</p>${offer?'<button id="show3d">Show 3D this time</button>':''}
      ${flat}${properties(r)}</section>${what}`;
    if (offer) $('#show3d').onclick=()=>start();
  };
  async function start() {
    out.innerHTML=`<section class="card molecule-study">
      <h2>${esc(r.title)}</h2>
      <p>${picture?'Choose an atom in either view or use the list. The ring in the drawing and the label on the model mark the same atom.':'Drag to rotate the model.'}</p>
      <div class="molbox">
        <div class="mol-drawing"><h3>2D · Connectivity</h3>${flat}<div id="atom-picker"></div></div>
        <div class="mol-spatial"><h3>3D · One possible shape</h3>
          <div id="viewer" role="img" aria-label="Rotatable model of ${esc(r.title)}"></div>
          <div class="row model-tools" aria-label="View along a coordinate axis" role="group">
            <button id="reset">Reset view</button>${['x','y','z'].map(a=>`<button data-axis="${a}" aria-label="View along ${a.toUpperCase()} axis">${a.toUpperCase()} axis</button>`).join('')}
          </div>
          <details class="model-more"><summary>Rotate, zoom and change style</summary>
          <div class="row model-tools">
            <button data-rotate="-30">Turn left</button><button data-rotate="30">Turn right</button>
            <button data-zoom="1.2">Zoom in</button><button data-zoom="0.8333333333333334">Zoom out</button>
            ${Object.entries(styles).map(([s,text])=>`<button data-st="${s}" aria-pressed="${s==='ball'}">${text}</button>`).join('')}
            <button id="hyd">Hide H</button><button id="lbl" aria-pressed="false">Element labels</button>
            <button id="spin" aria-pressed="false">Spin</button>
          </div></details>
        </div>
      </div>
      <div id="atom-detail" role="status" aria-live="polite"></div>
      ${picture ? diagramKey('model') : ''}
      <p class="note">This model shows one calculated conformation. Other shapes may be lower in energy. ${r.unspecified?'Unspecified stereochemistry is illustrated by one possible arrangement. ':''}The axes belong to this model. They do not set chemical numbering.</p>
      <details><summary>Formula and source</summary>${properties(r)}</details></section>${what}`;
    try {
      const engine=await load3D();
      if (!out.isConnected || disposed) return;
      const box=$('#viewer');
      viewer=engine.createViewer(box,{backgroundColor:'#f7faf9',antialias:true});
      const model=viewer.addModel(r.sdf,'sdf',{keepH:true}), all=model.selectedAtoms({});
      if (!all.length || !box.querySelector('canvas')) throw Error('WebGL unavailable');
      const atoms=all.filter(a=>a.elem!=='H');
      const mapped=atoms.length>0 && atoms.length===picture?.xy.length &&
        (!picture.elements || atoms.every((a,i)=>a.elem===picture.elements[i]));
      const atomFor=new Map(atoms.map((a,i)=>[a.index,i]));
      const draw=()=>{
        viewer.setStyle({},STYLES[style]);
        if (!hydrogen) viewer.setStyle({elem:'H'},{});
        viewer.removeAllLabels();
        if (labels) for (const a of atoms) if (a.elem!=='C' && a!==atoms[pick])
          viewer.addLabel(a.elem,{position:a,fontSize:15,fontColor:'black',backgroundColor:'white',backgroundOpacity:.9,inFront:true});
        if (pick>=0) {
          const a=atoms[pick];
          viewer.addStyle({index:a.index},{sphere:{scale:style==='fill'?1.12:.44,color:'#f4b647'}});
          viewer.addLabel(label(a,pick),{position:a,fontSize:17,fontColor:'#172c31',backgroundColor:'#ffe29d',
            backgroundOpacity:1,borderColor:'#17323b',borderThickness:1,inFront:true});
        }
        viewer.render();
      };
      function select(i) {
        pick=i;
        const a=atoms[i];
        $('#atom-select').value=String(i);
        out.querySelectorAll('[data-atom]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.atom===i));
        box.setAttribute('aria-label','Rotatable model of '+r.title+(a?', selected '+full(a,i):''));
        if (a) {
          const others=a.bonds.filter(j=>atomFor.has(j)).map(j=>label(atoms[atomFor.get(j)],atomFor.get(j)));
          const hs=a.bonds.filter(j=>all[j]?.elem==='H').length;
          $('#atom-detail').textContent=full(a,i)+' ('+label(a,i)+') · Bonded to '+
            [...others,...(hs?[hs+' hydrogen'+(hs===1?'':'s')]:[])].join(', ')+'.';
        } else $('#atom-detail').textContent='Atom numbers link the two views. They are separate from IUPAC locants.';
        draw();
      }
      if (mapped) {
        $('#atom-picker').innerHTML=`<label for="atom-select">Locate an atom</label>
          <select id="atom-select"><option value="-1">No selection</option>
            ${atoms.map((a,i)=>`<option value="${i}">${esc(full(a,i))}</option>`).join('')}</select>`;
        $('#atom-select').onchange=e=>select(+e.target.value);
        $('.atom-flat').insertAdjacentHTML('beforeend',picture.xy.map(([x,y],i)=>
          `<button class="atom-hit" aria-label="${esc(label(atoms[i],i))} · Locate ${esc(full(atoms[i],i))}" aria-pressed="false" data-atom="${i}" style="left:${x/3.4}%;top:${y/3.4}%"><span>${esc(label(atoms[i],i))}</span></button>`).join(''));
        out.querySelectorAll('[data-atom]').forEach(b=>b.onclick=()=>select(+b.dataset.atom));
        viewer.setClickable({index:atoms.map(a=>a.index)},true,a=>{if (atomFor.has(a.index)) select(atomFor.get(a.index));});
        select(-1);
      } else {
        $('.molecule-study > p').textContent='Drag to rotate the model. The two files could not be matched atom by atom.';
        draw();
      }
      viewer.zoomTo();viewer.render();
      const initial=viewer.getView().slice();
      function spin(yes) {
        spinning=yes;viewer.spin(yes?'y':false);
        $('#spin').setAttribute('aria-pressed',yes);$('#spin').textContent=yes?'Stop spin':'Spin';
      }
      out.querySelectorAll('[data-axis]').forEach(b=>b.onclick=()=>{spin(false);viewer.setView(aligned(initial,b.dataset.axis));viewer.render();});
      out.querySelectorAll('[data-st]').forEach(b=>b.onclick=()=>{
        style=b.dataset.st;out.querySelectorAll('[data-st]').forEach(x=>x.setAttribute('aria-pressed',x===b));draw();
      });
      out.querySelectorAll('[data-rotate]').forEach(b=>b.onclick=()=>{spin(false);viewer.rotate(+b.dataset.rotate,'y');viewer.render();});
      out.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>{viewer.zoom(+b.dataset.zoom);viewer.render();});
      $('#hyd').onclick=e=>{hydrogen=!hydrogen;e.target.textContent=hydrogen?'Hide H':'Show H';draw();};
      $('#lbl').onclick=e=>{labels=!labels;e.target.setAttribute('aria-pressed',labels);draw();};
      $('#spin').onclick=()=>spin(!spinning);
      $('#reset').onclick=()=>{spin(false);viewer.setView(initial.slice());viewer.render();};
    } catch {
      if (out.isConnected && !disposed) fallback('A 3D view is unavailable in this browser. You can still study the structure below.');
    }
  }
  if (only2d) fallback('This record has no three-dimensional coordinates.');
  else if (no3d) fallback('Your display preference hides the 3D model.',true);
  else await start();
  return {clear:cleanup};
}
