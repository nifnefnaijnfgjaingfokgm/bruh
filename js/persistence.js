// Retry the current version of each failed store. A successful write to one
// key must never hide a failure in another. The exam has a separate checkpoint.
const pending = new Map();
let listener = () => {};
export function onPending(fn) { listener = fn; listener([...pending.keys()]); }
export function persist(name, write, retry) {
  const before = pending.has(name);
  try { write(); pending.delete(name); }
  catch { pending.set(name, retry); }
  if (before !== pending.has(name)) listener([...pending.keys()]);
  return !pending.has(name);
}
export function retryPending() {
  for (const retry of [...pending.values()]) retry();
  return pending.size === 0;
}
export const hasPending = () => pending.size > 0;
