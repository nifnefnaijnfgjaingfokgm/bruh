// Mixed practice (#/mix): about ten problems across patterns. Data in data/trends.json, built by tools/build_trends.py.
// A miss is followed by a different problem on the same pattern, never the same one again, and nothing here is added
// to the review cards. How each pattern is going is worked out from the answer log, so every drill counts toward it.
import { topicsLabel, listTopics, topicPicker, pickedTopics, bindTopics } from './topics.js';
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a, rand = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- choosing problems (pure; tests/mix.test.js) ----
export const SIZE = 10, RECENT = 10;
const MAX_EXTRA = 5, PER_TREND = 2, DAY = 864e5;

/** How each pattern is going. answers: [{ t, item, ok }], oldest first.
 *  Returns { [trend id]: { n, ok, of, last, seen } }: ok right of the latest `of`, n in all, seen {item: last time}. */
export function trendStats(trends, answers) {
  const of = new Map(trends.flatMap(t => t.items.map(x => [x, t.id]))), out = {};
  for (const t of trends) out[t.id] = { n: 0, ok: 0, of: 0, last: 0, seen: {}, recent: [] };
  for (const a of answers) {
    const s = out[of.get(a.item)]; if (!s) continue;
    s.n++; s.last = a.t; s.seen[a.item] = a.t; s.recent.push(a);
  }
  for (const s of Object.values(out)) { const r = s.recent.slice(-RECENT); s.of = r.length; s.ok = r.filter(a=>a.ok).length; s.from=r[0]?.t; delete s.recent; }
  return out;
}
/** How much a pattern needs practice: missed often, not tried yet, or not seen for a while. */
export const need = (s, now) => 1 - (s.ok + 1) / (s.of + 2) + (s.n ? Math.min(7, (now - s.last) / DAY) / 14 : .3);

/** The problem to use for a pattern: one not tried yet if there is one, otherwise the one seen longest ago. */
export function pickProblem(trend, stats, used, rand = Math.random) {
  const open = shuffle(trend.items.filter(x => !used.includes(x)), rand), seen = stats[trend.id]?.seen || {};
  return open.sort((a, b) => (seen[a] || 0) - (seen[b] || 0))[0] ?? null;
}
/** A set, split evenly between topics. Within a topic the patterns that need it most go first, and each gets one
 *  before any gets two. Then it's mixed. */
export function buildSet(trends, stats, { size = SIZE, now = Date.now(), rand = Math.random } = {}) {
  const order = trends.map(t => [need(stats[t.id], now) + rand() * .15, t]).sort((a, b) => b[0] - a[0]).map(x => x[1]);
  const items = [], decks = [...new Set(order.map(t => t.ch))].map(ch => order.filter(t => t.ch === ch));
  while (items.length < size && decks.some(d => d.length)) for (const d of decks) {
    if (items.length >= size) break;
    // Take the topic's next pattern and put it at the back; drop patterns that have run out.
    while (d.length) { const t = d.shift(), x = pickProblem(t, stats, items, rand); if (x) { items.push(x); d.push(t); break; } }
  }
  return apart(shuffle(items, rand), trends);
}
const trendOf = (trends, item) => trends.find(t => t.items.includes(item));
// The same pattern twice in a row gives the second one away, so move repeats along where possible.
function apart(items, trends) {
  const left = [...items], out = [];
  while (left.length) {
    const prev = out.length ? trendOf(trends, out.at(-1)) : null, count = x => left.filter(y => trendOf(trends, y) === trendOf(trends, x)).length;
    const ok = left.filter(x => trendOf(trends, x) !== prev), pool = ok.length ? ok : left, top = Math.max(...pool.map(count));
    const x = pool.find(y => count(y) === top); out.push(x); left.splice(left.indexOf(x), 1);
  }
  return out;
}
/** Records an answer. After a miss, adds a different problem on the same pattern two places further on.
 *  Returns the added problem, or null (none left, or this set already has enough extra ones). */
export function answerSet(set, trends, stats, grade, rand = Math.random) {
  const i = set.got.length, t = trendOf(trends, set.items[i]); set.got.push(grade);
  if (grade >= 3 || !t || set.extra.length >= MAX_EXTRA || set.extra.filter(x => t.items.includes(x)).length >= PER_TREND) return null;
  const x = pickProblem(t, stats, set.items, rand); if (!x) return null;
  set.items.splice(Math.min(set.items.length, i + 3), 0, x); set.extra.push(x);
  return x;
}
export const isOver = set => set.got.length >= set.items.length;
/** Results by pattern: [{ trend, ok, n }], the weakest first. */
export function results(set, trends) {
  const by = new Map();
  set.got.forEach((g, i) => { const t = trendOf(trends, set.items[i]); if (!t) return; const r = by.get(t) || { trend: t, ok: 0, n: 0 }; r.n++; if (g >= 3) r.ok++; by.set(t, r); });
  return [...by.values()].sort((a, b) => a.ok / a.n - b.ok / b.n || b.n - a.n);
}
// A first visit offers a labelled sample of topic 7. Once a learner chooses
// topics or marks a lesson read, do not fill gaps with another topic.
export function topicsIn(trends, picked, read) {
  const all = [...new Set(trends.map(t => t.ch))].sort((a,b)=>a-b);
  const select = picked?.length ? picked : Object.keys(read || {}).filter(k=>read[k]).map(Number);
  return all.filter(n=>(select.length ? select : [7]).includes(n));
}
const chosen=c=>topicsIn(c.TRENDS,c.S.mix?.chs,c.S.read);
const covered=(c,set)=>[...new Set(set.items.map(id=>trendOf(c.TRENDS,id)?.ch))].sort((a,b)=>a-b);
const pending=(c,set)=>usable(c,set) && !isOver(set) && set.got.length>0;
const concept=(c,item)=>item.startsWith('concept:') ? trendOf(c.TRENDS,item)?.questions?.[item]:null;
const conceptHTML=problem=>`<h2>${esc(problem.prompt)}</h2>
  <div class="choices col">${shuffle(problem.options).map(v=>`<button data-choice="${esc(v)}">${esc(v)}</button>`).join('')}</div>
  <div id="concept-feedback" role="status"></div>`;
function mountConcept(problem,done) {
  const buttons=document.querySelectorAll('.mixcard [data-choice]');
  for(const b of buttons) b.onclick=()=>{
    const given=b.dataset.choice,want=problem.options[0],ok=given===want;
    for(const other of buttons) other.disabled=true;
    document.querySelector('#concept-feedback').innerHTML=`<p><b>${ok?'Correct':'Review · '+esc(want)}</b> ${esc(problem.why)}</p>`;
    done(ok?3:1,'',{given,want});
  };
}
function alternatives(c) {
  const selected=c.S.mix?.chs?.length?c.S.mix.chs:Object.keys(c.S.read || {}).filter(k=>c.S.read[k]).map(Number);
  const other=selected.filter(n=>c.chapter(n) && !c.TRENDS.some(t=>t.ch===n));
  return !other.length?'':`<section class="card mix-alt"><h2>Practice by topic</h2>
    <p>These lessons have topic quizzes instead of mixed patterns.</p>
    <div class="row">${other.map(n=>`<button data-topic-quiz="${n}">Quiz ${n} · ${esc(c.chapter(n).title)}</button>`).join('')}</div></section>`;
}
export function coverage(trends,ch) {
  const list=trends.filter(t=>t.ch===ch);
  return list.length?`<p class="coverage">Mixed practice · ${list.reduce((n,t)=>n+t.items.length,0)} problems.
    ${list.map(t=>`<a href="#/mix/${t.id}">${esc(t.q)}</a>`).join(' · ')}</p>`:
    '<p class="coverage">This topic has no mixed patterns yet. Use the topic quiz for focused practice.</p>';
}

// ---- pages ----
// ctx comes from js/app.js: { $, S, save, show, today, TRENDS, answers, itemCard, cardBody, mount, record, chapter, flag }
const inMix = c => { const chs = topicsIn(c.TRENDS, c.S.mix?.chs, c.S.read); return c.TRENDS.filter(t => chs.includes(t.ch)); };
const fresh = (c, trends, size) => ({ day: c.today(), items: buildSet(trends, trendStats(c.TRENDS, c.answers()), { size }), got: [], extra: [] });
const usable = (c, set) => set?.items?.length && set.items.every(x => concept(c,x) || c.itemCard(x));
/** For Today: { state: 'new' | 'going' | 'done', ok, n, at, topics }. */
export function scores(set) {
  const group = () => ({ n: 0, done: 0, ok: 0 });
  const initial = group(), repairs = group(), extra = new Set(set.extra);
  set.items.forEach((id,i) => {
    const g = extra.has(id) ? repairs : initial;
    g.n++;
    if (i < set.got.length) {
      g.done++;
      if (set.got[i] >= 3) g.ok++;
    }
  });
  return { initial, repairs, repair: extra.has(set.items[set.got.length]) };
}
export function status(c) {
  const set = c.S.mix?.set, topics = pending(c,set)?covered(c,set):chosen(c);
  if (!topics.length) return {state:'unavailable',topics};
  if (usable(c,set) && !pending(c,set) && String(set.scope || covered(c,set))!==String(topics)) return {state:'new',topics};
  if (!usable(c, set) || (isOver(set) && set.day !== c.today())) return { state: 'new', topics };
  const { initial, repairs, repair } = scores(set);
  return { state: isOver(set) ? 'done' : 'going', ...initial, at: Math.min(initial.n, initial.done+1), repairs, repair, topics };
}
// #/mix is the mixed set. #/mix/<pattern> is a short set on one pattern, kept apart so it can't replace a set in progress.
function current(c, id) {
  const m = c.S.mix ||= {}, one = id ? c.TRENDS.find(t => t.id === id) : null; if (id && !one) return null;
  const slot = one ? 'one' : 'set', stale = !usable(c, m[slot]) || (one && m.one.trend !== id) || (!one && isOver(m.set) && m.set.day !== c.today());
  if (!one && !chosen(c).length && !pending(c,m.set)) return {empty:true};
  const changed=!one && usable(c,m.set) && !pending(c,m.set) && String(m.set.scope || covered(c,m.set))!==String(chosen(c));
  if (stale || changed) { m[slot] = one ? { ...fresh(c, [one], 6), trend: id } : {...fresh(c, inMix(c), SIZE),scope:chosen(c)}; c.save(); }
  return { set: m[slot], slot, one };
}
export function render(c, [id]) {
  const cur = current(c, id); if (!cur) return null;
  if (cur.empty) return `<h1>Mixed practice</h1>${alternatives(c)}${topicsHTML(c)}`;
  const { set, one } = cur, title = one ? one.q : 'Mixed practice';
  if (isOver(set)) return `<h1>${esc(title)}</h1>${doneHTML(c, set, one)}${one ? '' : topicsHTML(c)+alternatives(c)}`;
  const item=set.items[set.got.length], problem=concept(c,item);
  const card=problem?{kind:'concept'}:c.itemCard(item);
  const active=covered(c,set), changed=String(set.scope || active)!==String(chosen(c));
  const label=one?'':`<p class="note">This set · ${topicsLabel(active)}${changed?' · Saved set in progress. Your new topic selection applies to the next set.':!c.S.mix?.chs?.length && !Object.keys(c.S.read||{}).length?' · Starter sample':''}</p>`;
  const { initial, repairs, repair } = scores(set);
  const position = repair ? `Follow-up ${repairs.done+1} · ${initial.done} of ${initial.n} initial questions complete` :
    `Question ${initial.done+1} of ${initial.n}${repairs.n ? ' · ' + repairs.done + ' follow-ups complete' : ''}`;
  return `<h1>${esc(title)}</h1>${label}<div class="card mixcard${card.kind === 'mech' ? ' mechcard' : ''}"><p class="tag ppos">${position}</p>
    ${repair ? '<p>This is a different question on a pattern you missed. It counts toward your follow-up score.</p>' : ''}${problem?conceptHTML(problem):c.cardBody(card)}<div id="pnext" aria-live="polite"></div></div>
    <div class="row">${problem?c.flagProblem(item):c.flag(card)}</div>${one ? '' : topicsHTML(c)+alternatives(c)}`;
}
function doneHTML(c, set, one) {
  const { initial, repairs } = scores(set);
  const initialOnly = i => !set.extra.includes(set.items[i]);
  const rows = results({ items: set.items.filter((_,i)=>initialOnly(i)), got: set.got.filter((_,i)=>initialOnly(i)) }, c.TRENDS);
  const weak = rows.filter(r => r.ok < r.n);
  return `<div class="card"><h2>Initial score · ${initial.ok}/${initial.n}</h2>
    ${repairs.n ? `<p><b>Follow-ups · ${repairs.ok}/${repairs.n}</b> on different questions from the same patterns.</p>` : ''}
    <h3>Initial questions</h3>
    ${one ? `<p>${esc(one.rule)}</p>` : `${rows.map(r => `<div class="prow"><span>${esc(r.trend.q)}</span><b>${r.ok} of ${r.n}</b></div>`).join('')}
    ${weak.length ? `<h3>Look at ${weak.length > 1 ? 'these' : 'this'} again</h3><ul class="mixrules">${weak.slice(0, 3).map(r => `<li><b>${esc(r.trend.q)}</b> ${esc(r.trend.rule)} <a href="#/mix/${r.trend.id}">Practice this pattern</a></li>`).join('')}</ul>` : '<p>No misses this time.</p>'}`}
    <div class="row"><button class="pri" id="mixagain">${one ? 'More on this pattern' : 'Start another set'}</button><a class="btn" href="${one ? '#/mix' : '#/stats'}">${one ? 'Mixed practice' : 'See your progress'}</a></div></div>`;
}
function topicsHTML(c) {
  const on = topicsIn(c.TRENDS, c.S.mix?.chs, c.S.read), all = [...new Set(c.TRENDS.map(t => t.ch))].sort((a, b) => a - b);
  return `<details class="mixtopics"><summary>Change topics (${on.length?'next set · '+listTopics(on):'choose a topic'})</summary><form id="mixform" class="card">
    <p class="muted">${all.length} topics have mixed problems. Topics that aren’t listed have no pattern problems yet, but <a href="#/practice/set">Build a practice set</a> covers all of them.</p>
    ${topicPicker('mixpick', all.map(n => ({ number: n, title: c.chapter(n)?.title })), on, true)}
    <div class="row"><button class="pri">Start a new set with these</button><button type="button" id="mix-auto">Use my read topics</button><span class="no" id="mixerr" role="alert"></span></div></form></details>`;
}
export function after(c, [id]) {
  const cur = current(c, id); if (!cur) return;
  const { set, slot, one } = cur, restart = () => { delete c.S.mix[slot]; c.save(); scrollTo(0, 0); c.show(); };
  const again = c.$('#mixagain'); if (again) again.onclick = restart;
  const form = c.$('#mixform');
  if (form) bindTopics('mixpick');
  if (form) form.onsubmit = e => {
    e.preventDefault(); const chs = pickedTopics('mixpick');
    if (!chs.length) { c.$('#mixerr').textContent = 'Pick at least one topic.'; return; }
    c.S.mix.chs = chs; restart();
  };
  if (form) c.$('#mix-auto').onclick=()=>{delete c.S.mix.chs; restart();};
  document.querySelectorAll('[data-topic-quiz]').forEach(b=>b.onclick=()=>c.quiz(b,Number(b.dataset.topicQuiz)));
  if (cur.empty || isOver(set)) return;
  const item = set.items[set.got.length];
  const problem=concept(c,item);
  const respond=(grade, _why, got) => {
    const stats = trendStats(c.TRENDS, c.answers()), t = trendOf(c.TRENDS, item);
    if (problem) c.recordConcept(item,grade,got); else c.record(item,grade,got);
    const added = answerSet(set, c.TRENDS, stats, grade); c.save();
    const box = c.$('#pnext');
    box.innerHTML = `${t ? `<div class="mixrule"><p><b>${esc(t.q)}</b> ${esc(t.rule)}</p>${added ? '<p class="muted">A different question on this pattern is coming up. Follow-ups are scored separately.</p>' : ''}</div>` : ''}${c.sourceFor(item)}<button class="pri" id="pgo">${isOver(set) ? 'See how you did' : 'Next'}</button>`;
    c.$('#pgo').onclick = () => { scrollTo(0, 0); c.show(); };
    c.$('#pgo').focus({ preventScroll: true }); c.$('#pgo').scrollIntoView({ block: 'nearest' });
  };
  if (problem) mountConcept(problem,respond); else c.mount(c.itemCard(item), respond);
}
/** The top of the Progress page: how each pattern is going. */
export function progressHTML(c) {
  const stats = trendStats(c.TRENDS, c.answers()), on = topicsIn(c.TRENDS, c.S.mix?.chs, c.S.read);
  const date=t=>new Date(t).toLocaleDateString();
  const shown = c.TRENDS.filter(t => stats[t.id].n || on.includes(t.ch)).sort((a, b) => (stats[b.id].of > 0) - (stats[a.id].of > 0) || (stats[a.id].of ? stats[a.id].ok / stats[a.id].of - stats[b.id].ok / stats[b.id].of : 0));
  return `<h2>Patterns</h2><p class="muted">Your latest ${RECENT} answers on each pattern, weakest first. Every drill counts.</p>
    <ul class="mixstats">${shown.map(t => { const s = stats[t.id]; return `<li><a href="#/mix/${t.id}">${esc(t.q)}</a> <small class="muted">Topic ${t.ch}${s.of ? ' · '+date(s.from)+(date(s.from)===date(s.last)?'':' – '+date(s.last)) : ''}</small><b>${s.of ? (s.of < RECENT ? `${s.ok} of ${s.of}` : `${s.ok} of your last ${s.of}`) : 'Not tried yet'}</b><div class="bar"><i style="width:${s.of ? (100 * s.ok / s.of).toFixed(0) : 0}%"></i></div></li>`; }).join('')}</ul>`;
}
