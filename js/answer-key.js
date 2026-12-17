// The report keeps item IDs and first submissions, never HTML, drafts or the timer.
export function keepReport(history, attempt) {
  const latest = history.at(-1);
  latest.report = { ids: [...attempt.ids], answers: structuredClone(attempt.answers),
    exam: !!attempt.exam, ...(attempt.mock ? { sections: attempt.mock.items.map(x => x.sec) } : {}) };
  for (const item of history.slice(0, -3)) delete item.report;
}

export function rankingNote(set, order) {
  const i = order.findIndex((n, index) => n !== index);
  if (i < 0) return '';
  const [expected, evidence] = set.items[i], [given, observation] = set.items[order[i]];
  const label = (name, hint) => hint ? name + ' (' + hint + ')' : name;
  return `First mismatch at position ${i + 1}. Place ${label(expected, evidence)} before ${label(given, observation)}.`;
}

// Prefer a different set testing the same concept, outside this exam where possible.
export function counterpart(item, cards, ids) {
  if (item.kind !== 'rank') return null;
  const candidates = cards.filter(c => c.kind === 'rank' && c.id !== item.id && c.set.cat === item.set.cat);
  return candidates.find(c => !ids.includes(c.id)) || candidates[0] || null;
}
