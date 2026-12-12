// Explained arrows: every wrong arrow a learner can draw gets a reason, and the written reasons point at real arrows.
import { test, eq, ok, load } from './t.js';
import { arrowKey } from '../js/mech.js';
import { explainArrow, explainCheck } from '../js/why.js';

const sources = s => [...s.atoms.filter(a => a.lp).map(a => 'lp:' + a.id), ...s.bonds.map(b => 'b:' + b[0] + '-' + b[1])];
const targets = s => [...s.atoms.map(a => a.id), ...s.bonds.map(b => 'b:' + b[0] + '-' + b[1])];

test('why: every wrong arrow in every mechanism gets a reason', async () => {
  const [mechs, notes] = await Promise.all([load('../data/mechanisms.json'), load('../data/notes.json')]), bad = [];
  let n = 0;
  for (const m of mechs) m.steps.forEach((s, i) => {
    if (!s.arrows.length) return;
    const right = new Set([s.arrows, ...(s.alts || [])].flat().map(arrowKey));
    for (const f of sources(s)) for (const t of targets(s)) {
      if (f === t || f === 'lp:' + t || right.has(arrowKey([f, t]))) continue;
      const w = explainArrow(m, i, [f, t], notes.mech[m.id]); n++;
      if (typeof w !== 'string' || w.length < 20 || /undefined|null|that atom/.test(w)) bad.push(`${m.id} ${i + 1} ${f}>${t}: ${w}`);
    }
  });
  ok(n > 5000, 'arrows tried: ' + n); eq(bad.slice(0, 10), [], bad.length + ' without a good reason');
});

test('why: written reasons name arrows that can be drawn and are wrong, with one nudge per arrow', async () => {
  const [mechs, notes] = await Promise.all([load('../data/mechanisms.json'), load('../data/notes.json')]), bad = [];
  for (const m of mechs) (notes.mech[m.id]?.arrows || []).forEach((a, i) => {
    const s = m.steps[i], right = new Set([s.arrows, ...(s.alts || [])].flat().map(arrowKey));
    const can = new Set(sources(s).flatMap(f => targets(s).map(t => arrowKey([f, t]))));
    for (const k of Object.keys(a.no || {})) if (!can.has(k) || right.has(k)) bad.push(`${m.id} ${i + 1} ${k}`);
    if (a.miss && a.miss.length !== s.arrows.length) bad.push(`${m.id} ${i + 1}: ${a.miss.length} nudges for ${s.arrows.length} arrows`);
  });
  eq(bad, []);
});

test('why: the general rules', async () => {
  const mechs = await load('../data/mechanisms.json'), sn2 = mechs.find(x => x.id === 'sn2'), e2 = mechs.find(x => x.id === 'e2');
  ok(/wrong end/.test(explainArrow(sn2, 0, ['b:C-Br', 'C'])), 'bond to its other atom');
  ok(/backward/.test(explainArrow(sn2, 0, ['lp:Br', 'C'])), 'from the leaving group');
  ok(/middle of the bond/.test(explainArrow(e2, 0, ['b:Cb-H1', 'Ca'])), 'atom instead of the bond');
  ok(/carbon itself/.test(explainArrow(sn2, 0, ['lp:O', 'b:C-Br'])), 'bond instead of the atom');
});

test('why: what Check says', async () => {
  const m = (await load('../data/mechanisms.json')).find(x => x.id === 'sn2');
  const none = explainCheck({ items: [], right: 0, wrong: 0, missing: 2, total: 2, missAt: 0 }, m, 0, { arrows: [{ miss: ['first', 'second'] }] });
  eq([none.title, none.next], ['Draw an arrow first', 'first']);
  const half = explainCheck({ items: [{ arrow: ['lp:O', 'C'], ok: true }], right: 1, wrong: 0, missing: 1, total: 2, missAt: 1 }, m, 0, { arrows: [{ miss: ['first', 'second'] }] });
  eq([half.title, half.bad.length, half.next], ['1 of 2 right so far', 0, 'second']);
  const wrong = explainCheck({ items: [{ arrow: ['lp:O', 'H1'], ok: false }], right: 0, wrong: 1, missing: 2, total: 2, missAt: 0 }, m, 0);
  eq([wrong.title, wrong.bad.length, wrong.next], ['Not yet', 1, '']);
});
