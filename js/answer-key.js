import {placed,band} from './rank-policy.js';
// The report keeps item IDs and first submissions, never HTML, drafts or the timer.
export function keepReport(history, attempt) {
  const latest = history.at(-1);
  latest.report = { ids: [...attempt.ids], answers: structuredClone(attempt.answers),
    exam: !!attempt.exam, ...(attempt.keyVersions ? {keyVersions:{...attempt.keyVersions}} : {}), ...(attempt.mock ? { sections: attempt.mock.items.map(x => x.sec) } : {}) };
  for (const item of history.slice(0, -3)) delete item.report;
}

export function rankingNote(set, order) {
  const i = order.findIndex((n, index) => !placed(set,n,index));
  if (i < 0) return '';
  const wanted=order.slice(i+1).find(n=>placed(set,n,i)) ?? i;
  const [expected, evidence] = set.items[wanted], [given, observation] = set.items[order[i]];
  const label = (name, hint) => hint ? name + ' (' + hint + ')' : name;
  return `First mismatch at position ${i + 1}. Place ${label(expected, evidence)} before ${label(given, observation)}.`;
}

// Prefer a different set testing the same concept, outside this exam where possible.
export function counterpart(item, cards, ids) {
  if (item.kind !== 'rank') return null;
  const compounds = c => JSON.stringify(c.set.items.map(([name])=>name).sort());
  const original = compounds(item);
  const candidates = cards.filter(c => c.kind === 'rank' && c.id !== item.id &&
    c.set.cat === item.set.cat && compounds(c)!==original);
  return candidates.find(c => !ids.includes(c.id)) || candidates[0] || null;
}

// Items are indexed in descending order by the authored key. A misplaced
// item may affect many positions. Isolate the first adjacent reversal.
export function firstInversion(order,set) {
  const pos=order.findIndex((k,i)=>i>0 && band(set,k)<band(set,order[i-1]));
  return pos<0 ? null : {start:pos-1,before:order[pos-1],after:order[pos]};
}
