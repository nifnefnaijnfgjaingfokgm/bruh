import { esc, inline, render } from './md.js';
import { S, save, reset, replaceAll, cardId, grade, undo, canUndo, preview, isDue, isLearned, newToday, stats } from './store.js';
import { lookup, formula, load3D, STYLES, opsinKey, smilesKey } from './mol.js';
import { createSketcher } from './sketch.js';
import { createPad } from './pad.js';

const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);

// Names in the guide and cards that open in the molecule viewer when tapped.
const MOLS = ['aniline', 'water', 'propene', 'cyclohexylamine', '1-propanol', '2-propanol', 'propan-1-ol', 'propan-2-ol', 'cyclohexane',
  '2-butanone', 'tert-butanol', 'propylene oxide', 'methylcyclohexane', 'methyl bromide', 'methanol', 'glycine', 'cyclohex-2-en-1-one',
  'carbon dioxide', 'butanal', 'anisole', 'acetone', '2-butanol', '1-butyne', 'pyrrole', 'pyridine', 'benzene', 'phenol', 'cyclohexanol',
  'cyclohexanone', 'cyclohexene', 'benzaldehyde', 'acetaldehyde', 'toluene', 'nitrobenzene', 'ethylene oxide', 'triethylamine',
  'benzonitrile', 'cyclooctatetraene', 'ethanol', 'dimethyl ether', 'ethanethiol', 'propanal', 'butan-1-ol', '2-methylpropene',
  'acetophenone', 'methyl benzoate', 'sucrose', 'glucose', 'propyne', 'pent-2-yne', 'but-2-yne', 'buta-1,3-diene', 'ethylene',
  'propylbenzene', 'bromoethane', 'but-2-enal', '2-methylbut-2-ene', '1-methylcyclohexene', 'polystyrene'];
const molRe = new RegExp('(?<![\\w-])(' + [...MOLS].sort((a, b) => b.length - a.length)
  .map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\w-])', 'gi');
function linkMols(html) {
  let inA = 0;
  return html.split(/(<[^>]+>)/).map(part => {
    if (part.startsWith('<')) { if (/^<a[\s>]/i.test(part)) inA++; else if (/^<\/a>/i.test(part)) inA--; return part; }
    return inA ? part : part.replace(molRe, m => `<a class="mol" href="#/mol/${encodeURIComponent(m.toLowerCase())}" title="See ${m} in 3D">${m}</a>`);
  }).join('');
}
const rich = s => linkMols(inline(s));

// ---- data ----
let guide, cards, reagents, names;
const DECKS = { guide: 'Topic questions', reagent: 'Reagents', own: 'My cards' };
function buildCards() {
  const list = [], have = new Set();
  const add = (front, back, ch, deck) => { if (have.has(front)) return; have.add(front); list.push({ id: cardId(front), front, back, ch, deck }); };
  for (const line of guide.tsv) { const [front, back, tags = ''] = line.split('\t'); add(front, back, Number((tags.match(/ch-(\d+)/) || [])[1]) || 0, 'guide'); }
  for (const c of guide.chapters) for (const q of c.questions || []) add(q.prompt, q.answer, c.number, 'guide');
  for (const [ch, q, a] of guide.practice) add(q, a, ch, 'guide');
  for (const r of reagents) add(`What does this reagent do? ${r.r}`, r.does, r.ch, 'reagent');
  for (const o of S.own) add(o.front, o.back, o.ch || 0, 'own');
  // Topic order: new cards arrive topic by topic, foundations first.
  cards = list.sort((a, b) => (a.ch || 99) - (b.ch || 99));
}
const loadData = () => Promise.all([
  fetch('guide/index.json').then(r => r.json()),
  fetch('guide/flashcards.tsv').then(r => r.text()),
  fetch('data/practice.json').then(r => r.json()),
  fetch('data/reagents.json').then(r => r.json()),
  fetch('data/names.json').then(r => r.json())
]).then(([g, tsv, practice, rg, nm]) => {
  guide = g; guide.tsv = tsv.replace(/\r/g, '').split('\n').filter(Boolean); guide.practice = practice;
  reagents = rg; names = nm; buildCards();
});
const chapter = n => guide.chapters.find(c => c.number === n);
const dueCards = () => cards.filter(c => isDue(c.id));
function updateDue() { const n = dueCards().length, el = $('#due'); el.hidden = !n; el.textContent = n; }

// ---- pages ----
const pages = {};

pages[''] = () => {
  const read = guide.chapters.filter(c => S.read[c.number]).length;
  const learned = cards.filter(c => isLearned(S.cards[c.id])).length;
  const due = dueCards().length, left = Math.max(0, S.newPerDay - newToday());
  const mods = guide.modules.map(m => `<h2>${esc(m)}</h2><div class="grid">` +
    guide.chapters.filter(c => c.module === m).map(c => {
      const deck = cards.filter(x => x.ch === c.number), k = deck.filter(x => isLearned(S.cards[x.id])).length;
      return `<a class="ch${S.read[c.number] ? ' done' : ''}" href="#/ch/${c.number}"><span class="n">${c.number}</span>${esc(c.title)}<small>${esc(c.objective)}</small><div class="bar" title="${k} of ${deck.length} cards learned"><i style="width:${deck.length ? (100 * k / deck.length).toFixed(0) : 0}%"></i></div></a>`;
    }).join('') + '</div>').join('');
  return `<section class="card hero"><img src="icon.svg" alt="" width="64" height="64"><div>
    <h1>Hydride &amp; Seek</h1>
    <p>Organic chemistry, one electron pair at a time. Read a topic, review it with spaced repetition, practice naming, and look at any molecule in 3D.</p>
    <p class="muted">${read} of ${guide.chapters.length} topics read · ${learned} of ${cards.length} cards learned${stats().streak ? ` · ${stats().streak}-day streak` : ''}</p>
    <div class="row"><a class="btn pri" href="#/review">${due ? `Review ${due} due card${due > 1 ? 's' : ''}` : left ? 'Learn new cards' : 'Review'}</a>
    <a class="btn" href="#/play">Play</a><a class="btn" href="#/draw">Draw</a><a class="btn" href="#/name">Name</a><a class="btn" href="#/mol">Look up a molecule</a></div></div></section>
    ${S.daily?.[today()] ? '' : '<p class="card">📅 Today\'s daily challenge is ready: five questions, about three minutes. <a href="#/play/daily">Play it</a></p>'}
    <form id="sf" class="row"><input type="text" id="sq" placeholder="Search topics, cards and reagents: e.g. Grignard, E2, acetal" autocomplete="off" style="flex:1"><button>Search</button></form>
    <div id="sres"></div>` + mods;
};
pages[''].after = () => {
  $('#sf').onsubmit = e => { e.preventDefault(); const q = $('#sq').value.trim(); if (q) location.hash = '#/search/' + encodeURIComponent(q); };
};

pages.search = ([q]) => {
  q = decodeURIComponent(q || '');
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const hl = s => esc(s).replace(new RegExp('(' + esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
  const topics = guide.chapters.filter(c => re.test(c.title + ' ' + c.objective + ' ' + c.takeaways.join(' ')));
  const cs = cards.filter(c => re.test(c.front + ' ' + c.back)).slice(0, 40);
  const rs = reagents.filter(r => re.test(r.r + ' ' + r.does));
  return `<h1>Search: ${esc(q)}</h1>
    ${topics.length ? `<h2>Topics</h2><ul>${topics.map(c => `<li><a href="#/ch/${c.number}">${c.number}. ${esc(c.title)}</a></li>`).join('')}</ul>` : ''}
    ${rs.length ? `<h2>Reagents</h2>${reagentTable(rs, hl)}` : ''}
    ${cs.length ? `<h2>Cards</h2>${cs.map(c => `<details><summary>${hl(c.front)}</summary><p>${hl(c.back)}</p><p class="tag">${c.ch ? `<a href="#/ch/${c.ch}">Topic ${c.ch}</a> · ` : ''}${DECKS[c.deck]}</p></details>`).join('')}` : ''}
    ${!topics.length && !cs.length && !rs.length ? '<p class="muted">Nothing found.</p>' : ''}`;
};

pages.ch = ([n]) => {
  const c = chapter(Number(n));
  if (!c) return notFound();
  const prev = chapter(c.number - 1), next = chapter(c.number + 1);
  const pre = c.prerequisites.length ? `<p class="muted">Review first if needed: ${c.prerequisites.map(p => `<a href="#/ch/${p}">${p}. ${esc(chapter(p).title)}</a>`).join(' · ')}</p>` : '';
  const qs = [...(c.questions || []).map(q => [q.prompt, q.answer]), ...guide.practice.filter(p => p[0] === c.number).map(p => [p[1], p[2]])];
  const qhtml = qs.map(([q, a], i) => `<div class="card"><p><b>${i + 1}.</b> ${rich(q)}</p><details><summary>Show answer</summary><p>${rich(a)}</p></details></div>`).join('');
  const rg = reagents.filter(r => r.ch === c.number);
  const deck = cards.filter(x => x.ch === c.number);
  return `<p class="tag">${esc(c.module)} · topic ${c.number} of ${guide.chapters.length}</p>
    <h1>${esc(c.title)}</h1><p><b>Goal:</b> ${rich(c.objective)}</p>${pre}
    <h2>What to learn</h2><ul>${c.takeaways.map(t => `<li>${rich(t)}</li>`).join('')}</ul>
    ${rg.length ? `<h2>Reagents in this topic</h2>${reagentTable(rg)}` : ''}
    <h2>Practice</h2><p class="muted">Answer from memory first. For mechanisms, draw the arrows, charges and products before you look.</p>
    <details id="chpad"><summary>Scratch pad for drawing mechanisms</summary><div id="pad"></div></details>${qhtml}
    <div class="row" style="margin-top:1.2rem">
      <button class="${S.read[c.number] ? '' : 'pri'}" id="markread">${S.read[c.number] ? '✓ Read' : 'Mark as read'}</button>
      ${deck.length ? `<a class="btn" href="#/review/ch/${c.number}">Review this topic's ${deck.length} cards</a>` : ''}
      ${names.some(x => x.ch === c.number) ? `<a class="btn" href="#/name/ch/${c.number}">Naming drill</a><a class="btn" href="#/draw/ch/${c.number}">Drawing drill</a>` : ''}
      ${flagButton('Topic ' + c.number + ': ' + c.title)}
    </div>
    <p class="row" style="justify-content:space-between;margin-top:1.4rem">
      <span>${prev ? `<a href="#/ch/${prev.number}">← ${prev.number}. ${esc(prev.title)}</a>` : ''}</span>
      <span>${next ? `<a href="#/ch/${next.number}">${next.number}. ${esc(next.title)} →</a>` : ''}</span></p>`;
};
pages.ch.after = ([n]) => { $('#chpad').ontoggle = e => { if (e.target.open && !$('#pad').firstChild) createPad($('#pad')); }; $('#markread').onclick = () => { S.read[n] = !S.read[n]; if (!S.read[n]) delete S.read[n]; save(); show(); }; };

// ---- reagents ----
function reagentTable(list, hl = esc) {
  return `<div class="tablewrap"><table><thead><tr><th>Reagent</th><th>What it does</th><th>Topic</th></tr></thead><tbody>${list.map(r =>
    `<tr><td><b>${hl(r.r)}</b></td><td>${linkMols(hl(r.does))}</td><td><a href="#/ch/${r.ch}">${r.ch}</a></td></tr>`).join('')}</tbody></table></div>`;
}
pages.reagents = () => `<h1>Reagents</h1><p>${reagents.length} reagents and what they do, linked to their topics. Each one is also a review card.</p>
  <div class="row"><input type="text" id="rq" placeholder="Filter: e.g. NaBH4, ozonolysis, anti-Markovnikov" autocomplete="off" style="flex:1"><a class="btn pri" href="#/review/deck/reagent">Review reagents</a></div>
  <div id="rt">${reagentTable(reagents)}</div>`;
pages.reagents.after = () => {
  const sub = s => s.replace(/[₀-₉]/g, c => '0123456789'['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]).toLowerCase();
  $('#rq').oninput = e => { const q = sub(e.target.value.trim()); $('#rt').innerHTML = reagentTable(reagents.filter(r => sub(r.r + ' ' + r.does).includes(q))); };
};

// ---- review ----
let session = null;
function buildQueue(kind, arg) {
  const now = Date.now();
  const inScope = c => kind === 'ch' ? c.ch === Number(arg) : kind === 'deck' ? c.deck === arg : true;
  const due = cards.filter(c => inScope(c) && isDue(c.id, now)).sort((a, b) => S.cards[a.id].due - S.cards[b.id].due);
  let fresh = cards.filter(c => inScope(c) && !S.cards[c.id]?.reps);
  if (S.newOrder === 'random') fresh = fresh.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const take = kind === 'ch' ? fresh.length : Math.max(0, S.newPerDay - newToday());
  return [...due, ...fresh.slice(0, take)];
}
// Same-day relearning: cards answered "Again" or still in their learning steps come back this session.
function requeue() {
  const now = Date.now(), soon = now + 20 * 6e4;
  const back = cards.filter(c => S.cards[c.id]?.step != null && S.cards[c.id].due <= soon && !session.queue.includes(c) && session.scopeOk(c));
  back.sort((a, b) => S.cards[a.id].due - S.cards[b.id].due);
  session.queue.push(...back);
}
pages.review = ([kind, arg]) => {
  const key = (kind || '') + ':' + (arg || '');
  if (!session || session.key !== key) {
    session = { key, queue: buildQueue(kind, arg), done: 0,
      scopeOk: c => kind === 'ch' ? c.ch === Number(arg) : kind === 'deck' ? c.deck === arg : true };
  }
  const scope = kind === 'ch' ? `topic ${arg}: ${esc(chapter(Number(arg))?.title || '')}` : kind === 'deck' ? DECKS[arg] : 'all topics';
  const c = session.queue[0];
  if (!c) {
    const nextDue = Object.values(S.cards).map(x => x.due).filter(d => d > Date.now()).sort((a, b) => a - b)[0];
    return `<h1>All done</h1><div class="card"><p>Nothing left to review in ${scope} right now. ${session.done ? `You answered ${session.done} this session.` : ''}</p>
      ${nextDue ? `<p class="muted">Next card is due ${new Date(nextDue).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.</p>` : ''}
      <div class="row"><a class="btn pri" href="#/">Back to topics</a><a class="btn" href="#/name">Naming drill</a><a class="btn" href="#/stats">Stats</a>${canUndo() ? '<button id="undo">Undo last answer</button>' : ''}</div></div>`;
  }
  const isNew = !S.cards[c.id]?.reps;
  const p = preview(c.id);
  return `<p class="tag">Reviewing ${scope} · ${session.queue.length} left${isNew ? ' · <b>new card</b>' : ''} · ${DECKS[c.deck]}</p>
    <div class="card"><p class="q">${rich(c.front)}</p>
    <textarea id="try" placeholder="Your answer (optional): writing it first makes the check honest"></textarea>
    <div class="row" style="margin-top:.6rem"><button class="pri" id="reveal">Show answer <span class="muted">(space)</span></button><button id="padtog">${S.padOpen ? 'Hide' : 'Show'} scratch pad</button>${canUndo() ? '<button id="undo">Undo</button>' : ''}</div>
    <div id="pad" style="margin-top:.5rem"${S.padOpen ? '' : ' hidden'}></div>
    <div id="ans" class="ans" hidden><p>${rich(c.back)}</p>
      ${c.ch ? `<p class="tag">From <a href="#/ch/${c.ch}">topic ${c.ch}: ${esc(chapter(c.ch)?.title || '')}</a></p>` : ''}
      <div class="grades">
        <button class="again" data-g="1">Again<small>${p[0]}</small></button>
        <button data-g="2">Hard<small>${p[1]}</small></button>
        <button class="pri" data-g="3">Good<small>${p[2]}</small></button>
        <button data-g="4">Easy<small>${p[3]}</small></button>
      </div>
      <div class="row" style="margin-top:.4rem">${flagButton('Card: ' + c.front)}</div>
    </div></div>
    <p class="note">Keys: space shows the answer, 1–4 grade it, U undoes.</p>`;
};
pages.review.after = () => {
  const u = $('#undo');
  const doUndo = () => {
    const id = undo(); if (!id) return;
    const c = cards.find(x => x.id === id);
    if (c) { session.queue = session.queue.filter(x => x !== c); session.queue.unshift(c); session.done = Math.max(0, session.done - 1); }
    updateDue(); show();
  };
  if (u) u.onclick = doUndo;
  const c = session?.queue[0];
  if (!c) { keyHandler = e => { if (e.key === 'u') doUndo(); }; return; }
  const reveal = () => { $('#ans').hidden = false; $('#reveal').hidden = true; };
  $('#reveal').onclick = reveal;
  if (S.padOpen) createPad($('#pad'));
  $('#padtog').onclick = e => { S.padOpen = !S.padOpen; save(); $('#pad').hidden = !S.padOpen; e.target.textContent = (S.padOpen ? 'Hide' : 'Show') + ' scratch pad'; if (S.padOpen && !$('#pad').firstChild) createPad($('#pad')); };
  const doGrade = g => {
    grade(c.id, g);
    session.queue.shift(); session.done++;
    requeue(); updateDue(); show();
  };
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => doGrade(Number(b.dataset.g)));
  keyHandler = e => {
    if (e.target.tagName === 'TEXTAREA' && e.key !== 'Enter') return;
    if (e.key === 'u' && canUndo()) return doUndo();
    if ($('#ans').hidden) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } }
    else if (/^[1-4]$/.test(e.key)) doGrade(Number(e.key));
  };
};

// ---- naming drill ----
// The learner types a name; OPSIN reads it and its InChIKey is compared with the target's,
// so any correct name (systematic or accepted common name) counts.
let drill = null;
const pngFor = smiles => `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/PNG?smiles=${encodeURIComponent(smiles)}&image_size=300x300`;
function pickName(ch) {
  const pool = names.filter(n => !ch || n.ch === ch);
  const score = n => { const r = S.names?.[n.name]; return r ? r.right / (r.tries + 1) : -1; };
  // Least-practiced and most-missed names first, with some randomness.
  return pool.map(n => [score(n) + Math.random() * 0.6, n]).sort((a, b) => a[0] - b[0])[0][1];
}
pages.name = ([kind, ch]) => {
  ch = kind === 'ch' ? Number(ch) : 0;
  if (!drill || drill.ch !== ch || drill.done) drill = { ch, n: pickName(ch), done: false, tries: 0, score: drill?.ch === ch ? drill.score : [0, 0] };
  const n = drill.n;
  return `<h1>Naming drill</h1>
    <p class="muted">Name the structure. Any correct name counts: an IUPAC name such as <i>propan-2-ol</i> or an accepted common name such as <i>isopropyl alcohol</i>. Include E/Z, cis/trans or R/S when the structure shows it. ${drill.score[1] ? `Score this session: ${drill.score[0]} / ${drill.score[1]}.` : ''}</p>
    <div class="card"><p class="tag">Skill: ${esc(n.skill)} · <a href="#/ch/${n.ch}">topic ${n.ch}</a>${ch ? '' : ' · <a href="#/name/ch/' + n.ch + '">only this topic</a>'}</p>
    <img id="nimg" src="${pngFor(n.smiles)}" alt="Structure to name" width="240" height="240" style="background:#fff;border-radius:10px;border:1px solid var(--line)">
    <form id="nf" class="row" style="margin-top:.6rem"><input type="text" id="nin" placeholder="Type the name" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button class="pri">Check</button><button type="button" id="ngive">Show answer</button></form>
    <div id="nfb" style="margin-top:.6rem"></div></div>
    <p class="note">Checking sends only the name you type to OPSIN (EMBL-EBI); it needs a connection.</p>`;
};
pages.name.after = () => {
  const n = drill.n, inp = $('#nin'), fb = $('#nfb');
  inp.focus();
  $('#nimg').onerror = () => { $('#nimg').replaceWith(Object.assign(document.createElement('p'), { className: 'err', textContent: "The structure picture didn't load. Check your connection." })); };
  const finish = ok => {
    S.names ||= {}; const r = S.names[n.name] ||= { right: 0, tries: 0 };
    r.tries++; if (ok) r.right++;
    drill.score[1]++; if (ok) drill.score[0]++;
    drill.done = true; save();
    fb.innerHTML += `<p>Target name: <b>${esc(n.name)}</b> · <a href="#/mol/${encodeURIComponent(n.name)}">see it in 3D</a></p><button class="pri" id="nnext">Next structure</button> ${flagButton('Name ' + n.name)}`;
    $('#nnext').onclick = () => show(); $('#nnext').focus();
  };
  $('#ngive').onclick = () => { if (!drill.done) { fb.innerHTML = '<p class="no">Shown without a try.</p>'; finish(false); } };
  $('#nf').onsubmit = async e => {
    e.preventDefault(); if (drill.done) return;
    const v = inp.value.trim(); if (!v) return;
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const key = await opsinKey(v).catch(() => undefined);
    if (key === undefined) { fb.innerHTML = '<p class="err">Couldn\'t reach OPSIN to check. Try again when you\'re online.</p>'; return; }
    drill.tries++;
    if (key === null) { fb.innerHTML = `<p class="no">OPSIN can't read “${esc(v)}” as a name. Check locants, hyphens and spelling.</p>`; if (drill.tries >= 3) finish(false); return; }
    if (key === n.key) { fb.innerHTML = `<p class="ok">✓ Correct${drill.tries > 1 ? ` on try ${drill.tries}` : ''}.</p>`; finish(drill.tries === 1); return; }
    if (key.slice(0, 14) === n.key.slice(0, 14)) { fb.innerHTML = '<p class="no">Right skeleton and groups, but the stereochemistry (E/Z, cis/trans or R/S) is missing or wrong.</p>'; if (drill.tries >= 3) finish(false); return; }
    fb.innerHTML = `<p class="no">That name describes a different structure. <a href="#/mol/${encodeURIComponent(v)}" target="_blank">See what you named</a></p>`;
    if (drill.tries >= 3) finish(false);
  };
};

// ---- molecules ----
const EXAMPLES = ['tert-butanol', 'cyclohex-2-en-1-one', 'anisole', 'propylene oxide', '(R)-2-butanol', 'cis-1,2-dimethylcyclohexane',
  'trans-2-butene', 'aspirin', 'caffeine', 'glucose', 'naphthalene', '2-methylbutan-2-ol'];
pages.mol = ([q]) => {
  q = q ? decodeURIComponent(q) : '';
  return `<h1>Molecule lookup</h1>
    <p>Type a name, systematic or common, and turn the structure around in 3D.</p>
    <form id="molf" class="row"><input type="text" id="molq" value="${q.startsWith('smiles:') ? '' : esc(q)}" placeholder="e.g. 2-methylbutan-2-ol, ibuprofen, (S)-alanine" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:14rem"><button class="pri">Find</button></form>
    <details id="drawlk"><summary>Or draw a structure to look it up</summary><div id="sk"></div><button class="pri" id="sklook" style="margin-top:.4rem">Look up this drawing</button></details>
    <div class="chips">${EXAMPLES.map(e => `<a href="#/mol/${encodeURIComponent(e)}">${esc(e)}</a>`).join('')}</div>
    <div id="molout">${q ? '<p class="muted">Looking up…</p>' : ''}</div>
    <p class="note">Lookups send only the name you type to PubChem (U.S. National Library of Medicine) and, if PubChem doesn't recognize it, to OPSIN (EMBL-EBI), which reads IUPAC names; structures new to PubChem get their 3D model from the NCI/CADD resolver. Molecules you've looked up are kept on this device, so they open offline later. 3D models are computed conformers: one reasonable shape, not the only one.</p>`;
};
let viewer = null;
pages.mol.after = async ([q]) => {
  $('#molf').onsubmit = e => { e.preventDefault(); const v = $('#molq').value.trim(); if (v) location.hash = '#/mol/' + encodeURIComponent(v); };
  let sk = null;
  $('#drawlk').ontoggle = e => { if (e.target.open && !sk) sk = createSketcher($('#sk')); };
  $('#sklook').onclick = () => { const smi = sk?.toSmiles(); if (smi) location.hash = '#/mol/' + encodeURIComponent('smiles:' + smi); };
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
        <button id="hyd">Hide H</button><button id="lbl">Labels</button><button id="spin">Spin</button><button id="reset">Reset view</button>
      </div>
      ${r.dim === '2d' ? '<p class="note">PubChem has no 3D model for this one, so this is the flat 2D layout.</p>' : '<p class="note">Drag to rotate, scroll or pinch to zoom. Colors: carbon gray, oxygen red, nitrogen blue, hydrogen white, halogens green to purple.</p>'}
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
  let style = 'ball', showH = true, spinning = false, labels = false;
  const apply = () => {
    viewer.setStyle({}, STYLES[style]);
    if (!showH) viewer.setStyle({ elem: 'H' }, {});
    viewer.removeAllLabels();
    if (labels) viewer.getModel().selectedAtoms({}).filter(a => a.elem !== 'C' && a.elem !== 'H').forEach(a =>
      viewer.addLabel(a.elem, { position: a, fontSize: 13, fontColor: dark ? 'white' : 'black', backgroundOpacity: 0, inFront: true }));
    viewer.render();
  };
  apply(); viewer.zoomTo(); viewer.render();
  app.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
    style = b.dataset.st; app.querySelectorAll('[data-st]').forEach(x => x.classList.toggle('pri', x === b)); apply();
  });
  $('#hyd').onclick = e => { showH = !showH; e.target.textContent = showH ? 'Hide H' : 'Show H'; apply(); };
  $('#lbl').onclick = e => { labels = !labels; e.target.classList.toggle('pri', labels); apply(); };
  $('#spin').onclick = e => { spinning = !spinning; viewer.spin(spinning ? 'y' : false); e.target.classList.toggle('pri', spinning); };
  $('#reset').onclick = () => { viewer.zoomTo(); viewer.render(); };
};

// ---- stats ----
pages.stats = () => {
  const s = stats(), max = Math.max(1, ...Object.values(s.per)), fmax = Math.max(1, ...s.forecast);
  const bars = (vals, top, labels) => `<div class="bars">${vals.map((v, i) => `<div title="${labels[i]}: ${v}"><i style="height:${(100 * v / top).toFixed(0)}%"></i></div>`).join('')}</div>`;
  const topics = guide.chapters.map(c => {
    const deck = cards.filter(x => x.ch === c.number), k = deck.filter(x => isLearned(S.cards[x.id])).length;
    return `<tr><td><a href="#/ch/${c.number}">${c.number}. ${esc(c.title)}</a></td><td style="width:40%"><div class="bar"><i style="width:${deck.length ? (100 * k / deck.length).toFixed(0) : 0}%"></i></div></td><td class="tag">${k}/${deck.length}</td></tr>`;
  }).join('');
  const nm = Object.values(S.names || {}), nmRight = nm.reduce((a, r) => a + r.right, 0), nmTries = nm.reduce((a, r) => a + r.tries, 0);
  return `<h1>Stats</h1>
    <div class="grid stats">
      <div class="card"><b>${s.total}</b><small>cards started</small></div>
      <div class="card"><b>${s.mature}</b><small>mature (interval 3 weeks or more)</small></div>
      <div class="card"><b>${s.retention == null ? '–' : Math.round(100 * s.retention) + '%'}</b><small>recalled in reviews, last 30 days (target ${Math.round(100 * S.retention)}%)</small></div>
      <div class="card"><b>${s.streak}</b><small>day streak</small></div>
      <div class="card"><b>${nmTries ? Math.round(100 * nmRight / nmTries) + '%' : '–'}</b><small>naming drill, first-try correct (${nmTries} structures)</small></div>
    </div>
    <h2>Reviews per day, last 30 days</h2>${bars(s.days.map(d => s.per[d]), max, s.days)}
    <h2>Coming due, next 14 days</h2>${bars(s.forecast, fmax, s.forecast.map((_, i) => i === 0 ? 'today' : 'in ' + i + ' d'))}
    <p class="note">The first bar includes overdue cards.</p>
    <h2>Cards learned by topic</h2><table>${topics}</table>`;
};

// ---- reference pages from the guide's own Markdown ----
const mdPage = file => async () => linkMols(render(await fetch('guide/' + file).then(r => r.text())));
pages.ref = async () => (await mdPage('quick-reference.md')()) + `<p><a href="#/reagents">Full reagent table →</a></p>`;
pages.glossary = mdPage('glossary.md');

// ---- about and settings ----
pages.about = () => `<h1>About Hydride &amp; Seek</h1>
  <p>The name: in a reduction, NaBH₄ or LiAlH₄ delivers a hydride (H⁻) to a carbonyl carbon, so studying here is a game of hide and seek with electrons. The aim is a free site that gets you from “I recognize this” to “I can draw it without notes.”</p>
  <h2>Settings</h2>
  <div class="card settings">
    <label>New cards per day <input type="number" id="npd" min="0" max="100" value="${S.newPerDay}"></label>
    <label>New card order <select id="nord"><option value="topic"${S.newOrder !== 'random' ? ' selected' : ''}>Topic by topic</option><option value="random"${S.newOrder === 'random' ? ' selected' : ''}>Mixed</option></select></label>
    <label>Target recall <input type="range" id="ret" min="0.8" max="0.97" step="0.01" value="${S.retention}"> <span id="retv">${Math.round(S.retention * 100)}%</span></label>
    <p class="note">Higher recall means more frequent reviews. 90% is a good balance.</p>
    <label>Longest interval (days) <input type="number" id="maxivl" min="7" max="3650" value="${S.maxIvl}"></label>
  </div>
  <h2>Your own cards</h2>
  <p>Add cards from your own notes; they join your reviews and stay on this device. You can also paste many at once: one card per line, front and back separated by a tab (or <code> | </code>), optionally followed by a topic number.</p>
  <form id="ownf" class="card"><input type="text" id="ownq" placeholder="Front: question" required><textarea id="owna" placeholder="Back: answer" required style="margin-top:.4rem"></textarea>
    <div class="row" style="margin-top:.4rem"><label>Topic <select id="ownch"><option value="0">none</option>${guide.chapters.map(c => `<option value="${c.number}">${c.number}. ${esc(c.title)}</option>`).join('')}</select></label><button class="pri">Add card</button></div></form>
  <details><summary>Paste many cards</summary><textarea id="bulk" placeholder="What does PCC do? | 1° alcohol → aldehyde | 12" style="min-height:8rem"></textarea><button id="bulkgo" style="margin-top:.4rem">Add these cards</button> <span id="bulkmsg" class="muted"></span></details>
  ${S.own.length ? `<p class="muted">${S.own.length} card${S.own.length > 1 ? 's' : ''} of your own. <a href="#/review/deck/own">Review them</a> · <button class="link" id="ownclear">Delete my cards</button></p>` : ''}
  <h2>Accuracy</h2>
  <p>The content was written for this site and checked against standard references, but no chemist has reviewed it yet. If something looks wrong, use a <b>Flag</b> button. Flags stay in this browser; copy them below to send in.</p>
  <div id="flags">${S.flags.length ? `<ol>${S.flags.map(f => `<li><b>${esc(f.where)}</b>${f.note ? ': ' + esc(f.note) : ''} <span class="muted">(${esc(f.at)})</span></li>`).join('')}</ol>
    <div class="row"><button id="copyflags">Copy flags</button><button id="clearflags">Clear flags</button></div>` : '<p class="muted">No flags yet.</p>'}</div>
  <h2>Your data</h2>
  <p>Progress is saved only in this browser, with no account. Moving to another device: export here, then import there.</p>
  <div class="row"><button id="export">Export progress</button><label class="btn">Import progress<input type="file" id="import" accept="application/json" hidden></label><button id="offline">Save the site for offline use</button><button id="wipe">Reset all progress</button></div>
  <p id="datamsg" class="note"></p>
  <h2>How scheduling works</h2>
  <p>Reviews use FSRS, the scheduler modern Anki uses: each card has a stability (how long until you'd likely forget it) and a difficulty, updated from your answers. New cards step through 1 and 10 minutes before their first day-long interval.</p>
  <h2>Credits</h2>
  <ul><li>3D viewer: <a href="https://3dmol.csb.pitt.edu/" target="_blank" rel="noopener">3Dmol.js</a> (BSD-3-Clause). Rego and Koes, <i>Bioinformatics</i> 2015.</li>
  <li>Structures, pictures and properties: <a href="https://pubchem.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">PubChem</a>, U.S. National Library of Medicine.</li>
  <li>Name parsing and the naming drill's checks: <a href="https://www.ebi.ac.uk/opsin/" target="_blank" rel="noopener">OPSIN</a> (MIT), Lowe et al., <i>J. Chem. Inf. Model.</i> 2011.</li>
  <li>3D models for structures PubChem doesn't have: <a href="https://cactus.nci.nih.gov/chemical/structure" target="_blank" rel="noopener">NCI/CADD Chemical Identifier Resolver</a>.</li>
  <li>Scheduling: <a href="https://github.com/open-spaced-repetition" target="_blank" rel="noopener">FSRS</a> formulas and default weights (MIT).</li></ul>`;
pages.about.after = () => {
  const num = (el, lo, hi, key) => el.onchange = e => { S[key] = Math.max(lo, Math.min(hi, Number(e.target.value) || lo)); save(); updateDue(); };
  num($('#npd'), 0, 100, 'newPerDay'); num($('#maxivl'), 7, 3650, 'maxIvl');
  $('#nord').onchange = e => { S.newOrder = e.target.value; save(); };
  $('#ret').oninput = e => { $('#retv').textContent = Math.round(e.target.value * 100) + '%'; };
  $('#ret').onchange = e => { S.retention = Number(e.target.value); save(); };
  const addOwn = (front, back, ch) => { front = front.trim(); back = back.trim(); if (!front || !back) return false; if (S.own.some(o => o.front === front)) return false; S.own.push({ front, back, ch }); return true; };
  $('#ownf').onsubmit = e => { e.preventDefault(); if (addOwn($('#ownq').value, $('#owna').value, Number($('#ownch').value))) { save(); buildCards(); show(); } };
  $('#bulkgo').onclick = () => {
    let n = 0;
    for (const line of $('#bulk').value.split('\n')) { const p = line.split(/\t| \| /); if (p.length >= 2 && addOwn(p[0], p[1], Number(p[2]) || 0)) n++; }
    save(); buildCards(); $('#bulkmsg').textContent = `Added ${n} card${n === 1 ? '' : 's'}.`;
  };
  const oc = $('#ownclear'); if (oc) oc.onclick = e => { if (e.target.dataset.sure) { S.own = []; save(); buildCards(); show(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete them'; } };
  const copy = $('#copyflags');
  if (copy) copy.onclick = () => navigator.clipboard.writeText(S.flags.map(f => `${f.where}${f.note ? ': ' + f.note : ''} (${f.at})`).join('\n')).then(() => copy.textContent = 'Copied');
  const clear = $('#clearflags'); if (clear) clear.onclick = () => { S.flags = []; save(); show(); };
  $('#export').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }));
    a.download = `hydride-seek-progress-${new Date().toLocaleDateString('en-CA')}.json`; a.click();
  };
  $('#import').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const o = JSON.parse(await f.text()); if (!o || typeof o.cards !== 'object') throw 0; replaceAll(o); buildCards(); updateDue(); $('#datamsg').textContent = 'Progress imported.'; }
    catch { $('#datamsg').textContent = "That file isn't a Hydride & Seek progress file."; }
  };
  $('#offline').onclick = async () => {
    const msg = $('#datamsg');
    if (!('caches' in window)) { msg.textContent = "This browser can't store the site offline."; return; }
    msg.textContent = 'Saving…';
    try { const list = await fetch('offline.json').then(r => r.json()); const c = await caches.open('hydride-seek'); await c.addAll(list); msg.textContent = `Saved ${list.length} files. Topics, reviews and molecules you've looked up now work offline; new lookups and the naming drill need a connection.`; }
    catch { msg.textContent = 'Saving failed. Try again on a steady connection.'; }
  };
  $('#wipe').onclick = e => {
    if (e.target.dataset.sure) { reset(); buildCards(); updateDue(); show(); }
    else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to erase everything'; }
  };
};

// ---- drawing drill ----
// A name is shown; the learner draws it. The drawing's SMILES gets an InChIKey from PubChem (or NCI),
// and its first block (the connectivity) is compared with the target's.
let drawQ = null;
function pickDraw(ch) {
  const pool = names.filter(n => !ch || n.ch === ch);
  const score = n => { const r = S.draws?.[n.name]; return r ? r.right / (r.tries + 1) : -1; };
  return pool.map(n => [score(n) + Math.random() * 0.6, n]).sort((a, b) => a[0] - b[0])[0][1];
}
async function checkDrawing(sk, target) {
  const smi = sk.toSmiles();
  if (!smi) return { msg: '<p class="no">Draw something first.</p>' };
  let key;
  try { key = await smilesKey(smi); } catch { return { msg: '<p class="err">Couldn\'t reach PubChem or NCI to check. Try again when you\'re online.</p>' }; }
  if (!key) return { msg: '<p class="no">That drawing isn\'t a valid structure (check atoms with too many bonds).</p>', smi };
  if (key.slice(0, 14) === target.key.slice(0, 14)) return { ok: true, msg: `<p class="ok">✓ Correct${/^(\(|cis|trans)/.test(target.name) ? ' (stereochemistry isn\'t checked in drawings)' : ''}.</p>`, smi };
  return { msg: `<p class="no">That's a different structure. <a href="#/mol/${encodeURIComponent('smiles:' + smi)}" target="_blank">See what you drew</a></p>`, smi };
}
pages.draw = ([kind, ch]) => {
  ch = kind === 'ch' ? Number(ch) : 0;
  if (!drawQ || drawQ.ch !== ch || drawQ.done) drawQ = { ch, n: pickDraw(ch), done: false, tries: 0, score: drawQ?.ch === ch ? drawQ.score : [0, 0] };
  const n = drawQ.n;
  return `<h1>Drawing drill</h1>
    <p class="muted">Draw the skeletal structure for the name. ${drawQ.score[1] ? `Score this session: ${drawQ.score[0]} / ${drawQ.score[1]}.` : ''}</p>
    <div class="card"><p class="tag">Skill: ${esc(n.skill)} · <a href="#/ch/${n.ch}">topic ${n.ch}</a></p>
    <p class="q" style="font-size:1.4rem"><b>${esc(n.name)}</b></p>
    <div id="sk"></div>
    <div class="row" style="margin-top:.5rem"><button class="pri" id="dcheck">Check drawing</button><button id="dgive">Show answer</button></div>
    <div id="dfb" style="margin-top:.5rem"></div></div>
    <p class="note">Checking sends only your drawing, as a SMILES string, to PubChem (and NCI/CADD if PubChem doesn't know it).</p>`;
};
pages.draw.after = () => {
  const n = drawQ.n, fb = $('#dfb');
  const sk = createSketcher($('#sk'));
  const finish = ok => {
    S.draws ||= {}; const r = S.draws[n.name] ||= { right: 0, tries: 0 };
    r.tries++; if (ok) r.right++;
    drawQ.score[1]++; if (ok) drawQ.score[0]++; drawQ.done = true; save();
    fb.innerHTML += `<p>Answer:</p><img src="${pngFor(n.smiles)}" alt="Structure of ${esc(n.name)}" width="200" height="200" style="background:#fff;border-radius:10px">
      <div class="row"><button class="pri" id="dnext">Next name</button><a class="btn" href="#/mol/${encodeURIComponent(n.name)}">See it in 3D</a>${flagButton('Draw ' + n.name)}</div>`;
    $('#dnext').onclick = () => show();
  };
  $('#dgive').onclick = () => { if (!drawQ.done) finish(false); };
  $('#dcheck').onclick = async () => {
    if (drawQ.done) return;
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const r = await checkDrawing(sk, n);
    fb.innerHTML = r.msg;
    if (r.smi) drawQ.tries++;
    if (r.ok) finish(drawQ.tries === 1); else if (drawQ.tries >= 3) finish(false);
  };
};

// ---- games and challenges ----
// Seeded random numbers, so everyone gets the same daily challenge on the same date.
const seeded = seed => { let a = parseInt(cardId(seed), 36) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (arr, rnd = Math.random) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const shortDoes = r => { const s = r.does.split(/(?<=[a-z0-9)])[.:;] /i)[0].replace(/\.$/, ''); return s.length > 90 ? s.slice(0, 88) + '…' : s; };
function reagentQ(rnd = Math.random) {
  const pick = shuffle(reagents, rnd).slice(0, 4), right = pick[0];
  return { prompt: `Which reagent does this? <b>${linkMols(esc(shortDoes(right)))}</b>`, opts: shuffle(pick.map(r => r.r), rnd), right: right.r, ch: right.ch };
}
const mcq = q => `<p>${q.prompt}</p><div class="choices col">${q.opts.map(o => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
function bindMcq(q, done) {
  app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const ok = b.dataset.o === q.right;
    app.querySelectorAll('[data-o]').forEach(x => { x.disabled = true; if (x.dataset.o === q.right) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong');
    done(ok);
  });
}
const dailyDone = () => Object.keys(S.daily || {}).length;
function dailyStreak() {
  const has = d => S.daily?.[d]; let n = 0, i = has(today()) ? 0 : 1;
  while (has(new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA'))) { n++; i++; }
  return n;
}
const today = () => new Date().toLocaleDateString('en-CA');
const BADGES = [
  ['🧪', 'First reaction', 'Answer your first review', () => S.hist.length >= 1],
  ['💯', 'Century', 'Answer 100 reviews', () => S.hist.length >= 100],
  ['🔥', 'On a roll', 'Review 7 days in a row', () => stats().streak >= 7],
  ['📚', 'Bookworm', 'Read 5 topics', () => Object.keys(S.read).length >= 5],
  ['🎓', 'Cover to cover', 'Read all topics', () => Object.keys(S.read).length >= guide.chapters.length],
  ['🧠', 'Long-term memory', '50 cards with intervals of 3 weeks or more', () => stats().mature >= 50],
  ['🏷️', 'Namer', 'Name 10 structures right on the first try', () => Object.values(S.names || {}).reduce((s, r) => s + r.right, 0) >= 10],
  ['✏️', 'Sketch artist', 'Draw 10 structures right on the first try', () => Object.values(S.draws || {}).reduce((s, r) => s + r.right, 0) >= 10],
  ['⚡', 'Reagent rush', 'Score 15 in Reagent Rush', () => (S.best?.rush || 0) >= 15],
  ['🧩', 'Matchmaker', 'Finish Reagent Match in under 40 s', () => S.best?.match && S.best.match < 40],
  ['📅', 'Daily habit', 'Finish 3 daily challenges', () => dailyDone() >= 3],
  ['🏆', 'Perfect day', 'Get 5 / 5 on a daily challenge', () => Object.values(S.daily || {}).some(d => d.score === 5)],
];
pages.play = ([game]) => {
  if (game === 'daily') return dailyPage();
  if (game === 'rush') return rushPage();
  if (game === 'match') return matchPage();
  const d = S.daily?.[today()];
  return `<h1>Play</h1>
    <div class="grid">
      <a class="tile" href="#/play/daily"><b>📅 Daily challenge</b><small>Five questions, the same for everyone today: reagents, a name and a drawing.${d ? ` Done today: ${d.score} / 5.` : ''} Streak: ${dailyStreak()} day${dailyStreak() === 1 ? '' : 's'}.</small></a>
      <a class="tile" href="#/play/rush"><b>⚡ Reagent Rush</b><small>60 seconds: match reagents to what they do. Best: ${S.best?.rush || 0}.</small></a>
      <a class="tile" href="#/play/match"><b>🧩 Reagent Match</b><small>Pair six reagents with their reactions against the clock. Best: ${S.best?.match ? S.best.match + ' s' : '–'}.</small></a>
      <a class="tile" href="#/draw"><b>✏️ Drawing drill</b><small>Read a name, draw the structure, get it checked.</small></a>
      <a class="tile" href="#/name"><b>🏷️ Naming drill</b><small>See a structure, type its name.</small></a>
    </div>
    <h2>Badges</h2><div class="badges">${BADGES.map(([i, t, how, test]) => { let on = false; try { on = !!test(); } catch {} return `<div class="badge${on ? ' on' : ''}"><b>${i}</b>${esc(t)}<br><small class="muted">${esc(how)}</small></div>`; }).join('')}</div>`;
};
pages.play.after = ([game]) => (game === 'daily' ? dailyAfter : game === 'rush' ? rushAfter : game === 'match' ? matchAfter : () => {})();

// Daily: 3 reagent questions, 1 naming, 1 drawing, chosen by the date.
let daily = null;
function dailyPage() {
  const date = today();
  if (S.daily?.[date] && (!daily || daily.date !== date || daily.i >= 5)) {
    const d = S.daily[date];
    return `<h1>Daily challenge</h1><div class="card"><p>Today's score: <b>${d.score} / 5</b>. ${d.score === 5 ? 'Perfect!' : ''}</p><div class="daily-dots">${d.res.map(x => `<i class="${x ? 'ok' : 'no'}"></i>`).join('')}</div>
      <p>Streak: ${dailyStreak()} day${dailyStreak() === 1 ? '' : 's'}. A new challenge comes tomorrow.</p><div class="row"><button id="dshare">Copy result</button><a class="btn" href="#/play">More games</a></div></div>`;
  }
  if (!daily || daily.date !== date) {
    const rnd = seeded('hs-daily-' + date), ns = shuffle(names, rnd);
    daily = { date, i: 0, res: [], qs: [reagentQ(rnd), reagentQ(rnd), reagentQ(rnd)], name: ns[0], draw: ns[1] };
  }
  const i = daily.i;
  const dots = `<div class="daily-dots">${[0, 1, 2, 3, 4].map(k => `<i class="${k < daily.res.length ? (daily.res[k] ? 'ok' : 'no') : ''}"></i>`).join('')}</div>`;
  let body;
  if (i < 3) body = mcq(daily.qs[i]);
  else if (i === 3) body = `<p>Name this structure:</p><img src="${pngFor(daily.name.smiles)}" alt="Structure to name" width="220" height="220" style="background:#fff;border-radius:10px">
    <form id="dnf" class="row" style="margin-top:.5rem"><input type="text" id="dnin" placeholder="Type the name" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button class="pri">Check</button></form>`;
  else body = `<p>Draw <b>${esc(daily.draw.name)}</b>:</p><div id="sk"></div><button class="pri" id="dcheck" style="margin-top:.5rem">Check drawing</button>`;
  return `<h1>Daily challenge</h1><p class="muted">Question ${i + 1} of 5 · ${date}</p>${dots}<div class="card">${body}<div id="dfb" style="margin-top:.5rem"></div></div>`;
}
function dailyAfter() {
  const share = $('#dshare');
  if (share) { share.onclick = () => { const d = S.daily[today()]; navigator.clipboard.writeText(`Hydride & Seek daily ${today()}: ${d.score}/5 ${d.res.map(x => x ? '🟩' : '🟥').join('')}`).then(() => share.textContent = 'Copied'); }; return; }
  const fb = $('#dfb');
  const step = ok => {
    daily.res.push(ok); daily.i++;
    fb.innerHTML += `<button class="pri" id="dnext">${daily.i < 5 ? 'Next' : 'See score'}</button>`;
    if (daily.i === 5) { S.daily ||= {}; S.daily[daily.date] = { score: daily.res.filter(Boolean).length, res: daily.res }; save(); }
    $('#dnext').onclick = () => show(); $('#dnext').focus();
  };
  if (daily.i < 3) return bindMcq(daily.qs[daily.i], ok => { fb.innerHTML = ok ? '<p class="ok">✓ Right</p>' : '<p class="no">Not this one.</p>'; step(ok); });
  if (daily.i === 3) {
    let tries = 0;
    $('#dnf').onsubmit = async e => {
      e.preventDefault(); const v = $('#dnin').value.trim(); if (!v || fb.querySelector('#dnext')) return;
      fb.innerHTML = '<p class="muted">Checking…</p>';
      const key = await opsinKey(v).catch(() => undefined);
      if (key === undefined) { fb.innerHTML = '<p class="err">Couldn\'t reach OPSIN. Try again online.</p>'; return; }
      tries++;
      const ok = key === daily.name.key;
      if (ok || tries >= 2) { fb.innerHTML = ok ? '<p class="ok">✓ Correct</p>' : `<p class="no">Not quite. One answer: <b>${esc(daily.name.name)}</b></p>`; step(ok); }
      else fb.innerHTML = `<p class="no">${key === null ? "OPSIN can't read that name." : key.slice(0, 14) === daily.name.key.slice(0, 14) ? 'Right skeleton; check the stereochemistry.' : 'That names a different structure.'} One more try.</p>`;
    };
    $('#dnin').focus(); return;
  }
  const sk = createSketcher($('#sk'));
  let tries = 0;
  $('#dcheck').onclick = async () => {
    if (fb.querySelector('#dnext')) return;
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const r = await checkDrawing(sk, daily.draw);
    if (!r.smi) { fb.innerHTML = r.msg; return; }
    tries++;
    if (r.ok || tries >= 2) { fb.innerHTML = r.ok ? r.msg : `<p class="no">Not quite. The answer:</p><img src="${pngFor(daily.draw.smiles)}" alt="" width="180" height="180" style="background:#fff;border-radius:10px">`; step(!!r.ok); }
    else fb.innerHTML = r.msg + '<p class="muted">One more try.</p>';
  };
}

// Reagent Rush: as many as you can in 60 s.
let rush = null;
function rushPage() {
  if (!rush || rush.over) {
    return `<h1>⚡ Reagent Rush</h1><div class="card"><p>60 seconds. Each question shows what a reaction does; pick the reagent. A wrong answer costs 3 seconds.</p>
      ${rush?.over ? `<p>Score: <b>${rush.score}</b>${rush.score >= (S.best?.rush || 0) && rush.score ? ' · new best!' : ` · best ${S.best?.rush || 0}`}</p>${rush.missed.length ? `<details><summary>Review your misses</summary>${reagentTable(rush.missed)}</details>` : ''}` : ''}
      <button class="pri" id="rgo">${rush?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play">All games</a></div>`;
  }
  rush.q = reagentQ();
  return `<h1>⚡ Reagent Rush</h1><p class="row" style="justify-content:space-between"><span class="timer" id="rt">${Math.ceil(rush.left())}s</span><span>Score: <b>${rush.score}</b></span></p><div class="card">${mcq(rush.q)}</div>`;
}
function rushAfter() {
  const go = $('#rgo');
  if (go) { go.onclick = () => { const end = Date.now() + 60000; rush = { score: 0, missed: [], end, left: () => Math.max(0, (rush.end - Date.now()) / 1000) }; show(); }; return; }
  const tick = setInterval(() => {
    if (!location.hash.startsWith('#/play/rush')) return clearInterval(tick);
    const el = $('#rt'); if (el) el.textContent = Math.ceil(rush.left()) + 's';
    if (rush.left() <= 0) { clearInterval(tick); rush.over = true; S.best ||= {}; if (rush.score > (S.best.rush || 0)) S.best.rush = rush.score; save(); show(); }
  }, 250);
  bindMcq(rush.q, ok => {
    if (ok) rush.score++; else { rush.end -= 3000; rush.missed.push(reagents.find(r => r.r === rush.q.right)); }
    setTimeout(() => { clearInterval(tick); if (rush.left() <= 0) { rush.over = true; S.best ||= {}; if (rush.score > (S.best.rush || 0)) S.best.rush = rush.score; save(); } show(); }, ok ? 250 : 900);
  });
}

// Reagent Match: tap a reagent, then its reaction.
let match = null;
function matchPage() {
  if (!match || match.over) {
    return `<h1>🧩 Reagent Match</h1><div class="card"><p>Pair six reagents with what they do, as fast as you can. Tap one on the left, then its partner on the right.</p>
      ${match?.over ? `<p>Time: <b>${match.time} s</b> with ${match.miss} miss${match.miss === 1 ? '' : 'es'}${match.time <= (S.best?.match || Infinity) ? ' · new best!' : ` · best ${S.best.match} s`}</p>` : ''}
      <button class="pri" id="mgo">${match?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play">All games</a></div>`;
  }
  return `<h1>🧩 Reagent Match</h1><p class="row" style="justify-content:space-between"><span class="timer" id="mt">0s</span><span>Misses: ${match.miss}</span></p>
    <div class="matchgrid">${match.left.map((r, i) => `<button data-l="${i}" class="${match.gone.has(r.r) ? 'gone' : ''}">${esc(r.r)}</button><button data-r="${i}" class="${match.gone.has(match.right[i].r) ? 'gone' : ''}">${esc(shortDoes(match.right[i]))}</button>`).join('')}</div>`;
}
function matchAfter() {
  const go = $('#mgo');
  if (go) { go.onclick = () => { const pick = shuffle(reagents).slice(0, 6); match = { left: pick, right: shuffle(pick), gone: new Set(), miss: 0, start: Date.now() }; show(); }; return; }
  const tick = setInterval(() => { if (!location.hash.startsWith('#/play/match') || match.over) return clearInterval(tick); const el = $('#mt'); if (el) el.textContent = Math.floor((Date.now() - match.start) / 1000) + 's'; }, 250);
  let sel = null;
  app.querySelectorAll('[data-l],[data-r]').forEach(b => b.onclick = () => {
    const side = b.dataset.l != null ? 'l' : 'r', r = side === 'l' ? match.left[b.dataset.l] : match.right[b.dataset.r];
    if (!sel || sel.side === side) { app.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); sel = { side, r, b }; b.classList.add('sel'); return; }
    if (sel.r === r) {
      match.gone.add(r.r); sel.b.classList.add('gone'); b.classList.add('gone'); sel = null;
      if (match.gone.size === 6) { clearInterval(tick); match.over = true; match.time = Math.round((Date.now() - match.start) / 1000) + match.miss * 2; S.best ||= {}; if (!S.best.match || match.time < S.best.match) S.best.match = match.time; save(); show(); }
    } else {
      match.miss++; [sel.b, b].forEach(x => { x.classList.remove('sel'); x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 300); }); sel = null;
    }
  });
}

// ---- flags ----
function flagButton(where) { return `<span class="flagwrap"><button class="link" data-flag="${esc(where)}">Flag a mistake</button></span>`; }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-flag]'); if (!b) return;
  const w = b.closest('.flagwrap');
  w.innerHTML = `<input type="text" placeholder="What looks wrong? (optional)" style="width:16rem"> <button class="link">Save flag</button>`;
  const inp = w.querySelector('input'); inp.focus();
  const done = () => { S.flags.push({ where: b.dataset.flag.slice(0, 160), note: inp.value.trim().slice(0, 300), at: new Date().toLocaleDateString('en-CA') }); save(); w.innerHTML = '<span class="muted">Flagged, thanks.</span>'; };
  w.querySelector('button').onclick = done;
  inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } };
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
  const titles = { '': '', ch: chapter(Number(args[0]))?.title, review: 'Review', mol: args[0] ? decodeURIComponent(args[0]).replace(/^smiles:.*/, 'Your drawing') : 'Molecules', name: 'Naming drill', draw: 'Drawing drill', play: 'Play',
    reagents: 'Reagents', stats: 'Stats', search: 'Search', ref: 'Quick reference', glossary: 'Glossary', about: 'About' };
  document.title = (titles[name] ? titles[name] + ' · ' : '') + 'Hydride & Seek';
  if (page.after) await page.after(args);
}
addEventListener('hashchange', () => { if (!location.hash.startsWith('#/review')) session = null; if (!location.hash.startsWith('#/play/rush')) rush = rush?.over ? rush : null; if (!location.hash.startsWith('#/play/match')) match = match?.over ? match : null; show().then(() => app.focus({ preventScroll: true })); scrollTo(0, 0); });
loadData().then(() => { updateDue(); return show(); }).catch(e => { app.innerHTML = `<p class="err">Couldn't load the study guide (${esc(e.message)}).</p>`; });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
