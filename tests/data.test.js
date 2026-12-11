// The study data: shapes the pages rely on, so a bad edit is caught before it goes live.
import { test, eq, ok, load } from './t.js';

test('data: every mechanism arrow starts and ends on an atom, lone pair or bond of its step', async () => {
  const m = await load('../data/mechanisms.json'), bad = [], ids = new Set();
  for (const x of m) {
    ok(!ids.has(x.id), 'unique id ' + x.id); ids.add(x.id); ok(x.title && x.kind && x.steps.length, 'fields of ' + x.id);
    x.steps.forEach((s, i) => {
      const atoms = new Set(s.atoms.map(a => a.id)), bonds = new Set(s.bonds.map(b => [b[0], b[1]].sort().join('-')));
      for (const b of s.bonds) if (!atoms.has(b[0]) || !atoms.has(b[1])) bad.push(`${x.id} step ${i + 1}: bond ${b}`);
      for (const end of s.arrows.flat()) {
        const okEnd = end.startsWith('lp:') ? atoms.has(end.slice(3)) : end.startsWith('b:') ? bonds.has(end.slice(2).split('-').sort().join('-')) : atoms.has(end);
        if (!okEnd) bad.push(`${x.id} step ${i + 1}: arrow end ${end}`);
      }
    });
  }
  eq(bad, []);
});

test('data: rankings, reactions and syntheses are complete', async () => {
  const r = await load('../data/rankings.json'), rx = await load('../data/reactions.json');
  eq(r.length, new Set(r.map(x => x.id)).size, 'unique ranking ids');
  ok(r.every(x => x.cat && x.q && x.why && x.items.length >= 3), 'every ranking has a category, a question, a reason and 3+ items');
  ok(rx.predict.every(x => x.id && x.start && x.reagents && x.keys.length && x.why), 'every prediction has a start, reagents, answer keys and a reason');
  for (const x of rx.synth) ok(x.steps.every(s => s.r && s.wrong.length >= 2 && !s.wrong.includes(s.r) && (s.mid || s.mname)), 'synthesis steps of ' + x.id + ' (a reagent, 2+ wrong choices, and a picture or name of what it makes)');
  const ids = [...rx.predict, ...rx.synth].map(x => x.id); eq(ids.length, new Set(ids).size, 'unique reaction ids (they are card ids)');
});

test('data: names, reagents and topic questions', async () => {
  const n = await load('../data/names.json'), g = await load('../data/reagents.json'), p = await load('../data/practice.json'), guide = await load('../guide/index.json');
  eq(n.filter(x => !/^[A-Z]{14}-[A-Z]{10}-[A-Z]$/.test(x.key)).map(x => x.name), [], 'every name has an InChIKey to check answers against');
  eq(g.length, new Set(g.map(x => x.r)).size, 'unique reagents (they are card ids)');
  const topics = new Set(guide.chapters.map(c => c.number));
  ok(g.every(x => x.does && topics.has(x.ch)), 'every reagent says what it does and belongs to a topic');
  ok(p.every(x => x.length === 3 && topics.has(x[0]) && x[1] && x[2]), 'every practice question has a topic, a question and an answer');
  ok(n.every(x => x.skill && topics.has(x.ch)), 'every name has a skill and a topic');
});
