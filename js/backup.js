// Progress files contain a complete profile. Display preferences, cached
// molecules and the running exam have their own lifecycle.
import { KEY as STUDY, currentStudy } from './store.js';
import * as Notebook from './notebook.js';
import * as Log from './log.js';
import { EXAM_KEY } from './attempt.js';
import { hasPending } from './persistence.js';

const LOG = 'hydride-seek-log', SNAPSHOT = 'hydride-seek-before-import-v1';
const keys = [STUDY, LOG, Notebook.KEY];
const format = 'isomentor-progress';
const record = o => !!o && typeof o === 'object' && !Array.isArray(o);
const list = (xs, test) => Array.isArray(xs) && xs.every(test);
const str = s => typeof s === 'string';
const finite = Number.isFinite;
function check(condition) {
  if (!condition) throw new Error('Incomplete or unsupported progress file. No changes made.');
}

export function currentProfile() {
  return { ...currentStudy(), format, version: 1, log: Log.exportAll(), notebook: Notebook.exportAll() };
}

export function parseBackup(input) {
  const value = JSON.parse(input, (key, data) => {
    check(!['__proto__','constructor','prototype'].includes(key));
    return data;
  });
  check(record(value));
  const { format: tag, version, notebook, log, ...study } = value;
  const legacy = tag === undefined && version === undefined;
  check(legacy || (tag === format && version === 1 && notebook && log));
  check(record(study.cards) && record(study.read));
  check(Object.values(study.cards).every(c => record(c) &&
    ['due','reps','lapses','last','ivl','s','d','step'].every(k => c[k] == null || finite(c[k]))));
  check(list(study.hist || (legacy ? [] : null), x => Array.isArray(x) && finite(x[0]) && [1,2,3,4].includes(x[1])));
  check(list(study.own || (legacy ? [] : null), c => str(c?.front) && str(c?.back)));
  check(list(study.flags, f => str(f?.where)));
  if (study.practiceHist != null) check(list(study.practiceHist, h => str(h?.label) && finite(h.n)));
  for (const entry of study.practiceHist || []) {
    if (entry.mock) check(Array.isArray(entry.mock.rows) && ['A','B'].includes(entry.mock.form));
    if (entry.report) {
      const { ids, answers, sections } = entry.report;
      check(str(entry.attemptId) && list(ids, str) && ids.length === entry.n && new Set(ids).size === ids.length && record(answers));
      check(Object.entries(answers).every(([id,a]) => ids.includes(id) && record(a) && str(a.result) && str(a.given)));
      const versions=entry.report.keyVersions;
      if (versions!=null) check(record(versions) && Object.entries(versions).every(([id,v])=>ids.includes(id) && typeof v==='string' && /^[a-z0-9]{0,10}$/.test(v)));
      if (entry.mock) check(list(sections, s => ['mech','prod','rank','synth','reag','concept','spectra'].includes(s)) && sections.length === ids.length);
    }
  }
  if (study.practiceOpts != null) check(list(study.practiceOpts.kinds, str));
  for (const k of ['newLog','path','plan','course','mix','rank','display']) if (study[k] != null) check(record(study[k]));
  if (study.measured != null) {
    check(record(study.measured));
    for (const [id,row] of Object.entries(study.measured)) {
      check(/^[a-z0-9-]+$/.test(id) && record(row) && !!row.first!==!!row.draft);
      const answers=row.first || row.draft;
      check(record(answers));
      const valid={low:v=>/^\d{1,3}\.\d{5}$/.test(v),position:v=>/^\d{1,3}\.\d{5}$/.test(v),
        lowWhy:v=>['ion','heavy','percent'].includes(v),positionWhy:v=>['height','broken','isotope'].includes(v)};
      check(Object.entries(answers).every(([k,v])=>Object.hasOwn(valid,k) && str(v) && ((!row.first && !v) || valid[k](v))));
      if (row.first) check(Object.keys(valid).every(k=>answers[k]));
    }
  }
  if (study.studio != null) {
    check(record(study.studio));
    const values=o=>record(o) && Object.values(o).every(a=>list(a,str));
    for (const s of Object.values(study.studio)) {
      check(record(s) && (s.note==null || str(s.note)));
      if (s.plan!=null) check(record(s.plan) && Object.values(s.plan).every(str));
      if (s.selected!=null) check(Number.isInteger(s.selected) && s.selected>=0);
      const b=s.backward;
      if (b!=null) check(Number.isInteger(b.k) && b.k>=0 && b.k<30 && values(b.picks) && values(b.opts) && finite(b.misses));
      if (s.draft!=null) {
        const d=s.draft.route;
        check(record(s.draft) && (d==null || (Number.isInteger(d.i) && d.i>=0 && ['r','f','s'].includes(d.phase)
          && list(d.opts,a=>list(a,str)) && d.i<d.opts.length && values(d.tried) && record(d.first) && record(d.hinted)
          && list(d.oc,a=>a===null || (list(a.f,str) && list(a.s,str))))));
      }
    }
  }
  if (study.workshop != null) {
    check(record(study.workshop));
    for (const s of Object.values(study.workshop)) {
      check(record(s) && str(s.seen) && (s.due==null || str(s.due)));
      if (s.draft) check(record(s.draft.values) && Object.values(s.draft.values).every(str));
      for (const a of [s.compare,s.near,s.far]) if (a!=null)
        check(record(a) && str(a.day) && typeof a.ok==='boolean' && list(a.errors || [],str));
    }
  }
  for (const o of [study.plan,study.mockOpts]) if (o != null) {
    check(record(o) && (o.exam == null || str(o.exam)));
    if (o.topics != null) check(list(o.topics,Number.isInteger));
    if (o.scope != null) check(record(o.scope) && str(o.scope.label) && list(o.scope.chapters,Number.isInteger)
      && list(o.scope.mechs,str) && list(o.scope.cats,str));
    for (const key of ['minutes','weekend','buffer','timed','revision']) {
      if (o[key] != null) check(Number.isSafeInteger(o[key]) && o[key] >= 0);
    }
    for (const key of ['moved','dropped','mockDates']) if (o[key] != null) check(record(o[key]));
    if (o.blocked != null) check(list(o.blocked,str));
  }
  for (const k of ['newPerDay','maxIvl','retention']) if (study[k] != null) check(finite(study[k]));
  if (study.retention != null) check(study.retention > 0 && study.retention < 1);
  if (study.course?.maps) check(record(study.course.maps) && Object.values(study.course.maps).every(
    m => str(m?.title) && Array.isArray(m.lessons) && Array.isArray(m.exams)));
  if (log !== undefined) {
    check(log?.v === 1 && list(log.e, e => Array.isArray(e) && finite(e[0]) && str(e[1]) && str(e[2]) && finite(e[3])));
    check(log.e.length <= Log.MAX);
  }
  if (notebook !== undefined) {
    check(notebook?.v === 1 && list(notebook.entries, e => str(e?.id) && /^[a-zA-Z0-9_-]{1,40}$/.test(e.id) &&
      str(e.target) && list(e.steps, record) && e.steps.length <= 30 && finite(e.t) && finite(e.u)));
    check(new Set(notebook.entries.map(e => e.id)).size === notebook.entries.length);
  }
  return { ...study, format, version: 1, log: log || { v: 1, e: [] },
    notebook: { v: 1, entries: (notebook?.entries || []).map(Notebook.tidy) } };
}

const counts = data => [Object.keys(data.cards).length, Object.keys(data.read).length, data.own?.length || 0,
  data.flags.length, data.log.e.length, data.notebook.entries.length];
const names = ['Scheduled cards','Topics read','Personal cards','Flags','Logged answers','Notebook entries'];
function conflicts(old, next) {
  return Object.keys(old).filter(key => Object.hasOwn(next, key) && JSON.stringify(old[key]) !== JSON.stringify(next[key])).length;
}
const byId = p => Object.fromEntries(p.notebook.entries.map(e => [e.id, e]));
const snapshot = () => localStorage.getItem(SNAPSHOT);
export function canUndoImport() { try { return !!snapshot(); } catch { return false; } }
export function clearImportSnapshot() { try { localStorage.removeItem(SNAPSHOT); } catch {} }

function ensureReady(active) {
  if (active() || localStorage.getItem(EXAM_KEY)) throw new Error('Finish or discard the current exam before importing.');
  if (!Log.flush() || hasPending()) throw new Error('Export your unsaved work and retry saving before importing.');
}
const readStores = storage => keys.map(k => storage.getItem(k));
const setRaw = (storage, k, raw) => raw === null ? storage.removeItem(k) : storage.setItem(k, raw);

// A full snapshot must fit before replacing any records. Restore raw values in
// reverse write order if a later write fails, including previously absent keys.
export function replaceProfile(storage, before, profile, expected) {
  const { format: tag, version, notebook, log, ...study } = profile;
  const next = [study, log, notebook].map(x => JSON.stringify(x));
  const original = readStores(storage);
  if (JSON.stringify(original) !== expected) throw new Error('Progress changed. Open the preview again.');
  const changes = keys.map((_, i) => i).filter(i => original[i] !== next[i]);
  if (!changes.length) return false;
  const previous = storage.getItem(SNAPSHOT);
  const written = [];
  storage.setItem(SNAPSHOT, JSON.stringify(before));
  try {
    for (const i of changes) {
      storage.setItem(keys[i], next[i]);
      written.push(i);
    }
  } catch {
    try {
      for (const i of written.reverse()) setRaw(storage, keys[i], original[i]);
      setRaw(storage, SNAPSHOT, previous);
    } catch {
      throw new Error('Restore interrupted. Keep this tab open and export your previous progress. The recovery copy is still available.');
    }
    throw new Error('Could not save the whole file. Your original progress was kept.');
  }
  return true;
}

const errorMessage = e => e.name === 'SyntaxError' ? 'Invalid JSON. No changes made.'
  : e.name === 'Error' ? e.message : 'Browser storage is unavailable or full. No import completed.';

export function bindBackup({ active, message, panel, input, undo }) {
  let turn = 0;
  const close = () => { ++turn; panel.replaceChildren(); panel.hidden = true; };
  async function preview(file) {
    close(); const id = turn;
    try {
      const text = file ? await file.text() : snapshot();
      if (turn !== id || !panel.isConnected) return;
      const next = parseBackup(text);
      ensureReady(active);
      const before = currentProfile(), expected = JSON.stringify(readStores(localStorage));
      const old = counts(before), incoming = counts(next);
      const title = file ? 'Preview import' : 'Restore the previous profile';
      message.textContent = '';
      panel.innerHTML = `<h3>${title}</h3><table class="ins-tbl">
        <thead><tr><th>Records</th><th>Current</th><th>After</th></tr></thead>
        <tbody>${names.map((label, i) => `<tr><th scope="row">${label}</th><td>${old[i]}</td><td>${incoming[i]}</td></tr>`).join('')}</tbody></table>
        <p>Same ID with different data · ${conflicts(before.cards, next.cards)} cards and ${conflicts(byId(before), byId(next))} notebook entries.</p>
        <p>This replaces the entire study profile, including your plan, history, settings and notebook.
        Records absent from the file will be removed. Display preferences stay on this device.
        One copy of the current profile will be kept here for undo.</p>
        <div class="row"><button id="confirmImport">${file ? 'Replace progress' : 'Restore previous progress'}</button>
        <button id="cancelImport">Cancel</button></div>`;
      panel.hidden = false; panel.focus();
      panel.querySelector('#cancelImport').onclick = () => { close(); document.getElementById('pickBackup').focus(); };
      panel.querySelector('#confirmImport').onclick = () => {
        try {
          ensureReady(active);
          if (JSON.stringify(currentProfile()) !== JSON.stringify(before)) throw new Error('Progress changed. Open the preview again.');
          if (replaceProfile(localStorage, before, next, expected)) {
            close(); location.reload(); return;
          }
          message.textContent = 'Already up to date. No changes made.';
        } catch (err) { message.textContent = errorMessage(err); }
        close(); undo.hidden = !canUndoImport();
      };
    } catch (err) { if (turn === id) message.textContent = errorMessage(err); }
  }
  input.onchange = () => { const file = input.files[0]; input.value = ''; if (file) preview(file); };
  undo.hidden = !canUndoImport();
  undo.onclick = () => preview(null);
}
