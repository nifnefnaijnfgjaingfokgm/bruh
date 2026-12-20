// Exam scoring has no dependency on the review scheduler or the rolling answer log.
export const EXAM_KEY = 'hydride-seek-exam-v1';
export const outcomes = {
  right: 'Correct without help', miss: 'Missed first try', assisted: 'Used a hint',
  revealed: 'Answer shown', self: 'Self-assessed', skipped: 'Not reached'
};

export function newAttempt(ids, { label, mins = 0, exam = !!mins, mock = null }, start = Date.now()) {
  const limit = mins * 60000;
  return { version: 1, attemptId: globalThis.crypto?.randomUUID?.() || start + '-' + Math.random().toString(36).slice(2),
    ids, n: ids.length, label, exam, mock, start, limit, deadline: limit ? start + limit : null,
    index: 0, answers: {}, draft: {}, pending: null };
}
export const expired = (p, now = Date.now()) => p.deadline != null && now >= p.deadline;

// Capture the very first outcome, even if a retry, reload or later rating follows.
export function commitAnswer(p, id, result, given = '', now = Date.now()) {
  if (expired(p, now) || p.saved || !p.ids.includes(id) || !Object.hasOwn(outcomes, result)) return false;
  if (Object.hasOwn(p.answers, id)) return false;
  p.answers[id] = { result, given: String(given).slice(0, 2000), at: now };
  return true;
}
export const independent = answer => answer?.result === 'right';
export const selfSection = sec => sec === 'concept' || sec === 'reag';

// Never guess how to map an older draft or silently replace missing questions.
export function restoreAttempt(raw, cards) {
  if (!raw) return null;
  let p;
  try { p = JSON.parse(raw); } catch { return null; }
  const known = new Map(cards.map(c => [c.id, c]));
  if (p?.version !== 1 || !p.exam || !p.attemptId || !Array.isArray(p.ids) || !p.ids.length ||
      p.n !== p.ids.length || new Set(p.ids).size !== p.n || !p.ids.every(id => known.has(id)) ||
      !Number.isInteger(p.index) || p.index < 0 || p.index > p.n ||
      !Number.isFinite(p.start) || !Number.isFinite(p.limit) || p.limit < 0 ||
      p.deadline !== (p.limit ? p.start + p.limit : null) ||
      typeof p.label !== 'string' || !p.answers || !p.draft ||
      !Object.entries(p.answers).every(([id, a]) => p.ids.includes(id) && a && Object.hasOwn(outcomes, a.result)) ||
      (p.mock && (!['A', 'B'].includes(p.mock.form) || !Array.isArray(p.mock.items) ||
        p.mock.items.length !== p.n || !p.mock.items.every((x, i) => x?.id === p.ids[i] &&
          ['mech','prod','rank','synth','reag','concept','spectra'].includes(x.sec))))) return null;
  return { key: 'practice:', queue: p.ids.slice(p.index).map(id => known.get(id)), done: p.index,
    scopeOk: () => false, practice: p };
}
