// Mixed practice: every problem exists, sets are mixed, and a miss brings a different problem on the same pattern.
import { test, eq, ok, load } from './t.js';
import { SIZE, trendStats, need, buildSet, answerSet, isOver, results, topicsIn, pickProblem } from '../js/mix.js';
import { topicsOf, listTopics, topicsLabel } from '../js/topics.js';

const data = () => load('../data/trends.json');
const of = (ts, x) => ts.find(t => t.items.includes(x)).id;
const blank = items => ({ items: [...items], got: [], extra: [] });

test('mix: every problem exists and belongs to one pattern, and topic 7 has at least 8 for each', async () => {
  const [ts, p, mechs, rx, ranks] = await Promise.all([data(), load('../data/paths.json'), load('../data/mechanisms.json'), load('../data/reactions.json'), load('../data/rankings.json')]);
  const has = { concept:i=>ts.some(t=>t.questions?.['concept:'+i]), pair: i => p.pairs.some(x => x.id === i), pick: i => p.picks.some(x => x.id === i), rxn: i => rx.predict.some(x => x.id === i), rank: i => ranks.some(x => x.id === i), mech: (i, k) => mechs.find(m => m.id === i)?.steps[k]?.arrows.length };
  const all = ts.flatMap(t => t.items), bad = all.filter(x => { const [k, i, n] = x.split(':'); return !has[k]?.(i, n); });
  eq(bad, []); eq(all.length, new Set(all).size, 'a problem is in two patterns');
  for (const t of ts) { ok(t.items.length >= (t.ch === 7 ? 8 : 5), `${t.id} has only ${t.items.length}`); ok(t.q.endsWith('?') && t.rule, t.id); }
});

test('mix: a set has ten different problems, covers every topic 7 pattern, and keeps a pattern from repeating in a row', async () => {
  const ts = (await data()).filter(t => t.ch === 7), st = trendStats(ts, []);
  for (let n = 0; n < 200; n++) {
    const s = buildSet(ts, st); eq([s.length, new Set(s).size], [SIZE, SIZE]);
    eq(new Set(s.map(x => of(ts, x))).size, ts.length);
    s.forEach((x, i) => ok(!i || of(ts, x) !== of(ts, s[i - 1]), 'two in a row'));
  }
  eq(buildSet(ts.slice(0, 1), trendStats(ts, []), { size: 6 }).length, 6, 'one pattern by itself still works');
});

test('mix: a set is split evenly between the topics picked', async () => {
  const ts = (await data()).filter(t => [1, 3, 7].includes(t.ch)), st = trendStats(ts, []);
  for (let n = 0; n < 50; n++) {
    const s = buildSet(ts, st), per = [1, 3, 7].map(ch => s.filter(x => ts.find(t => t.items.includes(x)).ch === ch).length);
    eq([s.length, new Set(s).size], [SIZE, SIZE]); ok(Math.min(...per) >= 3, per.join());
  }
});

test('mix: after a miss comes a different problem on the same pattern, two places on', async () => {
  const ts = await data(), seven = ts.filter(t => t.ch === 7);
  for (let n = 0; n < 100; n++) {
    const set = blank(buildSet(seven, trendStats(ts, []))), before = [...set.items], miss = set.items[0];
    const x = answerSet(set, ts, trendStats(ts, []), 1);
    ok(x && x !== miss && !before.includes(x), 'a new problem'); eq(of(ts, x), of(ts, miss)); eq(set.items.indexOf(x), 3);
  }
  const set = blank(buildSet(seven, trendStats(ts, []))); eq(answerSet(set, ts, trendStats(ts, []), 3), null); eq(set.items.length, SIZE);
});

test('mix: missing everything still ends, and no problem comes up twice', async () => {
  const ts = (await data()).filter(t => t.ch === 7), set = blank(buildSet(ts, trendStats(ts, [])));
  let n = 0; while (!isOver(set) && n++ < 50) answerSet(set, ts, trendStats(ts, []), 1);
  ok(isOver(set) && set.items.length <= SIZE + 5); eq(new Set(set.items).size, set.items.length);
  eq(results(set, ts).reduce((a, r) => a + r.n, 0), set.items.length);
});

test('mix: stats use the latest ten answers, and missed patterns need more practice', async () => {
  const ts = await data(), [a, b] = ts, now = 1e12, ans = [];
  for (let i = 0; i < 12; i++) ans.push({ t: now - 1000 + i, item: a.items[i % a.items.length], ok: i >= 2 }, { t: now - 1000 + i, item: b.items[i % b.items.length], ok: false });
  ans.push({ t: now, item: 'rxn:not-in-a-pattern', ok: true });
  const s = trendStats(ts, ans); eq([s[a.id].n, s[a.id].ok, s[a.id].of, s[b.id].ok], [12, 10, 10, 0]); ok(need(s[b.id], now) > need(s[a.id], now));
});

test('mix: problems not tried yet come before ones already seen', async () => {
  const ts = await data(), t = ts[0], left = t.items.at(-1), s = trendStats(ts, t.items.slice(0, -1).map((item, i) => ({ t: 100 + i, item, ok: true })));
  for (let n = 0; n < 20; n++) eq(pickProblem(t, s, []), left);
  eq(pickProblem(t, s, [left]), t.items[0], 'then the one seen longest ago'); eq(pickProblem(t, s, t.items), null);
});

test('mix: a sample for first use, then only the chosen or read topics', async () => {
  const ts = await data();
  eq(topicsIn(ts, null, {}), [7]); eq(topicsIn(ts, null, { 8: '2026-12-12', 26: '2026-12-12' }), [8]);
  eq(topicsIn(ts, [21, 19], {}), [19, 21]); eq(topicsIn(ts, [1, 3, 7], {}), [1, 3, 7]); eq(topicsIn(ts, [26], {}), [], 'no unrelated fallback');
});

test('topics: picked one by one, with older saved ranges still read', () => {
  const all = Array.from({ length: 27 }, (_, i) => i + 1);
  eq(topicsOf({ topics: [7, 1, 3] }, all), [1, 3, 7]); eq(topicsOf({ topics: [] }, all), []); eq(topicsOf({ from: 5, to: 3 }, all), [3, 4, 5]);
  eq(topicsOf({}, all).length, 27); eq(topicsOf({}, all, 16, 25), [16, 17, 18, 19, 20, 21, 22, 23, 24, 25]);
  eq([listTopics([7, 1, 3]), listTopics([1, 2, 3, 4, 8]), listTopics([1, 2, 5])], ['1, 3, 7', '1–4, 8', '1, 2, 5']);
  eq([topicsLabel([7]), topicsLabel([1, 3, 7]), topicsLabel([])], ['topic 7', 'topics 1, 3, 7', 'no topics']);
});
