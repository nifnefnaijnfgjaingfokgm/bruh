import { reconcile, observeRace, same } from './reconcile.js';
import { persist } from './persistence.js';
// Everything a learner does is kept in this browser only.
// Scheduling is FSRS (Free Spaced Repetition Scheduler, version 5 formulas with its published
// default weights): each card has a stability (days until recall drops to 90%) and a difficulty.
export const KEY = 'hydride-seek-1';
const EXTRA = {};
const blank = () => ({ cards: {}, read: {}, flags: [], newPerDay: 10, newLog: {}, retention: 0.9, maxIvl: 365, hist: [], own: [], ...structuredClone(EXTRA) });

let savedRaw;
try { savedRaw=localStorage.getItem(KEY); } catch { savedRaw=null; }
function snapshot(raw) {
  try { return Object.assign(blank(),JSON.parse(raw)||{}); } catch { return blank(); }
}
export const S = snapshot(savedRaw);
let baseline;
const remember=observeRace(KEY,before=>{
  baseline=snapshot(before);
  savedRaw=before;
  save();
});
function replace(target,next) {
  for (const k of Object.keys(target)) if (!Object.hasOwn(next,k)) delete target[k];
  for (const [k,v] of Object.entries(next)) if (!same(target[k],v)) target[k]=v;
}
// Exporting from a stale tab should also include the other tab's saved work.
export function currentStudy() {
  let raw;
  try { raw=localStorage.getItem(KEY); } catch { return S; }
  return raw===savedRaw ? S : reconcile(baseline,S,snapshot(raw),undefined,today());
}
export const save = () => persist('study progress', () => {
  const raw=localStorage.getItem(KEY);
  const next=raw===savedRaw ? S : reconcile(baseline,S,snapshot(raw),undefined,today());
  const serialized=JSON.stringify(next);
  localStorage.setItem(KEY,serialized);
  remember(raw,serialized);
  if (next!==S) replace(S,next);
  savedRaw=serialized;
  baseline=JSON.parse(serialized);
}, save);
export function reset() { replaceAll({}); }
export function replaceAll(obj) {
  clearUndo();
  try { savedRaw=localStorage.getItem(KEY); } catch {}
  baseline=snapshot(savedRaw);
  replace(S,Object.assign(blank(),obj)); migrate(); return save();
}

export const today = () => new Date().toLocaleDateString('en-CA');
const DAY = 864e5, MIN = 6e4;

export function cardId(text) {
  let h = 2166136261;
  for (const c of text) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}

// ---- FSRS ----
const W = [0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192, 1.01925,
  1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621];
const F = 19 / 81, C = -0.5;
const clampD = d => Math.min(10, Math.max(1, d));
const d0 = g => clampD(W[4] - Math.exp(W[5] * (g - 1)) + 1);
const recall = (t, s) => Math.pow(1 + F * t / s, C);
const ivlFor = s => Math.min(S.maxIvl, Math.max(1, Math.round(s / F * (Math.pow(S.retention, 1 / C) - 1))));
// Difficulty moves by grade, damped near the top (FSRS-5), then drifts back toward the default.
const nextD = (d, g) => { const dd = d + (-W[6] * (g - 3)) * (10 - d) / 9; return clampD(W[7] * d0(4) + (1 - W[7]) * dd); };
const sRecall = (d, s, r, g) => s * (Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp(W[10] * (1 - r)) - 1) * (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1) + 1);
const sForget = (d, s, r) => Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp(W[14] * (1 - r)));
const sShort = (s, g) => s * Math.exp(W[17] * (g - 3 + W[18]));

// Grades: 1 Again, 2 Hard, 3 Good, 4 Easy. Steps: new cards see 1 min and 10 min before graduating.
export function next(c, g, now = Date.now()) {
  c = c ? { ...c } : { reps: 0, lapses: 0 };
  if (c.s == null) {                               // first answer ever
    c.s = W[g - 1]; c.d = d0(g);
    c.step = g === 4 ? null : g === 3 ? 1 : 0;
  } else if (c.step != null) {                      // learning or relearning, same day
    c.s = sShort(c.s, g); c.d = nextD(c.d, g);
    if (g === 1) c.step = 0;
    else if (g === 4 || (g === 3 && c.step >= 1)) c.step = null;
    else if (g === 3) c.step = 1;
  } else {                                          // a review
    const t = Math.max(0, (now - (c.last || now)) / DAY), r = recall(t, c.s);
    if (g === 1) { c.lapses = (c.lapses || 0) + 1; c.s = sForget(c.d, c.s, r); c.step = 0; }
    else c.s = sRecall(c.d, c.s, r, g);
    c.d = nextD(c.d, g);
  }
  c.reps = (c.reps || 0) + 1; c.last = now;
  if (c.step == null) { c.ivl = ivlFor(c.s); c.due = now + c.ivl * DAY; }
  else { c.ivl = 0; c.due = now + (g === 1 ? 1 : g === 2 ? 6 : 10) * MIN; }
  return c;
}

let undoStack = [];
export function grade(id, g, now = Date.now()) {
  const before=S.cards[id] ? {...S.cards[id]} : null;
  const wasNew = !S.cards[id] || S.cards[id].reps === 0;
  S.cards[id] = next(S.cards[id]?.reps ? S.cards[id] : null, g, now);
  if (wasNew) S.newLog = { [today()]: newToday() + 1 };
  const row=[now,g,wasNew ? 1 : 0], after=S.cards[id];
  S.hist.push(row);
  if (S.hist.length > 20000) S.hist.splice(0, S.hist.length - 20000);
  save();
  if (same(S.cards[id],after)) {
    undoStack.push({id,before,after,row,day:today()});
    if (undoStack.length>20) undoStack.shift();
  } else clearUndo();
  return S.cards[id];
}
export function undo() {
  const u=undoStack.pop(); if (!u) return null;
  // Reconcile first. A different schedule may now own this card.
  save();
  if (!same(S.cards[u.id],u.after)) return null;
  if (u.before) S.cards[u.id] = u.before; else delete S.cards[u.id];
  const at=S.hist.findLastIndex(row=>same(row,u.row));
  if (at>=0) S.hist.splice(at,1);
  if (u.row[2] && S.newLog[u.day]) S.newLog[u.day]--;
  save();
  return u.id;
}
export const clearUndo = () => { undoStack.length = 0; };
export const canUndo = () => undoStack.length > 0;

const fmt = ms => { const m = ms / MIN; if (m < 60) return Math.round(m) + ' min'; const h = m / 60; if (h < 24) return Math.round(h) + ' h'; const d = h / 24; return d < 30 ? Math.round(d) + ' d' : d < 365 ? Math.round(d / 30) + ' mo' : (d / 365).toFixed(1) + ' y'; };
export function preview(id, now = Date.now()) {
  const c = S.cards[id]?.reps ? S.cards[id] : null;
  return [1, 2, 3, 4].map(g => fmt(next(c, g, now).due - now));
}

// Due: answered before and its time has come. Cards added but never answered count as new.
export const isDue = (id, now = Date.now()) => S.cards[id]?.reps > 0 && S.cards[id].due <= now;
export const isQueuedNew = id => S.cards[id] && !S.cards[id].reps;
export const isLearned = c => c && c.reps > 0 && c.step == null;
export const newToday = () => S.newLog[today()] || 0;

// Cards from the first version (fixed intervals) become FSRS review cards.
function migrate() {
  for (const c of Object.values(S.cards)) {
    if (c.s == null && c.reps) { c.s = Math.max(0.5, c.ivl || 0.5); c.d = 5; c.step = c.ivl >= 1 ? null : 0; delete c.ease; }
  }
  S.hist ||= []; S.own ||= [];
}
migrate();
baseline=structuredClone(S);

// ---- numbers for the stats page ----
export function stats(now = Date.now(), state = S) {
  const dayKey = t => new Date(t).toLocaleDateString('en-CA');
  const offset = n => {
    const date=new Date(now);
    date.setDate(date.getDate()+n);
    return dayKey(date);
  };
  const days = Array.from({length:30},(_,i)=>offset(i-29));
  const dueDays = Array.from({length:14},(_,i)=>offset(i));
  const per = Object.fromEntries(days.map(d => [d, 0]));
  let rev = 0, ok = 0;
  for (const [t, g, n] of state.hist) {
    const k = dayKey(t); if (k in per) per[k]++;
    if (!n && t<=now && k in per) { rev++; if (g > 1) ok++; }
  }
  // Reviews coming due: today (including overdue), then each of the next 13 days.
  const forecast = Array(14).fill(0);
  for (const c of Object.values(state.cards)) {
    if (!c.reps) continue;
    const i = c.due <= now ? 0 : dueDays.indexOf(dayKey(c.due));
    if (i >= 0 && i < 14) forecast[i]++;
  }
  // Days in a row with at least one review, counting back from today (or yesterday).
  const active = new Set(state.hist.map(h => dayKey(h[0])));
  let streak = 0, i = active.has(dayKey(now)) ? 0 : 1;
  while (active.has(offset(-i))) { streak++; i++; }
  const cards = Object.values(state.cards).filter(c => c.reps);
  return { days, per, forecast, dueDays, recalled:ok, retention: rev ? ok / rev : null, reviews30: rev, streak,
    total: cards.length, learning: cards.filter(c => c.step != null).length, mature: cards.filter(c => c.ivl >= 21).length };
}
