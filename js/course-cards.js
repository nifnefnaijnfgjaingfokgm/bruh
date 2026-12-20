// The UI and release checks use the same roster and stable item identifiers.
import { cardsFor } from './evidence.js';
import { cardId } from './card-id.js';
export const mechCardId = (mid,i) => cardId(`mech:${mid}:${i}`);
export const rankCardId = id => cardId('rank:'+id);
export const rxnCardId = id => cardId('rxn:'+id);
export const sidCardId = id => cardId('sid:'+id);

export function mechanismCards(MECHS) {
  const list=[];
  for (const m of MECHS || []) m.steps.forEach((st, i) => { if (!st.arrows.length) return;
    list.push({ id: mechCardId(m.id, i), front: `${m.title}: ${st.note}`, back: st.after, ch: m.ch || 0, deck: 'mech', kind: 'mech', m, i }); });
  return list;
}
export function rankingCards(RANKS) {
  const list=[];
  for (const set of RANKS || []) list.push({ id: rankCardId(set.id), front: set.q, back: set.why, ch: 0, deck: 'rank', kind: 'rank', set });
  return list;
}

export function makeCards({guide,reagents,MECHS,RXN,PATHS,RANKS,SPEC,own=[]}) {
  const list = [], have = new Set();
  const add = (front, back, ch, deck, source, reagent) => { if (have.has(front)) return; have.add(front); list.push({ id: cardId(front), front, back, ch, deck, source, reagent }); };
  for (const [i,line] of guide.tsv.entries()) { const [front, back, tags = ''] = line.split('\t'); add(front, back, Number((tags.match(/ch-(\d+)/) || [])[1]) || 0, 'guide', ['guide/flashcards.tsv','Line '+(i+1)]); }
  for (const c of guide.chapters) for (const [i,q] of (c.questions || []).entries()) add(q.prompt, q.answer, c.number, 'guide', ['guide/'+c.markdown,'Practice question '+(i+1)]);
  for (const [i,[ch,q,a]] of guide.practice.entries()) add(q,a,ch,'guide',['data/practice.json','Question '+(i+1)]);
  for (const r of reagents) add(`What does this reagent do? ${r.r}`, r.does, r.ch, 'reagent',['data/reagents.json',r.r],r);
  for (const o of own) add(o.front, o.back, o.ch || 0, 'own');
  list.push(...mechanismCards(MECHS));
  for (const x of RXN?.predict || []) list.push({ id: rxnCardId(x.id), front: `Product of ${x.sname} with ${x.reagents}`, back: x.why, ch: x.ch, deck: 'rxn', kind: 'rxn', x });
  for (const x of RXN?.synth || []) list.push({ id: rxnCardId(x.id), front: `Synthesis: ${x.sname} to ${x.tname}`, back: x.why, ch: x.ch, deck: 'synth', kind: 'synth', x });
  // Pairs and pathway questions from the topic paths (js/path.js).
  for (const x of PATHS.pairs) list.push({ id: cardId('pair:' + x.id), front: `Compare: ${[...new Set(x.m.map(m => PATHS.mols[m].n))].join(' and ')} with ${[...new Set(x.r)].join(' and ')}`, back: `${x.w.join(' ')} What made the difference: ${x.k[0]}.`, ch: x.ch, deck: 'pair', kind: 'pair', x });
  for (const x of PATHS.picks) list.push({ id: cardId('pick:' + x.id), front: `${x.q || 'Main pathway:'} ${PATHS.mols[x.m].n} with ${x.r}`, back: `${x.a}. ${x.w}`, ch: x.ch, deck: 'pair', kind: 'pick', x });
  list.push(...rankingCards(RANKS));
  (SPEC || []).filter(x => x.use === 'puzzle').forEach((x, k) => list.push({ id: sidCardId(x.id), front: `Structure ID puzzle ${k + 1}`, back: x.name, ch: 15, deck: 'sid', kind: 'sid', x }));
  list.push(...cardsFor(cardId));
  // Topic order: new cards arrive topic by topic, foundations first.
  return list.sort((a, b) => (a.ch || 99) - (b.ch || 99));
}
