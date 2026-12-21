import { searchKey, matcher } from './search.js';
import { esc } from './md.js';

// Question, alternate wording, concept, worked example, and next activity.
export const decisions = [
  ['Where do curved arrows start?', 'proton transfer source destination lone pair arrow pushing', 6,
    'Start at an electron pair in a bond or on an atom. In proton transfer the base donates a pair as the original bond to H breaks.', '#/mech/intro','Learn curved arrows'],
  ['Why can a higher peak have a smaller barrier?', 'local activation energy transition state kinetics reaction coordinate rate determining step', 6,
    'Measure each rise from the minimum immediately before it. A step starting high on the plot can have a small local barrier.', '#/energy/barriers','Compare local barriers'],
  ['Why does SN2 cause inversion?', 'inversion walden inversion backside attack nucleophilic substitution sn2 sₙ2', 7,
    'In an SN2 reaction at a stereocenter, the nucleophile approaches opposite the leaving group. The other three substituents flip as the new bond forms.', '#/mech/sn2','Draw an SN2 mechanism'],
  ['What changes in a chair flip?', 'ring flip cyclohexane conformations axial equatorial conformational analysis', 4,
    'An axial methyl group pointing up becomes equatorial after the flip. It still points up, so the cis or trans relationship is preserved.', '#/chairs','Try a chair flip'],
  ['How many NMR signals should I expect?', 'signal count number of signals proton nmr 1h nmr equivalent hydrogens spectroscopy', 15,
    'In propane the two end methyl groups are equivalent. They contribute one proton environment. The middle CH₂ contributes another, giving two environments.', '#/spec/count','Count proton signals'],
  ['Which butane conformer is more stable?', 'newman projection gauche anti dihedral angle rotational energy', 4,
    'Look along the central bond of butane. At 180° the methyl groups are farther apart than at 60°. The anti conformer has lower energy than the gauche conformer.', '#/butane','Rotate butane'],
  ['Where does HBr add to an alkene?', 'markovnikov addition hydrobromination predict product alkenes', 8,
    'For propene with HBr under ionic conditions, adding H to the terminal carbon gives the more stable secondary carbocation. Bromide then bonds to the middle carbon.', '#/rxn/predict/hbr','Predict the product with HBr']
];
export const searchHref = q => '#/search/' + encodeURIComponent(q);

export function buildIndex({pages,guide,mechs,rxn,ranks,reagents,cards,spectra,glossary}) {
  const entries = [], words = new Set();
  function add(href,label,type,other = '',detail = '') {
    const name = searchKey(label), key = searchKey([label,other,detail].join(' '));
    entries.push({ href,label,type,name,key,detail });
    if (type !== 'Card') for (const word of (name+' '+searchKey(other)).match(/[a-z]{5,}/g) || []) words.add(word);
  }
  for (const [question,aliases,topic,example,href,label] of decisions) {
    add(href,label,'Try it',question + ' ' + aliases);
    add('#/ch/'+topic,question,'Worked example',aliases,example);
  }
  for (const [h,l] of pages) add(h,l,'Page');
  for (const c of guide.chapters) add('#/ch/'+c.number, c.number + '. ' + c.title,'Topic',
    ['topic '+c.number, 'chapter '+c.number, c.objective, ...c.takeaways].join(' '));
  for (const line of glossary.split('\n')) {
    const [,term,meaning,ref] = line.split('|').map(x=>x.trim());
    const n = Number(ref?.match(/chapters\/(\d+)/)?.[1]);
    if (n && term && meaning) add('#/ch/'+n,term,'Definition','',meaning);
  }
  for (const m of mechs) add('#/mech/'+m.id,m.title,'Mechanism',m.id);
  for (const x of rxn.predict) add('#/rxn/predict/'+x.id,x.type+' · '+x.sname+' + '+x.reagents,'Predict',x.id);
  for (const x of rxn.synth) add('#/studio/'+x.id,x.title,'Synthesis route',x.sname+' '+x.tname);
  for (const cat of new Set(ranks.map(r=>r.cat))) add('#/rank/'+encodeURIComponent(cat),cat,'Ranking');
  for (const m of spectra) if (m.use === 'nmr') add('#/spec/nmr/'+m.id,'¹H NMR · '+m.name,'Spectrum','proton NMR');
  for (const r of reagents) add('#/reagents',r.r,'Reagent','',r.does);
  for (const c of cards) if (!c.kind) add('#/review/item/'+encodeURIComponent(c.id),c.front,'Card','',c.back);
  return { entries, words };
}

// Suggest only after a failed word search. Never autocorrect a formula,
// charge, stereochemical label or locant to another chemical.
function near(word,q) {
  if (Math.abs(word.length-q.length)>1) return false;
  let i=0;
  while (i<word.length && word[i]===q[i]) i++;
  if (word.length!==q.length) return word.length>q.length ? word.slice(i+1)===q.slice(i) : q.slice(i+1)===word.slice(i);
  return word.slice(i+1)===q.slice(i+1) ||
    (word[i]===q[i+1] && word[i+1]===q[i] && word.slice(i+2)===q.slice(i+2));
}
export function lookup(index, query) {
  const q = searchKey(query.trim());
  if (!q) return { hits:[],suggestion:null };
  const score = x => x.name===q ? 0 : x.type==='Try it' ? 1 : x.type==='Worked example' ? 2 :
    x.name.startsWith(q) ? 3 : x.name.includes(q) ? 4 : 5;
  const hits = index.entries.filter(x=>x.key.includes(q)).sort((a,b)=>score(a)-score(b));
  const suggestion = !hits.length && /^[a-z]{5,30}$/.test(q) ? [...index.words].find(word=>near(word,q)) : null;
  return { hits, suggestion };
}
export function decisionLinks() {
  return `<details class="decide"><summary>Help me choose</summary>${decisions.map(([question,,topic,example,href,label])=>
    `<details><summary>${esc(question)}</summary><a href="#/ch/${topic}">Review Topic ${topic}</a>
     <p><b>Worked example</b> · ${esc(example)}</p><a class="btn" href="${href}">${esc(label)}</a></details>`).join('')}</details>`;
}
export function searchPage(index,q) {
  const { hits, suggestion } = lookup(index,q);
  const hl = matcher(q).highlight;
  const row = x => `<li><a href="${esc(x.href)}">${hl(x.label)}</a> <small class="muted">${x.type}</small>
    ${x.detail && x.type === 'Card' ? `<details><summary>Show answer</summary>${hl(x.detail)}</details>` :
      x.detail ? `<p>${hl(x.detail)}</p>` : ''}</li>`;
  const groups = Object.groupBy(hits,x=>x.type);
  return `<h1>Search</h1>
    <form id="search-again" class="row"><input id="search-input" aria-label="Search everything" type="search" value="${esc(q)}" required><button class="pri">Search</button></form>
    ${!q ? decisionLinks() : !hits.length ? `<p>No results for “${esc(q)}”. ${suggestion ? `Did you mean <a href="${searchHref(suggestion)}">${esc(suggestion)}</a>?` : 'Try a shorter term or check the spelling.'}</p>${decisionLinks()}` :
      `<p>${hits.length} ${hits.length === 1 ? 'result' : 'results'} for “${esc(q)}”</p>
      ${Object.entries(groups).map(([group,items])=>`<section class="card"><h2>${group} · ${items.length}</h2>
        <ul class="search-results">${items.slice(0,12).map(row).join('')}</ul>${items.length > 12 ?
          `<details><summary>Show ${items.length-12} more</summary><ul class="search-results">${items.slice(12).map(row).join('')}</ul></details>` : ''}</section>`).join('')}`}`;
}
export function finder(getIndex) {
  if (document.querySelector('dialog[open]')) return;
  const d = document.createElement('dialog');
  d.className = 'finder'; d.setAttribute('aria-label','Search');
  d.innerHTML = `<div class="row"><input id="fq" type="search" aria-label="Search topics and activities" autocomplete="off" placeholder="Topic, reaction or question" aria-controls="fres">
    <button id="find-close">Close</button></div><p class="row"><a id="find-all" class="btn" href="#/search">Search all results</a><span role="status" id="find-msg"></span></p>
    <ul id="fres" aria-label="Suggestions"></ul><p class="note">Use the arrow keys to choose a result, Enter to open it or Esc to close.</p>`;
  document.body.append(d); d.showModal();
  const inp = d.querySelector('#fq'), ul = d.querySelector('#fres'), msg = d.querySelector('#find-msg');
  let items = [], sel = -1;
  const paint = () => {
    ul.innerHTML = items.map(({href,label,type},i)=>`<li><a href="${esc(href)}"${i===sel ? ' class="sel" aria-current="true"' : ''}>${esc(label)}<small>${type}</small></a></li>`).join('');
    if (sel>=0) ul.querySelector('.sel').scrollIntoView({block:'nearest'});
  };
  inp.oninput = async () => {
    const q = inp.value.trim();
    d.querySelector('#find-all').href = q ? searchHref(q) : '#/search';
    items = []; sel = -1; paint(); msg.textContent = q ? 'Searching…' : '';
    if (!q) return;
    const index = await getIndex();
    if (!d.open || inp.value.trim() !== q) return;
    const { hits,suggestion } = lookup(index,q);
    items = hits.slice(0,12).map(hit=>['Definition','Worked example','Reagent'].includes(hit.type)
      ? {...hit,href:searchHref(hit.label)} : hit);
    if (suggestion) items.push({href:searchHref(suggestion),label:'Did you mean '+suggestion+'?',type:'Suggestion'});
    msg.textContent = hits.length ? hits.length + (hits.length === 1 ? ' result' : ' results') : 'No exact results';
    sel = items.length ? 0 : -1; paint();
  };
  inp.onkeydown = e => {
    if (e.isComposing) return;
    if (e.key==='Escape') { e.preventDefault(); d.close(); return; }
    if (['ArrowDown','ArrowUp'].includes(e.key) && items.length) {
      e.preventDefault(); sel = (sel+(e.key==='ArrowDown'?1:-1)+items.length)%items.length; paint();
    } else if (e.key==='Enter') {
      e.preventDefault();
      location.hash = items[sel]?.href || d.querySelector('#find-all').hash;
      d.close();
    }
  };
  d.onclick = e => { if (e.target.closest('a,button')) d.close(); };
  d.onclose = () => d.remove();
}


// Shared by tab titles, bookmark links, Today and Practice. Do not include
// the identity of an unknown in a structure identification puzzle.
export function activityInfo(page,args,{reaction,spectra,nmrId,synthesis,title,hash}) {
  const [mode,id] = args;
  const info = { title, href:hash, resume: ['butane','chairs'].includes(page) ||
    (['workshop','ch','path','mech','spec','rank','rxn','studio','retro'].includes(page) && !!mode && id !== 'watch') };
  if (page === 'rxn' && reaction) {
    info.bookmark = mode === 'synth' ? reaction.title : reaction.sname + ' + ' + reaction.reagents;
    info.title = (mode === 'synth' ? 'Synthesis' : 'Predict the product') + ' · ' + info.bookmark;
    info.href = '#/rxn/' + mode + '/' + reaction.id;
  } else if (page === 'spec') {
    const names = { measured:'Model vs. measured spectra', nmr:'¹H NMR assignment', count:'Count NMR signals', ir:'IR bands', ms:'Mass spectra', sid:'Structure ID' };
    info.title = names[mode] || title;
    if (mode==='measured' && id && /^[a-z0-9-]+$/.test(id)) info.title+=' · '+id.replace(/^1-1-/,'1,1-');
    if (mode === 'nmr' && nmrId) {
      const m = spectra.find(x=>x.id === nmrId);
      if (m) {
        info.title += ' · ' + m.name;
        info.bookmark = m.name;
        info.href = '#/spec/nmr/' + m.id;
      }
    } else if (mode === 'sid' && id) {
      const k = spectra.filter(m=>m.use === 'puzzle').findIndex(x=>x.id === id);
      if (k>=0) info.title += ' · Puzzle ' + (k+1);
    } else if (mode === 'count' && id === 'draw') info.title += ' · Your drawing';
  } else if (page === 'ch' && mode) info.title = 'Topic ' + mode + ' · ' + title;
  else if (page === 'rank' && mode) info.title = 'Rank it · ' + decodeURIComponent(mode);
  else if (page === 'mech' && mode) info.title = (id === 'watch' ? 'Watch' : 'Push arrows') + ' · ' + title;
  else if (page === 'studio' && mode) info.title = 'Synthesis · ' + (synthesis.find(x=>x.id===mode)?.title || title);
  return info;
}
