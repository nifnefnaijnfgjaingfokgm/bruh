// Topic paths: the data holds together, and the return schedule does what the Come back page says.
import { test, eq, ok, load } from './t.js';
import { GAPS, addDays, blankState, allItems, isFinished, answer, pickReturn, answerReturn, returnDays, dueReturns, molSVG } from '../js/path.js';

const data = () => load('../data/paths.json');
const finish = (p, st, day, grade = () => 3) => allItems(p).forEach((x, i) => answer(p, st, x, grade(i), day));

test('paths: every item exists, and every answer is one of the choices', async () => {
  const [d, mechs] = await Promise.all([data(), load('../data/mechanisms.json')]), bad = [];
  for (const p of d.paths) for (const item of allItems(p)) {
    const [kind, id, i] = item.split(':');
    const found = kind === 'mech' ? mechs.find(m => m.id === id)?.steps[i]?.arrows.length : kind === 'pair' ? d.pairs.some(x => x.id === id) : d.picks.some(x => x.id === id);
    if (!found) bad.push(item);
  }
  for (const x of d.pairs) {
    if (!x.m.every(m => d.mols[m]) || x.r.length !== 2 || x.w.length !== 2 || new Set(x.k).size !== 3) bad.push(x.id);
    if (x.q ? ![0, 1].includes(x.a) : !x.a.every(a => x.o.includes(a)) || x.a[0] === x.a[1]) bad.push(x.id + ' answer');
    // Exactly one thing differs, and it is the one that gets the box.
    if ((x.m[0] !== x.m[1]) !== (x.diff === 's') || (x.r[0] !== x.r[1]) !== (x.diff === 'r')) bad.push(x.id + ' box');
    // The two sides are shown in either order.
    if (/\b(left|right|now)\b/i.test([x.q, ...x.w, ...x.k].join(' '))) bad.push(x.id + ' wording depends on the order');
  }
  for (const x of d.picks) if (!d.mols[x.m] || !x.o.includes(x.a)) bad.push(x.id);
  const ids = [...d.pairs.map(x => 'pair:' + x.id), ...d.picks.map(x => 'pick:' + x.id)];
  eq(ids.length, new Set(ids).size, 'ids repeat'); eq(bad, []);
});

test('paths: every structure draws, with and without its hydrogens', async () => {
  for (const [k, m] of Object.entries((await data()).mols)) for (const full of [false, true]) {
    const s = molSVG(m, full); ok(s.includes('role="img"') && !/NaN|undefined|Infinity/.test(s), k);
  }
});

test('paths: finishing the last item sets the first return, and later answers keep the first result', async () => {
  const p = (await data()).paths[0], st = blankState(), items = allItems(p);
  items.slice(0, -1).forEach(x => answer(p, st, x, 3, '2026-12-12'));
  ok(!isFinished(p, st) && st.due === null, 'not finished yet');
  answer(p, st, items.at(-1), 1, '2026-12-30');
  ok(isFinished(p, st)); eq(st.due, '2026-12-31');
  answer(p, st, items.at(-1), 3, '2026-12-30');
  eq([st.first[items.at(-1)], st.last[items.at(-1)], st.due], [1, 3, '2026-12-31']);
});

test('paths: return visits start with what was missed and cover every part', async () => {
  const p = (await data()).paths[0];
  for (let n = 0; n < 50; n++) {
    const st = blankState(); finish(p, st, '2026-12-12', i => i === 0 || i === 9 ? 1 : 3);
    const r = pickReturn(p, st), items = allItems(p);
    eq([r.length, new Set(r).size], [8, 8]); ok(r.includes(items[0]) && r.includes(items[9]), 'missed items come back');
    ok(p.parts.every(part => part.items.some(x => r.includes(x))), 'every part is there');
  }
  const all = blankState(); finish(p, all, '2026-12-12', () => 1); eq(pickReturn(p, all).length, 8);
});

test('paths: visits fall 1, 4 and 10 days out when on time, shift when late, and then stop', async () => {
  const p = (await data()).paths[0], st = blankState(), start = '2026-12-12';
  const days = () => returnDays(st, start).map(d => d.day), visit = day => { st.ret = { items: pickReturn(p, st), got: [] }; st.ret.items.forEach(x => answerReturn(st, x, 3, day)); };
  eq(days(), ['2026-12-13', '2026-12-16', '2026-12-22'], 'a forecast before anything is done');
  finish(p, st, start); eq(days(), ['2026-12-13', '2026-12-16', '2026-12-22']);
  eq(dueReturns([p], { [p.ch]: st }, start).length, 0); eq(dueReturns([p], { [p.ch]: st }, '2026-12-13').length, 1);
  eq(returnDays(st, '2026-12-13')[0].state, 'due');
  visit('2026-12-15'); eq([st.round, st.due], [1, '2026-12-18'], 'two days late');
  visit(st.due); visit(st.due); eq([st.round, st.due], [3, null]);
  ok(returnDays(st, '2027-01-01').every(d => d.state === 'done')); eq(dueReturns([p], { [p.ch]: st }, '2027-06-01').length, 0);
  eq(GAPS.reduce((a, b) => a + b), 10); eq(addDays('2027-03-13', 1), '2027-03-14', 'across the clock change');
});
