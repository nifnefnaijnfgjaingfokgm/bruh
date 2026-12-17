// Course maps, a study plan from an exam date, and mock exams from a blueprint (#/course, #/plan, #/mock).
// Loaded only on those pages. The logic at the top has no page code in it, so tests/course.test.js can check it.
// A course map is a JSON file the learner imports; it stays in this browser (and in the progress backup).

import { selfSection } from './attempt.js';
import { topicsOf, topicsLabel, topicPicker, pickedTopics, bindTopics } from './topics.js';

export const FORMAT = 'isomentor-course-map';
const DAY = 864e5;
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);
const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(new Date(v + 'T12:00:00')) && addDays(v, 0) === v;
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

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
    if (ids.has(id)) { problems.push(`${where}: the id “${id}” was used twice, so this one became “L${i + 1}”.`); id = `L${i + 1}`; }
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
    return { title: str(e?.title) || where, date: isDate(e?.date) ? e.date : '', lessons: list(e?.lessons, x => ids.has(String(x)), 'lesson', where).map(String) };
  });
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

// ---- the study plan ----
// fresh items: { key, kind: read|mech|rxn|synth|rank|guide|reagent|own, label, mins, ch, ids?, href? }, in the order to learn them.
// reviews: { id, due: 'YYYY-MM-DD' } for every card in range already started (overdue ones count as today).
// The plan is worked out again from today each time, so a skipped day's work simply moves forward.
const GROUPED = { rxn: ['predict-the-product problem'], synth: ['synthesis', 'syntheses'], rank: ['ranking'], guide: ['new topic card'], reagent: ['new reagent card'], own: ['card of your own', 'cards of your own'] };
export function makePlan({ today, exam, minutes, reviews = [], fresh = [], weak = [], secsPerReview = 12, dropped = {}, moved = {}, mocks = true }) {
  const span = daysBetween(today, exam);
  if (span < 1) return { days: [], span, unplaced: [], newMins: 0 };
  const dates = [...Array(span)].map((_, i) => addDays(today, i));
  const days = dates.map(date => ({ date, blocks: [], mins: 0, newMins: 0 }));
  const put = (i, b) => { days[i].blocks.push(b); days[i].mins += b.mins; };
  // 1. Reviews as the scheduler forecasts them.
  const due = dates.map(() => []);
  for (const r of reviews) { const i = Math.max(0, daysBetween(today, r.due)); if (i < span) due[i].push(r.id); }
  due.forEach((ids, i) => { if (ids.length) put(i, { key: 'rev:' + dates[i], kind: 'review', ids, keys: [], mins: Math.max(1, Math.round(ids.length * secsPerReview / 60)), label: plural(ids.length, 'review') }); });
  // 2. Mock exams near the end, if there's time for them.
  if (mocks && minutes >= 30 && span >= 3) {
    const mm = Math.min(50, minutes);
    if (span >= 5 && !dropped['mock:A']) put(span - 3, { key: 'mock:A', kind: 'mock', form: 'A', keys: ['mock:A'], mins: mm, label: 'Mock exam, form A' });
    if (!dropped['mock:B']) put(span - 1, { key: 'mock:B', kind: 'mock', form: 'B', keys: ['mock:B'], mins: mm, label: 'Mock exam, form B' });
  }
  // 3. Insights weak spots first.
  if (weak.length && !dropped.weak) put(0, { key: 'weak', kind: 'weak', ids: weak, keys: ['weak'], mins: Math.max(2, Math.round(weak.length * 1.5)), label: `Redo ${plural(weak.length, 'weak-spot item')}` });
  // 4. New material, spread evenly over the days before the last two (kept for review and mocks).
  const place = (i, f) => {
    const d = days[i], g = GROUPED[f.kind], same = g && d.blocks.find(b => b.kind === f.kind && b.ch === f.ch);
    if (same) { same.ids.push(...f.ids); same.keys.push(f.key); same.mins += f.mins; same.n++; }
    else d.blocks.push({ key: f.key, kind: f.kind, ch: f.ch, ids: [...(f.ids || [])], keys: [f.key], href: f.href, mins: f.mins, n: 1, label: f.label });
    d.mins += f.mins; d.newMins += f.mins;
  };
  let items = fresh.filter(f => !dropped[f.key]);
  const done = new Set();
  for (const f of items) { const i = moved[f.key] ? daysBetween(today, moved[f.key]) : -1; if (i >= 0 && i < span) { place(i, f); done.add(f); } }
  items = items.filter(f => !done.has(f));
  // Each learning day gets a share of the new material in proportion to the room it has left after reviews and
  // mocks; a day with nothing new yet always takes at least one item if it has a fair amount of room.
  const learnDays = span >= 5 ? span - 2 : span, total = items.reduce((s, f) => s + f.mins, 0), unplaced = [];
  const free = days.slice(0, learnDays).map(d => Math.max(0, minutes - d.mins)), totalFree = free.reduce((s, x) => s + x, 0);
  const scale = totalFree ? Math.min(1, total / totalFree) : 0;
  let i = 0, used = 0;
  for (const f of items) {
    while (i < learnDays && !(used + f.mins <= free[i] * scale + 0.5 || (used === 0 && free[i] >= Math.min(f.mins, minutes / 2)))) { i++; used = 0; }
    if (i >= learnDays) { unplaced.push(f); continue; }
    place(i, f); used += f.mins;
  }
  // Whatever the even spread left over goes on any learning day that still has room.
  for (const f of unplaced.splice(0)) { const k = days.slice(0, learnDays).findIndex(d => d.mins + f.mins <= minutes); if (k >= 0) place(k, f); else unplaced.push(f); }
  for (const d of days) for (const b of d.blocks) if (GROUPED[b.kind]) { const [one, many] = GROUPED[b.kind]; b.label = `${plural(b.n, one, many)}${b.ch ? `, topic ${b.ch}` : ''}`; }
  for (const d of days) d.mins = d.blocks.reduce((s, b) => s + b.mins, 0);
  return { days, span, unplaced, newMins: total };
}
export const blockText = b => `${b.label} (${b.mins} min)`;
export const daySummary = d => d.blocks.map(blockText).join(' + ');

/** The plan as a calendar file: one all-day event a day. stamp: 'YYYYMMDDTHHMMSSZ'. */
export function toICS(days, stamp) {
  const esc = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const fold = line => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Isomentor//Study plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Isomentor study plan'];
  for (const d of days) {
    if (!d.blocks.length) continue;
    const ymd = d.date.replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:isomentor-plan-${ymd}@isomentor`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${addDays(d.date, 1).replace(/-/g, '')}`,
      `SUMMARY:${esc(`Isomentor: ${d.mins} min of study`)}`, `DESCRIPTION:${esc(d.blocks.map(blockText).join('\n'))}`, 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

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
export function mockScore(items, first, wrong, bp = BLUEPRINT) {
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
function rangeOf(c, o) {
  const m = activeMap(c), ex = o.exam?.startsWith('map:') ? m.exams[Number(o.exam.split(':').pop())] : null;
  if (ex && o.exam.startsWith(`map:${m.id}:`)) return examRange(m, ex);
  return topicRange(chosen(c, o), c.DATA.rankCh);
}
const chosen = (c, o) => topicsOf(o, c.guide.chapters.map(x => x.number), 16, 25);
const rangeForm = (c, o, pre) => {
  const choices = examChoices(c), cur = choices.some(x => x[0] === o.exam) ? o.exam : choices[0][0];
  return `<label>Exam <select id="${pre}ex">${choices.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${c.esc(l)}</option>`).join('')}</select></label>
    <div id="${pre}topics"${cur === 'topics' ? '' : ' hidden'}>${topicPicker(pre + 'pick', c.guide.chapters, chosen(c, o))}</div>
    <p class="muted ins-small">Exams come from your course map: <a href="#/course">${c.esc(activeMap(c).title)}</a>.</p>`;
};
const readRange = pre => ({ exam: $('#' + pre + 'ex').value, topics: pickedTopics(pre + 'pick') });
const noTopics = o => o.exam === 'topics' && !o.topics.length;
const bindRange = pre => { bindTopics(pre + 'pick'); $('#' + pre + 'ex').onchange = e => { $('#' + pre + 'topics').hidden = e.target.value !== 'topics'; }; };

// Course map page
function coursePage(c) {
  const m = activeMap(c), e = c.esc, maps = allMaps(c);
  const lessons = m.lessons.map((l, i) => {
    const cs = lessonCards(c, l), k = cs.filter(x => tried(c, x)).length;
    const links = [...l.chapters.map(n => `<a href="#/ch/${n}">Topic ${n}</a>`), ...l.mechanisms.map(id => `<a href="#/mech/${id}">${e(c.MECHS.find(x => x.id === id)?.title || id)}</a>`), ...l.rankings.map(cat => `<a href="#/rank/${encodeURIComponent(cat)}">Rank: ${e(cat)}</a>`)];
    return `<li class="card lesson" data-i="${i}">
      <div class="row"><input class="ltitle" value="${e(l.title)}" aria-label="Lesson ${i + 1} title"><label class="muted ins-small">Date <input type="date" class="ldate" value="${l.date}" aria-label="Lesson ${i + 1} date"></label></div>
      ${links.length ? `<div class="chips">${links.join('')}</div>` : '<p class="muted ins-small">No topics, mechanisms or rankings listed.</p>'}
      <div class="row"><div class="bar" style="flex:1;min-width:6rem" role="img" aria-label="${k} of ${cs.length} items tried"><i style="width:${cs.length ? Math.round(100 * k / cs.length) : 0}%"></i></div><span class="muted ins-small">${k} of ${cs.length} items tried</span>
        <button data-act="prac"${cs.length ? '' : ' disabled'}>Practice this lesson</button><button data-act="up" aria-label="Move lesson ${i + 1} up"${i ? '' : ' disabled'}>↑</button><button data-act="down" aria-label="Move lesson ${i + 1} down"${i < m.lessons.length - 1 ? '' : ' disabled'}>↓</button><button data-act="del" aria-label="Remove lesson ${i + 1}">✕</button></div></li>`;
  }).join('');
  const exams = m.exams.map((x, i) => `<li><b>${e(x.title)}</b>${x.date ? ` · ${e(x.date)}` : ''} <span class="muted ins-small">· ${plural(x.lessons.length || m.lessons.length, 'lesson')}</span>
    <label class="muted ins-small">Date <input type="date" class="edate" data-i="${i}" value="${x.date}" aria-label="${e(x.title)} date"></label>
    <a class="btn" href="#/plan/${i}">Plan for it</a> <a class="btn" href="#/mock/${i}">Mock exam</a></li>`).join('');
  return `<h1>Course map</h1>
    <p>A course map lists your course’s lessons in order, with the topics, mechanisms and rankings each one covers, and the lessons each exam covers. The study plan and mock exams use it to know what’s on your exam.</p>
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
  for (const f of out) f.mins = Math.round(f.mins * 10) / 10;
  return out;
}
async function planFor(c, o) {
  const r = rangeOf(c, o), inR = c.cards.filter(x => inRange(r, x));
  const reviews = inR.filter(x => c.S.cards[x.id]?.reps && c.S.cards[x.id].due).map(x => ({ id: x.id, due: new Date(c.S.cards[x.id].due).toLocaleDateString('en-CA') }));
  const inIds = new Set(inR.map(x => x.id)), weak = (await c.weakIds()).filter(id => inIds.has(id));
  const plan = makePlan({ today: c.today(), exam: o.date, minutes: o.minutes, reviews, fresh: freshItems(c, r), weak, secsPerReview: c.secsPerReview(), dropped: o.dropped || {}, moved: o.moved || {} });
  for (const d of plan.days) for (const b of d.blocks) b.mins = Math.round(b.mins);
  for (const d of plan.days) d.mins = d.blocks.reduce((s, b) => s + b.mins, 0);
  return { plan, range: r };
}
function planPage(c, [exIdx]) {
  const o = { minutes: 45, ...(c.S.plan || {}) };
  const ex = activeMap(c).exams[Number(exIdx)];
  if (ex) { o.exam = `map:${activeMap(c).id}:${exIdx}`; if (ex.date) o.date = ex.date; }
  if (!o.date || daysBetween(c.today(), o.date) < 1) o.date = addDays(c.today(), 14);
  return `<h1>Study plan</h1>
    <p>Set the exam, its date and the minutes you have each day. The plan mixes the reviews your schedule says will come due, everything in range you haven’t tried yet, and your Insights weak spots, in short daily blocks. It’s worked out again from today each time you open it, so a skipped day’s work moves forward.</p>
    <form id="plf" class="card settings">${rangeForm(c, o, 'pl')}
      <label>Exam date <input type="date" id="pldate" value="${o.date}" min="${addDays(c.today(), 1)}" required></label>
      <label>Minutes a day <input type="number" id="plmin" min="10" max="300" step="5" value="${o.minutes}"></label>
      <div class="row"><button class="pri">Make the plan</button><span id="plmsg" class="muted" aria-live="polite"></span></div></form>
    <div id="plout" aria-live="polite">${c.S.plan?.date ? '<p class="muted">Working it out…</p>' : ''}</div>`;
}
async function planAfter(c, [exIdx]) {
  bindRange('pl');
  $('#plf').onsubmit = e => {
    e.preventDefault();
    const date = $('#pldate').value;
    if (!isDate(date) || daysBetween(c.today(), date) < 1) { $('#plmsg').textContent = 'Pick an exam date after today.'; return; }
    const prev = c.S.plan || {}, o = { ...readRange('pl'), date, minutes: Math.max(10, Math.min(300, Number($('#plmin').value) || 45)) };
    if (noTopics(o)) { $('#plmsg').textContent = 'Pick at least one topic.'; return; }
    const same = prev.exam === o.exam && chosen(c, prev).join() === o.topics.join() && prev.date === o.date;
    c.S.plan = { ...o, dropped: same ? prev.dropped || {} : {}, moved: same ? prev.moved || {} : {} }; c.save();
    if (location.hash !== '#/plan') location.hash = '#/plan'; else c.show();
  };
  if (exIdx != null || !c.S.plan?.date) return;
  const o = c.S.plan;
  if (daysBetween(c.today(), o.date) < 1) { $('#plout').innerHTML = `<div class="card"><p>${daysBetween(c.today(), o.date) === 0 ? 'The exam is today. Good luck: a short review of what’s due is the best use of the time left.' : 'That exam date has passed. Set the next one above.'}</p><a class="btn" href="#/review">Review</a></div>`; return; }
  const { plan, range } = await planFor(c, o);
  if (!location.hash.startsWith('#/plan')) return;
  const td = c.today(), nDrop = Object.keys(o.dropped || {}).length, over = plan.unplaced.reduce((s, f) => s + f.mins, 0);
  const days = plan.days.map((d, di) => `<li class="card planday${di === 0 ? ' today' : ''}"><h3>${fmtDay(d.date, td)} <small class="muted">${d.date} · ${d.mins ? `${d.mins} min` : 'free'}</small></h3>
    ${d.blocks.length ? `<ul>${d.blocks.map((b, bi) => `<li><span>${c.esc(blockText(b))}</span> ${di === 0 && b.kind !== 'mock' ? `<button class="link" data-go="${di}:${bi}">Start</button>` : b.kind === 'mock' ? `<a href="#/mock">Open mock exams</a>` : ''}
      ${!['review', 'mock', 'weak'].includes(b.kind) && di < plan.days.length - 1 ? `<button class="link" data-later="${di}:${bi}" aria-label="Move ${c.esc(b.label)} to the next day">Later</button>` : ''}${b.kind !== 'review' ? ` <button class="link" data-drop="${di}:${bi}" aria-label="Drop ${c.esc(b.label)} from the plan">Drop</button>` : ''}</li>`).join('')}</ul>` : '<p class="muted ins-small">Nothing planned: a free day.</p>'}</li>`).join('');
  $('#plout').innerHTML = `<div class="card"><p><b>${plural(plan.span, 'day')}</b> until ${c.esc(range.label)} on ${o.date}. New material: about ${Math.round(plan.newMins)} min; reviews and mocks fill the rest.
      ${over ? `<span class="no">About ${Math.round(over)} min of new material (${plural(plan.unplaced.length, 'item')}) doesn’t fit. Raise the minutes a day or narrow the exam.</span>` : '<span class="ok">Everything fits.</span>'}</p>
    <div class="row"><button id="plics">Download a calendar file (.ics)</button>${nDrop ? `<button id="plrest">Bring back ${plural(nDrop, 'dropped item')}</button>` : ''}<button id="plclear">Clear the plan</button></div>
    <p class="note">The calendar file has one all-day event a day; import it into any calendar app. No reminders are sent: nothing here talks to a server.</p></div>
    <ol class="plandays">${days}</ol>`;
  const blockAt = s => { const [di, bi] = s.split(':').map(Number); return plan.days[di].blocks[bi]; };
  const byId = new Map(c.cards.map(x => [x.id, x]));
  c.app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    const bl = blockAt(b.dataset.go);
    if (bl.href) { location.hash = bl.href; return; }
    c.runSet(bl.ids.map(id => byId.get(id)).filter(Boolean), { label: `Plan: ${bl.label}` });
  });
  c.app.querySelectorAll('[data-later]').forEach(b => b.onclick = () => {
    const [di] = b.dataset.later.split(':').map(Number), bl = blockAt(b.dataset.later), to = plan.days[di + 1].date;
    for (const k of bl.keys) o.moved[k] = to; c.save(); c.show();
  });
  c.app.querySelectorAll('[data-drop]').forEach(b => b.onclick = () => { for (const k of blockAt(b.dataset.drop).keys) o.dropped[k] = 1; c.save(); c.show(); });
  $('#plics').onclick = () => download(toICS(plan.days, new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')), 'isomentor-study-plan.ics', 'text/calendar');
  const rest = $('#plrest'); if (rest) rest.onclick = () => { o.dropped = {}; c.save(); c.show(); };
  $('#plclear').onclick = () => { delete c.S.plan; c.save(); c.show(); };
}

// Mock exam page
// These are observable features of a question. They do not estimate a learner's success rate.
const band = x => x.deck === 'mech' ? 'arrows-' + x.m.steps[x.i].arrows.length
  : x.deck === 'rxn' ? (x.x.geometry ? 'geometry' : 'connectivity')
  : x.deck === 'rank' ? x.set.cat + '-' + x.set.items.length
  : x.deck === 'synth' ? 'steps-' + x.x.steps.length : 'topic-' + x.ch;
export function sectionPreview(forms, byId, bp = BLUEPRINT) {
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
  for (const sec of BLUEPRINT) pools[sec.id] = c.cards.filter(x => x.deck === sec.deck && inRange(r, x)).map(x => ({
    id: x.id, band: band(x), group: x.deck === 'mech' ? x.m.id : x.id, pri: x.deck === 'rxn' ? !!x.x.geometry : x.deck === 'mech' ? x.m.steps.length >= 3 : false }));
  return pools;
}
const formsFor = (c, r) => buildForms(mockPools(c, r), 'mock:' + [...r.chapters].sort((a, b) => a - b).join(',') + '|' + [...r.mechs].sort().join(',') + '|' + [...r.cats].sort().join(','));
function mockPage(c, [exIdx]) {
  const o = { timed: 75, ...(c.S.mockOpts || {}) };
  if (activeMap(c).exams[Number(exIdx)]) o.exam = `map:${activeMap(c).id}:${exIdx}`;
  else if (!o.exam && c.S.plan?.exam) Object.assign(o, { exam: c.S.plan.exam, topics: chosen(c, c.S.plan) });
  const hist = (c.S.practiceHist || []).filter(h => h.mock).slice(-10).reverse();
  return `<h1>Mock exams</h1>
    <p>Each mock follows one blueprint of question types and points, drawn from the exam’s range. <b>Forms A and B have different questions.</b> Their lengths and difficulty may vary. Only correct first submissions without help earn independent points. Self-assessed answers have a separate score. Coached mode includes hints, immediate feedback and review scheduling. Simulation locks each answer, defers solutions until the end and leaves your card schedule unchanged. Your exam saves on this device and the timer continues while you are away. The three latest sets keep first answers in this browser and in your progress export.</p>
    <form id="mkf" class="card settings">${rangeForm(c, o, 'mk')}
      <fieldset><legend>Form</legend><label><input type="radio" name="mkform" value="A"${o.form !== 'B' ? ' checked' : ''}> Form A</label> <label><input type="radio" name="mkform" value="B"${o.form === 'B' ? ' checked' : ''}> Form B</label></fieldset>
      <label>Mode <select id="mkmode">
        <option value="coached">Coached · feedback as you go</option>
        <option value="simulation"${o.simulation ? ' selected' : ''}>Simulation · feedback at the end</option></select></label>
      <label>Time limit <select id="mktime">${[[0, 'None'], [50, '50 minutes'], [75, '75 minutes'], [110, '110 minutes']].map(([v, l]) => `<option value="${v}"${v === o.timed ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <p id="mkTotals" aria-live="polite"></p><div class="row"><button class="pri">Start the mock exam</button><span id="mkmsg" class="muted" aria-live="polite"></span></div></form>
    <h2>Blueprint</h2><div id="mkbp" role="region" tabindex="0" aria-label="Exam blueprint. Scroll the table horizontally if needed."></div>
    <p class="note">Aromatic classification and MO diagrams aren’t in the blueprint yet, because those drills have no review cards. Warm up with <a href="#/aromatic">Aromatic or not?</a> and the <a href="#/mo">π MO builder</a>.</p>
    ${hist.length ? `<h2>Your mock exams</h2><div class="tablewrap" tabindex="0" role="region" aria-label="Mock exam history"><table class="ins-tbl"><thead><tr><th>When</th><th>Exam</th><th>Form</th><th>Score</th><th>Weakest type</th></tr></thead><tbody>${hist.map(h => { const w = [...h.mock.rows].sort((a, b) => a.pts / a.max - b.pts / b.max)[0]; return `<tr><td>${c.esc(h.at)}</td><td>${c.esc(h.mock.range)}${h.report ? `<br><a href="#/results/${encodeURIComponent(h.attemptId)}">View answer key</a>` : ''}</td><td>${c.esc(h.mock.form)}${h.mock.simulation ? ' · simulation' : ''}</td><td>${h.mock.max ? h.mock.score + ' / ' + h.mock.max + ' (' + h.mock.pct + '%)' : '—'} ${h.version ? 'independent' : 'legacy'}${h.mock.selfMax ? '<br>' + h.mock.selfScore + ' / ' + h.mock.selfMax + ' self' : ''}</td><td>${w ? c.esc(w.title) : ''}</td></tr>`; }).join('')}</tbody></table></div>` : ''}`;
}
function mockAfter(c) {
  bindRange('mk');
  const paint = () => {
    const r = rangeOf(c, readRange('mk')), f = formsFor(c, r), cnt = (form, id) => f[form].filter(x => x.sec === id).length;
    const summary = form => {
      const pts = written => BLUEPRINT.filter(s => selfSection(s.id) === written).reduce((n,s) => n + cnt(form, s.id) * s.pts, 0);
      return `Form ${form} · ${f[form].length} items · ${pts(false)} independent + ${pts(true)} self-assessed points`;
    };
    const form = c.app.querySelector('[name=mkform]:checked').value;
    const rows = sectionPreview(f, new Map(c.cards.map(card => [card.id, card])));
    const short = rows.filter(x => x[form.toLowerCase()].short).length;
    $('#mkTotals').textContent = summary(form) + (short ? ` · ${short} of ${rows.length} sections short. See the blueprint below.` : '');
    const cell = (d, s) => `<td>${d.count} of ${s.n}${d.short ? ' · short' : ''}<br>${d.points} pts · ${d.share}%</td>`;
    $('#mkbp').innerHTML = `<table class="ins-tbl"><thead><tr><th>Section</th><th>Form A</th><th>Form B</th></tr></thead>
      <tbody>${rows.map(s => `<tr><td>${c.esc(s.title)}<br><span class="muted ins-small">${s.pts} pts each · ${selfSection(s.id) ? 'self-assessed' : 'independent'}<br>${s.matched ? 'Matched format' : 'Compare separately'}</span></td>${cell(s.a,s)}${cell(s.b,s)}</tr>`).join('')}</tbody></table>
      <p class="muted ins-small">${c.esc(r.label)} · Percentages are rounded shares of all available points on each form.
      A matched format requires full sections with the same mix of arrow counts, geometry checks, ranking categories and lengths, route lengths or written topics.
      Difficulty has not been calibrated with student data. Compare matched sections only.</p>
      <p>${summary('A')}<br>${summary('B')}</p>`;
  };
  paint();
  $('#mkf').addEventListener('change', paint);
  $('#mkf').onsubmit = e => {
    e.preventDefault();
    const o = { ...readRange('mk'), form: c.app.querySelector('[name=mkform]:checked').value, timed: Number($('#mktime').value), simulation: $('#mkmode').value === 'simulation' };
    if (noTopics(o)) { $('#mkmsg').textContent = 'Pick at least one topic.'; return; }
    c.S.mockOpts = o; c.save();
    const r = rangeOf(c, o), items = formsFor(c, r)[o.form], byId = new Map(c.cards.map(x => [x.id, x]));
    if (!items.length) { $('#mkmsg').textContent = 'Nothing in this range yet. Choose more topics.'; return; }
    const order = BLUEPRINT.flatMap(s => items.filter(x => x.sec === s.id));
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
export function after(page, c, args) { return page === 'course' ? courseAfter(c) : page === 'plan' ? planAfter(c, args) : mockAfter(c); }
