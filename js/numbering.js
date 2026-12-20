// A bounded lesson on acyclic alkanes, not a general nomenclature engine.
// All examples have only methyl and ethyl branches off the preferred path.
import { parseSmiles } from './groups.js';
import { esc } from './md.js';
import { localName, drawing, nameKey } from './collection.js';

export const cases=[
  '2-methylpentane','2,2-dimethylbutane','2,3,5-trimethylhexane',
  '3-methylpentane','3-ethyl-2-methylhexane','2,2,4-trimethylpentane'
];
const roots=['','methane','ethane','propane','butane','pentane','hexane'];
const positionList=ns=>ns.join(', ');
export const difference=(a,b)=>a.findIndex((v,i)=>v!==b[i]);
export function numbering(smiles) {
  const {atoms}=parseSmiles(smiles),paths=[];
  const edges=atoms.flatMap((a,i)=>a.nb.filter(([j])=>j>i).map(([j])=>[i,j]));
  if (edges.length!==atoms.length-1 || atoms.some(a=>a.el!=='C' || a.nb.some(([,order])=>order!==1)))
    throw Error('This lesson covers open-chain alkanes only.');
  const terminals=atoms.flatMap((a,i)=>a.nb.length===1?[i]:[]);
  function extend(path) {
    const next=atoms[path.at(-1)].nb.map(([j])=>j).filter(j=>!path.includes(j));
    if (!next.length) paths.push(path);
    for (const j of next) extend([...path,j]);
  }
  for (const end of terminals) extend([end]);
  const longest=Math.max(...paths.map(p=>p.length));
  const scored=paths.filter(p=>p.length===longest).map(path=>{
    const branches=path.flatMap((i,k)=>atoms[i].nb.flatMap(([j])=>path.includes(j)?[]:[{loc:k+1,first:j}]));
    return {path,branches,locants:branches.map(b=>b.loc)};
  });
  const compare=(a,b)=>{
    if (a.locants.length!==b.locants.length) return b.locants.length-a.locants.length;
    const k=difference(a.locants,b.locants);
    return k<0?0:a.locants[k]-b.locants[k];
  };
  const best=scored.sort(compare)[0],locants=best.locants;
  const alternate=scored.find(x=>x.locants.length<locants.length);
  const reverse=locants.map(n=>longest+1-n).reverse();
  const groups={ethyl:[],methyl:[]};
  for (const {loc,first} of best.branches) {
    const count=atoms[first].nb.length;
    if (count>2 || atoms[first].nb.some(([j])=>!best.path.includes(j) && atoms[j].nb.length>1))
      throw Error('Branch outside the lesson.');
    groups[count===2?'ethyl':'methyl'].push(loc);
  }
  const pieces=Object.entries(groups).filter(([,ns])=>ns.length).map(([group,ns])=>
    ns.join(',')+'-'+['','','di','tri'][ns.length]+group);
  return {edges,path:best.path,locants,groups,reverse,alternate,first:difference(locants,reverse),
    name:pieces.join('-')+roots[longest],root:roots[longest]};
}

function diagram(x,xy,mode) {
  const path=mode==='reverse'?[...x.path].reverse():mode==='alternate'?x.alternate.path:x.path;
  const marked=mode!=='plain';
  const list=path.map(i=>xy[i].join(',')).join(' ');
  const ys=xy.map(v=>v[1]),top=Math.min(...ys)-32,bottom=Math.max(...ys)+32;
  const alt=marked?`Numbered chain with ${path.length} carbons. Branch positions are given below.`:
    'Unmarked bond-line drawing. Each corner or line end is a carbon. A description of the connections follows.';
  return `<svg viewBox="0 ${top} 340 ${bottom-top}" role="img" aria-label="${alt}">
    ${x.edges.map(([i,j])=>`<line x1="${xy[i][0]}" y1="${xy[i][1]}" x2="${xy[j][0]}" y2="${xy[j][1]}" stroke="currentColor" stroke-width="3.3" stroke-linecap="round"/>`).join('')}
    ${marked?`<polyline points="${list}" fill="none" stroke="var(--acc)" stroke-linejoin="round" stroke-width="8"/>
      ${path.map((i,k)=>`<g transform="translate(${xy[i].join(' ')})">
        <circle r="12" fill="var(--card)" stroke="var(--acc)" stroke-width="2"/>
        <text text-anchor="middle" y="5.6" font-size="16" font-weight="700" fill="currentColor">${k+1}</text></g>`).join('')}`:''}</svg>`;
}
const locants=(values,k)=>values.map((v,i)=>i===k?`<strong class="first-loc">${v}</strong>`:v).join(', ');
export async function render(args) {
  const n=Number(args[0] || 1),id=Number.isInteger(n) && n>=1 && n<=cases.length?n:1;
  const item=await localName(cases[id-1]),x=numbering(item.smiles),{xy}=await drawing(item.smiles);
  if (x.name!==item.name) throw Error('The structure and name key disagree.');
  const letters='ABCDEFGHIJKLMN';
  const links=x.edges.map(([i,j])=>letters[i]+'–'+letters[j]).join(', ');
  const next=id<cases.length?'#/chains/'+(id+1):'#/chains/1';
  const html=`<p class="crumbs"><a href="#/ch/4">Topic 4</a> · <a href="#/name">Naming</a> · Example ${id} of ${cases.length}</p>
    <h1>Which end is carbon 1?</h1>
    <p>Predict the systematic name. Compare the longest chains, then number the parent from each end.</p>
    <section class="card chain-study">
      <div><figure id="chain-sketch">${diagram(x,xy,'plain')}</figure>
        <details><summary>Read the bonds in words</summary>
          <p>Each letter represents a different carbon. Every listed connection is a single bond. Fill the remaining valences with hydrogen. Letters identify atoms only.</p><p>${links}</p></details>
        <div id="chain-toggle" class="row" hidden>
          <button data-chain="plain" aria-pressed="false">Unmarked</button>
          <button data-chain="parent" aria-pressed="true">Parent</button>
          <button data-chain="reverse" aria-pressed="false">Other end</button>
          ${x.alternate?'<button data-chain="alternate" aria-pressed="false">Other chain</button>':''}
        </div><div id="chain-reading" role="status"></div>
      </div>
      <form id="chain-guess">
        <label>Carbons in the parent chain<input type="number" min="1" max="12" id="chain-length" required></label>
        <label>Branch positions, in order<input placeholder="For example, 2,3" id="chain-positions" required pattern="[0-9]+(\\s*,\\s*[0-9]+)*" title="Use numbers separated by commas."></label>
        <label>Predict the name<input id="chain-name" autocomplete="off" autocapitalize="off" spellcheck="false" required maxlength="100"></label>
        <button class="pri">Compare my answer</button>
        <button type="button" id="chain-show">Show worked example</button>
        <p class="note">This exercise checks the systematic spelling locally. Your prediction stays on this page.</p>
      </form>
      <div id="chain-key" hidden></div>
    </section>
    <p class="note">These examples cover branched alkanes. For double bonds and principal functional groups, additional numbering rules apply. <a href="https://openstax.org/books/organic-chemistry/pages/3-4-naming-alkanes" target="_blank" rel="noopener noreferrer">Read the alkane rules</a>.</p>`;
  return {html,mount(host){
    const $=s=>host.querySelector(s);
    const form=$('#chain-guess'),key=$('#chain-key'),controls=$('#chain-toggle');
    function mark(mode) {
      $('#chain-sketch').innerHTML=diagram(x,xy,mode);
      controls.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.chain===mode));
      $('#chain-reading').textContent=mode==='plain'?'Count the corners and endpoints again.':
        mode==='alternate'?`Same length, only ${x.alternate.locants.length} branch instead of ${x.locants.length}.`:
        (mode==='reverse'?'From the other end':'Parent chain')+' · '+positionList(mode==='reverse'?x.reverse:x.locants);
    }
    controls.querySelectorAll('button').forEach(b=>b.onclick=()=>mark(b.dataset.chain));
    function reveal(graded) {
      const answers=[$('#chain-length').value,$('#chain-positions').value.trim(),$('#chain-name').value.trim()];
      const correct=[+answers[0]===x.path.length,answers[1].split(',').map(Number).join()===x.locants.join(),
        nameKey(answers[2])===nameKey(x.name)];
      form.hidden=true;controls.hidden=false;key.hidden=false;mark('parent');
      const result=(i,label)=>graded?`<p class="chain-eval">${label} · <b>${correct[i]?'Correct':'Review'}</b> · ${esc(answers[i])}</p>`:'';
      key.innerHTML=`<h2 tabindex="-1">${esc(x.name)}</h2>
        ${result(0,'Parent')}<p>The longest path has ${x.path.length} carbons, so the parent is <b>${x.root}</b>. ${x.alternate?'The other chain is just as long. Prefer the chain with more branches.':''}</p>
        ${result(1,'Positions')}
        <p>Parent · ${locants(x.locants,x.first)}<br>Other end · ${locants(x.reverse,x.first)}</p>
        <p>${x.first<0?'Both ends give the same positions. Either direction works here.':
          `The first difference is at position ${x.first+1} in the lists. Choose ${x.locants[x.first]} over ${x.reverse[x.first]}.`}</p>
        ${result(2,'Name')}
        <p>${x.groups.ethyl.length?'List ethyl before methyl in alphabetical order. ':''}${x.groups.methyl.length>1?'Use '+(x.groups.methyl.length===2?'di':'tri')+' for the '+x.groups.methyl.length+' methyl groups and include every position.':'The one-carbon branch is a methyl group.'}</p>
        <div class="row"><a class="btn pri" href="${next}">${id===cases.length?'Start again':'Next example'}</a>
        <button id="chain-retry">Try again</button><a href="#/mol/${encodeURIComponent(item.name)}">Find it in 3D</a></div>`;
      $('#chain-retry').onclick=()=>{form.reset();form.hidden=false;controls.hidden=true;key.hidden=true;key.replaceChildren();mark('plain');$('#chain-reading').textContent='';$('#chain-length').focus();};
      key.querySelector('h2').focus();
    }
    form.onsubmit=e=>{e.preventDefault();reveal(true);};
    $('#chain-show').onclick=()=>reveal(false);
  }};
}
