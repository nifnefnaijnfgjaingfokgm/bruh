// Pure planner. Dates are local study days. Work uses seconds internally and
// each displayed block costs a whole number of minutes, rounded up.
export function addDays(iso, n) {
  const date = new Date(iso + 'T12:00:00');
  date.setDate(date.getDate() + n);
  return date.toLocaleDateString('en-CA');
}
export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
export const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && addDays(v, 0) === v;
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const GROUPED = { rxn: ['predict-the-product problem'], synth: ['synthesis', 'syntheses'], rank: ['ranking'], guide: ['new topic card'], reagent: ['new reagent card'], own: ['card of your own', 'cards of your own'] };
const kinds = { q: 'guide', g: 'reagent', o: 'own', m: 'mech', k: 'rank', x: 'rxn', s: 'synth', p: 'pair' };
const defaults = { guide: 15, reagent: 12, own: 15, mech: 60, rank: 40, rxn: 60, synth: 90, pair: 25 };
// Use recent, uninterrupted review times only. The 75th percentile plus
// grading time avoids planning around a learner's fastest answers.
export function paceByDeck(log) {
  const samples = {};
  for (const [, , code, , ms, , , extra] of log) {
    const deck = kinds[code];
    if (!Object.hasOwn(kinds, code) || extra?.st !== 2 || extra.interrupted || !Number.isFinite(ms) ||
        ms < 1000 || ms > Math.max(90000, defaults[deck] * 3000)) continue;
    (samples[deck] ||= []).push(ms);
  }
  return Object.fromEntries(Object.entries(defaults).map(([deck, base]) => {
    const xs = (samples[deck] || []).slice(-60).sort((a,b) => a-b);
    const seconds = xs.length >= 8 ? Math.max(base, 4 + Math.ceil(xs[Math.ceil(xs.length * .75) - 1] / 1000)) : base;
    return [deck, { seconds, n: xs.length }];
  }));
}

export function makePlan({ today, exam, minutes, weekend = minutes, blocked = [], buffer = 0, spread = false,
  reviews = [], fresh = [], weak = [], secsPerReview = 12, dropped = {}, moved = {}, mocks = true, mockDates, availableForms }) {
  const span = daysBetween(today, exam), unplaced = [];
  if (!(span > 0 && span <= 730)) return { days: [], span, unplaced, newMins: 0 };
  const off = new Set(blocked);
  const days = Array.from({ length: span }, (_, i) => {
    const date = addDays(today, i), dow = new Date(date + 'T12:00:00').getDay();
    const budget = off.has(date) ? 0 : dow === 0 || dow === 6 ? weekend : minutes;
    return { date, budget, limit: Math.max(0, budget - buffer), blocks: [], mins: 0, newMins: 0 };
  });
  const open = days.filter(d => d.limit > 0), free = d => d.limit - d.mins;
  const put = (d, b) => { d.blocks.push(b); d.mins += b.mins; };
  // Reviews take priority. Never schedule one early, including when a free
  // weekend is followed by an exam on Monday. Never change the FSRS due date.
  const due = reviews.filter(r => r.due < exam).sort((a,b) => a.due.localeCompare(b.due));
  const seconds = r => Math.max(1, Math.ceil(r.seconds || secsPerReview));
  // A single long review must not prevent short cards behind it from
  // fitting. Keep the oldest eligible card first within each day.
  let pending = [], cursor = 0;
  for (const d of open) {
    let sum = 0;
    const ids = [];
    while (cursor < due.length && due[cursor].due <= d.date) pending.push(due[cursor++]);
    pending = pending.filter(r => {
      const cost = seconds(r);
      if (spread && sum + cost > d.limit * 60) return true;
      ids.push(r.id);
      sum += cost;
      return false;
    });
    if (ids.length) put(d, { kind: 'review', ids, keys: [], mins: Math.ceil(sum / 60), label: plural(ids.length, 'review') });
  }
  if (pending.length || cursor < due.length) {
    const tail = pending.concat(due.slice(cursor));
    unplaced.push({ kind: 'review', label: plural(tail.length, 'review'), ids: tail.map(r => r.id),
      mins: Math.ceil(tail.reduce((s,r) => s + seconds(r), 0) / 60) });
  }
  // Save the date of each mock on creation. Coming back with fewer than
  // three days left should not erase the exam scheduled for this morning.
  const dates = mockDates || {};
  if (!mockDates && mocks && span >= 3) {
    const possible = open.filter(d => d.limit >= 30);
    if (possible.length && availableForms?.A && !availableForms.B) dates.A = possible.at(-1).date;
    else if (possible.length) dates.B = possible.at(-1).date;
    if (!dates.A && span >= 5 && possible.length >= 2) dates.A = (possible.at(-3) || possible[0]).date;
  }
  for (const form of ['A', 'B']) {
    const key = 'mock:' + form, date = dates[form];
    if (!mocks || !date || date < today || dropped[key]) continue;
    const d = days.find(x => x.date === date);
    const b = { kind: 'mock', key, form, keys: [key], mins: 30, label: 'Mock exam, form ' + form };
    if (availableForms && !availableForms[form]) continue;
    if (!d || free(d) < 10) { unplaced.push(b); continue; }
    b.mins = Math.min(75, free(d));
    put(d,b);
  }
  // Split a large weak list across available days. Avoid repeating a review.
  const seen = new Set(due.map(r => r.id));
  const repair = dropped.weak ? [] : [...new Set(weak)].filter(id => !seen.has(id) && !dropped['weak:' + id]);
  const weakBlock = ids => ({ kind: 'weak', ids, keys: ids.map(id=>'weak:' + id), mins: Math.ceil(ids.length * 1.5), label: 'Redo ' + plural(ids.length, 'weak-spot item') });
  for (const d of open) {
    if (!repair.length) break;
    if (free(d) >= 2) put(d, weakBlock(repair.splice(0, Math.floor(free(d) / 1.5))));
  }
  if (repair.length) unplaced.push(weakBlock(repair));
  const place = (d, f, target = d.limit) => {
    const same = GROUPED[f.kind] && d.blocks.find(b => b.kind === f.kind && b.ch === f.ch);
    const sum = (same?.seconds || 0) + Math.max(1, Math.ceil(f.mins * 60));
    const mins = Math.ceil(sum / 60), cost = mins - (same?.mins || 0);
    if (cost > free(d) || (d.newMins && cost + d.newMins > target)) return false;
    if (same) {
      same.ids.push(...(f.ids || [])); same.keys.push(f.key);
      same.seconds = sum; same.mins = mins; same.n++;
    } else {
      d.blocks.push({ ...f, ids: [...(f.ids || [])], keys: [f.key], seconds: sum, mins, n: 1 });
    }
    d.mins += cost; d.newMins += cost;
    return true;
  };
  // Prefer earlier days for learning. Use the final two as overflow only.
  const learning = open.length >= 5 ? open.slice(0,-2) : open;
  const items = fresh.filter(f => !dropped[f.key]), unscheduled = [];
  for (const f of items) {
    if (!moved[f.key]) unscheduled.push(f);
    else if (!open.some(d => d.date >= moved[f.key] && place(d, f))) unplaced.push(f);
  }
  const total = unscheduled.reduce((s,f) => s + f.mins, 0);
  const room = learning.reduce((s,d) => s + Math.max(0, free(d)), 0);
  const targets = learning.map(d => d.newMins + Math.ceil(free(d) * Math.min(1, total / (room || 1))));
  let at = 0;
  for (const f of unscheduled) {
    while (at < learning.length && !place(learning[at], f, targets[at])) at++;
    if (at >= learning.length && !open.some(d => place(d,f))) unplaced.push(f);
  }
  for (const d of days) {
    for (const b of d.blocks) if (GROUPED[b.kind]) {
      const [one, many] = GROUPED[b.kind];
      b.label = plural(b.n, one, many) + (b.ch ? ', topic ' + b.ch : '');
    }
    d.over = Math.max(0, -free(d));
    d.spare = Math.max(0, d.budget - d.mins);
  }
  const scheduled = days.reduce((s,d) => s + d.mins, 0);
  const shortage = days.reduce((s,d) => s + d.over, 0) + Math.ceil(unplaced.reduce((s,f) => s + f.mins, 0));
  return { days, span, mockDates: dates, unplaced, shortage, scheduled, newMins: days.reduce((s,d) => s + d.newMins, 0) };
}

export const blockText = b => `${b.label} (${b.mins} min)`;
export const daySummary = d => d.blocks.map(blockText).join(' + ');
const enc = new TextEncoder();
function fold(line) {
  let out = '', n = 0;
  for (const ch of line) {
    const len = enc.encode(ch).length;
    if (n + len > 75) { out += '\r\n '; n = 1; }
    n += len; out += ch;
  }
  return out;
}
export function toICS(days, stamp, { id = 'local', base, revision = 0 } = {}) {
  const esc = s => s.replace(/[\\;,]/g, m => '\\' + m).replace(/\r\n?|\n/g, '\\n');
  const plan = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Isomentor//Study plan//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Isomentor study plan'];
  for (const d of days) {
    if (!d.blocks.length) continue;
    const ymd = d.date.replace(/-/g, '');
    const href = base ? new URL('#/plan/day/' + plan + '/' + d.date, base).href : '';
    lines.push('BEGIN:VEVENT', `UID:isomentor-${plan}-${ymd}@isomentor`, `DTSTAMP:${stamp}`, 'SEQUENCE:' + (Number.isSafeInteger(revision) ? revision : 0),
      `DTSTART;VALUE=DATE:${ymd}`, `DTEND;VALUE=DATE:${addDays(d.date, 1).replace(/-/g, '')}`,
      'SUMMARY:' + esc(`Isomentor · ${d.mins} min of study`),
      'DESCRIPTION:' + esc(d.blocks.map(blockText).join('\n') + (href ? '\nOpen this day · ' + href : '')),
      ...(href ? ['URL:' + href] : []), 'END:VEVENT');
  }
  return [...lines, 'END:VCALENDAR'].map(fold).join('\r\n') + '\r\n';
}
