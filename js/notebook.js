import { same, chooseLocal, mergeList, resolve, observeRace } from './reconcile.js';
import { persist } from './persistence.js';
// Synthesis notebook, loaded on first use by app.js. Entries stay in this browser (localStorage key
// hydride-seek-notebook) and travel in the progress file. Each entry: a target, its disconnections, the route
// (reagent, product, mechanism family and mechanism for each step), and a strategy note. It links to the matching
// mechanisms and reagents, exports as Markdown or a printable page, and can become a review card.
export const KEY = 'hydride-seek-notebook';
let draft = null, baseRaw;
const ok = e => e && typeof e.id === 'string' && typeof e.target === 'string';
function entries(raw) {
  try { const x=JSON.parse(raw); return Array.isArray(x?.entries) ? x.entries.filter(ok) : []; }
  catch { return []; }
}
const read = () => {
  if (draft) return [...draft];
  try { baseRaw=localStorage.getItem(KEY); } catch { baseRaw=null; }
  return entries(baseRaw);
};
const remember=observeRace(KEY,before=>{ baseRaw=before; write(entries(previous)); });
let previous;
const write = list => persist('notebook', () => {
  draft=list;
  const raw=localStorage.getItem(KEY);
  const next=baseRaw===raw ? list : mergeList(entries(baseRaw),list,entries(raw),x=>x.id,
    (id,b,l,r)=>resolve(b,l,r,'notebook entry '+id));
  const serialized=JSON.stringify({v:1,entries:next});
  localStorage.setItem(KEY,serialized);
  remember(raw,serialized);
  baseRaw=previous=serialized;
  draft=null;
}, () => write(draft));
const clip = (s, n) => String(s ?? '').slice(0, n);
const step = s => ({ r: clip(s?.r, 200), p: clip(s?.p, 200), fam: clip(s?.fam, 12), mech: clip(s?.mech, 40), note: clip(s?.note, 300) });
/** Clean an entry (from a form, another page or a progress file). */
export function tidy(e) {
  const now = Date.now();
  return { id: clip(e.id, 40) || 'n' + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36), t: +e.t || now, u: +e.u || now,
    target: clip(e.target, 200), smiles: clip(e.smiles, 300), disc: clip(e.disc, 3000), strategy: clip(e.strategy, 5000), src: clip(e.src, 60),
    ...(e.repair ? {repair:{
      step:Number.isInteger(e.repair.step) && e.repair.step>=0 && e.repair.step<Math.min(30,e.steps?.length || 0)?e.repair.step:null,
      mistake:clip(e.repair.mistake,500),fix:clip(e.repair.fix,500),why:clip(e.repair.why,800)
    }} : {}),
    steps: (Array.isArray(e.steps) ? e.steps : []).slice(0, 30).map(step) };
}
export const all = () => read().sort((a, b) => b.u - a.u);
export const get = id => read().find(e => e.id === id);
export function add(e) { const x = tidy({ ...e, id: '', t: 0, u: 0 }); const l = read(); l.push(x); write(l); return x.id; }
export function update(id, patch, expected) {
  const l=read(), i=l.findIndex(e=>e.id===id);
  if (expected && !same(l[i],expected) && !chooseLocal('this notebook entry')) return null;
  if (i<0 && !expected) return false;
  const changed=tidy({...(expected || l[i]),...patch,id,u:Date.now()});
  if (i<0) l.push(changed); else l[i]=changed;
  return write(l);
}
export function remove(id,expected) {
  const l=read();
  if (expected && !same(l.find(e=>e.id===id),expected) && !chooseLocal('this entry, which you are deleting')) return;
  write(l.filter(e=>e.id!==id));
}
export const clear = () => persist('notebook', () => {
  draft = []; localStorage.removeItem(KEY); draft = null;
}, clear);
/** For the progress file. */
export const exportAll = () => ({ v: 1, entries: read() });
/** From a progress file: entries are added, and an entry with the same id is replaced if the file's copy is newer. Returns how many changed. */
export function importAll(x) {
  const l = read(); let n = 0;
  for (const e of (Array.isArray(x?.entries) ? x.entries : []).filter(ok)) {
    const i = l.findIndex(y => y.id === e.id), t = tidy(e);
    if (i < 0) { l.push(t); n++; } else if (t.u > l[i].u) { l[i] = t; n++; }
  }
  write(l); return n;
}

/** Reagents in the catalog that a step's reagent text names (by the part of the catalog name before any parenthesis). */
export function reagentLinks(text, reagents) {
  const t = text.toLowerCase();
  return reagents.filter(r => { const n = r.r.split(' (')[0].split(',')[0].trim().toLowerCase(); return n.length > 2 && t.includes(n); }).slice(0, 3);
}
/** Markdown for one entry. names: { fam: code → label, mech: id → title }. */
export function toMarkdown(e, names = { fam: {}, mech: {} }) {
  const out = [`## ${e.target || 'Untitled target'}`, ''];
  if (e.smiles) out.push(`SMILES: \`${e.smiles}\``, '');
  if (e.disc.trim()) out.push('### Disconnections', '', ...e.disc.split('\n').filter(l => l.trim()).map(l => `- ${l.trim()}`), '');
  if (e.steps.length) {
    out.push('### Route', '');
    e.steps.forEach((s, k) => {
      const tags = [names.fam[s.fam], names.mech[s.mech]].filter(Boolean).join('; ');
      out.push(`${k + 1}. ${s.r ? `${s.r} → ` : ''}${s.p || '?'}${tags ? ` (${tags})` : ''}${s.note ? `. ${s.note}` : ''}`);
    });
    out.push('');
  }
  if (e.strategy.trim()) out.push('### Strategy', '', e.strategy.trim(), '');
  if (e.repair) out.push('### '+repairLabel(e),'','Tried · '+e.repair.mistake,'','Correction · '+e.repair.fix,'','Why · '+e.repair.why,'');
  out.push(`_Saved ${new Date(e.u).toLocaleDateString('en-CA')} in Isomentor (study notes; not checked by a chemist)._`, '');
  return out.join('\n');
}
/** A review card's front and back for an entry. */
export function toCard(e) {
  const route = e.steps.filter(s => s.r || s.p).map(s => (s.r ? s.r + ' → ' : '') + s.p).join('; ');
  return { front: `Plan a synthesis of ${e.target}${e.steps[0]?.p && !e.steps[0].r ? ` from ${e.steps[0].p}` : ''}.`, back: [route, e.strategy.trim()].filter(Boolean).join(' Strategy: ') || 'See your notebook.' };
}

function repairLabel(e) {
  const k=e.repair?.step;
  return k==null?'Review a step':'Review row '+(k+1)+' · '+(e.steps[k]?.p || 'product');
}
export function repairCard(e) {
  const a=e.repair;
  if (!a || !e.steps[a.step] || ![a.mistake,a.fix,a.why].every(t=>t.trim())) return null;
  const link=`[Return to row ${a.step+1}](#/notebook/${e.id}/repair)`;
  return {front:`Plan ${e.target || 'this synthesis'} · row ${a.step+1}. I tried “${a.mistake.trim()}”. What would you change, and why?`,
    back:`${a.fix.trim()} — ${a.why.trim()} ${link}`};
}
function repairBox(e,mode,esc) {
  const a=e.repair || {};
  return `<details id="nb-repair"${mode==='repair'?' open':''}><summary>Turn a mistake into a review card</summary>
    <p>Choose the row that needed a correction. The front of your card shows only your first idea. The answer includes the repair and the reason.</p>
    <label>Notebook row <select id="nb-step"><option value="">Choose a row…</option>${e.steps.map((s,k)=>`<option value="${k}" ${k===a.step?'selected':''}>${k+1} · ${esc(s.p || s.r || 'Untitled')}</option>`).join('')}</select></label>
    <label>What did you try? <textarea id="nb-mistake" rows="2" maxlength="500">${esc(a.mistake || '')}</textarea></label>
    <label>Corrected step <textarea id="nb-fix" rows="2" maxlength="500">${esc(a.fix || '')}</textarea></label>
    <label>Why does the correction work? <textarea id="nb-why" rows="2" maxlength="800">${esc(a.why || '')}</textarea></label>
    <button id="nbrepaircard">Make a correction card</button><div id="nb-card-status" role="status"></div></details>`;
}

// ---------- pages ----------
const $ = s => document.querySelector(s);
let names = null;
const famOpts = (fams, v, esc) => `<option value="">family…</option>${Object.entries(fams).map(([k, f]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(f.label)}</option>`).join('')}`;
const mechOpts = (mechs, v, esc) => `<option value="">mechanism…</option>${mechs.map(m => `<option value="${m.id}"${m.id === v ? ' selected' : ''}>${esc(m.title)}</option>`).join('')}`;

export async function render([id, mode], ctx) {
  const { esc, hySays, molImg } = ctx, [syn, mechs] = await Promise.all([ctx.synthData(), ctx.mechList()]);
  names = { fam: Object.fromEntries(Object.entries(syn.fams).map(([k, f]) => [k, f.label])), mech: Object.fromEntries(mechs.map(m => [m.id, m.title])) };
  if (!id) {
    const list = all();
    return `<h1>📓 Synthesis notebook</h1>${hySays('Keep the routes you plan here: the target, how you cut it apart, each step and why. Only this browser keeps them; the progress file carries them to another device.', 'happy', 64)}
      <div class="row"><button class="pri" id="nbnew">New entry</button>${list.length ? '<button id="nbmd">Download all as Markdown</button><a class="btn" href="#/notebook/all/print">Print all</a>' : ''}<a class="btn" href="#/studio">Synthesis studio</a></div>
      ${list.length ? `<div class="grid">${list.map(e => `<a class="tile" href="#/notebook/${e.id}"><b>${esc(e.target || 'Untitled target')}</b><small>${e.steps.filter(s => s.r).length} step${e.steps.filter(s => s.r).length === 1 ? '' : 's'} · ${new Date(e.u).toLocaleDateString('en-CA')}</small></a>`).join('')}</div>`
        : '<p class="muted">No entries yet. Start one here, or press “Save to my notebook” in the synthesis studio.</p>'}`;
  }
  if (mode === 'print') {
    const list = id === 'all' ? all() : [get(id)].filter(Boolean);
    if (!list.length) return null;
    return `<div class="nbprint"><p class="noprint row"><button class="pri" id="nbprintgo">Print</button><a class="btn" href="#/notebook${id === 'all' ? '' : '/' + id}">Back</a></p>
      ${list.map(e => `<article class="nbentry"><h2>${esc(e.target || 'Untitled target')}</h2>${e.smiles ? molImg(e.smiles, e.target, 160) + `<p><code>${esc(e.smiles)}</code></p>` : ''}
        ${e.disc.trim() ? `<h3>Disconnections</h3><ul>${e.disc.split('\n').filter(l => l.trim()).map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
        ${e.steps.length ? `<h3>Route</h3><ol>${e.steps.map(s => `<li>${s.r ? esc(s.r) + ' → ' : ''}${esc(s.p || '?')}${s.fam || s.mech ? ` <small>(${esc([names.fam[s.fam], names.mech[s.mech]].filter(Boolean).join('; '))})</small>` : ''}${s.note ? `. ${esc(s.note)}` : ''}</li>`).join('')}</ol>` : ''}
        ${e.repair?`<h3>${esc(repairLabel(e))}</h3><p>Tried · ${esc(e.repair.mistake)}</p><p>Correction · ${esc(e.repair.fix)}</p><p>Why · ${esc(e.repair.why)}</p>`:''}
        ${e.strategy.trim() ? `<h3>Strategy</h3><p>${esc(e.strategy).replace(/\n/g, '<br>')}</p>` : ''}</article>`).join('')}
      <p class="note">Study notes from Isomentor. Not checked by a chemist.</p></div>`;
  }
  const e = get(id); if (!e) return null;
  const links = [...new Map(e.steps.flatMap(s => reagentLinks(s.r, ctx.reagents)).map(r => [r.r, r])).values()];
  const mlinks = [...new Set(e.steps.map(s => s.mech || syn.fams[s.fam]?.mech).filter(m => m && names.mech[m]))];
  return `<p class="crumbs"><a href="#/notebook">Notebook</a>${e.src ? ` · from <a href="#/${e.src.startsWith('retro:') ? 'retro' : 'studio'}/${esc(e.src.split(':')[1])}">${e.src.startsWith('retro:') ? 'open retrosynthesis' : 'the route view'}</a>` : ''}</p>
    ${e.src==='synth:s_cishex'?'<p><a href="#/ch/11">Return to Topic 11</a> · <a href="#/studio/s_cishex/variant">Try another alkene</a></p>':''}
    <h1>${esc(e.target || 'Untitled target')}</h1>
    <div class="card nbform">
      <label>Target <input id="nbtarget" value="${esc(e.target)}" placeholder="name of the target"></label>
      <label>SMILES (optional) <input id="nbsmiles" value="${esc(e.smiles)}" placeholder="for a picture, e.g. CC(=O)c1ccccc1"></label>
      ${e.smiles ? `<p>${molImg(e.smiles, e.target, 140)}</p>` : ''}
      <label>Disconnections, one per line <textarea id="nbdisc" rows="3" placeholder="Which bonds do you cut, and what do they come from?">${esc(e.disc)}</textarea></label>
      <h3>Route</h3><datalist id="nbreag">${ctx.reagents.map(r => `<option value="${esc(r.r)}">`).join('')}</datalist>
      <ol class="nbsteps">${e.steps.map((s, k) => `<li><div class="nbrow">
        <input data-k="${k}" data-f="r" list="nbreag" value="${esc(s.r)}" placeholder="${k ? 'reagent' : 'reagent (blank for the start)'}" aria-label="Step ${k + 1} reagent">
        <input data-k="${k}" data-f="p" value="${esc(s.p)}" placeholder="product" aria-label="Step ${k + 1} product">
        <select data-k="${k}" data-f="fam" aria-label="Step ${k + 1} mechanism family">${famOpts(syn.fams, s.fam, esc)}</select>
        <select data-k="${k}" data-f="mech" aria-label="Step ${k + 1} mechanism">${mechOpts(mechs, s.mech, esc)}</select>
        <input data-k="${k}" data-f="note" value="${esc(s.note)}" placeholder="note" aria-label="Step ${k + 1} note">
        <button class="link" data-del="${k}" aria-label="Remove step ${k + 1}">Remove</button></div></li>`).join('')}</ol>
      <button id="nbadd">Add a step</button>
      <label>Strategy <textarea id="nbstrat" rows="4" placeholder="Why this order? What would go wrong otherwise?">${esc(e.strategy)}</textarea></label>
      ${repairBox(e,mode,esc)}
      <p class="muted" id="nbsaved"  aria-live="polite">${draft ? 'Only in this tab. Export or retry saving.' : 'Saved in this browser as you type.'}</p>
    </div>
    ${links.length || mlinks.length ? `<div class="card"><h3 style="margin-top:0">Linked</h3><p>${[...mlinks.map(m => `<a href="#/mech/${m}">⚙ ${esc(names.mech[m])}</a>`), ...links.map(r => `<a href="#/search/${encodeURIComponent(r.r.split(' (')[0])}">🧪 ${esc(r.r)}</a>`)].join(' · ')}</p></div>` : ''}
    <div class="row"><button id="nbmd1">Download Markdown</button><a class="btn" href="#/notebook/${e.id}/print">Printable page</a><button id="nbcard">Make a review card</button><button id="nbdel" class="ghost">Delete entry</button></div>
    <p class="note">Notebook entries are your own notes: nothing here is checked.</p>`;
}

const download = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/markdown' })); a.download = name; a.click(); };
export function after([id, mode], ctx) {
  if (!id) {
    $('#nbnew').onclick = () => { location.hash = '#/notebook/' + add({ target: '', steps: [{ r: '', p: '', note: 'starting material' }, { r: '', p: '' }] }); };
    const md = $('#nbmd'); if (md) md.onclick = () => download('isomentor-notebook.md', '# Synthesis notebook\n\n' + all().map(e => toMarkdown(e, names)).join('\n'));
    return;
  }
  if (mode === 'print') { const b = $('#nbprintgo'); if (b) b.onclick = () => print(); return; }
  let e = get(id); if (!e) return;
  const edit=patch=>{
    if (update(id,patch,e)===null) {
      if (!get(id)) location.hash='#/notebook'; else ctx.show();
      return;
    }
    e=get(id);
  };
  const saved = () => { if ($('#nbsaved')) $('#nbsaved').textContent = draft ? 'Only in this tab. Export or retry saving.' : 'Saved.'; };
  const field = (sel, f) => { const el = $(sel); el.oninput = () => { edit({ [f]: el.value }); saved(); }; };
  field('#nbtarget', 'target'); field('#nbdisc', 'disc'); field('#nbstrat', 'strategy');
  const mark=()=>{
    const k=e.repair?.step;
    document.querySelectorAll('.nbsteps>li').forEach((el,i)=>el.classList.toggle('repair-row',k===i));
    if (mode==='repair' && k!=null) requestAnimationFrame(()=>document.querySelector('.repair-row')?.scrollIntoView({block:'center'}));
  };
  mark();
  for (const name of ['step','mistake','fix','why']) {
    const input=$('#nb-'+name);
    input[name==='step'?'onchange':'oninput']=()=>{
      const value=name==='step'?input.value===''?null:Number(input.value):input.value;
      edit({repair:{...e.repair,[name]:value}});saved();
      if (name==='step') mark();
      $('#nb-card-status').textContent='';
    };
  }
  $('#nbrepaircard').onclick=()=>{
    const c=repairCard(e);
    $('#nb-card-status').innerHTML=!c?'Choose a row and complete all three fields.':
      ctx.addOwnCard(c.front,c.back)?'Saved. <a href="#/review/deck/own">Review your cards</a>':'This prompt is already in your cards.';
  };
  $('#nbsmiles').onchange = ev => { edit({ smiles: ev.target.value.trim() }); ctx.show(); };
  document.querySelectorAll('.nbsteps [data-f]').forEach(el => { el[el.tagName === 'SELECT' ? 'onchange' : 'oninput'] = () => {
    const cur = e, steps = cur.steps.map((s, k) => k === Number(el.dataset.k) ? { ...s, [el.dataset.f]: el.value } : s);
    edit({ steps }); saved();
    const k=Number(el.dataset.k),s=steps[k];
    $('#nb-step').options[k+1].textContent=(k+1)+' · '+(s.p || s.r || 'Untitled');
    if (el.tagName === 'SELECT') ctx.show(); }; });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const i=Number(b.dataset.del),k=e.repair?.step;
    edit({steps:e.steps.filter((_,j)=>j!==i),...(k!=null?{repair:{...e.repair,step:i===k?null:k>i?k-1:k}}:{})});ctx.show(); });
  $('#nbadd').onclick = () => { edit({ steps: [...e.steps, { r: '', p: '' }] }); ctx.show(); };
  $('#nbmd1').onclick = () => { const cur = e; download(`${(cur.target || 'entry').replace(/[^\w-]+/g, '-').slice(0, 40)}.md`, toMarkdown(cur, names)); };
  $('#nbcard').onclick = () => { const c = toCard(e), made = ctx.addOwnCard(c.front, c.back); $('#nbsaved').textContent = made ? 'Added to your cards: it comes up in reviews.' : 'You already have a card for this target (or the entry is empty).'; };
  $('#nbdel').onclick = ev => { if (ev.target.dataset.sure) { remove(id,e); location.hash = '#/notebook'; } else { ev.target.dataset.sure = 1; ev.target.textContent = 'Tap again to delete'; } };
}
