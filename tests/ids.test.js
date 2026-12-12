// Review history is keyed by card id, and most ids are hashes of a card's text. Rewording a card
// changes its id, so this test fails until data/aliases.json says where the old id went
// (the site moves the history over) or maps it to null (retired). Then run tools/snapshot_ids.py.
import { test, eq, ok, load, loadText } from './t.js';
import { cardId } from '../js/store.js';

async function currentIds() {
  const guide = await load('../guide/index.json'), tsv = await loadText('../guide/flashcards.tsv');
  const practice = await load('../data/practice.json'), reagents = await load('../data/reagents.json');
  const mechs = await load('../data/mechanisms.json'), rx = await load('../data/reactions.json'), ranks = await load('../data/rankings.json');
  const fronts = [
    ...tsv.replace(/\r/g, '').split('\n').filter(Boolean).map(l => l.split('\t')[0]),
    ...guide.chapters.flatMap(c => (c.questions || []).map(q => q.prompt)),
    ...practice.map(p => p[1]),
    ...reagents.map(r => `What does this reagent do? ${r.r}`),
  ];
  const ids = new Set(fronts.map(cardId));
  for (const m of mechs) m.steps.forEach((s, i) => { if (s.arrows.length) ids.add(cardId(`mech:${m.id}:${i}`)); });
  for (const x of [...rx.predict, ...rx.synth]) ids.add(cardId('rxn:' + x.id));
  for (const x of ranks) ids.add(cardId('rank:' + x.id));
  for (const x of (await load('../data/spectra.json')).filter(x => x.use === 'puzzle')) ids.add(cardId('sid:' + x.id));
  const paths = await load('../data/paths.json');
  for (const x of paths.pairs) ids.add(cardId('pair:' + x.id));
  for (const x of paths.picks) ids.add(cardId('pick:' + x.id));
  return ids;
}

test('ids: no review card loses its history when content is edited', async () => {
  const now = await currentIds(), snap = await load('./ids-snapshot.json'), aliases = await load('../data/aliases.json');
  const lost = snap.filter(id => !now.has(id) && !(id in aliases));
  eq(lost, [], 'card ids gone without an entry in data/aliases.json');
  const badTargets = Object.entries(aliases).filter(([, to]) => to !== null && !now.has(to)).map(([from]) => from);
  eq(badTargets, [], 'aliases pointing at ids that no card has');
});

test('ids: the snapshot tool and the site hash cards the same way', async () => {
  const now = await currentIds(), snap = new Set(await load('./ids-snapshot.json'));
  // Every current id should already be in the snapshot; if not, the snapshot is stale (run the tool).
  const missing = [...now].filter(id => !snap.has(id));
  ok(missing.length === 0, `${missing.length} card ids are not in tests/ids-snapshot.json: run python -I tools/snapshot_ids.py`);
});
