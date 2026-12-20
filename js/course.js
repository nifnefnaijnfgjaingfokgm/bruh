// Course maps, a study plan from an exam date, and mock exams from a blueprint (#/course, #/plan, #/mock).
import { selfSection } from './attempt.js';
import { topicsOf, topicsLabel, topicPicker, pickedTopics, bindTopics } from './topics.js';
import { openCourseEditor } from './course-editor.js';
import { addDays, daysBetween, isDate, plural, makePlan, paceByDeck, toICS, blockText } from './schedule.js';
export { addDays, daysBetween, makePlan, toICS, blockText, daySummary } from './schedule.js';

export const FORMAT = 'isomentor-course-map';

// ---- course maps ----
/** Reads a course map from parsed JSON. Unknown topics, mechanisms and ranking categories are left out and listed
 *  in problems; a file that isn't a course map at all throws. known: { chapters, mechs, cats } as Sets. */
export function parseMap(o, known) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('This isn’t a course map: the file should hold one JSON object.');
  if (!Array.isArray(o.lessons) || !o.lessons.length) throw new Error('A course map needs a "lessons" list with at least one lesson.');
  const problems = [], str = (v, n = 160) => typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, n) : '';
  const list = (v, keep, what, where) => (Array.isArray(v) ? v : []).filter(x => { const k = keep(x); if (!k) problems.push(`${where}: ${what} “${String(x).slice(0, 40)}” isn’t on this site, so it was left out.`); return k; });
  const ids = new Set();
  const lessons = o.lessons.slice(0, 300).map((l, i) => {
    const where = `Lesson ${i + 1}`;
    let id = str(l?.id, 40) || `L${i + 1}`;
    if (ids.has(id)) {
      const original = id;
      let k = i;
      do { id = 'L' + (++k); } while (ids.has(id));
      problems.push(`${where}: the id “${original}” was used twice, so this one became “${id}”.`);
    }
    ids.add(id);
    if (l?.date != null && l.date !== '' && !isDate(l.date)) problems.push(`${where}: the date “${String(l.date).slice(0, 20)}” isn’t YYYY-MM-DD, so it was left out.`);
    return {
      id, title: str(l?.title) || where, date: isDate(l?.date) ? l.date : '',
      chapters: [...new Set(list(l?.chapters, x => known.chapters.has(Number(x)), 'topic', where).map(Number))],
      mechanisms: [...new Set(list(l?.mechanisms, x => known.mechs.has(x), 'mechanism', where))],
      rankings: [...new Set(list(l?.rankings, x => known.cats.has(x), 'ranking category', where))],
    };
  });
  const exams = (Array.isArray(o.exams) ? o.exams : []).slice(0, 30).map((e, i) => {
    const where = `Exam ${i + 1}`;
    if (e?.date != null && e.date !== '' && !isDate(e.date)) problems.push(`${where}: the date “${String(e.date).slice(0, 20)}” isn’t YYYY-MM-DD, so it was left out.`);
    const scope = [...new Set(list(e?.lessons, x => ids.has(String(x)), 'lesson', where).map(String))];
    if (e?.lessons != null && (!Array.isArray(e.lessons) || (e.lessons.length && !scope.length))) {
      problems.push(where + ' was omitted because its lesson list could not be matched.');
      return null;
    }
    return { title: str(e?.title) || where, date: isDate(e?.date) ? e.date : '', lessons: scope };
  }).filter(Boolean);
  return { map: { format: FORMAT, version: 1, title: str(o.title) || 'My course', lessons, exams }, problems };
}

// What an exam (or a stretch of topics) covers. A range is { chapters, mechs, cats, label }.
export function examRange(map, exam) {
  const ls = exam?.lessons?.length ? map.lessons.filter(l => exam.lessons.includes(l.id)) : map.lessons;
  return { chapters: new Set(ls.flatMap(l => l.chapters)), mechs: new Set(ls.flatMap(l => l.mechanisms)), cats: new Set(ls.flatMap(l => l.rankings)),
    label: exam ? `${exam.title} · ${map.title}` : map.title };
}
export function topicRange(topics, rankCh) {
  const chapters = new Set(topics);
  return { chapters, mechs: new Set(), cats: new Set(Object.keys(rankCh).filter(c => chapters.has(rankCh[c]))), label: topicsLabel(topics) };
}
/** Is a card (from app.js's card list) in the range? */
export const inRange = (r, c) => c.deck === 'rank' ? r.cats.has(c.set.cat) : c.deck === 'mech' ? (r.chapters.has(c.ch) || r.mechs.has(c.m.id)) : r.chapters.has(c.ch);

// ---- mock exams ----
// Question types and points, modeled on how organic chemistry exams are usually built. The items are this site's own.
export const BLUEPRINT = [
  { id: 'mech', deck: 'mech', n: 4, pts: 6, title: 'Mechanism: push the arrows', note: 'each from a different mechanism' },
  { id: 'prod', deck: 'rxn', n: 6, pts: 4, title: 'Predict the product', note: 'geometry checks first, then connectivity' },
  { id: 'rank', deck: 'rank', n: 3, pts: 4, title: 'Rate, acidity or stability: rank it', note: 'then read the reason' },
  { id: 'synth', deck: 'synth', n: 2, pts: 8, title: 'Synthesis: choose each reagent', note: 'multistep' },
  { id: 'reag', deck: 'reagent', n: 4, pts: 2, title: 'Reagents: what does it do?', note: 'self-graded' },
  { id: 'concept', deck: 'guide', n: 4, pts: 4, title: 'Concepts and short answers', note: 'self-graded' },
];
// A spectral task takes the place of one four-point product question.
const spectrum={id:'spectra',deck:'evidence',n:1,pts:4,title:'Interpret spectral evidence',note:'structure and three supporting choices'};
export const spectralBlueprint=BLUEPRINT.flatMap(s=>s.id==='prod'?[{...s,n:s.n-1},spectrum]:[s]);
export const blueprintFor=r=>r.chapters.has(14) || r.chapters.has(15)?spectralBlueprint:BLUEPRINT;
const scoringFor=items=>items.some(x=>x.sec==='spectra')?spectralBlueprint:BLUEPRINT;
export const blueprintMax = (bp = BLUEPRINT) => bp.reduce((s, x) => s + x.n * x.pts, 0);
export function seeded(seed) {
  let a = 2166136261; for (const c of String(seed)) { a ^= c.codePointAt(0); a = Math.imul(a, 16777619); }
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (arr, rnd) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/** Two forms that share no item and no group (a group is one mechanism, for example).
 *  pools: { sectionId: [{ id, group, pri }] }. The same seed always gives the same forms. */
export function buildForms(pools, seed, bp = BLUEPRINT) {
  const rnd = seeded(seed), A = [], B = [];
  for (const sec of bp) {
    const groups = Object.values(Object.groupBy(pools[sec.id] || [], x => x.group));
    // Keep the priority tiers, then put pairs of groups of similar format
    // next to each other before alternating between A and B.
    const paired = groups => {
      const bins = Object.values(Object.groupBy(shuffle(groups, rnd), g => g[0].band || 'general'));
      const pairs = [], singles = [];
      for (const bin of bins) {
        while (bin.length >= 2) pairs.push(bin.splice(-2));
        if (bin.length) singles.push(bin[0]);
      }
      return [...shuffle(pairs, rnd).flat(), ...shuffle(singles, rnd)];
    };
    const ordered = [...paired(groups.filter(g => g.some(x => x.pri))), ...paired(groups.filter(g => !g.some(x => x.pri)))];
    for (const [half, out] of [[0, A], [1, B]]) {
      const lists = ordered.filter((_, k) => k % 2 === half).map(g => shuffle(g, rnd)), got = [];
      while (got.length < sec.n && lists.some(l => l.length)) for (const l of lists) if (l.length && got.length < sec.n) got.push(l.shift());
      for (const x of got) out.push({ id: x.id, sec: sec.id });
    }
  }
  return { A, B };
}
/** Score per question type from the first answer to each item. first: Map id → log entry; wrong(entry) → boolean. */
export function mockScore(items, first, wrong, bp = scoringFor(items)) {
  const by = bp.map(s => ({ id: s.id, title: s.title, n: 0, right: 0, missed: 0, skipped: 0, pts: 0, max: 0 }));
  for (const it of items) {
    const sec = bp.find(s => s.id === it.sec), row = by.find(r => r.id === it.sec), e = first.get(it.id);
    row.n++; row.max += sec.pts;
    if (!e) row.skipped++; else if (wrong(e)) row.missed++; else { row.right++; row.pts += sec.pts; }
  }
  const rows = by.filter(r => r.n), score = rows.reduce((s, r) => s + r.pts, 0), max = rows.reduce((s, r) => s + r.max, 0);
  return { rows, score, max, pct: max ? Math.round(100 * score / max) : 0 };
}

// ---- pages ----
// ctx comes from app.js: { app, esc, rich, hySays, S, save, show, guide, cards, MECHS, RXN, RANKS, DATA, runSet, mechTried, secsPerReview, weakIds, today, toast }
const $ = (s, el = document) => el.querySelector(s);
const known = c => ({ chapters: new Set(c.guide.chapters.map(x => x.number)), mechs: new Set(c.MECHS.map(m => m.id)), cats: new Set(c.RANKS.map(r => r.cat)) });
const allMaps = c => [...c.DATA.maps, ...Object.values(c.S.course?.maps || {})];
const activeMap = c => allMaps(c).find(m => m.id === c.S.course?.active) || c.DATA.maps[1];
const fmtDay = (iso, today) => { const k = daysBetween(today, iso); return k === 0 ? 'Today' : k === 1 ? 'Tomorrow' : new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); };
const tried = (c, card) => card.deck === 'mech' ? c.mechTried(card.m) : !!c.S.cards[card.id]?.reps;
function lessonCards(c, l) { const r = { chapters: new Set(l.chapters), mechs: new Set(l.mechanisms), cats: new Set(l.rankings) }; return c.cards.filter(x => x.deck !== 'own' && inRange(r, x)); }
// Copy a sample before changing it, so the built-in one stays as shipped.
function editable(c) {
  const m = activeMap(c);
  if (!m.sample) return m;
  const copy = { ...structuredClone(m), id: 'my-' + m.id + '-' + Date.now().toString(36), title: m.title.replace(/^Sample: /, '') + ' (my copy)', sample: false };
  (c.S.course ||= { maps: {} }).maps ||= {}; c.S.course.maps[copy.id] = copy; c.S.course.active = copy.id; c.save();
  return copy;
}
// The exams the plan and mock pages can aim at: every exam on the active map, then topics picked one by one.
function examChoices(c) {
  const m = activeMap(c);
  return [...m.exams.map((e, i) => [`map:${m.id}:${i}`, e.title, e]), ['topics', 'Choose topics instead', null]];
}
const snapshot = r => ({ chapters: [...r.chapters], mechs: [...r.mechs], cats: [...r.cats], label: r.label });
function rangeOf(c, o) {
  if (o.scope) {
    const { chapters, mechs, cats, label } = o.scope;
    return { chapters: new Set(chapters), mechs: new Set(mechs), cats: new Set(cats), label };
  }
  const m = activeMap(c), ex = o.exam?.startsWith('map:') ? m.exams[Number(o.exam.split(':').pop())] : null;
  if (ex && o.exam.startsWith(`map:${m.id}:`)) return examRange(m, ex);
  return topicRange(chosen(c, o), c.DATA.rankCh);
}
const chosen = (c, o) => topicsOf(o, c.guide.chapters.map(x => x.number), 16, 25);
const rangeForm = (c, o, pre) => {
  const choices = examChoices(c);
  const changed = o.exam !== 'topics' && o.scope && JSON.stringify(snapshot(rangeOf(c,{ ...o, scope: null }))) !== JSON.stringify(o.scope);
  if (changed) choices.unshift(['saved', 'Saved scope · ' + o.scope.label]);
  const cur = changed ? 'saved' : choices.some(x => x[0] === o.exam) ? o.exam : choices[0][0];
  return `<label>Exam <select id="${pre}ex">${choices.map(([v, l]) => `<option value="${c.esc(v)}"${v === cur ? ' selected' : ''}>${c.esc(l)}</option>`).join('')}</select></label>
    <div id="${pre}topics"${cur === 'topics' ? '' : ' hidden'}>${topicPicker(pre + 'pick', c.guide.chapters, chosen(c, o))}</div>
    <p class="muted ins-small">Exams come from your course map: <a href="#/course">${c.esc(activeMap(c).title)}</a>.</p>`;
};
function readRange(pre, previous) {
  const exam = $('#' + pre + 'ex').value, topics = pickedTopics(pre + 'pick');
  return exam === 'saved' ? { exam: previous.exam, scope: previous.scope, topics } : { exam, topics };
}
const noTopics = o => o.exam === 'topics' && !o.topics.length;
const bindRange = pre => { bindTopics(pre + 'pick'); $('#' + pre + 'ex').onchange = e => { $('#' + pre + 'topics').hidden = e.target.value !== 'topics'; }; };

// Course map page
function coursePage(c) {
  const m = activeMap(c), e = c.esc, maps = allMaps(c);
  const lessons = m.lessons.map((l, i) => {
    const cs = lessonCards(c, l), k = cs.filter(x => tried(c, x)).length;
    const links = [...l.chapters.map(n => `<a href="#/ch/${n}">Topic ${n}</a>`), ...l.mechanisms.map(id => `<a href="#/mech/${id}">${e(c.MECHS.find(x => x.id === id)?.title || id)}</a>`), ...l.rankings.map(cat => `<a href="#/rank/${encodeURIComponent(cat)}">Rank: ${e(cat)}</a>`)];
    return `<li class="card lesson" data-i="${i}">
      <div class="row"><input class="ltitle" value="${e(l.title)}" aria-label="Lesson ${i + 1} title"><label class="muted ins-small">Date <input type="date" class="ldate" value="${e(l.date || '')}" aria-label="Lesson ${i + 1} date"></label></div>
      ${links.length ? `<div class="chips">${links.join('')}</div>` : '<p class="muted ins-small">No topics, mechanisms or rankings listed.</p>'}
      <div class="row"><div class="bar" style="flex:1;min-width:6rem" role="img" aria-label="${k} of ${cs.length} items tried"><i style="width:${cs.length ? Math.round(100 * k / cs.length) : 0}%"></i></div><span class="muted ins-small">${k} of ${cs.length} items tried</span>
        <button data-act="prac"${cs.length ? '' : ' disabled'}>Practice this lesson</button><button data-act="up" aria-label="Move lesson ${i + 1} up"${i ? '' : ' disabled'}>↑</button><button data-act="down" aria-label="Move lesson ${i + 1} down"${i < m.lessons.length - 1 ? '' : ' disabled'}>↓</button><button data-act="del" aria-label="Remove lesson ${i + 1}">✕</button></div></li>`;
  }).join('');
  const exams = m.exams.map((x, i) => `<li><b>${e(x.title)}</b>${x.date ? ` · ${e(x.date)}` : ''} <span class="muted ins-small">· ${plural(x.lessons.length || m.lessons.length, 'lesson')}</span>
    <label class="muted ins-small">Date <input type="date" class="edate" data-i="${i}" value="${e(x.date || '')}" aria-label="${e(x.title)} date"></label>
    <a class="btn" href="#/plan/${i}">Plan for it</a> <a class="btn" href="#/mock/${i}">Mock exam</a></li>`).join('');
  return `<h1>Course map</h1>
    <p>Organize topics into lessons and choose which lessons each exam covers. Use the same selection for planning, practice and mock exams.</p>
    <div class="row"><button class="pri" id="cnew">Create a course</button><button id="cedit">${m.sample ? 'Customize this sample' : 'Edit course'}</button></div>
    <div class="card settings">
      <label>Map <select id="cmap">${maps.map(x => `<option value="${e(x.id)}"${x.id === m.id ? ' selected' : ''}>${e(x.title)}</option>`).join('')}</select></label>
      <div class="row"><label class="btn" for="cimp">Import a map file…</label><input type="file" id="cimp" accept=".json,application/json" class="sr-only"><button id="cexp">Download this map</button>${m.sample ? '' : '<button id="cdel">Remove this map</button>'}</div>
      <div id="cmsg" aria-live="polite"></div>
      <p class="note">${m.sample ? 'The samples follow this site’s own topic order. Changing a date or a lesson makes your own copy. ' : ''}Maps stay in this browser and go into your progress backup. Nothing is uploaded.</p>
      <details><summary>Make your own map file</summary>
        <p>Download a sample, edit it in any text editor, and import it. The file is JSON: a <code>title</code>, a list of <code>lessons</code> (each with an <code>id</code>, a <code>title</code>, an optional <code>date</code> as YYYY-MM-DD, and lists of <code>chapters</code> as topic numbers, <code>mechanisms</code> as the ids in mechanism links, and <code>rankings</code> as ranking category names), and a list of <code>exams</code> (each with a <code>title</code>, an optional <code>date</code>, and the <code>lessons</code> ids it covers).</p>
        <pre class="code">{ "title": "My course", "lessons": [ { "id": "L1", "title": "Dienes", "date": "2027-01-12", "chapters": [16], "mechanisms": ["diels"], "rankings": ["Diels–Alder"] } ],
  "exams": [ { "title": "Exam 1", "date": "2027-02-10", "lessons": ["L1"] } ] }</pre></details>
    </div>
    <h2>Lessons</h2><ol class="lessons">${lessons}</ol>
    <h2>Exams</h2>${exams ? `<ul class="exams">${exams}</ul>` : '<p class="muted">This map lists no exams. The study plan and mock exams can still use topics you pick.</p>'}`;
}
function courseAfter(c) {
  function edit(source) {
    openCourseEditor(c, source, draft => {
      const { map, problems } = parseMap(draft,known(c));
      if (problems.length) return false;
      map.id = source && !source.sample ? source.id : 'map-' + randomId();
      (c.S.course ||= {}).maps ||= {};
      c.S.course.maps[map.id] = map;
      c.S.course.active = map.id;
      c.save(); c.show();
      return true;
    });
  }
  $('#cnew').onclick = () => edit(null);
  $('#cedit').onclick = () => edit(activeMap(c));
  const msg = t => { $('#cmsg').innerHTML = t; };
  $('#cmap').onchange = e => { (c.S.course ||= { maps: {} }).active = e.target.value; c.save(); c.show(); };
  $('#cexp').onclick = () => {
    const m = activeMap(c), { sample, id, ...out } = m;
    download(JSON.stringify(out, null, 1), (m.title.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'course') + '.json', 'application/json');
  };
  $('#cimp').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try {
      if (f.size > 2e6) throw new Error('That file is too big for a course map.');
      const { map, problems } = parseMap(JSON.parse(await f.text()), known(c));
      map.id = 'map-' + Date.now().toString(36);
      (c.S.course ||= { maps: {} }).maps ||= {}; c.S.course.maps[map.id] = map; c.S.course.active = map.id; c.save(); await c.show();
      msg(`<p class="ok">Imported “${c.esc(map.title)}”: ${plural(map.lessons.length, 'lesson')}, ${plural(map.exams.length, 'exam')}.</p>${problems.length ? `<details open><summary>${plural(problems.length, 'note')}</summary><ul>${problems.slice(0, 40).map(p => `<li>${c.esc(p)}</li>`).join('')}</ul></details>` : ''}`);
    } catch (err) { msg(`<p class="no">${c.esc(err instanceof SyntaxError ? 'That file isn’t valid JSON.' : err.message)}</p>`); }
  };
  const del = $('#cdel'); if (del) del.onclick = e => {
    if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to remove it'; return; }
    delete c.S.course.maps[c.S.course.active]; c.S.course.active = c.DATA.maps[1].id; c.save(); c.show();
  };
  c.app.querySelectorAll('.lesson').forEach(li => {
    const i = Number(li.dataset.i);
    li.querySelector('.ltitle').onchange = e => { const m = editable(c); m.lessons[i].title = e.target.value.trim().slice(0, 160) || m.lessons[i].title; c.save(); c.show(); };
    li.querySelector('.ldate').onchange = e => { const m = editable(c); m.lessons[i].date = isDate(e.target.value) ? e.target.value : ''; c.save(); c.show(); };
    li.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const act = b.dataset.act;
      if (act === 'prac') { const m = activeMap(c), l = m.lessons[i]; return c.runSet(shuffle(lessonCards(c, l), Math.random).slice(0, 20), { label: `Lesson: ${l.title}` }); }
      if (act === 'del') {
        const map = activeMap(c);
        if (map.lessons.length === 1 || map.exams.some(x => x.lessons.length === 1 && x.lessons[0] === map.lessons[i].id)) {
          c.toast('Edit the course to reassign the last lesson first.'); return;
        }
      }
      const m = editable(c), j = act === 'up' ? i - 1 : i + 1;
      if (act === 'del') { const [gone] = m.lessons.splice(i, 1); for (const x of m.exams) x.lessons = x.lessons.filter(id => id !== gone.id); }
      else [m.lessons[i], m.lessons[j]] = [m.lessons[j], m.lessons[i]];
      c.save(); c.show();
    });
  });
  c.app.querySelectorAll('.edate').forEach(inp => inp.onchange = e => { const m = editable(c); m.exams[Number(inp.dataset.i)].date = isDate(e.target.value) ? e.target.value : ''; c.save(); c.show(); });
}
function download(text, name, type) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

// Study plan page
const MINS = { read: 15, rxn: 2, synth: 4, rank: 1.5, guide: 0.75, reagent: 0.5, own: 0.75 };
function freshItems(c, r) {
  const out = [];
  for (const n of [...r.chapters].sort((a, b) => a - b)) {
    const t = c.guide.chapters.find(x => x.number === n); if (!t) continue;
    if (!c.S.read[n]) out.push({ key: 'read:' + n, kind: 'read', ch: n, mins: MINS.read, href: `#/ch/${n}`, label: `Read topic ${n}: ${t.title}` });
    for (const m of c.MECHS.filter(m => m.ch === n)) if (!c.mechTried(m)) out.push({ key: 'mech:' + m.id, kind: 'mech', ch: n, mins: Math.max(3, m.steps.length * 1.5), href: `#/mech/${m.id}`, label: `${m.title} mechanism` });
    for (const x of c.cards.filter(x => x.ch === n && ['rxn', 'synth', 'guide', 'reagent', 'own'].includes(x.deck) && !c.S.cards[x.id]?.reps)) out.push({ key: x.id, kind: x.deck, ch: n, mins: MINS[x.deck], ids: [x.id], label: x.front });
  }
  // Mechanisms the map lists under another topic, and rankings, come after the topics.
  for (const m of c.MECHS.filter(m => r.mechs.has(m.id) && !r.chapters.has(m.ch))) if (!c.mechTried(m)) out.push({ key: 'mech:' + m.id, kind: 'mech', ch: m.ch, mins: Math.max(3, m.steps.length * 1.5), href: `#/mech/${m.id}`, label: `${m.title} mechanism` });
  for (const x of c.cards.filter(x => x.deck === 'rank' && r.cats.has(x.set.cat) && !c.S.cards[x.id]?.reps)) out.push({ key: x.id, kind: 'rank', ch: 0, mins: MINS.rank, ids: [x.id], label: x.front });
  return out;
}
let focusPlan = false;
const randomId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
const validId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,64}$/.test(id);
const datesOff = o => Array.isArray(o.blocked) ? o.blocked.filter(isDate) : [];
const budget = (n, alt) => Number.isInteger(n) && n >= 0 && n <= 300 ? n : alt;
function planPage(c, [exIdx]) {
  const o = { minutes: 45, ...(c.S.plan || {}) };
  const ex = activeMap(c).exams[Number(exIdx)];
  if (ex) { o.exam = `map:${activeMap(c).id}:${exIdx}`; delete o.scope; if (ex.date) o.date = ex.date; }
  if (!isDate(o.date) || daysBetween(c.today(), o.date) < 1) o.date = addDays(c.today(), 14);
  const min = budget(o.minutes,45);
  return `<h1>Study plan</h1>
    <p>Choose an exam or pick your topics. Set either daily budget to zero for days off.</p>
    <form id="plf" class="card settings">${rangeForm(c,o,'pl')}
      <div class="pl-inputs">
        <label>Exam date <input type="date" id="pldate" value="${o.date}" min="${addDays(c.today(),1)}" max="${addDays(c.today(),730)}" required></label>
        <label>Weekday minutes <input type="number" id="plmin" min="0" max="300" value="${min}" required></label>
        <label>Weekend minutes <input type="number" id="plweekend" min="0" max="300" value="${budget(o.weekend,min)}" required></label>
        <label>Keep free each day (min) <input type="number" id="plbuffer" min="0" max="300" value="${budget(o.buffer,0)}" required></label>
      </div>
      <div class="row"><label>Unavailable date <input type="date" id="plblock" min="${c.today()}"></label>
      <button type="button" id="pladd">Add day off</button></div>
      <div id="plblocked" class="row"></div>
      <label><input type="checkbox" id="plspread"${o.spread ? ' checked' : ''}> Spread excess reviews over later study days</label>
      <label><input type="checkbox" id="plmocks"${o.mocks === false ? '' : ' checked'}> Reserve mock exams when there’s time</label>
      <div class="row"><button class="pri">${exIdx == null && c.S.plan?.date ? 'Update plan' : 'Make the plan'}</button>
      <span id="plmsg" role="status"></span></div></form>
    <div id="plout">${c.S.plan?.date && (exIdx == null || exIdx === 'day') ? '<p class="muted">Working it out…</p>' : ''}</div>`;
}

async function planFor(c,o) {
  const range = rangeOf(c,o), cards = c.cards.filter(x => inRange(range, x)), ids = new Set(cards.map(x => x.id));
  const pace = paceByDeck(c.log()), reviews = cards.filter(x => c.S.cards[x.id]?.reps && c.S.cards[x.id].due)
    .map(x => ({ id: x.id, due: new Date(c.S.cards[x.id].due).toLocaleDateString('en-CA'), seconds: pace[x.deck]?.seconds || 20 }));
  const weak = (await c.weakIds()).filter(id => ids.has(id));
  const forms = formsFor(c,range), availableForms = { A: forms.A.length, B: forms.B.length };
  const plan = makePlan({ today: c.today(), exam: o.date, minutes: budget(o.minutes,45), weekend: budget(o.weekend,undefined),
    blocked: datesOff(o), buffer: budget(o.buffer,0), spread: o.spread, mocks: o.mocks, mockDates: o.mockDates,
    dropped: o.dropped, moved: o.moved, fresh: freshItems(c,range), weak, reviews, availableForms });
  return { plan, range, pace, forms };
}
function planSummary(c, plan, range, pace, o, forms) {
  const totals = { Reviews: 0, 'Weak spots': 0, Mocks: 0, 'New material': 0 };
  for (const d of plan.days) for (const b of d.blocks) totals[({review:'Reviews',weak:'Weak spots',mock:'Mocks'})[b.kind] || 'New material'] += b.mins;
  const nDrop = Object.keys(o.dropped || {}).length, over = plan.days.some(d => d.over), n = plan.days.filter(d => d.limit > 0).length;
  const missing = plan.unplaced;
  const names = { guide:'Topic cards', reagent:'Reagents', mech:'Arrows', rxn:'Product prediction', synth:'Synthesis', rank:'Ranking', own:'Your cards', pair:'Comparisons' };
  const mocks = plan.days.flatMap(d => d.blocks).filter(b => b.kind === 'mock');
  const why = plan.span < 3 ? 'Allow at least three calendar days.' : !forms.A.length && !forms.B.length ? 'No eligible questions in this range.' :
    'A mock needs a study day with at least 30 minutes available before reviews. Form A needs five calendar days and a second study day.';
  return `<section class="card pl-summary">
    <h2 tabindex="-1" id="plsummary">${plural(n,'study day')} · ${plan.scheduled} min scheduled</h2>
    <p>${c.esc(range.label)} · ${o.date}</p>
    <dl>${Object.entries(totals).map(([name,num]) => `<div><dt>${name}</dt><dd>${num} min</dd></div>`).join('')}</dl>
    ${plan.shortage ? `<p class="no"><b>About ${plan.shortage} min over available time.</b> ${over ? 'Some days have more reviews than you have time for.' : ''}
      ${missing.length ? 'Some work is still unscheduled.' : ''} Adjust availability or narrow your topics.</p>
      ${over ? '<button id="plmove">Spread excess reviews</button>' : ''}
      ${missing.length ? `<details><summary>Unscheduled work (${missing.length})</summary><ul>${missing.map(b => `<li>${c.esc(blockText({...b, mins: Math.ceil(b.mins)}))}</li>`).join('')}</ul></details>` : ''}` :
      `<p class="ok">${!n ? 'No study days available.' : plan.scheduled ? 'All included work fits your time budget.' : 'No remaining blocks for these topics.'}</p>`}
    ${o.mocks !== false && !mocks.length ? `<p class="note">No mock scheduled. ${nDrop && (o.dropped['mock:A'] || o.dropped['mock:B']) ? 'Restore dropped blocks to include them.' : why}</p>` : ''}
    ${o.mocks !== false && forms.A.length && !forms.B.length ? '<p class="note">Only Form A has questions for this scope.</p>' : ''}
    <details><summary>How these times work</summary>
      <p>The plan updates from today. Each block rounds up to a full minute. Reviews include known due dates through the day before your exam. New answers may add reviews. You can defer reviews here without changing the card due dates.</p>
      <p>Review estimates use the slower end of your last 60 timings per type (75th percentile plus four seconds) after eight samples. Shorter histories use defaults. Hidden tabs and long gaps are filtered out.</p>
      <ul>${Object.entries(pace).map(([deck,v]) => `<li>${names[deck]} · ${v.seconds} s each · ${v.n < 8 ? 'default' : plural(v.n,'sample')}</li>`).join('')}</ul>
      <p>Mocks use up to 75 minutes. Short forms reduce the question count. Time for new work and weak spots is an estimate.</p></details>
    <div class="row"><button id="plics"${plan.scheduled ? '' : ' disabled'}>Download calendar (.ics)</button>
      ${nDrop ? `<button id="plrest">Restore ${plural(nDrop, 'dropped item')}</button>` : ''}<button id="plclear">Clear plan</button></div>
    <p class="note">The calendar is a snapshot. Open its links in this browser with this plan saved. After edits, replace the old import if your calendar keeps copies. No automatic updates or reminders.</p></section>`;
}
async function planAfter(c, [exIdx, planId, dateLink]) {
  bindRange('pl');
  const output = $('#plout'), prev = c.S.plan || {}, off = new Set(datesOff(prev).filter(d => d >= c.today()));
  const msg = t => $('#plmsg').textContent = t;
  const paint = () => {
    $('#plblocked').innerHTML = [...off].sort().map(d => `<button type="button" data-free="${d}" aria-label="Remove day off ${d}">${d} ×</button>`).join('');
  };
  paint();
  $('#plblocked').onclick = e => { if (off.delete(e.target.dataset.free)) { paint(); $('#plblock').focus(); } };
  $('#pladd').onclick = () => {
    const d = $('#plblock').value;
    if (!isDate(d) || d < c.today() || d >= $('#pldate').value) return msg('Pick a day from today up to the day before your exam.');
    off.add(d); paint(); $('#plblock').value = ''; msg('Day off added. Save the plan to apply it.');
  };
  $('#plex').addEventListener('change', () => {
    const ex = examChoices(c).find(([v]) => v === $('#plex').value)?.[2];
    if (isDate(ex?.date) && ex.date > c.today()) $('#pldate').value = ex.date;
  });
  $('#plf').onsubmit = e => {
    e.preventDefault();
    const date = $('#pldate').value;
    if ($('#plblock').value) return msg('Add the day off or clear the unavailable date first.');
    if (!isDate(date) || daysBetween(c.today(), date) < 1) return msg('Pick an exam date after today.');
    const o = { ...readRange('pl',prev), date, minutes: +$('#plmin').value, weekend: +$('#plweekend').value,
      blocked: [...off].filter(d => d < date).sort(), buffer: +$('#plbuffer').value, spread: $('#plspread').checked, mocks: $('#plmocks').checked };
    if (noTopics(o)) return msg('Pick at least one topic.');
    o.scope = snapshot(rangeOf(c,o));
    const same = prev.date === date && JSON.stringify(prev.scope || snapshot(rangeOf(c,prev))) === JSON.stringify(o.scope);
    c.S.plan = { ...o, id: same && validId(prev.id) ? prev.id : randomId(), revision: same ? (prev.revision || 0)+1 : 0,
      dropped: same ? prev.dropped || {} : {}, moved: same ? prev.moved || {} : {} };
    focusPlan = true; c.save();
    if (location.hash !== '#/plan') location.hash = '#/plan'; else c.show();
  };
  if (exIdx === 'day' && (!prev.date || !validId(planId) || planId !== prev.id || !isDate(dateLink))) {
    output.innerHTML = '<p role="status" class="card">This calendar link belongs to another plan or browser. Check the event description for the saved blocks. <a href="#/plan">Open current plan</a></p>'; return;
  }
  if ((exIdx != null && exIdx !== 'day') || !prev.date) return;
  const o = prev, span = daysBetween(c.today(),o.date);
  if (!isDate(o.date) || span > 730 || span < 1) {
    output.innerHTML = `<div class="card"><p>${span === 0 ? 'Your exam is today. Good luck!' : span < 0 ? 'That exam date has passed.' : 'Choose a date in the next two years.'}</p><a class="btn" href="#/review">Review</a></div>`; return;
  }
  const { plan, range, pace, forms } = await planFor(c,o);
  if (!output.isConnected || o !== c.S.plan) return;
  if (!validId(o.id) || !o.scope || !o.mockDates) {
    if (!validId(o.id)) o.id = randomId();
    o.scope ||= snapshot(range); o.mockDates ||= plan.mockDates; c.save();
  }
  const td = c.today();
  const days = plan.days.map((d,di) => {
    const next = plan.days.slice(di+1).find(x => x.limit > 0);
    const rows = d.blocks.map((b,bi) => {
      const index = di + ':' + bi, canMove = next && !['review','mock','weak'].includes(b.kind);
      const mock = b.kind === 'mock', label = mock ? `${b.mins < 75 ? 'Short mock' : 'Mock exam'} · Form ${b.form} · ${shortForm(forms[b.form],b.mins).length} questions` : b.label;
      return `<li><span>${c.esc(label)} <small class="muted">· ${b.mins} min</small></span>
        <div class="row">${mock ? `<button data-mock="${index}">Open Form ${b.form}</button>` :
          !di ? `<button data-go="${index}" aria-label="Start ${c.esc(label)}">Start</button>` : ''}
        ${canMove ? `<button class="link" data-later="${index}" aria-label="Move ${c.esc(label)} to ${next.date} or later">Later</button>` : ''}
        ${b.kind !== 'review' ? `<button class="link" data-drop="${index}" aria-label="Drop ${c.esc(label)} from the plan">Drop</button>` : ''}</div></li>`;
    }).join('');
    return `<li tabindex="-1" data-date="${d.date}" class="card planday${!di ? ' today' : ''}${d.over ? ' over' : ''}">
      <div class="pl-top"><h3>${fmtDay(d.date,td)} <small class="muted">${d.date}</small></h3>
      <span>${!d.budget ? 'Day off' : `${d.mins} / ${d.budget} min · ${d.over ? `<b class="no">${d.over} min over plan</b>` : d.spare + ' min free'}`}</span></div>
      ${d.budget ? `<div class="bar" aria-hidden="true"><i style="width:${Math.min(100,d.mins*100/d.budget)}%"></i></div>` : ''}
      ${rows ? `<ul>${rows}</ul>` : ''}</li>`;
  }).join('');
  output.innerHTML = planSummary(c,plan,range,pace,o,forms) + `<ol class="plandays">${days}</ol>`;
  if (focusPlan && exIdx == null) {
    focusPlan = false;
    $('#plsummary').focus({ preventScroll: true });
    $('#plsummary').scrollIntoView({ block:'start' });
  }
  if (exIdx === 'day') {
    const target = $(`[data-date="${dateLink}"]`,output);
    if (target) { target.classList.add('linked'); target.focus(); target.scrollIntoView({block:'center'}); }
    else output.insertAdjacentHTML('afterbegin','<p class="card">That day is outside the remaining plan. See the original calendar entry for the snapshot.</p>');
  }
  const blockAt = s => { const [di,bi] = s.split(':').map(Number); return plan.days[di].blocks[bi]; };
  const byId = new Map(c.cards.map(x => [x.id,x]));
  const refresh = () => { o.revision = (o.revision || 0)+1; c.save(); c.show(); };
  output.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    const bl = blockAt(b.dataset.go);
    if (bl.href) { location.hash = bl.href; return; }
    c.runSet(bl.ids.map(id => byId.get(id)).filter(Boolean), { label: 'Plan · ' + bl.label });
  });
  output.querySelectorAll('[data-mock]').forEach(b => b.onclick = () => {
    const bl = blockAt(b.dataset.mock);
    c.S.mockOpts = { exam: o.exam, scope: o.scope, topics: chosen(c,o), form: bl.form, timed: bl.mins,
      simulation: !!c.S.mockOpts?.simulation, planId: o.id };
    c.save(); location.hash = '#/mock';
  });
  output.querySelectorAll('[data-later]').forEach(b => b.onclick = () => {
    const di = +b.dataset.later.split(':')[0], bl = blockAt(b.dataset.later);
    const to = plan.days.slice(di+1).find(x => x.limit > 0).date;
    for (const k of bl.keys) (o.moved ||= {})[k] = to;
    refresh();
  });
  output.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => {
    for (const k of blockAt(b.dataset.drop).keys) (o.dropped ||= {})[k] = 1;
    refresh();
  });
  $('#plics').onclick = () => download(toICS(plan.days,new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+/,''), {
    base: location.origin + location.pathname, id: o.id, revision: o.revision
  }), 'isomentor-study-plan.ics','text/calendar');
  if ($('#plmove')) $('#plmove').onclick = () => { o.spread = true; refresh(); };
  if ($('#plrest')) $('#plrest').onclick = () => { o.dropped = {}; refresh(); };
  $('#plclear').onclick = () => { delete c.S.plan; c.save(); if (exIdx) location.hash = '#/plan'; else c.show(); };
}

// Mock exam page
// These are observable features of a question. They do not estimate a learner's success rate.
const band = x => x.deck === 'mech' ? 'arrows-' + x.m.steps[x.i].arrows.length
  : x.deck === 'rxn' ? (x.x.geometry ? 'geometry' : 'connectivity')
  : x.deck === 'rank' ? x.set.cat + '-' + x.set.items.length
  : x.deck === 'synth' ? 'steps-' + x.x.steps.length : 'topic-' + x.ch;
export function sectionPreview(forms, byId, bp = scoringFor([...forms.A,...forms.B])) {
  const summary = form => {
    const total = form.reduce((sum, it) => sum + bp.find(s => s.id === it.sec).pts, 0);
    return bp.map(s => {
      const items = form.filter(it => it.sec === s.id), points = items.length * s.pts;
      const signature = items.map(it => band(byId.get(it.id))).sort();
      return { count: items.length, points, share: total ? Math.round(100 * points / total) : 0,
        short: items.length < s.n, signature };
    });
  };
  const a = summary(forms.A), b = summary(forms.B);
  return bp.map((s,i) => ({ ...s, a: a[i], b: b[i], matched: !a[i].short && !b[i].short &&
    JSON.stringify(a[i].signature) === JSON.stringify(b[i].signature) }));
}
function mockPools(c, r) {
  const pools = {};
  for (const sec of blueprintFor(r)) pools[sec.id] = c.cards.filter(x => x.deck === sec.deck && inRange(r, x)
    && (x.deck!=='evidence' || x.ch===(r.chapters.has(15)?15:14))).map(x => ({
    id: x.id, band: band(x), group: x.deck === 'mech' ? x.m.id : x.id, pri: x.deck === 'rxn' ? !!x.x.geometry : x.deck === 'mech' ? x.m.steps.length >= 3 : false }));
  return pools;
}
export const formsFor = (c, r) => buildForms(mockPools(c, r), 'mock:' + [...r.chapters].sort((a, b) => a - b).join(',') + '|' + [...r.mechs].sort().join(',') + '|' + [...r.cats].sort().join(','),blueprintFor(r));
// Select across the full form in proportion to its available sections.
// Never redraw the pair. A timed subset therefore cannot leak onto the other form.
export function shortForm(items, minutes) {
  if (!minutes || minutes >= 75 || !items.length) return items;
  const count = Math.max(1, Math.floor(23 * minutes / 75));
  if (items.length <= count) return items;
  const groups = Object.values(Object.groupBy(items, it => it.sec));
  const picks = groups.flatMap(g => g.map((item, i) => ({ item, pos: item.sec==='spectra' ? 0 : (i + .5) / g.length })));
  const selected = new Set(picks.sort((a,b) => a.pos - b.pos).slice(0,count).map(x => x.item));
  return items.filter(x => selected.has(x));
}
function optionsFor(c,exIdx) {
  const o = { timed: 75, ...(c.S.mockOpts || {}) };
  if (o.timed && o.timed < 10) o.timed = 75;
  if (activeMap(c).exams[Number(exIdx)]) {
    o.exam = `map:${activeMap(c).id}:${exIdx}`; delete o.scope; delete o.planId;
  } else if (!o.exam && c.S.plan?.exam) Object.assign(o, { exam: c.S.plan.exam, topics: chosen(c, c.S.plan), scope: c.S.plan.scope });
  return o;
}
function mockPage(c, [exIdx]) {
  const o = optionsFor(c,exIdx);
  const times = [...new Set([0,30,50,75,110, budget(o.timed,75)])].sort((a,b) => a-b);
  const hist = (c.S.practiceHist || []).filter(h => h.mock).slice(-10).reverse();
  return `<h1>Mock exams</h1>
    ${o.planId && o.planId === c.S.plan?.id ? '<p><a href="#/plan">← Study plan</a> · Check your scheduled form and time below.</p>' : ''}
    <details><summary>Scoring, simulation and saving</summary><p>Each mock follows one blueprint of question types and points, drawn from the exam’s range. <b>Forms A and B have different questions.</b> Their lengths and difficulty may vary. Only correct first submissions without help earn independent points. Self-assessed answers have a separate score. Coached mode includes hints, immediate feedback and review scheduling. Simulation locks each answer, defers solutions until the end and leaves your card schedule unchanged. Your exam saves on this device and the timer continues while you are away. The three latest sets keep first answers in this browser and in your progress export.</p></details>
    <form id="mkf" class="card settings">${rangeForm(c, o, 'mk')}
      <fieldset><legend>Form</legend><label><input type="radio" name="mkform" value="A"${o.form !== 'B' ? ' checked' : ''}> Form A</label> <label><input type="radio" name="mkform" value="B"${o.form === 'B' ? ' checked' : ''}> Form B</label></fieldset>
      <label>Mode <select id="mkmode">
        <option value="coached">Coached · feedback as you go</option>
        <option value="simulation"${o.simulation ? ' selected' : ''}>Simulation · feedback at the end</option></select></label>
      <label>Time limit <select id="mktime">${times.map(v => `<option value="${v}"${v === o.timed ? ' selected' : ''}>${v ? v + ' minutes' : 'None'}</option>`).join('')}</select></label>
      <p id="mkTotals" aria-live="polite"></p><div class="row"><button class="pri">Start the mock exam</button><span id="mkmsg" class="muted" aria-live="polite"></span></div></form>
    <h2>Blueprint</h2><div id="mkbp" role="region" tabindex="0" aria-label="Exam blueprint. Scroll the table horizontally if needed."></div>
    <p class="note">Aromatic classification and MO diagrams aren’t in the blueprint yet, because those drills have no review cards. Warm up with <a href="#/aromatic">Aromatic or not?</a> and the <a href="#/mo">π MO builder</a>.</p>
    ${hist.length ? `<h2>Your mock exams</h2><div class="tablewrap" tabindex="0" role="region" aria-label="Mock exam history"><table class="ins-tbl"><thead><tr><th>When</th><th>Exam</th><th>Form</th><th>Score</th><th>Weakest type</th></tr></thead><tbody>${hist.map(h => { const w = [...h.mock.rows].sort((a, b) => a.pts / a.max - b.pts / b.max)[0]; return `<tr><td>${c.esc(h.at)}</td><td>${c.esc(h.mock.range)}${h.report ? `<br><a href="#/results/${encodeURIComponent(h.attemptId)}">View answer key</a>` : ''}</td><td>${c.esc(h.mock.form)}${h.mock.simulation ? ' · simulation' : ''}</td><td>${h.mock.max ? h.mock.score + ' / ' + h.mock.max + ' (' + h.mock.pct + '%)' : '—'} ${h.version ? 'independent' : 'legacy'}${h.mock.selfMax ? '<br>' + h.mock.selfScore + ' / ' + h.mock.selfMax + ' self' : ''}</td><td>${w ? c.esc(w.title) : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
}
function mockAfter(c, [exIdx]) {
  const previous = optionsFor(c,exIdx);
  bindRange('mk');
  const paint = () => {
    const r = rangeOf(c, readRange('mk', previous)), all = formsFor(c,r), minutes = +$('#mktime').value;
    const f = { A: shortForm(all.A,minutes), B: shortForm(all.B,minutes) };
    const cnt = (form, id) => f[form].filter(x => x.sec === id).length;
    const summary = form => {
      const pts = written => blueprintFor(r).filter(s => selfSection(s.id) === written).reduce((n,s) => n + cnt(form, s.id) * s.pts, 0);
      return `Form ${form} · ${f[form].length} items · ${pts(false)} independent + ${pts(true)} self-assessed points · ${pts(false)+pts(true)} total`;
    };
    const form = c.app.querySelector('[name=mkform]:checked').value;
    const rows = sectionPreview(f, new Map(c.cards.map(card => [card.id, card])),blueprintFor(r));
    const short = rows.filter(x => x[form.toLowerCase()].short).length;
    const note = minutes > 0 && minutes < 75 ? `Short form · ${minutes} minutes. Up to ${Math.floor(23 * minutes / 75)} of 23 questions, scaled to your time. ${all[form].length} available in the full form. ` : '';
    $('#mkTotals').textContent = note + summary(form) + (short ? ` · ${short} of ${rows.length} sections short. See the blueprint below.` : '');
    const cell = (d, s) => !d.count?'<td>Unavailable · 0 pts</td>':`<td>${d.count} of ${s.n}${d.short ? ' · short' : ''}<br>${d.points} pts · ${d.share}%</td>`;
    $('#mkbp').innerHTML = `<table class="ins-tbl"><thead><tr><th>Section</th><th>Form A</th><th>Form B</th></tr></thead>
      <tbody>${rows.map(s => `<tr><td>${c.esc(s.title)}<br><span class="muted ins-small">${s.pts} pts each · ${selfSection(s.id) ? 'self-assessed' : 'independent'}<br>${s.matched ? 'Matched format' : 'Compare separately'}</span></td>${cell(s.a,s)}${cell(s.b,s)}</tr>`).join('')}</tbody></table>
      ${blueprintFor(r)===spectralBlueprint?`<p class="mock-evidence"><b>Spectral evidence</b> · Each form includes one ${r.chapters.has(15)?'IR and ¹H NMR':'IR'} item in place of one product slot. All four choices must agree for four points. Mass-spectrum interpretation and freehand structure ID are outside this exam.</p>`:''}
      <p class="muted ins-small">${c.esc(r.label)} · Percentages are rounded shares of all available points on each form.
      A matched format requires full sections with the same mix of arrow counts, geometry checks, ranking categories and lengths, route lengths or written topics.
      Difficulty has not been calibrated with student data. Compare matched sections only.</p>
      <p>${summary('A')}<br>${summary('B')}</p>`;
  };
  paint();
  $('#mkf').addEventListener('change', paint);
  $('#mkf').onsubmit = e => {
    e.preventDefault();
    const o = { ...readRange('mk',previous), form: c.app.querySelector('[name=mkform]:checked').value, timed: Number($('#mktime').value), simulation: $('#mkmode').value === 'simulation' };
    if (noTopics(o)) { $('#mkmsg').textContent = 'Pick at least one topic.'; return; }
    const r = rangeOf(c, o), items = shortForm(formsFor(c, r)[o.form],o.timed), byId = new Map(c.cards.map(x => [x.id, x]));
    if (!items.length) { $('#mkmsg').textContent = 'Nothing in this range yet. Choose more topics.'; return; }
    c.S.mockOpts = { ...o, scope: snapshot(r) }; c.save();
    const order = blueprintFor(r).flatMap(s => items.filter(x => x.sec === s.id));
    c.runSet(order.map(x => byId.get(x.id)), { label: `Mock exam, form ${o.form} · ${o.simulation ? 'simulation' : 'coached'} · ${r.label}`, mins: o.timed, exam: true, mock: { simulation: o.simulation, form: o.form, range: r.label, items: order } });
  };
}
/** The mock exam part of the results page (app.js calls this from its practice results). */
export function mockResultsHTML(c, pr, first, wrong) {
  const sc = mockScore(pr.mock.items.filter(it => !selfSection(it.sec)), first, wrong);
  const written = mockScore(pr.mock.items.filter(it => selfSection(it.sec)), first, a => !a.selfRight);
  const pending = pr.mock.items.filter(it => first.get(it.id)?.result === 'self' && first.get(it.id).selfRight == null);
  for (const row of written.rows) {
    row.pending = pending.filter(it => it.sec === row.id).length;
    row.missed -= row.pending;
  }
  Object.assign(pr.mock, { score: sc.score, max: sc.max, pct: sc.pct, selfScore: written.score, selfMax: written.max, rows: sc.rows });
  return `<h2>Points by question type · form ${c.esc(pr.mock.form)}</h2>
    ${sc.max ? `<p><strong>${sc.score} of ${sc.max} independent points (${sc.pct}%)</strong></p>` : ''}
    ${written.max ? `<p>${written.score} of ${written.max} self-assessed points${pending.length ? ' · ' + pending.length + ' awaiting your mark' : ''}</p>` : ''}
    <table class="ins-tbl"><thead><tr><th>Type</th><th>Correct</th><th>No credit</th><th>Omitted</th><th>Points</th></tr></thead>
    <tbody>${[...sc.rows, ...written.rows].map(r => `<tr><td>${c.esc(r.title)}${selfSection(r.id) ? ' (self)' : ''}</td><td>${r.right}</td><td>${r.missed}${r.pending ? ' (' + r.pending + ' pending)' : ''}</td><td>${r.skipped}</td><td>${r.pts} / ${r.max}</td></tr>`).join('')}</tbody></table>`;
}

export function render(page, c, args) { return page === 'course' ? coursePage(c) : page === 'plan' ? planPage(c, args) : mockPage(c, args); }
export function after(page, c, args) { return page === 'course' ? courseAfter(c) : page === 'plan' ? planAfter(c, args) : mockAfter(c, args); }
