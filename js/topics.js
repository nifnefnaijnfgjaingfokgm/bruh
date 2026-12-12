// Picking topics one by one: checkboxes shared by practice sets, mock exams, the study plan and mixed practice.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** The topics in saved options: o.topics, or the from–to range that was saved before topics could be picked one by one. */
export function topicsOf(o, all, from = all[0], to = all.at(-1)) {
  if (Array.isArray(o?.topics)) return all.filter(n => o.topics.includes(n));
  const a = Number(o?.from) || from, b = Number(o?.to) || to;
  return all.filter(n => n >= Math.min(a, b) && n <= Math.max(a, b));
}
/** [1, 3, 7] → '1, 3, 7'; three or more in a row become a range: '1–5, 8'. */
export function listTopics(ns) {
  const runs = [];
  for (const n of [...ns].sort((a, b) => a - b)) { const r = runs.at(-1); if (r && n === r[1] + 1) r[1] = n; else runs.push([n, n]); }
  return runs.flatMap(([a, b]) => b - a >= 2 ? [`${a}–${b}`] : a === b ? [a] : [a, b]).join(', ');
}
export const topicsLabel = ns => !ns.length ? 'no topics' : `topic${ns.length > 1 ? 's' : ''} ${listTopics(ns)}`;
const summary = (ns, total) => ns.length === total && total > 1 ? `Topics: all ${total}` : ns.length ? `Topics: ${listTopics(ns)}` : 'Topics: none picked';

/** chapters: [{ number, title }]; on: the topic numbers to check. Call bindTopics(id) once it's on the page. */
export const topicPicker = (id, chapters, on, open = innerWidth > 640) => `<details class="topicpick" id="${id}"${open ? ' open' : ''}><summary>${summary(on, chapters.length)}</summary>
  <div class="row"><button type="button" data-all="1">Select all</button><button type="button" data-all="">Clear all</button></div>
  <div class="opts" role="group" aria-label="Topics">${chapters.map(c => `<label><input type="checkbox" value="${c.number}"${on.includes(c.number) ? ' checked' : ''}><span>${c.number}. ${esc(c.title)}</span></label>`).join('')}</div></details>`;
export const pickedTopics = id => [...document.querySelectorAll(`#${id} input:checked`)].map(x => Number(x.value));
export function bindTopics(id) {
  const el = document.getElementById(id), boxes = [...el.querySelectorAll('input')];
  el.addEventListener('change', () => { el.querySelector('summary').textContent = summary(pickedTopics(id), boxes.length); });
  el.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { for (const x of boxes) x.checked = !!b.dataset.all; el.dispatchEvent(new Event('change', { bubbles: true })); });
}
