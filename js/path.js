// Topic paths (#/path/7): Draw, Compare, Check, then Come back. Data in data/paths.json, built by tools/build_paths.py.
// A part is a list of review-card ids, and each item runs through the same code as its review card, so a part can hold
// any kind of card. This file has the pair and pathway cards, the return schedule, and the path pages.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = (a, rand = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- schedule (pure; tests/paths.test.js) ----
// S.path[topic] = { first: {item: grade}, last: {item: grade}, round: returns finished, due: 'YYYY-MM-DD' or null, ret }
// Grades are the review ones: 3 right, 2 right with help or for another reason, 1 wrong or shown.
/** Days from finishing one visit to the next, so on-time returns fall 1, 4 and 10 days after the first pass. */
export const GAPS = [1, 3, 6];
const RETURN_SIZE = 8;
export const addDays = (day, n) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA'); };
export const blankState = () => ({ first: {}, last: {}, round: 0, due: null, ret: null });
export const allItems = path => path.parts.flatMap(p => p.items);
export const isFinished = (path, st) => allItems(path).every(x => st.first[x]);
/** Records an answer on the first pass. Finishing the last item sets the first return. */
export function answer(path, st, item, grade, day) {
  st.first[item] ??= grade; st.last[item] = grade;
  if (!st.due && !st.round && isFinished(path, st)) st.due = addDays(day, GAPS[0]);
}
/** The items for a return visit: up to 8, missed ones first, the rest taken from each part in turn. */
export function pickReturn(path, st, rand = Math.random) {
  const missed = shuffle(allItems(path).filter(x => st.last[x] < 3), rand).slice(0, RETURN_SIZE);
  const rest = path.parts.map(p => shuffle(p.items.filter(x => !missed.includes(x)), rand));
  while (missed.length < RETURN_SIZE && rest.some(r => r.length)) for (const r of rest) if (r.length && missed.length < RETURN_SIZE) missed.push(r.pop());
  return shuffle(missed, rand);
}
/** Records an answer in a return visit; the last one schedules the next visit, or none after the third. */
export function answerReturn(st, item, grade, day) {
  st.last[item] = grade; st.ret.got.push(grade);
  if (st.ret.got.length < st.ret.items.length) return;
  st.round++; st.due = st.round < GAPS.length ? addDays(day, GAPS[st.round]) : null;
}
/** The three return days: { day, state: 'done' | 'due' | 'planned' }; day is null where it isn't known. */
export function returnDays(st, day) {
  let next = st.due || addDays(day, GAPS[0]);
  return GAPS.map((_, i) => {
    if (i < st.round) return { day: null, state: 'done' };
    if (i > st.round) next = addDays(next, GAPS[i]);
    return { day: next, state: st.due && i === st.round && next <= day ? 'due' : 'planned' };
  });
}
export const dueReturns = (paths, states, day) => paths.filter(p => states?.[p.ch]?.due && states[p.ch].due <= day);

// ---- drawings ----
/** One structure as SVG. full: show every carbon and hydrogen. */
export function molSVG(m, full = false) {
  const span = a => Math.max(...a) - Math.min(...a), mid = a => (Math.max(...a) + Math.min(...a)) / 2;
  const z = full ? Math.max(1, Math.min(1.4, 168 / span(m.p.map(q => q[0])))) : 1, p = m.p.map(([x, y, t, h]) => [x * z, y * z, t, h]);
  const xs = p.map(q => q[0]), ys = p.map(q => q[1]), w = Math.max(160, span(xs) + 48), h = Math.max(120, span(ys) + 44);
  const lab = q => q[2] || (full ? q[3] : '') || '', gap = q => lab(q) ? 6 + 3.6 * [...lab(q)].length : 0;
  let s = '';
  for (const [i, j, o = 1] of m.b) {
    const P = p[i], Q = p[j], dx = Q[0] - P[0], dy = Q[1] - P[1], l = Math.hypot(dx, dy), u = dx / l, t = dy / l;
    const a = Math.min(gap(P), l * .36), c = Math.min(gap(Q), l * .36), x1 = P[0] + u * a, y1 = P[1] + t * a, x2 = Q[0] - u * c, y2 = Q[1] - t * c;
    const line = (a, b, c, d) => `<line x1="${a.toFixed(1)}" y1="${b.toFixed(1)}" x2="${c.toFixed(1)}" y2="${d.toFixed(1)}"/>`;
    if (o === 'w') s += `<path d="M${x1} ${y1}L${x2 - t * 5} ${y2 + u * 5}L${x2 + t * 5} ${y2 - u * 5}Z"/>`;
    else if (o === 'h') for (let k = 0; k < 6; k++) { const f = (k + .6) / 6, r = f * 5; s += line(x1 + (x2 - x1) * f - t * r, y1 + (y2 - y1) * f + u * r, x1 + (x2 - x1) * f + t * r, y1 + (y2 - y1) * f - u * r); }
    else for (const g of o === 2 ? [0, 6] : [0]) { const e = g && !full ? 5 : 0; s += line(x1 - t * g + u * e, y1 + u * g + t * e, x2 - t * g - u * e, y2 + u * g - t * e); }
  }
  for (const q of p) if (lab(q)) s += `<text x="${q[0].toFixed(1)}" y="${q[1].toFixed(1)}" font-size="${q[2] ? 18 : 14.5}"${q[2] ? ' font-weight="600"' : ''}>${lab(q)}</text>`;
  return `<svg class="pmol" viewBox="${mid(xs) - w / 2} ${mid(ys) - h / 2} ${w} ${h}" role="img" aria-label="${esc(m.n)}">${s}</svg>`;
}

// ---- pair and pathway cards ----
let fullH = false, uid = 0; // "Show carbons and hydrogens" stays on from one card to the next
const radios = (n, legend, o) => `<fieldset><legend>${legend}</legend><div class="opts">${o.map(x => `<label><input type="radio" name="${n}" value="${esc(x)}">${esc(x)}</label>`).join('')}</div></fieldset>`;
const hText = () => (fullH ? 'Hide' : 'Show') + ' carbons and hydrogens';
const PICKQ = 'What’s the main pathway?';
const low = s => s === 'Almost nothing' ? 'almost nothing' : s;

/** Mounts a pair (c.kind 'pair') or a pathway question ('pick') in host; calls done(grade, why, { given, want }) once. */
export function mountCompare(host, c, mols, done, work) {
  const q = c.x, pair = c.kind === 'pair', id = 'cmp' + ++uid, sides = ['Left', 'Right'];
  const order = work?.draft.sides || (pair && Math.random() < .5 ? [1, 0] : [0, 1]); // which stored side is shown on the left
  const side = n => `<div class="pside">${q.diff === 's' ? `<div class="diff">${fig(q.m[n])}</div>` : fig(q.m[n])}<p class="prg">${q.diff === 'r' ? `<span class="diff">${esc(q.r[n])}</span>` : esc(q.r[n])}<small>${esc(q.cond)}</small></p></div>`;
  const fig = m => `<figure class="pfig"><div data-mol="${esc(m)}"></div><figcaption>${esc(mols[m].n)}</figcaption></figure>`;
  host.innerHTML = `<div class="phead"><p class="q">${pair ? 'Only the boxed part changes. What happens?' : esc(q.q || PICKQ)}</p><button type="button" class="phy">${hText()}</button></div>
    <div class="ppair${pair ? '' : ' one'}">${pair ? order.map(side).join('') : `<div class="pside">${fig(q.m)}<p class="prg">${esc(q.r)}</p></div>`}</div>
    <form class="pask${pair && !q.q ? ' two' : ''}">${!pair ? radios(id + 'a', 'Choose one', q.q ? shuffle(q.o) : q.o) : q.q ? radios(id + 'a', esc(q.q), sides) : sides.map((s, i) => radios(id + 'ab'[i], `${s}: main pathway`, q.o)).join('')}
      ${pair ? `<div class="wide">${radios(id + 'k', 'What made the difference?', shuffle(q.k))}</div>` : ''}
      <div class="wide row"><button class="pri">Check my answer</button><span class="no perr" role="alert"></span></div></form>
    <div class="pwhy" aria-live="polite"></div>`;
  const draw = () => host.querySelectorAll('[data-mol]').forEach(d => { d.innerHTML = molSVG(mols[d.dataset.mol], fullH); });
  draw();
  host.querySelector('.phy').onclick = e => { fullH = !fullH; e.target.textContent = hText(); draw(); };
  const val = n => host.querySelector(`input[name=${id + n}]:checked`)?.value, form = host.querySelector('form');
  if (work) {
    work.draft.sides = order;
    for (const i of form.querySelectorAll('input')) i.checked = work.draft.picks?.[i.name.slice(id.length)] === i.value;
    form.onchange = () => { work.draft.picks = { a: val('a'), b: val('b'), k: val('k') }; work.save(); };
    work.save();
  }
  form.onsubmit = e => {
    e.preventDefault();
    const a = val('a'), b = val('b'), k = val('k');
    if (!a || (pair && (!k || (!q.q && !b)))) { form.querySelector('.perr').textContent = pair ? 'Answer each question first.' : 'Choose an answer first.'; return; }
    form.querySelectorAll('input').forEach(i => { i.disabled = true; }); form.querySelector('.pri').parentElement.hidden = true;
    let grade, why, given, want, html;
    if (pair) {
      const gave = q.q ? [a] : [a, b], wanted = q.q ? [sides[order.indexOf(q.a)]] : order.map(n => q.a[n]);
      const okA = wanted.every((x, i) => x === gave[i]), okK = k === q.k[0];
      grade = okA && okK ? 3 : okA ? 2 : 1;
      why = okA && okK ? 'Right, for the right reason, so Good is suggested.' : okA ? 'Right outcome but a different reason, so Hard is suggested.' : 'Not this time, so Again is suggested: it comes back soon.';
      const title = okA && okK ? 'Right, for the right reason' : okA ? 'Right outcome, but a different reason' : q.q ? `It’s the ${wanted[0].toLowerCase()} side` : 'Look at what changed';
      html = `<h3 class="${grade === 3 ? 'ok' : 'no'}">${title}</h3>` + order.map((n, i) => {
        const ok = wanted[i] === gave[i];
        return `<p><b${q.q ? '' : ` class="${ok ? 'ok' : 'no'}"`}>${sides[i]}${q.q ? ':' : `: ${esc(low(wanted[i]))}${ok ? '' : `, not ${esc(low(gave[i]))}`}.`}</b> ${esc(q.w[n])}</p>`;
      }).join('') + `<p><b class="${okK ? 'ok' : 'no'}">What made the difference: ${esc(q.k[0])}${okK ? '' : `, not ${esc(k[0].toLowerCase() + k.slice(1))}`}.</b></p>`;
      // Sides are shuffled, so the log names the reagent or molecule instead.
      const name = i => q.diff === 'r' ? q.r[order[i]] : mols[q.m[order[i]]].n;
      given = `${q.q ? name(sides.indexOf(a)) : order.map(n => gave[order.indexOf(n)]).join(', ')}; ${k}`;
      want = `${q.q ? (q.diff === 'r' ? q.r[q.a] : mols[q.m[q.a]].n) : q.a.join(', ')}; ${q.k[0]}`;
    } else {
      const ok = a === q.a; grade = ok ? 3 : 1; given = a; want = q.a;
      why = ok ? 'Right, so Good is suggested.' : 'Not this time, so Again is suggested: it comes back soon.';
      html = `<h3 class="${ok ? 'ok' : 'no'}">${q.q ? (ok ? 'Right' : `Not quite. The answer: ${esc(q.a)}`) : ok ? `Yes, ${q.a === 'Almost nothing' ? 'almost nothing happens' : esc(q.a)}` : `It’s ${esc(low(q.a))}, not ${esc(low(a))}`}</h3><p>${esc(q.w)}</p>`;
    }
    host.querySelector('.pwhy').innerHTML = html;
    done(grade, why, { given, want, result: grade === 3 ? 'right' : 'miss' });
  };
}

// ---- pages ----
// ctx comes from js/app.js: { $, S, save, show, today, DATA, itemCard, cardBody, mount, record, chapter, flag }
const at = {}; // topic:part → the item being shown, when the learner skipped ahead (this visit only)
let again = null; // { key, i }: going through a finished part again, which changes no results
const stateOf = (c, p) => { const all = c.S.path ||= {}; return all[p.ch] ||= blankState(); };
const find = (c, ch) => c.DATA.paths.find(p => p.ch === Number(ch));
const dateText = day => new Date(day + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const nextPart = (p, st) => p.parts.find(x => x.items.some(i => !st.first[i]))?.id || 'back';

/** What's on screen: { kind: 'item', item, n, of } | { kind: 'partdone', part } | { kind: 'back' } */
function view(c, p, st, partId) {
  if (partId === 'return' && st.ret && st.ret.got.length < st.ret.items.length) return { kind: 'item', ret: true, item: st.ret.items[st.ret.got.length], n: st.ret.got.length + 1, of: st.ret.items.length };
  const part = p.parts.find(x => x.id === partId); if (!part) return { kind: 'back' };
  const key = p.ch + ':' + part.id, n = part.items.length;
  if (again?.key === key) return { kind: 'item', part, again: true, item: part.items[again.i], n: again.i + 1, of: n };
  const open = part.items.filter(x => !st.first[x]); if (!open.length) return { kind: 'partdone', part };
  const item = open.includes(at[key]) ? at[key] : open[0];
  return { kind: 'item', part, key, item, open, n: part.items.indexOf(item) + 1, of: n };
}

export function render(c, [ch, partId]) {
  const p = find(c, ch); if (!p) return null;
  const st = stateOf(c, p), now = partId || nextPart(p, st), v = view(c, p, st, now);
  const tab = (id, name, n) => `<a class="btn" href="#/path/${p.ch}/${id}"${(now === 'return' ? 'back' : now) === id ? ' aria-current="page"' : ''}>${name}${n ? ` <small>${n}</small>` : ''}</a>`;
  return `<p class="crumbs">Topic ${p.ch} · <a href="#/ch/${p.ch}">Read the notes</a></p><h1>${esc(p.title)}</h1>
    <nav class="mtabs ptabs" aria-label="Parts of this topic">${p.parts.map(x => tab(x.id, x.name, `${x.items.filter(i => st.first[i]).length}/${x.items.length}`)).join('')}${tab('back', 'Come back')}</nav>
    ${v.kind === 'item' ? itemHTML(c, p, v) : v.kind === 'partdone' ? partDoneHTML(p, st, v.part) : backHTML(c, p, st)}`;
}
const tally = (part, st) => ({ n: part.items.filter(i => st.first[i]).length, ok: part.items.filter(i => st.first[i] >= 3).length, of: part.items.length });
function itemHTML(c, p, v) {
  const card = c.itemCard(v.item), t = p.table;
  return `<div class="card${card.kind === 'mech' ? ' mechcard' : ''}"><p class="tag ppos">${v.ret ? 'Return visit: ' : v.again ? 'Again: ' : ''}${v.n} of ${v.of}</p>${c.cardBody(card)}<div id="pnext"></div></div>
    <div class="row">${v.open?.length > 1 ? '<button id="pskip">Skip for now</button>' : ''}${c.flag(card)}</div>
    ${t && t.part === v.part?.id ? `<details><summary>${esc(t.title)}</summary><div class="tablewrap"><table><thead><tr>${t.head.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="muted">${esc(t.note)}</p></details>` : ''}`;
}
function partDoneHTML(p, st, part) {
  const t = tally(part, st), next = nextPart(p, st), np = p.parts.find(x => x.id === next);
  return `<div class="card"><h2>${esc(part.name)} is done</h2><p>${t.ok} of ${t.of} right on the first try.</p>
    <div class="row"><a class="btn pri" href="#/path/${p.ch}/${next}">${np ? 'Go to ' + esc(np.name) : 'See when to come back'}</a><button id="pagain">Go through it again</button></div></div>`;
}
function backHTML(c, p, st) {
  const day = c.today(), rows = p.parts.map(x => [x, tally(x, st)]), seen = rows.filter(r => r[1].n), fin = isFinished(p, st), days = returnDays(st, day);
  const weak = [...seen].sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)[0], due = days.some(d => d.state === 'due'), next = p.parts.find(x => x.id === nextPart(p, st));
  const last = st.ret && st.ret.got.length === st.ret.items.length ? st.ret.got.filter(g => g >= 3).length : null;
  return `${last != null && !due ? `<div class="card"><h2>${last} of ${st.ret.items.length} right this time</h2><p>${st.round >= GAPS.length ? 'That was the last return visit for this topic. The same patterns keep coming up in mixed practice.' : `Next visit: ${dateText(st.due)}. It starts with the ones you missed.`}</p></div>` : ''}
    <div class="pback"><section class="card"><h2>${seen.length ? 'Right on the first try' : 'Nothing to show yet'}</h2>${seen.length ? rows.map(([x, t]) => `<div class="prow"><span>${esc(x.about[0].toUpperCase() + x.about.slice(1))}</span><b>${t.n ? `${t.ok} of ${t.n}` : 'Not started'}</b></div><div class="bar"><i style="width:${t.n ? (100 * t.ok / t.n).toFixed(0) : 0}%"></i></div>`).join('') + (weak[1].ok < weak[1].n ? `<p>${esc(weak[0].about[0].toUpperCase() + weak[0].about.slice(1))} needs the most work.</p>` : '<p>No misses so far.</p>') : '<p>Your results will appear here as you work.</p>'}
      ${next ? `<a class="btn pri" href="#/path/${p.ch}/${next.id}">${seen.length ? 'Continue with' : 'Start with'} ${esc(next.name)}</a>` : ''}</section>
    <section class="card"><h2>Come back on these days</h2>${fin ? '' : '<p class="muted">These dates assume you finish today.</p>'}<ul class="pdays">${days.map((d, i) => `<li><b>${d.state === 'done' ? 'Done' : d.state === 'due' ? 'Ready now' : dateText(d.day)}</b><span>${i === 0 ? `${RETURN_SIZE} questions, starting with the ones you missed` : i === 1 ? `${RETURN_SIZE} more, mixed from all ${p.parts.length} parts` : 'One last mixed set'}</span></li>`).join('')}</ul>
      ${due ? `<button class="pri" id="pret">${st.ret && st.ret.got.length < st.ret.items.length ? 'Continue' : 'Start'} today’s visit</button>` : ''}</section>
    ${p.paper ? `<section class="card"><h2>Now try one on paper</h2><p>If your exam is on paper, practice that way too. ${esc(p.paper.text)}</p><a class="btn" href="${esc(p.paper.href)}">${esc(p.paper.label)}</a></section>` : ''}</div>`;
}

export function after(c, [ch, partId]) {
  const p = find(c, ch); if (!p) return;
  const st = stateOf(c, p), now = partId || nextPart(p, st), v = view(c, p, st, now);
  const go = part => { const h = `#/path/${p.ch}/${part}`; scrollTo(0, 0); if (location.hash === h) c.show(); else location.hash = h; };
  const on = (id, f) => { const b = c.$(id); if (b) b.onclick = f; };
  on('#pagain', () => { again = { key: p.ch + ':' + v.part.id, i: 0 }; go(v.part.id); });
  on('#pret', () => { if (!st.ret || st.ret.got.length === st.ret.items.length) st.ret = { items: pickReturn(p, st), got: [] }; c.save(); go('return'); });
  if (v.kind !== 'item') return;
  const key = v.key, following = () => { const i = v.open.indexOf(v.item); return v.open[(i + 1) % v.open.length]; };
  on('#pskip', () => { at[key] = following(); go(v.part.id); });
  c.mount(c.itemCard(v.item), (grade, _why, got) => {
    let label = 'Next', to = now;
    if (v.again) {
      if (++again.i >= v.of) { again = null; label = 'Finish'; }
    } else {
      c.record(v.item, grade, got, v.ret);
      if (v.ret) { answerReturn(st, v.item, grade, c.today()); if (v.n === v.of) { label = 'See how you did'; to = 'back'; } }
      else {
        if (v.open.length > 1) at[key] = following();
        answer(p, st, v.item, grade, c.today());
        if (v.open.length === 1) { to = nextPart(p, st); const np = p.parts.find(x => x.id === to); label = np ? 'Go to ' + np.name : 'See when to come back'; }
      }
      c.save();
    }
    const s = c.$('#pskip'); if (s) s.hidden = true;
    const box = c.$('#pnext'); box.innerHTML = `${c.afterNote(c.itemCard(v.item))}<button class="pri" id="pgo">${esc(label)}</button>`;
    on('#pgo', () => go(to)); c.$('#pgo').focus({ preventScroll: true }); c.$('#pgo').scrollIntoView({ block: 'nearest' });
  });
}
