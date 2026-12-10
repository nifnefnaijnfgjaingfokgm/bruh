import { esc, inline, render } from './md.js';
import { S, save, reset, cardId, grade, preview, isDue, newToday, noteNew } from './store.js';
import { lookup, formula, load3D, STYLES } from './mol.js';

const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);

// Names that appear in the guide and open in the molecule viewer when tapped.
const MOLS = ['aniline', 'water', 'propene', 'cyclohexylamine', '1-propanol', '2-propanol', 'cyclohexane', '2-butanone',
  'tert-butanol', 'propylene oxide', 'methylcyclohexane', 'methyl bromide', 'methanol', 'glycine', 'cyclohex-2-en-1-one',
  'carbon dioxide', 'butanal', 'anisole', 'acetone', '2-butanol', '1-butyne', 'pyrrole', 'pyridine', 'benzene', 'phenol'];
const molRe = new RegExp('(?<![\\w-])(' + [...MOLS].sort((a, b) => b.length - a.length)
  .map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\w-])', 'gi');

// Link molecule names in rendered HTML, skipping tags and existing links.
function linkMols(html) {
  let inA = 0;
  return html.split(/(<[^>]+>)/).map(part => {
    if (part.startsWith('<')) { if (/^<a[\s>]/i.test(part)) inA++; else if (/^<\/a>/i.test(part)) inA--; return part; }
    return inA ? part : part.replace(molRe, m => `<a class="mol" href="#/mol/${encodeURIComponent(m.toLowerCase())}" title="See ${m} in 3D">${m}</a>`);
  }).join('');
}
const rich = s => linkMols(inline(s));

// ---- data ----
let guide, cards;
const loadData = () => Promise.all([
  fetch('guide/index.json').then(r => r.json()),
  fetch('guide/flashcards.tsv').then(r => r.text())
]).then(([g, tsv]) => {
  guide = g;
  cards = tsv.replace(/\r/g, '').split('\n').filter(Boolean).map(line => {
    const [front, back, tags = ''] = line.split('\t');
    const ch = Number((tags.match(/ch-(\d+)/) || [])[1]) || 0;
    return { id: cardId(front), front, back, ch };
  });
  // Every chapter practice question is a card too, unless the deck already has it.
  const have = new Set(cards.map(c => c.front));
  for (const c of guide.chapters) for (const q of c.questions || [])
    if (!have.has(q.prompt)) { cards.push({ id: cardId(q.prompt), front: q.prompt, back: q.answer, ch: c.number }); have.add(q.prompt); }
  cards.sort((a, b) => a.ch - b.ch);
});
const chapter = n => guide.chapters.find(c => c.number === n);
const dueCards = () => cards.filter(c => isDue(c.id));

function updateDue() {
  const n = dueCards().length, el = $('#due');
  el.hidden = !n; el.textContent = n;
}

// ---- pages ----
const pages = {};

pages[''] = () => {
  const read = guide.chapters.filter(c => S.read[c.number]).length;
  const learned = cards.filter(c => S.cards[c.id]).length;
  const due = dueCards().length;
  const left = Math.max(0, S.newPerDay - newToday());
  const mods = guide.modules.map(m => `<h2>${esc(m)}</h2><div class="grid">` +
    guide.chapters.filter(c => c.module === m).map(c =>
      `<a class="ch${S.read[c.number] ? ' done' : ''}" href="#/ch/${c.number}"><span class="n">${c.number}</span>${esc(c.title)}<small>${esc(c.objective)}</small></a>`).join('') +
    '</div>').join('');
  return `<section class="card hero"><img src="icon.svg" alt="" width="64" height="64"><div>
    <h1>Hydride &amp; Seek</h1>
    <p>Organic chemistry, one electron pair at a time. Read a topic, review it with spaced repetition, and look at any molecule in 3D.</p>
    <div class="bar" title="Topics read"><i style="width:${(100 * read / guide.chapters.length).toFixed(1)}%"></i></div>
    <p class="muted">${read} of ${guide.chapters.length} topics read · ${learned} of ${cards.length} cards started</p>
    <div class="row"><a class="btn pri" href="#/review">${due ? `Review ${due} due card${due > 1 ? 's' : ''}` : left ? 'Learn new cards' : 'Review'}</a>
    <a class="btn" href="#/mol">Look up a molecule</a></div></div></section>` + mods;
};

pages.ch = ([n]) => {
  const c = chapter(Number(n));
  if (!c) return notFound();
  const prev = chapter(c.number - 1), next = chapter(c.number + 1);
  const pre = c.prerequisites.length ? `<p class="muted">Review first if needed: ${c.prerequisites.map(p => `<a href="#/ch/${p}">${p}. ${esc(chapter(p).title)}</a>`).join(' · ')}</p>` : '';
  const qs = (c.questions || []).map((q, i) => `<div class="card"><p><b>${i + 1}.</b> ${rich(q.prompt)}</p>
    <details><summary>Show answer</summary><p>${rich(q.answer)}</p></details></div>`).join('');
  const deck = cards.filter(x => x.ch === c.number);
  return `<p class="tag">${esc(c.module)} · topic ${c.number} of ${guide.chapters.length}</p>
    <h1>${esc(c.title)}</h1><p><b>Goal:</b> ${rich(c.objective)}</p>${pre}
    <h2>What to learn</h2><ul>${c.takeaways.map(t => `<li>${rich(t)}</li>`).join('')}</ul>
    <h2>Practice</h2><p class="muted">Answer from memory first. For mechanisms, draw the arrows, charges and products before you look.</p>${qs}
    <div class="row" style="margin-top:1.2rem">
      <button class="${S.read[c.number] ? '' : 'pri'}" id="markread">${S.read[c.number] ? '✓ Read' : 'Mark as read'}</button>
      ${deck.length ? `<a class="btn" href="#/review/ch/${c.number}">Review this topic's ${deck.length} card${deck.length > 1 ? 's' : ''}</a>` : ''}
      ${flagButton('Topic ' + c.number + ': ' + c.title)}
    </div>
    <p class="row" style="justify-content:space-between;margin-top:1.4rem">
      <span>${prev ? `<a href="#/ch/${prev.number}">← ${prev.number}. ${esc(prev.title)}</a>` : ''}</span>
      <span>${next ? `<a href="#/ch/${next.number}">${next.number}. ${esc(next.title)} →</a>` : ''}</span></p>`;
};
pages.ch.after = ([n]) => {
  $('#markread').onclick = () => { S.read[n] = !S.read[n]; if (!S.read[n]) delete S.read[n]; save(); show(); };
};

// ---- review ----
let session = null;
function buildQueue(ch) {
  const now = Date.now();
  const due = cards.filter(c => (!ch || c.ch === ch) && isDue(c.id, now)).sort((a, b) => S.cards[a.id].due - S.cards[b.id].due);
  const fresh = cards.filter(c => (!ch || c.ch === ch) && !S.cards[c.id]);
  // A topic review takes all of that topic's new cards; the daily review keeps to the daily limit.
  const take = ch ? fresh.length : Math.max(0, S.newPerDay - newToday());
  return [...due, ...fresh.slice(0, take)];
}

pages.review = ([kind, n]) => {
  const ch = kind === 'ch' ? Number(n) : 0;
  if (!session || session.ch !== ch) session = { ch, queue: buildQueue(ch), done: 0, again: 0 };
  const c = session.queue[0];
  const scope = ch ? `topic ${ch}: ${esc(chapter(ch)?.title || '')}` : 'all topics';
  if (!c) {
    const nextDue = Object.values(S.cards).map(x => x.due).filter(d => d > Date.now()).sort((a, b) => a - b)[0];
    session = null;
    return `<h1>All done</h1><div class="card"><p>Nothing left to review in ${scope} right now.</p>
      ${nextDue ? `<p class="muted">Next card is due ${new Date(nextDue).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.</p>` : ''}
      <div class="row"><a class="btn pri" href="#/">Back to topics</a><a class="btn" href="#/mol">Look up a molecule</a></div></div>`;
  }
  const isNew = !S.cards[c.id];
  const p = preview(c.id);
  return `<p class="tag">Reviewing ${scope} · ${session.queue.length} left${isNew ? ' · <b>new card</b>' : ''}</p>
    <div class="card"><p class="q">${rich(c.front)}</p>
    <textarea id="try" placeholder="Your answer (optional): writing it first makes the check honest"></textarea>
    <div class="row" style="margin-top:.6rem"><button class="pri" id="reveal">Show answer <span class="muted">(space)</span></button></div>
    <div id="ans" class="ans" hidden><p>${rich(c.back)}</p>
      <p class="tag">From <a href="#/ch/${c.ch}">topic ${c.ch}: ${esc(chapter(c.ch)?.title || '')}</a></p>
      <div class="grades">
        <button class="again" data-g="0">Again<small>${p[0]}</small></button>
        <button data-g="1">Hard<small>${p[1]}</small></button>
        <button class="pri" data-g="2">Good<small>${p[2]}</small></button>
        <button data-g="3">Easy<small>${p[3]}</small></button>
      </div>
      <div class="row" style="margin-top:.4rem">${flagButton('Card: ' + c.front)}</div>
    </div></div>
    <p class="note">Keys: space shows the answer, 1–4 grade it.</p>`;
};
pages.review.after = () => {
  const c = session?.queue[0];
  if (!c) return;
  const reveal = () => { $('#ans').hidden = false; $('#reveal').hidden = true; };
  $('#reveal').onclick = reveal;
  const doGrade = g => {
    if (!S.cards[c.id]) noteNew();
    grade(c.id, g);
    session.queue.shift(); session.done++;
    if (g === 0) { session.again++; session.queue.push(c); }
    updateDue(); show();
  };
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => doGrade(Number(b.dataset.g)));
  keyHandler = e => {
    if (e.target.tagName === 'TEXTAREA' && e.key !== 'Enter') return;
    if ($('#ans').hidden) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } }
    else if (/^[1-4]$/.test(e.key)) doGrade(Number(e.key) - 1);
  };
};

// ---- molecules ----
const EXAMPLES = ['tert-butanol', 'cyclohex-2-en-1-one', 'anisole', 'propylene oxide', '(R)-2-butanol', 'cis-1,2-dimethylcyclohexane',
  'trans-2-butene', 'aspirin', 'caffeine', 'glucose', 'naphthalene', '2-methylbutan-2-ol'];
pages.mol = ([q]) => {
  q = q ? decodeURIComponent(q) : '';
  return `<h1>Molecule lookup</h1>
    <p>Type a name, systematic or common, and turn the structure around in 3D.</p>
    <form id="molf" class="row"><input type="text" id="molq" value="${esc(q)}" placeholder="e.g. 2-methylbutan-2-ol, ibuprofen, (S)-alanine" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:14rem"><button class="pri">Find</button></form>
    <div class="chips">${EXAMPLES.map(e => `<a href="#/mol/${encodeURIComponent(e)}">${esc(e)}</a>`).join('')}</div>
    <div id="molout">${q ? '<p class="muted">Looking up…</p>' : ''}</div>
    <p class="note">Lookups send only the name you type to PubChem (U.S. National Library of Medicine) and, if PubChem doesn't recognize it, to OPSIN (EMBL-EBI), which reads IUPAC names; structures new to PubChem get their 3D model from the NCI/CADD resolver. 3D models are PubChem's computed conformers: one reasonable shape, not the only one.</p>`;
};
let viewer = null;
pages.mol.after = async ([q]) => {
  $('#molf').onsubmit = e => { e.preventDefault(); const v = $('#molq').value.trim(); if (v) location.hash = '#/mol/' + encodeURIComponent(v); };
  if (!q) { $('#molq').focus(); return; }
  q = decodeURIComponent(q);
  const out = $('#molout');
  let r;
  try { r = await lookup(q); }
  catch { out.innerHTML = `<p class="err">The lookup service didn't answer. Check your connection and try again.</p>`; return; }
  if (!location.hash.startsWith('#/mol/')) return;
  if (!r) { out.innerHTML = `<p class="err">No structure found for “${esc(q)}”. Check the spelling, locants and hyphens, or try a common name.</p>`; return; }
  const props = [['Name', r.title], ['IUPAC', r.iupac], ['Formula', r.formula && formula(r.formula)], ['Molar mass', r.mw && r.mw + ' g/mol'], ['SMILES', r.smiles && esc(r.smiles)]]
    .filter(x => x[1]).map(([k, v]) => `<dt>${k}</dt><dd>${k === 'Formula' || k === 'SMILES' ? v : esc(v)}</dd>`).join('');
  if (!r.sdf) { out.innerHTML = `<div class="card"><dl class="props">${props}</dl><p class="note">Found by ${esc(r.how)}. No 3D model could be built.</p></div>`; return; }
  out.innerHTML = `<div class="molbox"><div>
      <div id="viewer" role="img" aria-label="3D model of ${esc(r.title)}; drag to rotate, scroll or pinch to zoom"></div>
      <div class="row" style="margin-top:.5rem">
        <button data-st="stick">Sticks</button><button data-st="ball" class="pri">Ball and stick</button><button data-st="fill">Space-filling</button>
        <button id="hyd">Hide H</button><button id="spin">Spin</button><button id="reset">Reset view</button>
      </div>
      ${r.dim === '2d' ? '<p class="note">PubChem has no 3D model for this one, so this is the flat 2D layout.</p>' : '<p class="note">Drag to rotate, scroll or pinch to zoom. Colors: carbon gray, oxygen red, nitrogen blue, hydrogen white.</p>'}
    </div><div>
      <img src="${esc(r.img)}" alt="2D structure of ${esc(r.title)}" loading="lazy">
      <dl class="props">${props}</dl>
      <p class="note">Found by ${esc(r.how)}.${r.cid ? ` <a href="https://pubchem.ncbi.nlm.nih.gov/compound/${r.cid}" target="_blank" rel="noopener">PubChem record</a>` : ''}</p>
    </div></div>`;
  let $3D;
  try { $3D = await load3D(); } catch { $('#viewer').innerHTML = '<p class="err" style="padding:1rem">The 3D viewer failed to load.</p>'; return; }
  const dark = matchMedia('(prefers-color-scheme: dark)').matches;
  viewer = $3D.createViewer($('#viewer'), { backgroundColor: dark ? '#1c2421' : 'white', antialias: true });
  viewer.addModel(r.sdf, 'sdf');
  let style = 'ball', showH = true, spinning = false;
  const apply = () => {
    viewer.setStyle({}, STYLES[style]);
    if (!showH) viewer.setStyle({ elem: 'H' }, {});
    viewer.render();
  };
  apply(); viewer.zoomTo(); viewer.render();
  app.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
    style = b.dataset.st; app.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('pri', x === b)); apply();
  });
  $('#hyd').onclick = e => { showH = !showH; e.target.textContent = showH ? 'Hide H' : 'Show H'; apply(); };
  $('#spin').onclick = e => { spinning = !spinning; viewer.spin(spinning ? 'y' : false); e.target.classList.toggle('pri', spinning); };
  $('#reset').onclick = () => { viewer.zoomTo(); viewer.render(); };
};

// ---- reference pages from the guide's own Markdown ----
const mdPage = file => async () => linkMols(render(await fetch('guide/' + file).then(r => r.text())));
pages.ref = mdPage('quick-reference.md');
pages.glossary = mdPage('glossary.md');

pages.about = () => `<h1>About Hydride &amp; Seek</h1>
  <p>The name: in a reduction, NaBH₄ or LiAlH₄ delivers a hydride (H⁻) to a carbonyl carbon, so studying here is a game of hide and seek with electrons. The aim is a free site that gets you from “I recognize this” to “I can draw it without notes.”</p>
  <h2>How it works</h2>
  <ul><li><b>Topics</b> follow a 27-unit course map, from bonding to polymers, with goals, key points and practice questions.</li>
  <li><b>Review</b> uses spaced repetition: each card returns just before you would forget it. Up to <input type="number" id="npd" min="0" max="50" value="${S.newPerDay}" style="width:4rem"> new cards a day.</li>
  <li><b>Molecules</b> turns a name into a 3D model, and names in the topics and cards link to it.</li></ul>
  <h2>Accuracy</h2>
  <p>The content was written for this site and checked against standard references, but no chemist has reviewed it yet. If something looks wrong, use a <b>Flag</b> button. Flags stay in this browser; copy them below to send in.</p>
  <div id="flags">${S.flags.length ? `<ol>${S.flags.map(f => `<li><b>${esc(f.where)}</b>${f.note ? ': ' + esc(f.note) : ''} <span class="muted">(${esc(f.at)})</span></li>`).join('')}</ol>
    <div class="row"><button id="copyflags">Copy flags</button><button id="clearflags">Clear flags</button></div>` : '<p class="muted">No flags yet.</p>'}</div>
  <h2>Your data</h2>
  <p>Progress is saved only in this browser, with no account. Molecule lookups send the typed name (or its structure code) to PubChem, OPSIN or the NCI/CADD resolver and nothing else.</p>
  <div class="row"><button id="export">Export progress</button><button id="wipe">Reset all progress</button></div>
  <h2>Credits</h2>
  <ul><li>3D viewer: <a href="https://3dmol.csb.pitt.edu/" target="_blank" rel="noopener">3Dmol.js</a> (BSD-3-Clause). Rego and Koes, <i>Bioinformatics</i> 2015.</li>
  <li>Structures and properties: <a href="https://pubchem.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">PubChem</a>, U.S. National Library of Medicine.</li>
  <li>Name parsing: <a href="https://www.ebi.ac.uk/opsin/" target="_blank" rel="noopener">OPSIN</a> (MIT), Lowe et al., <i>J. Chem. Inf. Model.</i> 2011.</li>
  <li>3D models for structures PubChem doesn't have: <a href="https://cactus.nci.nih.gov/chemical/structure" target="_blank" rel="noopener">NCI/CADD Chemical Identifier Resolver</a>.</li></ul>`;
pages.about.after = () => {
  $('#npd').onchange = e => { S.newPerDay = Math.max(0, Math.min(50, Number(e.target.value) || 0)); save(); };
  const copy = $('#copyflags');
  if (copy) copy.onclick = () => navigator.clipboard.writeText(S.flags.map(f => `${f.where}${f.note ? ': ' + f.note : ''} (${f.at})`).join('\n')).then(() => copy.textContent = 'Copied');
  const clear = $('#clearflags');
  if (clear) clear.onclick = () => { S.flags = []; save(); show(); };
  $('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    a.download = 'hydride-seek-progress.json'; a.click();
  };
  $('#wipe').onclick = e => {
    if (e.target.dataset.sure) { reset(); updateDue(); show(); }
    else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to erase everything'; }
  };
};

// ---- flags ----
function flagButton(where) {
  return `<span class="flagwrap"><button class="link" data-flag="${esc(where)}">Flag a mistake</button></span>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-flag]');
  if (!b) return;
  const w = b.closest('.flagwrap');
  w.innerHTML = `<input type="text" placeholder="What looks wrong? (optional)" style="width:16rem"> <button class="link">Save flag</button>`;
  const inp = w.querySelector('input'); inp.focus();
  const done = () => { S.flags.push({ where: b.dataset.flag.slice(0, 160), note: inp.value.trim().slice(0, 300), at: new Date().toLocaleDateString('en-CA') }); save(); w.innerHTML = '<span class="muted">Flagged, thanks.</span>'; };
  w.querySelector('button').onclick = done;
  inp.onkeydown = ev => { if (ev.key === 'Enter') done(); };
});

// ---- router ----
const notFound = () => `<h1>Not found</h1><p><a href="#/">Back to topics</a></p>`;
let keyHandler = null;
document.addEventListener('keydown', e => keyHandler && keyHandler(e));

async function show() {
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  keyHandler = null;
  if (viewer) { try { viewer.clear(); } catch {} viewer = null; }
  const page = pages[name] || notFound;
  app.innerHTML = await page(args);
  document.querySelectorAll('.top nav a').forEach(a => a.classList.toggle('on', a.getAttribute('href').replace(/^#\/?/, '') === name));
  const titles = { '': '', ch: chapter(Number(args[0]))?.title, review: 'Review', mol: args[0] ? decodeURIComponent(args[0]) : 'Molecules', ref: 'Quick reference', glossary: 'Glossary', about: 'About' };
  document.title = (titles[name] ? titles[name] + ' · ' : '') + 'Hydride & Seek';
  if (page.after) await page.after(args);
}

addEventListener('hashchange', () => { if (!location.hash.startsWith('#/review')) session = null; show().then(() => app.focus({ preventScroll: true })); scrollTo(0, 0); });
loadData().then(() => { updateDue(); return show(); }).catch(e => { app.innerHTML = `<p class="err">Couldn't load the study guide (${esc(e.message)}).</p>`; });
