import { readSummary } from './today.js';
import { diagramKey, answerMark } from './diagram-key.js';
import { changeFor, priorItems, correctionsPage, notice, revisionNotice } from './corrections.js';
import { makeCards,mechanismCards,rankingCards,mechCardId,rankCardId,rxnCardId,sidCardId } from './course-cards.js';
import { createRegister, keyDetails } from './key-records.js';
import {band,placed,rankCorrect,rankText,rankScope,tieNote,markPosition,direction,distractors,reasonQuestion} from './rank-policy.js';
import { markChemistry, notationSample } from './notation.js';
import { icon, arrowCue } from './study-controls.js';
import { createTrail } from './trail.js';
import { sectionFor, titleFor } from './routes.js';
import { countVisit, bindConsent, consentPanel } from './visits.js';
import * as Evidence from './evidence.js';
import { reportPanel, bindReports, erasePanel, bindErase } from './privacy.js';
import { bindOffline, offlineControls } from './offline.js';
import * as Feedback from './feedback.js';
import { simulationHTML, mountSimulation } from './simulation.js';
import { keepReport, rankingNote, counterpart, firstInversion } from './answer-key.js';
import { bindBackup, currentProfile, clearImportSnapshot } from './backup.js';
import { onPending, retryPending, hasPending } from './persistence.js';
import * as Notebook from './notebook.js';
import { catalog, loadCatalog, missing, missingDecks, requiredMissing, requestFile } from './catalog.js';
import { reviewDetails, reviewParts, recentMistakes, goalLinks, bindGoal, bindToolFilter } from './learning.js';
import { buildIndex, decisionLinks, finder, searchPage, activityInfo } from './discovery.js';
import { searchKey } from './search.js';
import { geometryChoices, geometryFeedback } from './product.js';
import { examine, judgePrediction, mismatch } from './drawing-check.js';
import { newAttempt, commitAnswer, independent, expired, restoreAttempt, outcomes, EXAM_KEY } from './attempt.js';
import { esc, inline, render } from './md.js';
import * as Log from './log.js';
Log.init('hydride-seek-log');
import { S, save, replaceAll, cardId, grade, undo, canUndo, clearUndo, preview, isDue, isLearned, newToday, stats } from './store.js';
import { lookup, savedLookup, opsinKey } from './mol.js';
import { distinctChanges, filters, studyPage, bindStudy } from './reagent-study.js';
import { localName, localModel, drawing, svgURL, checkName } from './collection.js';
import { createSketcher } from './sketch.js';
import { createPad } from './pad.js';
import { createMech, describeArrow, normalizePlace } from './mech.js';
import { skills, route as skillRoute, dueSkills, progress as skillProgress } from './skill-model.js';
import { defineTerms } from './terms.js';
import { intro, mountIntro } from './electron-lesson.js';
import { explainCheck } from './why.js';
import * as Path from './path.js'; import * as Mix from './mix.js';
import { topicsOf, topicsLabel, topicPicker, pickedTopics, bindTopics } from './topics.js';
import { createPrefs } from './prefs.js';
import { parseSmiles, formulaOf, formulaText, spokenFormula, findGroups, statedStereocenters, structAlt, GROUP_INFO } from './groups.js';
const prefs = createPrefs({ key: 'hydride-seek', site: 'hydride-seek', extraKeys: [['/', 'Search (any page; Ctrl+K works too)']], navVersion: 2 });

const app = document.getElementById('app');
const $ = (s, el = document) => el.querySelector(s);

// Names in the guide and cards that open in the molecule viewer when tapped.
const MOLS = ['aniline', 'water', 'propene', 'cyclohexylamine', '1-propanol', '2-propanol', 'propan-1-ol', 'propan-2-ol', 'cyclohexane',
  '2-butanone', 'tert-butanol', 'propylene oxide', 'methylcyclohexane', 'methyl bromide', 'methanol', 'glycine', 'cyclohex-2-en-1-one',
  'carbon dioxide', 'butanal', 'anisole', 'acetone', '2-butanol', '1-butyne', 'pyrrole', 'pyridine', 'benzene', 'phenol', 'cyclohexanol',
  'cyclohexanone', 'cyclohexene', 'benzaldehyde', 'acetaldehyde', 'toluene', 'nitrobenzene', 'ethylene oxide', 'triethylamine',
  'benzonitrile', 'cyclooctatetraene', 'ethanol', 'dimethyl ether', 'ethanethiol', 'propanal', 'butan-1-ol', '2-methylpropene',
  'acetophenone', 'methyl benzoate', 'sucrose', 'glucose', 'propyne', 'pent-2-yne', 'but-2-yne', 'buta-1,3-diene', 'ethylene',
  'propylbenzene', 'bromoethane', 'but-2-enal', '2-methylbut-2-ene', '1-methylcyclohexene', 'polystyrene'];
const molRe = new RegExp('(?<![\\w-])(' + [...MOLS].sort((a, b) => b.length - a.length)
  .map(m => m.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\w-])', 'gi');
function linkMols(html) {
  let inA = 0;
  return html.split(/(<[^>]+>)/).map(part => {
    if (part.startsWith('<')) { if (/^<a[\s>]/i.test(part)) inA++; else if (/^<\/a>/i.test(part)) inA--; return part; }
    return inA ? part : part.replace(molRe, m => `<a class="mol" href="#/mol/${encodeURIComponent(m.toLowerCase())}" title="See ${m} in 3D">${m}</a>`);
  }).join('');
}
const namedFigure=(name,size,alt='Structure of '+name)=>`<mol-figure data-lookup="${esc(name)}" data-size="${size}" style="width:${size}px">${esc(alt)}</mol-figure>`;
const rich = s => linkMols(inline(s));

// ---- themes ----
const TKEY = 'hydride-seek-theme';
const THEMES = [['auto', 'Match my device', '◐', ['#f6f1e4', '#10171a', '#2f6f5e', '#5fd3b0']], ['notebook', 'Lab notebook', '📓', ['#f6f1e4', '#1d2b3a', '#2f6f5e', '#8f610c']],
  ['fumehood', 'Fume hood', '🌙', ['#10171a', '#e3ece8', '#5fd3b0', '#ffb84d']], ['litmus', 'Litmus', '🧪', ['#fbf3fb', '#2b1f3a', '#7b3fbf', '#c42e63']],
  ['chalkboard', 'Chalkboard', '🖍️', ['#1f3a2e', '#f1f0e6', '#f7e27a', '#ff9fb3']], ['blueprint', 'Blueprint', '📐', ['#0e2a47', '#e8f1fb', '#7cc4ff', '#ffd166']],
  ['periodic', 'Periodic table', '⚛️', ['#fdf8f0', '#222222', '#c2410c', '#1971c2']], ['contrast', 'High contrast', '◑', ['#ffffff', '#000000', '#0038b8', '#9a3412']]];
const DARK = new Set(['fumehood', 'chalkboard', 'blueprint']);
function applyTheme(t) {
  if (!THEMES.some(([key])=>key===t)) t='auto';
  try { localStorage.setItem(TKEY, t); } catch {}
  const r = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'fumehood' : 'notebook') : t;
  document.documentElement.dataset.theme = r;
  document.documentElement.classList.toggle('dark', DARK.has(r));
  if (prefs.P.accent) prefs.apply();
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = getComputedStyle(document.documentElement).getPropertyValue('--card').trim();
}
const curTheme = () => { try { return localStorage.getItem(TKEY) || 'auto'; } catch { return 'auto'; } };
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (curTheme() === 'auto') applyTheme('auto'); });
document.getElementById('themebtn')?.addEventListener('click', () => {
  const i = THEMES.findIndex(t => t[0] === curTheme()), n = THEMES[(i + 1) % THEMES.length];
  applyTheme(n[0]); toast(`${n[2]} ${n[1]}`);
});
// Chemistry display settings (About page): lone pairs, formal charges, color-blind-safe arrows, the 3D panel.
const DISPLAY = [['coach','Izzy study cues',[['','Show after a mistake'],['quiet','Off']]],['lp', 'Lone pairs on mechanism structures', [['on', 'Show'], ['off', 'Hide (you can still drag from where they are)']]],
  ['chg', 'Formal charges', [['plain', 'Plain'], ['ring', 'Circled']]],
  ['cb', 'Arrow and answer colors', [['theme', 'Theme colors'], ['safe', 'Color-blind safe (blue and orange; wrong arrows dashed)']]],
  ['no3d', '3D model on the Molecules page', [['', 'Show'], ['1', 'Hide']]]];
function applyDisplay() {
  const d = S.display || {}, r = document.documentElement.classList;
  r.toggle('quiet-coach',d.coach==='quiet');
  r.toggle('lp-off', d.lp === 'off'); r.toggle('chg-ring', d.chg === 'ring'); r.toggle('cb-safe', d.cb === 'safe');
}
applyDisplay();
function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 1800);
}

// ---- Izzy, the isomer mentor: a carbon atom with four bonds (two drawn as a wedge and a dash), glasses and a cap ----
// mood: 'happy', 'peek' (peeking out from behind a mirror: mirror images are isomers too), 'wow', 'sad'
function hy(mood = 'happy', size = 72) {
  const mouth = mood === 'sad' ? 'M30 50q6-5 12 0' : mood === 'wow' ? 'M33 49a3 3.5 0 1 0 6 0a3 3.5 0 1 0-6 0' : 'M29 47q7 7 14 0';
  const ey = mood === 'peek' ? 36 : 37;
  return `<svg class="hy hy-${mood}" width="${size}" height="${size}" viewBox="0 0 72 72" aria-hidden="true">
    <ellipse cx="36" cy="68" rx="18" ry="3" fill="currentColor" opacity=".12"/>
    <g class="hy-body">
      <path d="M16 44L5 50" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>
      <path d="M56 43l11 5-1.6 3.4z" fill="var(--ink)"/>
      <path d="M28 59l-3 7M44 59l1 2M45.5 62.5l1 2M47 66l.6 1.4" stroke="var(--ink)" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="36" cy="40" r="21" fill="var(--acc)"/>
      <circle cx="28" cy="${ey}" r="6.5" fill="#fff" stroke="#1b1b1b" stroke-width="2"/><circle cx="44" cy="${ey}" r="6.5" fill="#fff" stroke="#1b1b1b" stroke-width="2"/>
      <path d="M34.5 ${ey}h3" stroke="#1b1b1b" stroke-width="2"/>
      <circle class="hy-eye" cx="29" cy="${ey + 1}" r="2.5" fill="#1b1b1b"/><circle class="hy-eye" cx="45" cy="${ey + 1}" r="2.5" fill="#1b1b1b"/>
      ${mood === 'peek' ? '' : `<path d="${mouth}" stroke="#1b1b1b" stroke-width="2.4" fill="${mood === 'wow' ? '#1b1b1b' : 'none'}" stroke-linecap="round"/>`}
      <text x="36" y="58" font-size="8" font-weight="700" text-anchor="middle" fill="var(--on-acc)" font-family="Georgia,serif" opacity=".75">C</text>
      <path d="M22 20.5v4.5q14 6 28 0v-4.5z" fill="#1b1b1b"/>
      <path d="M36 9l20 7-20 7-20-7z" fill="#1b1b1b"/>
      <path d="M53 17v9" stroke="var(--acc2)" stroke-width="1.6"/><circle cx="53" cy="27" r="2.2" fill="var(--acc2)"/>
    </g>
    ${mood === 'peek' ? `<g><rect x="37" y="12" width="28" height="54" rx="13" fill="var(--card)" stroke="var(--ink)" stroke-width="2.4"/>
      <path d="M45 24l9-6M44 31l14-9" stroke="var(--acc2)" stroke-width="2" stroke-linecap="round" opacity=".7"/>
      <path d="M51 66v4" stroke="var(--ink)" stroke-width="2.4"/></g>` : ''}
  </svg>`;
}
function coachCue(text) {
  return text && S.display?.coach!=='quiet' ? `<aside class="study-cue" aria-label="Izzy study cue">
    <p><b>Izzy</b> · ${esc(text)}</p><button type="button" data-quiet>Turn off study cues</button></aside>`:'';
}
app.addEventListener('click',e=>{
  const quiet=e.target.closest('[data-quiet]');
  if (!quiet) return;
  S.display={...S.display,coach:'quiet'};save();applyDisplay();
  const parent=quiet.closest('.study-cue').parentElement;
  quiet.closest('.study-cue').remove();
  parent.tabIndex=-1;parent.focus({preventScroll:true});
  toast('Study cues off. You can turn them back on in Settings and about.');
});
const hyTip = () => fun.tips[Math.floor(Math.random() * fun.tips.length)];
const hySays = (msg, mood = 'happy', size = 64) => `<div class="hysays">${hy(mood, size)}<p class="bubble">${msg}</p></div>`;
// Same pick for everyone on a given date.
const dayPick = (list, salt = '') => { let h = 0; for (const c of salt + new Date().toLocaleDateString('en-CA')) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0; return list[h % list.length]; };

// ---- data ----
let guide, cards, reagents, names, fun;
const DECKS = { guide: 'Topic questions', reagent: 'Reagents', mech: 'Arrow pushing', rank: 'Rankings', rxn: 'Predict the product', synth: 'Synthesis', pair: 'Compare and choose', sid: 'Structure ID', evidence: 'Spectral evidence', own: 'My cards' };
// Interactive decks join your reviews once you have tried an item on its own page (or reviewed that deck on purpose).
const ACTIVE = new Set(['mech', 'rank', 'rxn', 'synth', 'sid', 'pair', 'evidence']);
let register, summary, loading;
const keysForCourse=()=>register ||= createRegister(cards,TRENDS,NOTES,PATHS);
function buildCards() {
  cards=makeCards({guide,reagents,MECHS,RXN,PATHS,RANKS,SPEC,own:S.own});
  register=null;
}
async function loadData(keys,reuse=false) {
  const data = await loadCatalog(keys,reuse);
  if (!data.guide) return;
  ({ guide, reagents, names, fun, mechanisms: MECHS, rankings: RANKS, reactions: RXN,
     notes: NOTES, spectra: SPEC, paths: PATHS, trends: TRENDS } = data);
  trendIds = null;
  guide.tsv = data.cards.replace(/\r/g, '').split('\n').filter(Boolean);
  guide.practice = data.practice;
  buildCards(); moveAliased(data.aliases); updateDue();
}
// These routes only read topic metadata, due IDs and saved attempt headers.
const menuPages=new Set(['','learn','exams','feedback']);
// Standalone drills don't need the practice banks or the full study guide.
const drillFiles=new Map([
  ['mech',['mechanisms','notes']], ['energy',['mechanisms','notes']],
  ['rank',['rankings','notes']], ['corrections',['rankings','notes']]
]);
async function startCourse() {
  const page=location.hash.replace(/^#\/?/,'').split('/')[0];
  if (!menuPages.has(page) && !drillFiles.has(page)) return loadData();
  const [file,menu]=await Promise.all([
    requestFile('data/today.json').catch(()=>null),
    loadCatalog(['aliases','fun',...(drillFiles.get(page) || [])])
  ]);
  try { summary=readSummary(file,S.own); }
  catch { return loadData(undefined,true); } // Old or incomplete offline release
  guide=summary.guide;
  cards=summary.cards;
  fun=menu.fun;
  moveAliased(menu.aliases);
  updateDue();
}
async function ensureCourse(page) {
  if (!summary || loading) return loading;
  const files=drillFiles.get(page);
  if (files) {
    const data=await loadCatalog(files,true);
    if (!summary) return; // Finder may already have loaded everything.
    if (MECHS===data.mechanisms && RANKS===data.rankings && NOTES===data.notes) return;
    MECHS=data.mechanisms;
    RANKS=data.rankings;
    NOTES=data.notes;
    const byId=new Map([...mechanismCards(MECHS),...rankingCards(RANKS)].map(c=>[c.id,c]));
    cards=summary.cards.map(c=>byId.get(c.id) || c);
    register=null;
    return;
  }
  // Finder, a route change and optional Insights can share this request.
  loading=loadData(undefined,true).then(()=>{summary=null;}).finally(()=>{loading=null;});
  return loading;
}
const fileNotice = keys => `<section class="card recovery" aria-label="Unavailable study material">
  <p role="status">Some study material is unavailable. Counts may be incomplete.</p>
  <div class="row">${keys.map(k => `<button data-retry="${k}">Retry · ${catalog[k][0]}</button>`).join('')}</div></section>`;
function unavailable(keys) {
  app.innerHTML = `<h1>${keys.includes('guide') ? 'Study guide' : 'This activity'} is unavailable</h1>
    ${fileNotice(keys)}<p>${keys.includes('guide') ? '' : '<a href="#/learn">Read a different topic</a> · '}
    <a href="p/index.html">Open the plain study guide</a></p>`;
}
function pageFailure() {
  app.innerHTML = `<h1>This page could not open</h1><p>Try loading this page again or continue reading.</p>
    <div class="row"><button data-retry="">Try again</button><a href="p/index.html">Plain study guide</a></div>`;
}
app.addEventListener('click', async e => {
  const button = e.target.closest('[data-retry]');
  if (!button || button.disabled) return;
  const key = button.dataset.retry;
  button.disabled = true; button.textContent = 'Retrying…';
  if (key) {
    if (summary) await ensureCourse();
    await loadData([key]);
  }
  if (!button.isConnected) return;
  await show();
  const retry = app.querySelector(`[data-retry="${key}"]`);
  if (retry) { retry.focus(); toast('Still unavailable. Try again when connected.'); }
  else app.focus({ preventScroll: true });
});
// A reworded card gets a new id; data/aliases.json says where each old id went, so its history follows.
function moveAliased(al) {
  let n = 0;
  for (const [from, to] of Object.entries(al)) if (S.cards[from] && to && !S.cards[to]) { S.cards[to] = S.cards[from]; delete S.cards[from]; n++; }
  if (n) save();
}
const chapter = n => guide.chapters.find(c => c.number === n);
const dueCards = () => cards.filter(c => isDue(c.id));
function updateDue() { const n = S.cardsOnToday ? dueCards().length : 0, el = $('#due'); el.hidden = !n; el.textContent = n; }

// ---- pages ----
const pages = {};

// ---- Today: one suggested next step, then the rest of what's waiting ----
// Order: due reviews, the top Insights weak spot (filled in after the page shows), where you left off,
// the next unread topic, a mechanism you haven't tried, new cards.
function reviewMinutes(n) {
  // Your median review time from the answer log (plus a few seconds to grade); 12 s a card until there are 20 timed reviews.
  const ms = Log.all().filter(e => e[2].length === 1 && e[4] > 0).slice(-300).map(e => e[4]).sort((a, b) => a - b);
  const per = ms.length >= 20 ? Math.min(60, ms[ms.length >> 1] / 1000 + 4) : 12;
  return Math.max(1, Math.round(n * per / 60));
}
function todayHTML(due, left) {
  if (!S.workshop && !S.lastVisit && !S.plan && !Log.all().length && !Object.keys(S.read).length && !savedExam()) {
    return `<div class="today"><h2>What are you studying today?</h2>
      ${goalLinks(S.studyGoal)}
      <p><a href="#/path/7">Topic 7 demo</a> · Compare substitution and elimination</p><div id="todayweak"></div></div>`;
  }
  const items = [];
  for (const s of dueSkills(S.workshop,today())) items.push([skillRoute(s),s.title,'new seven-day check']);
  const paths=summary?.paths || PATHS.paths;
  for (const p of Path.dueReturns(paths, S.path, today())) items.push([`#/path/${p.ch}/back`, `Come back to ${p.title.toLowerCase()}`, 'about 8 questions']);
  const mix = requiredMissing('mix', []).length ? {state:'unavailable',topics:[]} : Mix.status(summary ? {S,today,TRENDS:summary.trends,itemCard:summary.hasQuestion} : mixCtx());
  const canMix = mix.state!=='unavailable', mixItem = ['#/mix', { new: 'Start a practice set', going: 'Continue your practice set', done: 'Do another practice set' }[mix.state],
    { new: `10 problems from topic${mix.topics.length > 1 ? 's' : ''} ${mix.topics.join(', ')}`, going: mix.repair ? `follow-up · ${mix.done}/${mix.n} initial questions complete` : `question ${mix.at} of ${mix.n}`, done: `initial ${mix.ok}/${mix.n}${mix.repairs?.n ? ' · follow-ups ' + mix.repairs.ok + '/' + mix.repairs.n : ''}` }[mix.state]];
  const started = Log.all().length > 0;
  if (canMix && started && mix.state !== 'done') items.push(mixItem);
  if (due && S.cardsOnToday) items.push([`#/review`, `Review ${due} due card${due > 1 ? 's' : ''}`, `about ${reviewMinutes(due)} min`]);
  const lv = typeof S.lastVisit?.h === 'string' && S.lastVisit.h.startsWith('#/') ? S.lastVisit : null, [lname, larg] = (lv?.h || '').replace(/^#\//, '').split('/');
  const lvOpen = lv && Date.now() - lv.at < 14 * 864e5 && !(lname === 'ch' && S.read[larg]) && !(lname === 'mech' && mechDone(larg)) && !(lname === 'path' && S.path?.[larg]?.due);
  if (lvOpen) items.push([lv.h, `Continue: ${lv.t}`, 'where you left off']);
  const exDays = S.plan?.date ? Math.round((new Date(S.plan.date + 'T12:00:00') - new Date(today() + 'T12:00:00')) / 864e5) : -1;
  if (exDays >= 0 || S.studyGoal === 'exam') items.push(['#/plan', `Today's study plan`, exDays < 0 ? 'choose an exam date' : exDays === 0 ? 'exam day' : `${exDays} day${exDays > 1 ? 's' : ''} to the exam`]);
  const newPath = paths.find(p => !Object.keys(S.path?.[p.ch]?.first || {}).length);
  if (newPath && lname !== 'path') items.push([`#/path/${newPath.ch}`, `Work through ${newPath.title.toLowerCase()}`, 'draw, compare, check']);
  if (canMix && (!started || mix.state === 'done')) items.push(mixItem);
  const unread = guide.chapters.find(c => !S.read[c.number]);
  if (unread) items.push([`#/ch/${unread.number}`, `Read topic ${unread.number}: ${unread.title}`, unread.objective || '']);
  const untried = (summary?.mechanisms || MECHS)?.find(m => !mechTried(m));
  if (untried) items.push([`#/mech/${untried.id}`, `Push arrows: ${untried.title}`, 'a mechanism you haven\'t tried']);
  if (!due && left && S.cardsOnToday) items.push(['#/review', `Learn new cards`, `${left} left today`]);
  if (!items.length) items.push(['#/play/daily', 'Today\'s daily challenge', 'five questions, about three minutes']);
  const goal = S.studyGoal === 'exam' ? '#/plan' : lvOpen && S.studyGoal ? lv.h : null;
  if (typeof goal === 'string' && goal.startsWith('#/')) {
    const i = items.findIndex(x=>x[0] === goal);
    if (i > 0) items.unshift(...items.splice(i,1));
  }
  const [go, ...rest] = items;
  return `<div class="today" aria-label="Today">
    <a class="btn pri go" href="${go[0]}">${esc(go[1])}</a>${go[2] ? `<span class="muted ins-small">${esc(go[2])}</span>` : ''}
    <div id="todayweak"></div>
    ${rest.length ? `<ul>${rest.slice(0, 3).map(([h, t, sub]) => `<li><a href="${h}">${esc(t)}</a>${sub ? ` <span class="muted ins-small">· ${esc(sub)}</span>` : ''}</li>`).join('')}</ul>` : ''}</div>`;
}
// The strongest Insights pattern, if the log is big enough for one. Loaded after the page shows.
async function todayWeakSpot() {
  const host = $('#todayweak'); if (!host) return;
  if (!Log.all().length) return;
  const I = await import('./insights.js');
  const answers = I.prepare(Log.all(), Log.wrong);
  if (!I.readiness(answers).ready || !host.isConnected) return;
  if (summary) await ensureCourse();
  if (!host.isConnected || missing.has('guide')) return;
  const top = I.patterns(answers, describeItem).filter(t => t.sig && t.z > 0 && !t.overlap && t.family !== 'time' && t.family !== 'session')
    .sort((a, b) => a.p - b.p)[0];
  if (!top || !$('#todayweak')) return;
  host.innerHTML = `<p>🎯 Weak spot: <b>${esc(top.label[0].toUpperCase() + top.label.slice(1))}</b>, missed ${top.wrong} of ${top.n} (${top.ratio.toFixed(1)}× expected). <button class="link" id="todayprac">Review these</button> · <a href="#/insights">Insights</a></p>`;
  $('#todayprac').onclick = e => { if (!practiceItems(top.missed)) e.target.replaceWith(Object.assign(document.createElement('span'), { className: 'muted', textContent: 'None of these are in your reviews yet.' })); };
}
pages[''] = () => {
  const read = guide.chapters.filter(c => S.read[c.number]).length;
  const started = S.hist.length || read || Object.keys(S.path || {}).length;
  const solved = new Set(Log.all().filter(e => !['q', 'g', 'o'].includes(e[2])).map(e => e[1])).size;
  const due = dueCards().length, left = Math.max(0, S.newPerDay - newToday());
  const [mName, mFact] = dayPick(fun.motd, 'motd');
  return `<section class="card hero"><div class="hero-hy" title="Izzy, the isomer mentor">${hy('peek', 96)}</div><div>
    ${started ? '<h1>Today</h1>' : '<h1>Isomentor</h1>\n    <p>Organic chemistry, one electron pair at a time. Draw mechanisms, find out why an arrow is wrong, and come back on the days that make it stick.</p>'}
    <p class="muted">${read} of ${guide.chapters.length} topics read · ${solved} problem${solved === 1 ? '' : 's'} tried${stats().streak ? ` · ${stats().streak}-day card review streak` : ''}</p>
    ${todayHTML(due, left)}
    ${S.lastVisit || S.plan || started ? `<details><summary>Change study goal</summary>${goalLinks(S.studyGoal)}</details>` : ''}
    </div></section>
    ${notice(S,Log.all())}
    <div class="home-row">
      <a class="card motd" href="#/mol/${encodeURIComponent(mName)}"><span class="tag">Molecule of the day</span>${namedFigure(mName,120)}<b>${esc(mName)}</b><small>${esc(mFact)}</small><span class="tag">Turn it in 3D →</span></a>
      <div class="card">${hySays(esc(hyTip()), 'happy', 56)}
        ${S.daily?.[today()] ? `<p class="muted">Daily challenge done: ${S.daily[today()].score} / 5.</p>` : '<p>📅 <a href="#/play/daily">Today\'s daily challenge</a> is ready: five questions, about three minutes.</p>'}
        <p><a href="#/mech">⤵ Push some arrows</a> · <a href="#/rank">⇅ Rank some compounds</a></p></div>
    </div>
    <form id="sf" class="row"><input type="text" id="sq" placeholder="Search topics, cards and reagents: e.g. Grignard, E2, acetal" autocomplete="off" style="flex:1"><button>Search</button></form>
    <div id="sres"></div>`;
};
pages[''].after = () => {
  bindGoal(app,S,save);
  todayWeakSpot();
  $('#sf').onsubmit = e => { e.preventDefault(); const q = $('#sq').value.trim(); if (q) location.hash = '#/search/' + encodeURIComponent(q); };
};

// ---- the other menu pages: Learn, Exams (Practice is below, Progress is the stats page) ----
const tiles = list => `<div class="grid">${list.map(([h, t, sub]) => `<a class="tile" href="${h}"><b>${t}</b><small>${sub}</small></a>`).join('')}</div>`;
pages.learn = () => {
  const mods = guide.modules.map(m => `<h2>${esc(m)}</h2><div class="grid">` +
    guide.chapters.filter(c => c.module === m).map(c => {
      const deck = cards.filter(x => x.ch === c.number), k = deck.filter(x => isLearned(S.cards[x.id])).length;
      return `<a class="ch${S.read[c.number] ? ' done' : ''}" href="#/ch/${c.number}"><span class="n">${c.number}</span>${esc(c.title)}<small>${esc(c.objective)}</small><div class="bar" title="${k} of ${deck.length} cards learned"><i style="width:${deck.length ? (100 * k / deck.length).toFixed(0) : 0}%"></i></div></a>`;
    }).join('') + '</div>').join('');
  return `<h1>Learn</h1>
    <nav class="lookup" aria-label="Quick lookup"><a href="#/mol">Molecules</a><a href="#/reagents">Reagents</a>
      <a href="#/ref">Quick reference</a><a href="#/glossary">Glossary</a><a href="#/build">Build a molecule</a></nav>${mods}
    <h2>Reference tools</h2><p><a href="organic-chemistry-study-pack.zip" download>Download the study guide and flashcards</a> · 18 December 2026</p>${tiles([['#/mol', 'Molecules', 'Type a name or draw a structure, and turn it in 3D.'], ['#/reagents', 'Reagents', `${summary?.reagents ?? reagents.length} reagents and what they do.`],
      ['#/ref', 'Quick reference', 'The rules and trends on one page.'], ['#/glossary', 'Glossary', 'What the words mean.'], ['#/build', 'Build a molecule', 'Start with a parent chain and add groups.']])}`;
};
pages.exams = () => `<h1>Exams</h1>${tiles([['#/mock', 'Mock exams', 'Full-length, timed, in two forms.'], ['#/plan', 'Study plan', S.plan?.date ? 'Your day-by-day plan up to the exam.' : 'Enter your exam date and get a day-by-day plan.'],
  ['#/course', 'Course map', 'Match the topics here to your course.'], ['#/practice/set', 'Timed set', 'Pick the topics, the kinds of question and a time limit.']])}`;

pages.search = async ([encoded]) => {
  let q = encoded || '';
  try { q = decodeURIComponent(q); } catch { /* Treat an incomplete escape as search text. */ }
  return searchPage(await getIndex(),q);
};
pages.search.after = () => {
  $('#search-again').onsubmit = e => {
    e.preventDefault();
    location.hash = '#/search/' + encodeURIComponent($('#search-input').value.trim());
  };
};

// Every interactive thing tied to a topic, in one row.
function chPracticeRow(n) {
  const ms = (MECHS || []).filter(m => m.ch === n), pr = (RXN?.predict || []).filter(x => x.ch === n), sy = (RXN?.synth || []).filter(x => x.ch === n);
  const links = [
    n === 11 ? '<a class="btn" href="#/studio/s_cishex/back">Plan a cis alkene backward</a><a class="btn" href="#/notebook">My synthesis notes</a>' : '',
    pr.length ? `<a class="btn" href="#/rxn/predict/${n}">🧪 Predict the product (${pr.length})</a>` : '',
    sy.length ? `<a class="btn" href="#/rxn/synth/${sy[0].id}">🛠 Synthesis (${sy.length})</a><a class="btn" href="#/studio/${sy[0].id}">🧭 Route view</a>` : '',
    n === 14 ? `<a class="btn" href="#/spec/ir">🔬 IR: find the band</a><a class="btn" href="#/spec/ms">🔬 Mass spec</a><a class="btn" href="#/spec/measured">Compare measured spectra</a>` : '',
    n === 15 ? `<a class="btn" href="#/spec/nmr">🔬 ¹H NMR: assign the peaks</a><a class="btn" href="#/spec/count">🔬 How many signals?</a>` : '',
    n === 14 || n === 15 ? `<a class="btn" href="#/spec/evidence">Rule out a structure</a><a class="btn" href="#/spec/sid">🧩 Structure ID puzzles</a>` : '',
    n === 17 ? `<a class="btn" href="#/aromatic">⬡ Aromatic or not?</a>` : '',
    n === 19 || n === 20 ? `<a class="btn" href="#/roles">⚗ Reagent roles</a>` : '',
    n === 24 ? `<a class="btn" href="#/sugars">🍬 Sugars drill</a> <a class="btn" href="#/drawsugar">✏️ Draw sugars</a>` : '',
    n === 25 ? `<a class="btn" href="#/amino">🧬 Amino acids drill</a>` : '',
    n === 16 || n === 17 ? `<a class="btn" href="#/mo">π MO builder</a>` : '',
    n === 6 || n === 16 ? `<a class="btn" href="#/energy">📈 Energy diagrams</a>` : '',
  ].filter(Boolean);
  const mechanisms = ms.map(m => `<a class="btn" href="#/mech/${m.id}">${esc(m.title)}</a>`).join('');
  const group = (title, content, collapse) => {
    const row = `<div class="chpractice">${content}</div>`;
    return collapse ? `<details><summary>${title}</summary>${row}</details>` : row;
  };
  return (ms.length ? group('Mechanisms · ' + ms.length, mechanisms, ms.length > 2) : '') +
    (links.length ? group('More ways to practice', links.join(''), links.length > 3) : '');
}
const lessonCache = new Map();
async function chapterNotes(c) {
  if (lessonCache.has(c.number)) return lessonCache.get(c.number);
  try {
    const md = await requestFile('guide/' + c.markdown, true);
    const sections = md.replace(/\r/g, '').split(/^## /m).slice(1).filter(s => !/^(What to learn|Practice)\s*\n/.test(s));
    const html = sections.length ? `<div class="lesson-notes"><h2>Go deeper</h2>${sections.map(s => {
      const i = s.indexOf('\n');
      return `<details><summary>${esc(s.slice(0, i))}</summary>${linkMols(render(s.slice(i + 1)))}</details>`;
    }).join('')}</div>` : '';
    lessonCache.set(c.number, html);
    return html;
  } catch {
    return `<p class="note">Detailed notes unavailable. <a href="p/topic/${esc(c.slug)}.html">Open the plain lesson</a> or <button data-retry="">retry notes</button>.</p>`;
  }
}
pages.ch = async ([n]) => {
  const c = chapter(Number(n));
  if (!c) return notFound();
  const prev = chapter(c.number - 1), next = chapter(c.number + 1);
  const pre = c.prerequisites.length ? `<p class="muted">Review first if needed: ${c.prerequisites.map(p => `<a href="#/ch/${p}">${p}. ${esc(chapter(p).title)}</a>`).join(' · ')}</p>` : '';
  const qs = [...(c.questions || []).map(q => [q.prompt, q.answer]), ...guide.practice.filter(p => p[0] === c.number).map(p => [p[1], p[2]])];
  const qhtml = qs.map(([q, a], i) => `<div class="card"><p><b>${i + 1}.</b> ${rich(q)}</p><details><summary>Show answer</summary><p>${rich(a)}</p></details></div>`).join('');
  const rg = reagents.filter(r => r.ch === c.number);
  const deck = cards.filter(x => x.ch === c.number);
  const parts = reviewParts(deck, S.cards, isDue, ACTIVE);
  const size = parts.due.length + parts.fresh.length;
  return `<p class="tag">${esc(c.module)} · topic ${c.number} of ${guide.chapters.length}</p>
    <h1>${esc(c.title)}</h1><div class="lesson-sheet">
    <p><b>Goal</b> · ${rich(c.objective)}</p>
    <div class="row"><button class="pri" data-chquiz="${c.number}">Quiz me on this topic</button>
      ${skills.filter(s=>s.ch===c.number).map(s=>`<a class="btn" href="${skillRoute(s)}">${s.title}</a>`).join('')}
      ${[1,2,3,4,6].includes(c.number)?'<a class="btn" href="#/changes">Resonance, rotation or reaction?</a>':''}
      ${[6,7].includes(c.number) ? '<a class="btn" href="#/mech/intro">Learn curved arrows</a><a class="btn" href="#/energy">Read an energy diagram</a>' : ''}
      ${c.number === 7 ? '<a class="btn" href="#/mech/intro/compare">Compare SN2 and E2</a>' : ''}
      ${c.number === 4 ? '<a class="btn" href="#/chains">Number the parent chain</a><a class="btn" href="#/butane">Rotate butane</a><a class="btn" href="#/chairs">Flip a chair</a>' : ''}
      ${c.number === 11 ? '<a class="btn" href="#/studio/s_cishex/back">Try backward planning</a>' : ''}</div>${pre}
    ${PATHS.paths.filter(p => p.ch === c.number || p.also?.includes(c.number)).map(p => `<div class="card row pathlink"><span><b>${p.ch === c.number ? 'Work through this topic' : esc(p.title)}</b><br><span class="muted">Draw the arrows, compare similar reactions, then check yourself.</span></span><a class="btn pri" href="#/path/${p.ch}">${Object.keys(S.path?.[p.ch]?.first || {}).length ? 'Continue' : 'Start'}</a></div>`).join('')}
    <h2>What to learn</h2><ul>${c.takeaways.map(t => `<li>${rich(t)}</li>`).join('')}</ul>
    ${c.number === 24 ? `<details><summary>Which carbon becomes the anomeric center?</summary>
      <p>Trace the carbonyl carbon in open-chain glucose and fructose. Does its number change on ring closure?</p>
      <details><summary>Check the two answers</summary>
        <p><strong>Glucose</strong> · The aldehyde carbon at C1 becomes the hemiacetal carbon at C1.</p>
        <p><strong>Fructose</strong> · The ketone carbon at C2 becomes the hemiketal carbon at C2. Ring closure retains the numbering.</p>
      </details></details>` : ''}
    ${await chapterNotes(c)}</div>
    ${rg.length ? `<h2>Reagents in this topic</h2>${reagentTable(rg)}` : ''}
    <h2>Practice</h2>${chPracticeRow(c.number)}<p class="practice-note">Answer from memory first. For mechanisms, draw the arrows, charges and products before you look.</p>
    <details id="chpad"><summary>Scratch pad for drawing mechanisms</summary><div id="pad"></div></details>${qhtml}
    <h2>Review this topic</h2>${reviewDetails(parts,DECKS)}
    <div class="row" style="margin-top:1.2rem">
      <button class="${S.read[c.number] ? '' : 'pri'}" id="markread">${S.read[c.number] ? '✓ Read' : 'Mark as read'}</button>
      ${deck.length ? `<a class="btn" href="#/review/ch/${c.number}">${size ? 'Review ' + size + (size === 1 ? ' card' : ' cards') : 'View review options'}</a>` : ''}
      ${names.some(x => x.ch === c.number) ? `<a class="btn" href="#/name/ch/${c.number}">Naming drill</a><a class="btn" href="#/draw/ch/${c.number}">Drawing drill</a>` : ''}
      ${flagButton('Topic ' + c.number + ': ' + c.title)}
    </div>
    ${S.read[c.number]?Mix.coverage(TRENDS,c.number):''}
    <p class="row" style="justify-content:space-between;margin-top:1.4rem">
      <span>${prev ? `<a href="#/ch/${prev.number}">← ${prev.number}. ${esc(prev.title)}</a>` : ''}</span>
      <span>${next ? `<a href="#/ch/${next.number}">${next.number}. ${esc(next.title)} →</a>` : ''}</span></p>`;
};
async function quizTopic(button,n) {
    const o = { topics: [n], kinds: PKINDS.map(k => k[0]), filter: 'all', n: 10, mins: 0 };
    const pool = await practicePool(o).catch(() => null);
    if (!pool) { toast('Could not load the topic map. Tap Quiz again to retry.'); return; }
    if (!button.isConnected) return;
    if (!pool.length) { toast('No quiz items for this topic yet. Try the chapter questions.'); return; }
    startPractice(o, pool);
}
pages.ch.after = ([n,action]) => {
  const button=app.querySelector('[data-chquiz]');
  if (action==='quiz' && button) {
    // A return to the lesson via Back must not start another set.
    history.replaceState(history.state,'','#/ch/'+Number(n));
    quizTopic(button,Number(n));
  }
  button?.addEventListener('click',e=>quizTopic(e.currentTarget,Number(n)));
  $('#chpad').ontoggle = e => { if (e.target.open && !$('#pad').firstChild) createPad($('#pad')); }; $('#markread').onclick = () => { S.read[n] = !S.read[n]; if (!S.read[n]) delete S.read[n]; save(); show(); }; };

// ---- reagents ----
function reagentTable(list, hl = esc) {
  return `<div class="tablewrap"><table><thead><tr><th>Reagent</th><th>What it does</th><th>Topic</th></tr></thead><tbody>${list.map(r =>
    `<tr><td><b>${hl(r.r)}</b></td><td>${linkMols(hl(r.does))}</td><td><a href="#/ch/${r.ch}">${r.ch}</a></td></tr>`).join('')}</tbody></table></div>`;
}
pages.reagents = ([mode,id]) => {
  const rxn=mode==='for' && RXN?.predict.find(x=>x.id===id);
  const needle=rxn && searchKey(rxn.reagents);
  const related=rxn && reagents.filter(r=>{
    const name=searchKey(r.r.split(' (')[0]);
    return name.length>1 && (name===needle || needle.includes(name));
  });
  return `<h1>Reagents</h1>
    ${rxn?`<section class="card"><h2>${esc(rxn.reagents)}</h2>
      <p>Starting material · ${esc(rxn.sname)}. Compare the substrate, solvent and conditions in the question with each entry.</p>
      ${related.length?reagentTable(related):`<p>No direct entry for this combination. Review <a href="#/ch/${rxn.ch}">Topic ${rxn.ch}</a> or filter the table below.</p>`}
    </section>`:''}<p>${reagents.length} reagents and what they do, linked to their topics. Each one is also a review card.</p>
  <div class="row"><input type="text" id="rq" placeholder="Filter: e.g. NaBH4, ozonolysis, anti-Markovnikov" autocomplete="off" style="flex:1"><a class="btn pri" href="#/review/deck/reagent">Review reagents</a><a class="btn" href="#/roles">⚗ Reagent roles drill</a></div>
  <div id="rt">${reagentTable(reagents)}</div>`;
};
pages.reagents.after = () => {
  const sub = searchKey;
  $('#rq').oninput = e => { const q = sub(e.target.value.trim()); $('#rt').innerHTML = reagentTable(reagents.filter(r => sub(r.r + ' ' + r.does).includes(q))); };
};

// ---- review ----
let session = null;
// Review answers go in the answer log (log.js) for Insights; the kind is the deck's letter.
const KIND_OF = { guide: 'q', reagent: 'g', own: 'o', mech: 'm', rank: 'k', rxn: 'x', synth: 's', pair: 'p', evidence:'v', sid:'i' };
const logStack = []; let shownAt = 0, interrupted = false, lastActive = 0;
// Exclude a review from pace estimates if the tab was hidden or left idle.
document.addEventListener('visibilitychange', () => { if (document.hidden) interrupted = true; });
function noteActivity() {
  const now = Date.now();
  if (now - lastActive > 90000) interrupted = true;
  lastActive = now;
}
for (const event of ['pointerdown','keydown','input']) document.addEventListener(event,noteActivity,{ capture: true, passive: true });
function clearReviewHistory() { clearUndo(); logStack.length = 0; }
function logReview(c, g, result) {
  logStack.push(Log.add({ id: c.id, kind: KIND_OF[c.deck] || 'q', score: g, ms: Date.now() - shownAt, extra: { ...(interrupted ? { interrupted: true } : {}), st: S.cards[c.id]?.reps ? 2 : 0, ...(result ? { result } : {}) } }));
  if (logStack.length > 20) logStack.shift();
}
function buildQueue(kind, arg) {
  if (kind === 'item') return cards.filter(c => c.id === arg).slice(0, 1);
  const now = Date.now();
  const inScope = c => kind === 'ch' ? c.ch === Number(arg) : kind === 'deck' ? c.deck === arg : true;
  const parts = reviewParts(cards.filter(inScope), S.cards, id=>isDue(id,now), ACTIVE);
  const { due } = parts;
  let fresh = kind === 'deck' ? [...parts.fresh,...parts.locked] : parts.fresh;
  if (S.newOrder === 'random') fresh = fresh.map(c => [Math.random(), c]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const take = kind === 'ch' ? fresh.length : Math.max(0, S.newPerDay - newToday());
  return [...due, ...fresh.slice(0, take)];
}
// ---- Practice and exam sets: a slice of everything, by topic, kind and history ----
// A set runs through the normal review screen (answers are graded and scheduled as usual). An exam has a timer,
// shows each item once (no relearning within the set), and ends on a results page.
const PKINDS = [['guide', 'Topic questions'], ['reagent', 'Reagents'], ['mech', 'Arrow pushing'], ['rxn', 'Predict the product'], ['synth', 'Synthesis'], ['pair', 'Compare and choose'], ['rank', 'Rankings'], ['evidence','Spectral evidence']];
const PFILTERS = [['all', 'Everything'], ['unseen', 'Not seen yet'], ['missed', 'Missed before'], ['weak', 'Insights weak spots'], ['flagged', 'Flagged by me']];
function flaggedIds() {
  const ids = new Set();
  for (const f of S.flags) {
    let m;
    if ((m = f.where.match(/^Card: (.*)$/))) ids.add(cardId(m[1]));
    else if ((m = f.where.match(/^Mechanism (\S+) step (\d+)/))) ids.add(mechCardId(m[1], Number(m[2]) - 1));
    else if ((m = f.where.match(/^(?:Predict|Synthesis) (\S+)$/))) ids.add(rxnCardId(m[1]));
    else if ((m = f.where.match(/^Ranking (\S+)$/))) ids.add(rankCardId(m[1]));
    else if ((m = f.where.match(/^Spectral evidence (\S+)$/))) ids.add(cardId('evidence:'+m[1]));
    else if ((m = f.where.match(/^Comparison (\S+)$/))) ids.add(cardId(m[1]));
  }
  return ids;
}
async function practicePool(o) {
  const all = guide.chapters.map(c => c.number), chs = topicsOf(o, all), every = chs.length === all.length;
  // A ranking belongs to the topic its category is taught in.
  if (!every && o.kinds.includes('rank')) COURSE ||= await requestFile('data/course-maps.json');
  let pool = cards.filter(c => o.kinds.includes(c.deck) && (every || chs.includes(c.deck === 'rank' ? COURSE.rankCh[c.set.cat] : c.ch)));
  if (o.filter === 'unseen') pool = pool.filter(c => !S.cards[c.id]?.reps);
  if (o.filter === 'missed') { const miss = new Set(Log.all().filter(Log.wrong).map(e => e[1])); pool = pool.filter(c => miss.has(c.id) || S.cards[c.id]?.lapses); }
  if (o.filter === 'flagged') { const f = flaggedIds(); pool = pool.filter(c => f.has(c.id)); }
  if (o.filter === 'weak') {
    const I = await import('./insights.js'), answers = I.prepare(Log.all(), Log.wrong);
    const weak = new Set(I.readiness(answers).ready ? I.patterns(answers, describeItem).filter(t => t.sig && t.z > 0).flatMap(t => t.missed) : []);
    pool = pool.filter(c => weak.has(c.id));
  }
  return pool;
}
pages.practice = ([set]) => {
  if (set !== 'set') {
    const last = S.lastVisit, hasLast = /^#\/(ch|path|mech|spec|rank|rxn|studio|retro|butane|chairs)(\/|$)/.test(last?.h);
    const ongoing = Mix.status(mixCtx()).state === 'going';
    const resume = savedExam() ? ['#/review/practice','Resume exam'] : ongoing ? ['#/mix','Resume mixed practice'] :
      hasLast ? [last.h,'Resume · ' + last.t] : ['#/mix','Start mixed practice'];
    return `<h1>Practice</h1>
    <div class="row practice-start"><a class="btn pri" href="${esc(resume[0])}">${esc(resume[1])}</a>
      <a class="btn" href="#/insights">Fix a mistake</a><a class="btn" href="#/learn">Choose a topic</a></div>
    <nav class="lookup" aria-label="Practice shortcuts"><a href="#/rxn/predict">Predict the product</a>
      <a href="#/mock">Mock exam</a><a href="#/mech">Push arrows</a><a href="#/practice/set">Custom set</a></nav>
    ${decisionLinks()}
    <label class="tool-query">Find a practice tool <input id="tools-query" type="search" placeholder="Try exam, chair or NMR"></label>
    <span id="tools-found" role="status"></span>
    <div id="tool-groups">
    <h2>How can I test myself?</h2>${tiles([['#/spec/evidence','Rule out a structure','Read the IR and proton NMR data. Defend one candidate and eliminate the other.'],['#/workshop','Guided lessons','Worked examples and seven-day checks for formal charge, acids, R/S and carbonyl addition.'],['#/workshop/sheet','Practice on paper','A printable worksheet with four problems and a separate answer key.'],['#/mock','Mock exam','Try Form A or B under a time limit.'],['#/mix', 'Mixed practice', 'Practice patterns from your selected topics, with extra questions after a miss.'], ['#/practice/set', 'Build a practice set', 'Pick the topics and the kinds of question.'], ['#/play', 'Games', 'The daily challenge and six quick games.']])}
    <h2>How does this reaction work?</h2>${tiles([['#/changes','What changed?','Compare resonance, rotation and proton transfer.'],['#/rxn/predict','Predict the product','Draw the major product from the reagents.'],['#/mech', 'Mechanisms', missing.has('mechanisms') ? 'Temporarily unavailable' : `Draw the arrows in ${MECHS.length} mechanisms.`], ['#/rxn', 'Reactions', 'Predict the product or put a route in order.'], ['#/studio', 'Synthesis', 'Work a route forward, backward and with its reasons.'],
      ['#/retro', 'Open retrosynthesis', 'Plan your own route to a target.'], ['#/roles', 'Reagent roles', 'What each reagent is there to do.'], ['#/notebook', 'Synthesis notebook', 'Routes you have saved.']])}
    <h2>What is this structure?</h2>${tiles([['#/chains','Number a chain','Find the parent chain, compare directions and name a branched alkane.'],['#/name', 'Naming', 'See a structure, type its name.'], ['#/draw', 'Drawing', 'Read a name, draw the structure.'], ['#/spec', 'Spectra', 'NMR, IR, mass spectra and structure puzzles.'],
      ['#/sugars', 'Sugars', 'D and L, anomers and epimers.'], ['#/drawsugar', 'Draw sugars', 'Chairs, furanoses and disaccharides on paper.'], ['#/amino', 'Amino acids', 'Charges, pI and peptide cuts.']])}
    <h2>Which is more stable or reactive?</h2>${tiles([['#/rank', 'Rankings', missing.has('rankings') ? 'Temporarily unavailable' : `${RANKS.length} sets to put in order: acidity, stability and more.`], ['#/aromatic', 'Aromatic or not?', 'Count the π electrons.'], ['#/mo', 'π MO builder', 'Fill the orbitals.'], ['#/energy', 'Energy diagrams', 'Read barriers and products.'], ['#/butane', 'Rotate butane', 'Compare Newman projections and relative energy.'], ['#/chairs', 'Flip a chair', 'Follow numbered carbons through a cyclohexane chair flip.']])}
    
    <h2>What should I review?</h2>${tiles([['#/review', 'Review cards', `For facts you want to keep, like reagents. ${dueCards().length} due.`]])}</div>`;
  }
  const o = S.practiceOpts || { kinds: ['mech', 'rxn', 'synth', 'rank'], filter: 'all', n: 20, mins: 0 };
  const hist = (S.practiceHist || []).slice(-8).reverse();
  return `<h1>Practice set or timed exam</h1>
    <p>Pick a slice of everything here and work through it. Untimed, it's a practice set; with a time limit, it's an exam: each item comes up once, and you get a breakdown at the end. Only first answers without help earn independent credit. Written answers are self-assessed separately. Ease ratings schedule reviews. Timed sets are saved on this device and the clock keeps running. The last three sets retain your submitted answers for review and progress export.</p>
    <div class="row"><a class="btn" href="#/mock">Mock exams (form A and B)</a><a class="btn" href="#/plan">Study plan for an exam date</a><a class="btn" href="#/course">Course map</a></div>
    <form id="pform" class="card settings">
      ${topicPicker('ptopics', guide.chapters, topicsOf(o, guide.chapters.map(c => c.number)))}
      <fieldset><legend>Kinds</legend>${PKINDS.map(([k, l]) => `<label><input type="checkbox" name="pk" value="${k}"${o.kinds.includes(k) ? ' checked' : ''}> ${l}</label>`).join(' ')}</fieldset>
      <label>Which items <select id="pfilter">${PFILTERS.map(([k, l]) => `<option value="${k}"${o.filter === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label>How many <select id="pn">${[10, 20, 40].map(n => `<option${n === o.n ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>Time limit <select id="pmins">${[[0, 'None (practice)'], [15, '15 minutes'], [30, '30 minutes'], [50, '50 minutes'], [75, '75 minutes']].map(([v, l]) => `<option value="${v}"${v === o.mins ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <div class="row"><button class="pri">Start</button><span id="pmsg" class="muted" aria-live="polite"></span></div>
    </form>
    ${hist.length ? `<h2>Recent sets</h2><p class="note">Open an answer key to review a specific question.</p><div class="tablewrap" role="region" tabindex="0" aria-label="Recent sets"><table class="ins-tbl"><thead><tr><th>When</th><th>Set</th><th>Results</th><th>Time</th></tr></thead><tbody>${hist.map(h => `<tr><td>${esc(h.at)}</td><td>${esc(h.label)}${h.report ? `<br><a href="#/results/${encodeURIComponent(h.attemptId)}">View answer key</a>` : ''}</td><td>${h.version ? [h.auto ? h.right + '/' + h.auto + ' independent' : '', h.written ? h.self + '/' + h.written + ' self' : ''].filter(Boolean).join(' · ') : h.right + '/' + h.n + ' legacy'}</td><td>${Math.round(h.secs / 60)} min${h.timedOut ? ' (time ran out)' : ''}</td></tr>`).join('')}</tbody></table></div>` : ''}`;
};
pages.practice.after = ([set]) => {
  if (set !== 'set') return bindToolFilter(app,searchKey);
  bindTopics('ptopics');
  $('#pform').onsubmit = async e => {
    e.preventDefault();
    const topics = pickedTopics('ptopics'); if (!topics.length) { $('#pmsg').textContent = 'Pick at least one topic.'; return; }
    const o = { topics, kinds: [...app.querySelectorAll('[name=pk]:checked')].map(b => b.value), filter: $('#pfilter').value, n: Number($('#pn').value), mins: Number($('#pmins').value) };
    S.practiceOpts = o; save();
    if (!o.kinds.length) { $('#pmsg').textContent = 'Pick at least one kind.'; return; }
    const unavailable = missingDecks(o.kinds);
    if (unavailable.length) { $('#pmsg').textContent = 'Retry unavailable material above or deselect the affected kinds.'; return; }
    const pool = await practicePool(o).catch(() => null);
    if (!pool) { $('#pmsg').textContent = 'Topic map unavailable. Press Start to retry.'; return; }
    if (!pool.length) { $('#pmsg').textContent = 'Nothing matches. Add topics, kinds or items.'; return; }
    startPractice(o, pool);
  };
};
function startPractice(o, pool) {
  const topics = topicsOf(o, guide.chapters.map(c => c.number));
  // Mixed: take kinds in turn, so one big deck (topic questions) doesn't crowd out the rest.
  const byKind = Object.values(Object.groupBy(shuffle(pool), c => c.deck)), queue = [];
  for (let k = 0; queue.length < o.n && byKind.some(g => g.length); k++) { const g = byKind[k % byKind.length]; if (g.length) queue.push(g.shift()); }
  const label = `${o.mins ? 'Exam' : 'Practice'}: ${topics.length === guide.chapters.length ? 'all topics' : topicsLabel(topics)}${o.filter !== 'all' ? ', ' + PFILTERS.find(f => f[0] === o.filter)[1].toLowerCase() : ''}`;
  runSet(shuffle(queue), { label, mins: o.mins });
}
// Runs a fixed list of cards through the review screen. An exam (timed, or a mock) shows each item once; a mock also
// carries its question types for the results page.
function runSet(queue, { label, mins = 0, exam = !!mins, mock = null } = {}) {
  queue = queue.filter(Boolean); if (!queue.length) return;
  const set = new Set(queue.map(c => c.id));
  if (exam && missingDecks(Object.keys(DECKS)).length && !savedExam()) {
    let raw = volatileExam;
    try { raw ||= localStorage.getItem(EXAM_KEY); } catch {}
    if (raw) { toast('Restore unavailable study material to recover your saved exam first.'); return; }
  }
  if (exam && savedExam()) {
    toast('Resume or discard your saved exam before starting another.');
    return;
  }
  clearReviewHistory();
  session = { key: 'practice:', queue: [...queue], done: 0, scopeOk: c => !exam && set.has(c.id),
    practice: newAttempt([...set], { label, mins, exam, mock }) };
  session.practice.keyVersions=Object.fromEntries([...set].map(id=>[id,keysForCourse().get(id)?.version || '']));
  checkpoint(session.practice);
  if (location.hash === '#/review/practice') show(); else location.hash = '#/review/practice';
}
// The active exam stays separate from the portable backup. Imports wait until it ends.
let volatileExam = null;
function savedExam() {
  let raw = volatileExam;
  if (!raw) try { raw = localStorage.getItem(EXAM_KEY); } catch {}
  const restored = restoreAttempt(raw, cards);
  if (restored && !S.practiceHist?.some(h => h.attemptId === restored.practice.attemptId)) return restored;
  return null;
}
function saveNotice() {
  const el = $('#examSave');
  if (el) el.textContent = volatileExam
    ? 'Storage unavailable. Keep this tab open or your attempt may be lost.'
    : 'Saved on this device. You can leave and resume. Timed exams keep counting down.';
}
function checkpoint(p) {
  if (!p?.exam || p.saved) return;
  const raw = JSON.stringify(p);
  try { localStorage.setItem(EXAM_KEY, raw); volatileExam = null; }
  catch { volatileExam = raw; }
  saveNotice();
}
function forgetExam() {
  volatileExam = null;
  try { localStorage.removeItem(EXAM_KEY); } catch {}
}
function resumeBanner(p) {
  const elapsed = expired(p);
  return `<section class="card exam-resume"><h2>${elapsed ? 'Time is up' : 'Unfinished exam'}</h2>
    <p>${esc(p.label)} · ${p.index} of ${p.n} completed${p.deadline ? ' · Deadline ' + esc(new Date(p.deadline).toLocaleString()) : ''}</p>
    <div class="row"><a class="btn pri" href="#/review/practice" id="resumeExam">${elapsed ? 'View results' : 'Resume exam'}</a>
    <button id="discardExam">Discard attempt</button></div></section>`;
}
// A different tab may have advanced or finished this exam. Don't overwrite that newer copy.
addEventListener('storage', e => {
  if (e.key !== EXAM_KEY || !session?.practice?.exam || session.practice.saved) return;
  clearInterval(pTimer); session = null; keyHandler = null;
  app.innerHTML = '<h1>Exam updated in another tab</h1><p>Continue in that tab, or reload to open the saved attempt.</p>';
});

function pendingCard(c, scope, pr) {
  const a = pr.answers[c.id], text = a?.given || '';
  return `<p class="tag">Reviewing ${scope} · ${session.queue.length} left</p>
    <div class="card"><h2>Answer saved</h2><p>${rich(c.front)}</p>
    <p>${esc(outcomes[a?.result])}${text ? ' · ' + esc(text) : ''}</p>
    <div id="ans" class="ans"><p>${rich(c.back)}</p><p id="sugg" class="muted"></p><div id="grow"></div></div></div>`;
}

function practiceResults(pr = session.practice) {
  const first = new Map(Object.entries(pr.answers));
  const items = pr.ids.map(id => cards.find(x => x.id === id)).filter(Boolean);
  const machine = items.filter(c => c.kind), written = items.filter(c => !c.kind);
  const right = machine.filter(c => independent(first.get(c.id))).length;
  const self = written.filter(c => first.get(c.id)?.selfRight).length;
  if (!pr.saved) {
    pr.saved = true;
    pr.secs = Math.round(((pr.timedOut ? pr.deadline : Date.now()) - pr.start) / 1000);
    if (pr.mock && courseMod) pr.mockHTML = courseMod.mockResultsHTML({ esc }, pr, first, e => !independent(e));
    const hist = S.practiceHist ||= [];
    if (!hist.some(h => h.attemptId === pr.attemptId)) {
      hist.push({ attemptId: pr.attemptId, version: pr.version, at: today(), label: pr.label, n: pr.n, right,
        auto: machine.length, written: written.length, self, secs: pr.secs, timedOut: !!pr.timedOut,
        ...(pr.mock ? { mock: { simulation: !!pr.mock.simulation, form: pr.mock.form, range: pr.mock.range, score: pr.mock.score, max: pr.mock.max, pct: pr.mock.pct, selfScore: pr.mock.selfScore, selfMax: pr.mock.selfMax, rows: pr.mock.rows } } : {}) });
      keepReport(hist, pr); S.practiceHist = hist.slice(-30); save();
    }
    if (pr.exam) {
      forgetExam();
      // Reload and Back can return directly to this key after an exam ends.
      history.replaceState(null, '', '#/results/' + encodeURIComponent(pr.attemptId));
    }
  }
  const total = code => [...first.values()].filter(a => a.result === code).length;
  const key = c => {
    const a = first.get(c.id), result = a?.result === 'self' && a.selfRight == null ? 'Awaiting your mark'
      : a?.result === 'self' ? (a.selfRight ? 'Self-assessed · correct' : 'Self-assessed · revisit')
      : (!a && pr.mock?.simulation) ? 'Omitted' : outcomes[a?.result || 'skipped'];
    const answer = c.kind === 'rank' ? esc(rankText(c.set)) + '. ' + esc(c.back) : rich(c.back);
    const solution = c.kind === 'rank' ? tieNote(c.set) : c.kind === 'evidence' ? `<figure>${molImg(c.x.candidates[c.x.answer][1],c.x.candidates[c.x.answer][0],145)}<figcaption>${esc(c.x.candidates[c.x.answer][0])}</figcaption></figure>
      <a href="#/ch/${c.ch}">Review Topic ${c.ch}</a>` : c.kind === 'rxn' ? `<div class="row">${molImg(c.x.geometry === 'Z' ? 'CC/C=C\\CC' : c.x.geometry === 'E' ? 'CC/C=C/CC' : c.x.product, 'Expected product', 135)}${c.x.geometry ? geometryFeedback(c.x.geometry) : ''}</div>`
      : c.kind === 'synth' ? `<p>${esc(c.x.steps.map(st => st.r).join(' → '))}</p>`
      : c.kind === 'mech' ? `<p>${esc(c.m.steps[c.i].arrows.map(arrow => describeArrow(c.m.steps[c.i], arrow)).join(' · '))}</p>` : '';
    const record=keysForCourse().get(c.id);
    const previous=(pr.keyVersions || pr.report?.keyVersions)?.[c.id];
    const variant = counterpart(c, cards, pr.ids);
    const retry = id => `#/review/item/${id}/${encodeURIComponent(pr.attemptId)}`;
    const watch = c.kind === 'mech' ? `<a href="#/mech/${c.m.id}/watch">Watch the mechanism</a>` : '';
    const compare = variant ? `<a class="btn" data-variant="${variant.id}" href="${retry(variant.id)}">Another ranking · ${esc(c.set.cat)}</a>` : '';
    const link = `<div class="row"><a class="btn" data-retry-item="${c.id}" href="${retry(c.id)}">Retry this question</a>${compare}${watch}</div>`;
    return `<li><strong>${esc(result)}</strong> · ${rich(c.front)}
      ${a?.given ? `<p>Your first answer · ${esc(a.given)}</p>` : ''}
      ${a?.note ? `<p class="correction">${esc(a.note)}</p>` : ''}
      ${revisionNotice(record,previous)}
      <p class="muted">${answer}</p>${solution}${keyDetails(record)}${link}</li>`;
  };
  const unmarked = written.filter(c => first.get(c.id)?.result === 'self' && first.get(c.id).selfRight == null);
  const rubric = !unmarked.length ? '' : `<section id="markWritten" tabindex="-1"><h2>Check your written responses</h2>
    <p>Give yourself the points only if the essential claim and all requested reasons or conditions match the key. Equivalent wording is fine. A partial answer gets zero. Each mark is final.</p>
    <p>${unmarked.length} left to assess. Independent points stay fixed.</p>
    <p><b>${rich(unmarked[0].front)}</b></p>
    <p>Your answer · ${esc(first.get(unmarked[0].id).given)}</p>
    <p>Key · ${rich(unmarked[0].back)}</p>
    <div class="row" data-card="${unmarked[0].id}" data-attempt="${esc(pr.attemptId)}">
    <button data-mark="1">Matches the key</button><button data-mark="0">Missing or incorrect</button></div></section>`;
  const other = items.filter(c => !independent(first.get(c.id)));
  return `<h1>${pr.mock ? 'Mock exam' : pr.exam ? 'Exam' : 'Practice'} results</h1>
    <div class="card exam-results">
    ${pr.timedOut ? '<p class="no">Time ran out. Your submitted answers are saved.</p>' : ''}
    ${machine.length ? `<h2>${right} of ${machine.length} correct without help</h2>` : ''}
    ${written.length ? `<p>Written answers · ${self} of ${written.length} marked correct by you, scored separately.</p>` : ''}
    <p>${total('miss')} first misses · ${total('assisted')} helped · ${total('revealed')} revealed · ${pr.n - first.size} ${pr.mock?.simulation ? 'omitted' : 'not reached'} · ${pr.n} total</p>
    <p class="note">${Math.floor(pr.secs / 60)} min ${pr.secs % 60} s · ${pr.mock?.simulation ? 'Simulation · card schedule unchanged.' : 'Ratings schedule future reviews.'}</p>
    ${rubric}
    ${pr.mockHTML || `<table class="ins-tbl"><thead><tr><th>Type</th><th>Correct</th><th>Help or reveal</th><th>Unanswered</th></tr></thead>
    <tbody>${[...new Set(items.map(c => c.deck))].map(d => {
      const sub = items.filter(c => c.deck === d), answers = sub.map(c => first.get(c.id));
      return `<tr><td>${DECKS[d]}</td><td>${sub[0].kind ? answers.filter(independent).length : answers.filter(a => a?.selfRight).length + ' self'} / ${sub.length}</td>
        <td>${answers.filter(a => ['revealed','assisted'].includes(a?.result)).length}</td><td>${answers.filter(a => !a).length}</td></tr>`;
    }).join('')}</tbody></table>`}
    <p class="note">Retries are separate practice. Your original score stays the same.</p>
    ${other.length ? `<details><summary>Review missed, helped, written and skipped items (${other.length})</summary><ol>${other.map(key).join('')}</ol></details>` : ''}
    <details><summary>Full key · ${pr.n} items</summary><ol>${items.map(key).join('')}</ol></details>
    <div class="row"><a class="btn pri" href="${pr.mock ? '#/mock' : '#/practice/set'}">${pr.mock ? 'Mock exams' : 'Another set'}</a><a class="btn" href="#/insights">Insights</a><a class="btn" href="#/">Home</a></div></div>`;
}
// Written work is marked only after the clock stops. Keep the answer-key
// snapshot and history totals in sync without re-submitting an attempt.
app.addEventListener('click', e => {
  const button = e.target.closest('#markWritten [data-mark]');
  if (!button) return;
  const { card, attempt } = button.parentElement.dataset;
  const h = S.practiceHist?.find(x => x.attemptId === attempt);
  const a = h?.report?.answers[card];
  if (a?.result !== 'self' || a.selfRight != null) return;
  a.selfRight = button.dataset.mark === '1';
  h.self = Object.values(h.report.answers).filter(x => x.selfRight).length;
  if (h.mock) {
    const items = h.report.ids.map((id, i) => ({ id, sec: h.report.sections[i] })).filter(x => ['reag','concept'].includes(x.sec));
    h.mock.selfScore = courseMod.mockScore(items, new Map(Object.entries(h.report.answers)), answer => !answer.selfRight).score;
  }
  if (session?.practice?.attemptId === attempt) {
    const pr = session.practice;
    pr.answers[card].selfRight = a.selfRight;
    if (pr.mock) pr.mockHTML = courseMod.mockResultsHTML({ esc }, pr, new Map(Object.entries(pr.answers)), answer => !independent(answer));
  }
  save();
  show().then(() => ($('#markWritten') || app).focus());
});
// Same-day relearning: cards answered "Again" or still in their learning steps come back this session.
function requeue() {
  const now = Date.now(), soon = now + 20 * 6e4;
  const back = cards.filter(c => S.cards[c.id]?.step != null && S.cards[c.id].due <= soon && !session.queue.includes(c) && session.scopeOk(c));
  back.sort((a, b) => S.cards[a.id].due - S.cards[b.id].due);
  session.queue.push(...back);
}
pages.results = async ([id]) => {
  const h = S.practiceHist?.find(x => encodeURIComponent(x.attemptId) === id);
  if (!h?.report) return '<h1>Answer key unavailable</h1><a href="#/practice/set">See recent sets</a>';
  const { ids, answers, exam, sections } = h.report;
  if (!ids.every(id => cards.some(c => c.id === id))) return missing.size ? fileNotice([...missing])
    : '<h1>Some questions have changed</h1><p>The saved score is still in your history. This key can no longer be rebuilt exactly.</p>';
  const pr = { ...h, ids, answers, exam, saved: true };
  if (sections) {
    courseMod ||= await import('./course.js');
    pr.mock = { ...h.mock, items: ids.map((id, i) => ({ id, sec: sections[i] })) };
    pr.mockHTML = courseMod.mockResultsHTML({ esc }, pr, new Map(Object.entries(answers)), a => !independent(a));
  }
  return practiceResults(pr);
};
pages.review = ([kind, arg, origin]) => {
  const key = (kind || '') + ':' + (arg || '');
  if (kind === 'practice' && session?.key !== key) {
    clearReviewHistory();
    session = savedExam();
  }
  if (kind === 'practice' && session?.key !== key) return `<h1>Practice</h1><p>This set has ended. <a href="#/practice/set">Start a new one</a>.</p>`;
  if (kind === 'item' && !cards.some(c => c.id === arg)) {
    session = null; return '<h1>Question unavailable</h1><a href="#/practice/set">Back to practice</a>';
  }
  if (!session || session.key !== key) {
    clearReviewHistory();
    session = { key, queue: buildQueue(kind, arg), done: 0,
      scopeOk: c => kind === 'item' ? false : kind === 'ch' ? c.ch === Number(arg) : kind === 'deck' ? c.deck === arg : true };
  }
  const back = kind === 'item' && S.practiceHist?.some(h => h.report && encodeURIComponent(h.attemptId) === origin)
    ? `<a href="#/results/${esc(origin)}">Return to results</a>` : '<a href="#/practice/set">Recent sets</a>';
  const scope = kind === 'item' ? `one question · ${back}` : kind === 'ch' ? `topic ${arg}: ${esc(chapter(Number(arg))?.title || '')}` : kind === 'deck' ? DECKS[arg] : kind === 'insights' ? 'cards picked from Insights' : kind === 'practice' ? `${esc(session.practice?.label || 'practice')}${session.practice?.limit ? ' · <span id="ptimer"></span>' : ''}` : 'all topics';
  const pr = session.practice;
  if (pr && !pr.saved && expired(pr)) { pr.timedOut = true; session.queue = []; }
  const c = session.queue[0];
  if (c && pr?.mock?.simulation) return simulationHTML(c, scope, session.queue.length, { molImg, rich });
  if (c && pr?.pending) return pendingCard(c, scope, pr);
  if (!c && session.practice) return practiceResults();
  if (!c && kind === 'item') return `<h1>Question reviewed</h1><p>Original score unchanged. ${back}</p>`;
  if (!c) {
    const inScope = cards.filter(session.scopeOk);
    const nextDue = inScope.map(x=>S.cards[x.id]?.due).filter(d => d > Date.now()).sort((a, b) => a - b)[0];
    const parts = reviewParts(inScope,S.cards,isDue,ACTIVE);
    return `<h1>All done</h1>${hySays('Nothing left for now. I\'ll have a fresh set ready tomorrow.', 'happy', 64)}<div class="card"><p>Nothing left to review in ${scope} right now. ${session.done ? `You answered ${session.done} this session.` : ''}</p>
      ${kind === 'ch' || !kind ? reviewDetails(parts,DECKS) : ''}
      ${nextDue ? `<p class="muted">Next card is due ${new Date(nextDue).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}.</p>` : ''}
      <div class="row"><a class="btn pri" href="#/learn">Back to topics</a><a class="btn" href="#/name">Naming drill</a><a class="btn" href="#/stats">Stats</a>${!session.practice && canUndo() ? '<button id="undo">Undo last answer</button>' : ''}</div></div>`;
  }
  const isNew = !S.cards[c.id]?.reps;
  const p = preview(c.id);
  if (c.kind) return interactiveCard(c, scope, isNew, p);
  return `<p class="tag">Reviewing ${scope} · ${session.queue.length} left${isNew ? ' · <b>new card</b>' : ''} · ${DECKS[c.deck]}</p>
    <div class="card"><p class="q">${rich(c.front)}</p>
    <textarea id="try" aria-label="Your answer" placeholder="Write your answer before comparing it with the key.">${esc(pr?.draft.text || '')}</textarea>
    ${pr ? '<p class="note">Self-assessed question. Your written answer locks when you reveal the key.</p>' : ''}
    <div class="row" style="margin-top:.6rem"><button class="pri" id="reveal">${icon('answer')} Show answer <kbd class="inkbd">${prefs.P.keys.reveal === " " ? "Space" : prefs.P.keys.reveal.toUpperCase()}</kbd></button><button id="padtog">${S.padOpen ? 'Hide' : 'Show'} scratch pad</button>${!session.practice && canUndo() ? '<button id="undo">Undo</button>' : ''}</div>
    <div id="pad" style="margin-top:.5rem"${S.padOpen ? '' : ' hidden'}></div>
    <div id="ans" class="ans" hidden><p>${rich(c.back)}</p>
      ${c.ch ? `<p class="tag">From <a href="#/ch/${c.ch}">topic ${c.ch}: ${esc(chapter(c.ch)?.title || '')}</a></p>` : ''}
      <div class="grades">
        <button class="again" data-g="1">Again<small>${p[0]}</small></button>
        <button data-g="2">Hard<small>${p[1]}</small></button>
        <button class="pri" data-g="3">Good<small>${p[2]}</small></button>
        <button data-g="4">Easy<small>${p[3]}</small></button>
      </div>
      <div class="row" style="margin-top:.4rem">${flagButton('Card: ' + c.front)}</div>
    </div></div>
    <p class="note">${pr ? 'Use Show answer to compare with the key.' : prefs.keyHint()}</p><p class="note swipehint">On a touch screen, swipe the card left for Again or right for Good once the answer shows.</p>`;
};
// The working part of a problem card, shared by reviews, topic paths and mixed practice.
function arrowCount(step) {
  const sizes = [...new Set([step.arrows,...(step.alts || [])].map(a=>a.length))].sort((a,b)=>a-b);
  return sizes.join(' or ') + (sizes.at(-1) === 1 ? ' arrow' : ' arrows');
}
function cardBody(c) {
  if (c.kind === 'rxn') return predictHTML(c.x);
  if (c.kind === 'rank') return `<p class="crumbs">${esc(c.set.cat)}</p><p class="q">${esc(c.set.q)}</p>${rankScope(c.set)}
    <div class="rankwrap"><div><h3>Choices</h3><div class="rpool" id="rpool"></div></div>
    <div><h3>Your order <small class="muted">${direction(c.set)}</small></h3><ol class="rorder" id="rorder"></ol></div></div>
    <div class="row"><button class="pri" id="rcheck" disabled>Check</button><button id="rreset">Reset</button><button id="rshow" class="ghost">I don't know</button></div>
    <div id="rfb" aria-live="polite"></div>`;
  if (c.kind !== 'mech') return '<div id="cmp"></div>';
  const st = c.m.steps[c.i], n = c.m.steps.filter(s => s.arrows.length).length;
  return `<p class="crumbs">${esc(c.m.title)}${n > 1 ? ` · step ${c.i + 1} of ${n}` : ''}</p>
      <p class="mnote">${esc(st.note)} <span class="tag">${arrowCount(st)}</span></p>
      <div id="mech"></div>
      <div class="row" id="mctl"><button class="pri" id="mcheck">Check</button><button id="mhint">${icon('hint')} Hint</button><button id="mundo">Undo</button><button id="mclear">Clear</button><button id="mshow" class="ghost">${icon('answer')} Show answer</button></div>
      <div id="mfb" aria-live="polite"></div>${diagramKey("mech")}`;
}
const cardFlag = c => flagButton(c.kind === 'mech' ? `Mechanism ${c.m.id} step ${c.i + 1}` : c.kind === 'rxn' ? 'Predict ' + c.x.id : c.kind === 'rank' ? 'Ranking ' + c.set.id : `Comparison ${c.kind}:${c.x.id}`);
const gradeRow = (p, sugg) => `<div class="grades">${['Again', 'Hard', 'Good', 'Easy'].map((n, k) => `<button class="${k === 0 ? 'again' : ''}${k + 1 === sugg ? ' pri' : ''}" data-g="${k + 1}">${n}<small>${p[k]}</small></button>`).join('')}</div>`;
function interactiveCard(c, scope, isNew, p) {
  const head = `<p class="tag">Reviewing ${scope} · ${session.queue.length} left${isNew ? ' · <b>new card</b>' : ''} · ${DECKS[c.deck]}</p>`;
  const foot = session?.practice ? '<p class="note">After checking, rate difficulty for future reviews. First responses are locked.</p>' : `<p class="note">${prefs.keyHint().replace(/^Keys: \S+ shows the answer, /, 'Keys: once you have checked, ')}</p>`;
  if (c.kind === 'evidence') return `${head}<div class="card" id="ev-host">${Evidence.promptHTML(c.x,molImg)}
      <button class="pri" id="ev-check">Check structure and evidence</button>
      <div id="ans" hidden><p id="sugg"></p><div id="grow"></div></div>
      <div class="row"><a href="#/spec/evidence">All spectral comparisons</a>${flagButton('Spectral evidence '+c.x.id)}</div></div>${foot}`;
  if (c.kind === 'sid') return `${head}<div class="card"><p class="crumbs">${esc(c.front)}: what is this compound?</p><div id="sidhost"><p class="muted">Loading the spectra…</p></div>
      <div id="ans" class="ans" hidden><p id="sugg" class="muted"></p><div id="grow"></div><div class="row" style="margin-top:.4rem"><a href="#/spec/sid">All puzzles</a>${flagButton('Spectra puzzle ' + c.x.id)}</div></div></div>${foot}`;
  if (c.kind === 'rxn' || c.kind === 'synth') return `${head}<div class="card">${(c.kind === 'rxn' ? predictHTML : synthHTML)(c.x)}
      <div id="ans" class="ans" hidden><p id="sugg" class="muted"></p><div id="grow"></div><div class="row" style="margin-top:.4rem">${flagButton((c.kind === 'rxn' ? 'Predict ' : 'Synthesis ') + c.x.id)}</div></div></div>${foot}`;
  if (c.kind === 'mech') {
    return `${head}<div class="card mechcard">${cardBody(c)}
      <div id="ans" class="ans" hidden><p id="sugg" class="muted"></p><div id="grow"></div>
        <div class="row" style="margin-top:.4rem"><a href="#/mech/${c.m.id}">Open the whole mechanism</a>${cardFlag(c)}</div></div></div>${foot}`;
  }
  if (c.kind === 'pair' || c.kind === 'pick') return `${head}<div class="card">${cardBody(c)}
      <div id="ans" class="ans" hidden><p id="sugg" class="muted"></p><div id="grow"></div><div class="row" style="margin-top:.4rem"><a href="#/path/${c.ch}">Open this topic’s path</a>${cardFlag(c)}</div></div></div>${foot}`;
  const set = c.set;
  return `${head}<div class="card">${cardBody(c)}
    <div id="ans" class="ans" hidden><p id="sugg" class="muted"></p><div id="grow"></div>
      <div class="row" style="margin-top:.4rem">${flagButton('Ranking ' + set.id)}</div></div></div>${foot}`;
}
// Mounts the interactive part of a mechanism or ranking card; calls done(suggestedGrade, message) when the learner has answered.
function mountInteractive(c, done, work) {
  if (c.kind==='evidence') return Evidence.coach($('#ev-host'),c.x,done,work,shuffle);
  if (c.kind === 'sid') return (async () => { specMod ||= await import('./specpage.js'); const host = $('#sidhost'); if (host) specMod.mountPuzzle(specSite(), host, c.x, done, { log: false,work }); })();
  if (c.kind === 'rxn') return mountPredict(c.x, done, work);
  if (c.kind === 'synth') return mountSynth(c.x, done, work);
  if (c.kind === 'pair' || c.kind === 'pick') return Path.mountCompare($('#cmp'), c, PATHS.mols, done, work);
  if (c.kind === 'mech') {
    const st = c.m.steps[c.i], fb = $('#mfb'); let help = !!work?.draft.help;
    const noteHelp = (result, given, note) => {
      help = true;
      if (work) { work.draft.help = true; work.record(result, given, note); work.save(); }
    };
    const sim = createMech($('#mech'), st, {
      initial: work?.draft.arrows,
      onEdit(arrows) { fb.replaceChildren(); if (work) { work.draft.arrows = arrows; work.save(); } },
      onSolved: () => { $('#mctl').hidden = true; fb.innerHTML = `<p class="ok">✓ ${esc(st.after)}</p>`;
        work?.record(help ? 'assisted' : 'right', work.draft.arrows?.map(a => describeArrow(st, a)).join(', '));
        done(help ? 2 : 3, help ? 'You needed a hint or a second check, so Hard is suggested.' : 'Clean solve, so Good is suggested. Press Easy if it felt automatic.'); } });
    linkArrowEdits(fb,sim);
    $('#mcheck').onclick = () => { if (sim.resumeEdit()) return; const r = sim.check(); if (!r.wrong && !r.missing) return; if (r.items.length) {
        const why = explainCheck(r, c.m, c.i, NOTES.mech[c.m.id]);
        noteHelp('miss', r.items.map(x => describeArrow(st, x.arrow)).join(', '), why.bad[0] || why.next);
      }
      fb.innerHTML = arrowFeedback(r, c.m, c.i); };
    $('#mhint').onclick = () => { const h = sim.hint(); noteHelp('assisted'); fb.innerHTML = h ? `<p class="muted">💡 Start at ${esc(h)}. Look for the ring.</p>` : '<p class="muted">Every arrow is there. Press Check.</p>'; };
    $('#mundo').onclick = () => { sim.undo(); fb.innerHTML = ''; };
    $('#mclear').onclick = () => { sim.clear(); fb.innerHTML = ''; };
    $('#mshow').onclick = () => { work?.record('revealed'); sim.reveal(); $('#mctl').hidden = true; fb.innerHTML = `<p class="muted">Here's how the electrons move. ${esc(st.after)}</p>`; done(1, 'You looked at the answer, so Again is suggested: it comes back soon.'); };
    return;
  }
  const set = c.set, indexes = work?.draft.shown || shuffle(set.items.map((_, k) => k));
  const shown = indexes.map(k => ({ ...set.items[k], k }));
  let order = work?.draft.order || [];
  const draw = (checked) => {
    if (work && !checked) { work.draft.shown = indexes; work.draft.order = order; work.save(); }
    $('#rpool').innerHTML = shown.map(it => order.includes(it.k) ? '' : `<button data-rk="${it.k}"${checked ? ' disabled' : ''}>${esc(it[0])}</button>`).join('') || '<p class="muted">All placed.</p>';
    $('#rorder').innerHTML = order.map((k, pos) => `<li><button data-rb="${k}" class="${checked ? (placed(set,k,pos) ? 'right' : 'wrong') : ''}">${esc(set.items[k][0])}${checked ? markPosition(set,k,pos) : ''}${checked && set.items[k][1] ? `<small>${esc(set.items[k][1])}</small>` : ''}</button></li>`).join('') + Array(set.items.length - order.length).fill('<li class="slot"></li>').join('');
    $('#rcheck').disabled = checked || order.length < set.items.length;
    if (checked) return;
    app.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { order.push(Number(b.dataset.rk)); draw(); });
    app.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => { order = order.filter(k => k !== Number(b.dataset.rb)); draw(); });
  };
  const finish = (ok, gave) => {
    work?.record(gave ? 'revealed' : ok ? 'right' : 'miss', rankText(set,order), gave ? '' : rankingNote(set, order));
    draw(true); $('#rreset').hidden = $('#rshow').hidden = $('#rcheck').hidden = true;
    $('#rfb').innerHTML = rankFeedback(set, { order }, { buttons: false, gaveUp: gave });
    done(ok ? 3 : 1, ok ? 'All in order, so Good is suggested.' : 'Not in order, so Again is suggested: it comes back soon.');
  };
  $('#rreset').onclick = () => { order = []; draw(); };
  $('#rcheck').onclick = () => finish(rankCorrect(set,order));
  $('#rshow').onclick = () => finish(false, true);
  draw();
}
let pTimer = null;
pages.review.after = () => {
  clearInterval(pTimer);
  const owner = session, pr = owner?.practice, c = owner?.queue[0], turn = showTurn;
  const current = () => session === owner && turn === showTurn && owner?.queue[0] === c;
  const active = () => {
    if (!current()) return false;
    if (!pr || !expired(pr)) return true;
    clearInterval(pTimer); pr.timedOut = true; owner.queue = []; show();
    return false;
  };
  if (pr?.limit && c) {
    const tick = () => {
      if (!active()) return;
      const seconds = Math.max(0, Math.ceil((pr.deadline - Date.now()) / 1000)), el = $('#ptimer');
      if (el) el.textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' left';
    };
    pTimer = setInterval(tick, 500); tick();
  }
  if (c && pr?.mock?.simulation) {
    return mountSimulation(c, { draft: pr.draft, notes: NOTES, shuffle,
      save: () => { if (current()) checkpoint(pr); },
      submit: response => {
        if (!active()) return;
        if (response) {
          if (!commitAnswer(pr, c.id, response.result, response.given)) { active(); return; }
          if (response.note) pr.answers[c.id].note = response.note;
        }
        owner.queue.shift(); owner.done++; pr.index = owner.done;
        pr.draft = {}; checkpoint(pr);
        show().then(() => { if (session === owner) { app.focus({ preventScroll: true }); scrollTo(0, 0); } });
      }
    });
  }
  const doUndo = () => {
    if (pr || !current() || !logStack.length) return;
    const id = undo(); if (!id) return;
    const le = logStack.pop(); if (le) Log.drop(le);
    const old = cards.find(x => x.id === id);
    if (old) { owner.queue = owner.queue.filter(x => x !== old); owner.queue.unshift(old); owner.done = Math.max(0, owner.done - 1); }
    updateDue(); show();
  };
  if ($('#undo')) $('#undo').onclick = doUndo;
  if (!c) { if (owner && !pr) keyHandler = e => { if (prefs.is(e, 'undo')) doUndo(); }; return; }
  shownAt = lastActive = Date.now(); interrupted = document.hidden;
  let firstResult=pr?.answers[c.id]?.result;
  const work = {
    draft: pr?.draft || {},
    save() { if (pr && current() && !pr.pending) checkpoint(pr); },
    record(result, given, note) {
      if (c.kind) firstResult ??= result;
      if (pr && active() && commitAnswer(pr, c.id, result, given)) {
        if (note) pr.answers[c.id].note = note;
        checkpoint(pr);
      }
    }
  };
  const rate = g => {
    if (!active() || $('#ans').hidden || (pr && !pr.pending)) return;
    const a = pr?.answers[c.id];
    if (a?.result === 'self' && a.selfRight == null) {
      $('#selfCheck')?.focus(); return;
    }
    logReview(c, g, a?.result || firstResult); grade(c.id, g);
    owner.queue.shift(); owner.done++;
    if (pr) {
      pr.index = owner.done; pr.draft = {}; pr.pending = null;
      checkpoint(pr);
    }
    requeue(); updateDue(); show();
  };
  const ready = (sugg, why, detail) => {
    if (!active()) return;
    if (c.kind) firstResult ??= detail?.result || (sugg===3 ? "right" : "miss");
    if (pr) {
      // Only the exercise can commit an independent result. Rating buttons never do.
      work.record(firstResult || detail?.result || 'miss', detail?.given);
      if (!current() || !pr.answers[c.id]) return;
      pr.pending = { sugg, why };
      checkpoint(pr);
    }
    const a = pr?.answers[c.id];
    $('#ans').hidden = false;
    if ($('#grow')) $('#grow').innerHTML = gradeRow(preview(c.id), sugg);
    const instructions = firstResult || a ? outcomes[firstResult || a.result] + '. Rate difficulty for future reviews only.' : '';
    if ($('#sugg')) $('#sugg').textContent = [instructions, why].filter(Boolean).join(' ');
    else if (instructions) $('#ans .grades').insertAdjacentHTML('beforebegin', '<p class="note">' + esc(instructions) + '</p>');
    app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => rate(Number(b.dataset.g)));
    if (a?.result === 'self' && a.selfRight == null) {
      const row = $('#ans .grades'); row.hidden = true;
      row.insertAdjacentHTML('beforebegin', `<fieldset id="selfCheck" tabindex="-1"><legend>Compare your answer with the key</legend>
        <p>Does your answer include the main result and any requested reasoning?</p>
        <div class="row"><button data-self="1">Yes, it matches</button><button data-self="0">Missing or different</button></div></fieldset>`);
      app.querySelectorAll('[data-self]').forEach(b => b.onclick = () => {
        if (!active()) return;
        a.selfRight = b.dataset.self === '1'; checkpoint(pr);
        $('#selfCheck').replaceWith(document.createTextNode(a.selfRight ? 'Marked correct by you.' : 'Marked for more practice.'));
        row.hidden = false; row.querySelector('button').focus();
      });
      $('#selfCheck').focus(); return;
    }
    if (c.kind) app.querySelector(`[data-g="${sugg}"]`)?.focus({ preventScroll: true });
  };
  const reveal = () => {
    if (!active() || !$('#ans').hidden) return;
    const text = $('#try').value.trim();
    work.record(text ? 'self' : 'revealed', text);
    $('#try').readOnly = true; $('#reveal').hidden = true;
    ready(3, '');
  };
  if (pr?.pending) ready(pr.pending.sugg, pr.pending.why);
  else if (c.kind) mountInteractive(c, ready, work);
  else {
    $('#try').oninput = e => { work.draft.text = e.target.value; work.save(); };
    $('#reveal').onclick = reveal;
    if (S.padOpen) createPad($('#pad'));
    $('#padtog').onclick = e => { S.padOpen = !S.padOpen; save(); $('#pad').hidden = !S.padOpen; e.target.textContent = (S.padOpen ? 'Hide' : 'Show') + ' scratch pad'; if (S.padOpen && !$('#pad').firstChild) createPad($('#pad')); };
    prefs.swipe(app.querySelector('main .card, #app > .card'), () => !$('#ans').hidden, rate);
  }
  keyHandler = e => {
    if (e.target.closest?.('.sketcher') || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || !current()) return;
    if (e.target.closest?.('button,summary,a') && (e.key === 'Enter' || e.key === ' ')) return;
    if (prefs.is(e, 'undo') && canUndo()) return doUndo();
    if ($('#ans').hidden) { if (!c.kind && prefs.is(e, 'reveal')) { e.preventDefault(); reveal(); } }
    else { const g = prefs.gradeOf(e); if (g) { e.preventDefault(); rate(g); } }
  };
};

// Keep the renderer and its handlers together across asynchronous navigations.
let numberLesson;
pages.chains=async args=>{
  const mod=await import('./numbering.js');
  const lesson=await mod.render(args);
  numberLesson=lesson;
  return lesson.html;
};
pages.chains.after=()=>numberLesson.mount(app);
// ---- naming drill ----
// Check the name against the local collection first. Optional OPSIN checks use the same InChIKey,
// so any correct name (systematic or accepted common name) counts.
let drill = null;
function pickName(ch) {
  const pool = names.filter(n => !ch || n.ch === ch);
  const score = n => { const r = S.names?.[n.name]; return r ? r.right / (r.tries + 1) : -1; };
  // Least-practiced and most-missed names first, with some randomness.
  return pool.map(n => [score(n) + Math.random() * 0.6, n]).sort((a, b) => a[0] - b[0])[0][1];
}
pages.name = ([kind, ch]) => {
  ch = kind === 'ch' ? Number(ch) : 0;
  if (kind==='ch' && !names.some(n=>n.ch===ch)) return notFound();
  if (!drill || drill.ch !== ch || drill.done) drill = { ch, n: pickName(ch), done: false, tries: 0, score: drill?.ch === ch ? drill.score : [0, 0] };
  const n = drill.n;
  return `<h1>Naming drill</h1><p><a href="#/chains">Which end is carbon 1?</a> Work through six branched alkanes.</p>
    <p class="muted">Name the structure. Any correct name counts: an IUPAC name such as <i>propan-2-ol</i> or an accepted common name such as <i>isopropyl alcohol</i>. Include E/Z, cis/trans or R/S when the structure shows it. ${drill.score[1] ? `Score this session: ${drill.score[0]} / ${drill.score[1]}.` : ''}</p>
    <div class="card"><p class="tag">Skill: ${esc(n.skill)} · <a href="#/ch/${n.ch}">topic ${n.ch}</a>${ch ? '' : ' · <a href="#/name/ch/' + n.ch + '">only this topic</a>'}</p>
    ${molImg(n.smiles, 'the molecule to name', 240)}
    <form id="nf" class="row" style="margin-top:.6rem"><input type="text" id="nin" aria-label="Your predicted name" placeholder="Type the name" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button class="pri">Check</button><button type="button" id="ngive">${icon('answer')} Show answer</button></form>
    <div id="nfb" aria-live="polite" style="margin-top:.6rem"></div></div>
    <p class="note">All 48 target names and common alternatives are checked locally. For other spellings you can choose an online check with OPSIN.</p>`;
};
pages.name.after = () => {
  const n = drill.n, inp = $('#nin'), fb = $('#nfb');
  inp.focus();
  const finish = ok => {
    inp.readOnly=true;
    $('#nf').querySelectorAll('button').forEach(b=>b.disabled=true);
    Log.add({ id: 'name:' + n.name, kind: 'name', score: ok, extra:{result:ok?'right':drill.tries?'miss':'revealed'} });
    S.names ||= {}; const r = S.names[n.name] ||= { right: 0, tries: 0 };
    r.tries++; if (ok) r.right++;
    drill.score[1]++; if (ok) drill.score[0]++;
    drill.done = true; save();
    fb.innerHTML += `<p>Target name: <b>${esc(n.name)}</b> · <a href="#/mol/${encodeURIComponent(n.name)}">see it in 3D</a> · <a href="#/draw/name/${encodeURIComponent(n.name)}">Draw this structure</a></p><button class="pri" id="nnext">Next structure</button> ${flagButton('Name ' + n.name)}`;
    $('#nnext').onclick = () => show(); $('#nnext').focus();
  };
  $('#ngive').onclick = () => { if (!drill.done) { fb.innerHTML = '<p class="no">Answer shown.</p>'; finish(false); } };
  $('#nf').onsubmit = async e => {
    e.preventDefault(); if (drill.done) return;
    const v = inp.value.trim(); if (!v) return;
    return checkName(v,inp,fb,opsinKey,key=>{
      drill.tries++;
      if (key === null) { fb.innerHTML = `<p class="no">OPSIN can't read “${esc(v)}” as a name. Check locants, hyphens and spelling.</p>`; if (drill.tries >= 3) finish(false); return; }
      if (key === n.key) { fb.innerHTML = `<p class="ok">✓ Correct${drill.tries > 1 ? ` on try ${drill.tries}` : ''}.</p>`; finish(drill.tries === 1); return; }
      if (key.slice(0, 14) === n.key.slice(0, 14)) { fb.innerHTML = '<p class="no">Right skeleton and groups, but the stereochemistry (E/Z, cis/trans or R/S) is missing or wrong.</p>'; if (drill.tries >= 3) finish(false); return; }
      fb.innerHTML = `<p class="no">That name describes a different structure. <a href="#/mol/${encodeURIComponent(v)}" target="_blank">See what you named</a></p>`;
      if (drill.tries >= 3) finish(false);
    });
  };
};

// ---- molecules ----
const EXAMPLES = ['tert-butanol', 'cyclohex-2-en-1-one', 'anisole', 'propylene oxide', '(R)-2-butanol', 'cis-1,2-dimethylcyclohexane',
  'trans-2-butene', 'aspirin', 'caffeine', 'glucose', 'naphthalene', '2-methylbutan-2-ol'];
pages.mol = ([q]) => {
  q = q ? decodeURIComponent(q) : '';
  return `<h1>Molecule lookup</h1>
    <p>Type a name, systematic or common, and turn the structure around in 3D. Or <a href="#/build">build a molecule</a> from a parent chain and groups.</p>
    <form id="molf" class="row"><input type="text" id="molq" aria-label="Molecule name" value="${q.startsWith('smiles:') ? '' : esc(q)}" placeholder="e.g. 2-methylbutan-2-ol, ibuprofen, (S)-alanine" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:14rem"><button class="pri">Find</button></form>
    <details id="drawlk"><summary>Or draw a structure to look it up</summary><div id="sk"></div><button class="pri" id="sklook" style="margin-top:.4rem">Look up this drawing</button></details>
    <div class="chips">${EXAMPLES.map(e => `<a href="#/mol/${encodeURIComponent(e)}">${esc(e)}</a>`).join('')}</div>
    <div id="molout">${q?'<p role="status">Checking the course collection…</p>':'<p class="note">The download includes 268 models. Other names and drawings require a separate online lookup.</p>'}</div>`;
};
// "What can I do with this?": what the structure itself says (formula, groups, stated stereocenters), and where on
// this site each group is taught and drilled. Worked out from the SMILES in this browser (js/groups.js).
function whatCanIDo(r) {
  if (!r.smiles) return '';
  let mol; try { mol = parseSmiles(r.smiles); } catch { return ''; }
  const f = formulaOf(mol), groups = findGroups(mol), sc = statedStereocenters(mol);
  const topics = [...new Set(groups.map(g => GROUP_INFO[g][0]))].sort((a, b) => a - b);
  const drills = [...new Map(groups.flatMap(g => GROUP_INFO[g][1]).map(x => [x[0], x])).values()].slice(0, 8);
  return `<section class="card whatcan" aria-labelledby="wcih"><h2 id="wcih">What can I do with this?</h2>
    <p><b>Formula:</b> ${esc(formulaText(f))} <span class="muted ins-small">(${esc(spokenFormula(f))})</span></p>
    <p><b>Functional groups:</b> ${groups.length ? groups.map(g => `<a href="#/ch/${GROUP_INFO[g][0]}">${esc(g.toLowerCase())}</a>`).join(', ') : 'none beyond C–C and C–H bonds (an alkane)'}</p>
    ${sc ? `<p><b>Stereocenters:</b> the structure specifies ${sc}. <a href="#/ch/5">Topic 5: assigning R and S</a></p>` : ''}
    ${topics.length ? `<p><b>Topics:</b> ${topics.map(n => `<a href="#/ch/${n}">${n}. ${esc(chapter(n)?.title || '')}</a>`).join(' · ')}</p>` : ''}
    ${drills.length ? `<div class="chips">${drills.map(([h, l]) => `<a href="${h}">${esc(l)}</a>`).join('')}</div>` : ''}
    <div class="row"><a class="btn" href="#/name">Naming drill</a><a class="btn" href="#/draw">Drawing drill</a><a class="btn" href="#/build">Build a molecule</a></div>
    <p class="note">Groups are found from the structure by this site's own rules, so an unusual structure can be labeled loosely. Signal counts and R/S checks aren't here yet.</p></section>`;
}
let viewer = null;
pages.mol.after = async ([q]) => {
  $('#molf').onsubmit = e => { e.preventDefault(); const v = $('#molq').value.trim(); if (v) location.hash = '#/mol/' + encodeURIComponent(v); };
  let sk = null;
  $('#drawlk').ontoggle = e => { if (e.target.open && !sk) sk = createSketcher($('#sk')); };
  $('#sklook').onclick = () => {
    const info = sk?.inspect();
    if (info?.smiles) location.hash = '#/mol/' + encodeURIComponent('smiles:' + info.smiles);
    else if (info) toast(info.message);
  };
  if (!q) { $('#molq').focus(); return; }
  q = decodeURIComponent(q);
  const out = $('#molout');
  const display=async r=>{
    if (!out.isConnected) return;
    const mod=await import('./molecule-view.js');
    if (!out.isConnected) return;
    const handle=await mod.mount(out,r,whatCanIDo(r),{no3d:S.display?.no3d});
    if (out.isConnected) viewer=handle;
    else handle?.clear();
  };
  const local=await localModel(q).catch(()=>null) || savedLookup(q);
  if (local) return display(local);
  if (q.toLowerCase()==='polystyrene') {
    out.innerHTML='<p>Polystyrene is a polymer with variable chain length. One structure would not represent every chain. <a href="#/ch/27">Review repeating units in Topic 27</a>.</p>';
    return;
  }
  out.innerHTML=`<div class="card"><h2>Online lookup</h2>
    <p>This ${q.startsWith('smiles:')?'drawing':'name'} is unavailable locally. If you continue, the name or structure goes to PubChem. OPSIN and the NCI resolver may also be used. A connection is required.</p>
    <button class="pri" id="lookup-online">Look up online</button><p role="status" id="lookup-state"></p></div>`;
  const send=out.querySelector('#lookup-online'),state=out.querySelector('#lookup-state');
  send.onclick=async()=>{
    send.disabled=true;state.textContent='Searching online…';
    try {
      const r=await lookup(q);
      if (r) await display(r);
      else state.textContent='No structure found. Check spelling and locants or try a different name.';
    } catch {state.textContent='The service did not respond. Try again when connected.';}
    finally {send.disabled=false;}
  };
};

// ---- stats ----
pages.stats = () => {
  const s = stats(), max = Math.max(1, ...Object.values(s.per)), fmax = Math.max(1, ...s.forecast);
  const bars = (vals, top, labels, title) => `<div class="bars" role="img" aria-label="${title} from ${labels[0]} through ${labels.at(-1)}. Daily numbers follow.">${vals.map((v, i) => `<div title="${labels[i]}: ${v}"><i style="height:${(100 * v / top).toFixed(0)}%"></i></div>`).join('')}</div>
    <details class="daily-counts"><summary>${title} by date · ${vals.reduce((a,b)=>a+b,0)} total</summary>
    <table><caption>${title} · local calendar dates</caption><thead><tr><th scope="col">Date</th><th scope="col">Count</th></tr></thead>
    <tbody>${vals.map((v,i)=>`<tr><th scope="row">${labels[i]}</th><td>${v}</td></tr>`).join('')}</tbody></table></details>`;
  const topics = guide.chapters.map(c => {
    const deck = cards.filter(x => x.ch === c.number), k = deck.filter(x => isLearned(S.cards[x.id])).length;
    return `<tr><td><a href="#/ch/${c.number}">${c.number}. ${esc(c.title)}</a></td><td style="width:40%"><div class="bar"><i style="width:${deck.length ? (100 * k / deck.length).toFixed(0) : 0}%"></i></div></td><td class="tag">${k}/${deck.length}</td></tr>`;
  }).join('');
  const nm = Object.values(S.names || {}), nmRight = nm.reduce((a, r) => a + r.right, 0), nmTries = nm.reduce((a, r) => a + r.tries, 0);
  return `<h1>Progress</h1>
    <div class="row"><a class="btn" href="#/insights">Insights</a><a class="btn" href="#/notebook">Synthesis notebook</a><a class="btn" href="#/about">${icon('settings')} Settings and about</a></div>
    ${skillProgress(S.workshop,today())}
    ${Log.practiceSummary(Log.all(),S.practiceHist)}
    ${Mix.progressHTML(mixCtx())}
    <details class="cardstats"><summary>Review card numbers</summary>
    <div class="grid stats">
      <div class="card"><b>${s.total}</b><small>cards started</small></div>
      <div class="card"><b>${s.mature}</b><small>mature (interval 3 weeks or more)</small></div>
      <div class="card"><b>${s.retention == null ? '–' : Math.round(100 * s.retention) + '%'}</b><small>${s.recalled} of ${s.reviews30} repeat reviews rated Hard or higher, ${s.days[0]} through ${s.days.at(-1)} (target ${Math.round(100 * S.retention)}%)</small></div>
      <div class="card"><b>${s.streak}</b><small>day card review streak</small></div>
      <div class="card"><b>${nmTries ? Math.round(100 * nmRight / nmTries) + '%' : '–'}</b><small>naming drill · ${nmRight} of ${nmTries} first attempts correct, all saved practice</small></div>
    </div>
    <h2>Card ratings over 30 days</h2>${bars(s.days.map(d => s.per[d]), max, s.days,'Ratings')}
    <h2>Cards due over 14 days</h2>${bars(s.forecast, fmax, s.dueDays,'Cards due')}
    <p class="note">The first bar includes overdue cards.</p>
    <h2>Cards learned by topic</h2><table><caption>Learned cards out of all cards · ${s.days.at(-1)}</caption>${topics}</table></details>`;
};

// ---- reference pages from the guide's own Markdown ----
const mdPage = file => async () => linkMols(render(await requestFile('guide/' + file, true)));
pages.ref = async () => (await mdPage('quick-reference.md')()) + `<p><a href="#/reagents">Full reagent table →</a></p>`;
pages.glossary = mdPage('glossary.md');

// ---- about and settings ----
function exportProgress() {
  Log.flush();
  const data = currentProfile();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = `isomentor-progress-${today()}.json`; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const storageNotice = document.createElement('aside');
storageNotice.className = 'card recovery'; storageNotice.id = 'storageNotice';
storageNotice.setAttribute('aria-label', 'Save status');
storageNotice.innerHTML = `<div role="alert"></div><div class="row"><button id="saveRetry">Retry saving</button>
  <button id="backupNow">Export progress</button></div><small>Active exam drafts are separate.</small>`;
storageNotice.hidden = true;
app.before(storageNotice);
$('#backupNow').onclick = exportProgress;
$('#saveRetry').onclick = () => {
  if (!retryPending()) { toast('Still unable to save. Export before closing this tab.'); return; }
  if ($('#nbsaved')) $('#nbsaved').textContent = 'Saved.';
  toast('Saved in this browser.');
};
onPending(names => {
  storageNotice.hidden = !names.length;
  $('div', storageNotice).textContent = names.length
    ? `Temporary session. Unsaved ${names.join(', ')}. Keep this tab open and export a copy before leaving.` : '';
});
pages.about = () => `<h1>About Isomentor</h1>
  <p>The name: <b>isomer</b> + <b>mentor</b>. Isomers have the same atoms put together differently, and most of organic chemistry is learning which arrangement you get and why. The aim is a free site that gets you from “I recognize this” to “I can draw it without notes.” (The site used to be called Hydride &amp; Seek.) Izzy, the mascot, is a carbon atom: four bonds, and a different isomer for every way you can arrange what’s on them.</p>
  <h2>Theme</h2>
  <div class="themes">${THEMES.map(([k, name, ic, sw]) => `<button data-theme-pick="${k}" class="${curTheme() === k ? 'pri' : ''}">${ic} ${name}<span class="sw">${sw.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`).join('')}</div>
  <p class="note">The ◐ button at the top switches themes too.</p>
  <h2>Customize</h2>${prefs.panel()}
  <h2>Chemistry display</h2>${notationSample}
  <div class="card settings">${DISPLAY.map(([k, label, opts]) => `<label>${label} <select data-disp="${k}">${opts.map(([v, l]) => `<option value="${v}"${String((S.display || {})[k] ?? (k === 'no3d' ? '' : opts[0][0])) === v ? ' selected' : ''}>${l}</option>`).join('')}</select></label>`).join('')}
    <p class="note">These apply to arrow-pushing pictures and the Molecules page, everywhere on this device. Hydrogens on carbon follow the usual skeletal style and can't be switched on yet.</p></div>
  <h2>Settings</h2>
  <div class="card settings">
    <label><input type="checkbox" id="cot"${S.cardsOnToday ? ' checked' : ''}> Show flashcard reviews on Today</label>
    <p class="note">Off by default: Today gives you mixed problems instead. Your cards and their schedule are kept either way, under Practice.</p>
    <label>New cards per day <input type="number" id="npd" min="0" max="100" value="${S.newPerDay}"></label>
    <label>New card order <select id="nord"><option value="topic"${S.newOrder !== 'random' ? ' selected' : ''}>Topic by topic</option><option value="random"${S.newOrder === 'random' ? ' selected' : ''}>Mixed</option></select></label>
    <label>Target recall <input type="range" id="ret" min="0.8" max="0.97" step="0.01" value="${S.retention}"> <span id="retv">${Math.round(S.retention * 100)}%</span></label>
    <p class="note">Higher recall means more frequent reviews. 90% is a good balance.</p>
    <label>Longest interval (days) <input type="number" id="maxivl" min="7" max="3650" value="${S.maxIvl}"></label>
  </div>
  <h2>Your own cards</h2>
  <p>Add cards from your own notes; they join your reviews and stay on this device. You can also paste many at once: one card per line, front and back separated by a tab (or <code> | </code>), optionally followed by a topic number.</p>
  <form id="ownf" class="card"><input type="text" id="ownq" placeholder="Front: question" required><textarea id="owna" placeholder="Back: answer" required style="margin-top:.4rem"></textarea>
    <div class="row" style="margin-top:.4rem"><label>Topic <select id="ownch"><option value="0">none</option>${guide.chapters.map(c => `<option value="${c.number}">${c.number}. ${esc(c.title)}</option>`).join('')}</select></label><button class="pri">Add card</button></div></form>
  <details><summary>Paste many cards</summary><textarea id="bulk" placeholder="What does PCC do? | 1° alcohol → aldehyde | 12" style="min-height:8rem"></textarea><button id="bulkgo" style="margin-top:.4rem">Add these cards</button> <span id="bulkmsg" aria-live="polite" class="muted"></span></details>
  ${S.own.length ? `<p class="muted">${S.own.length} card${S.own.length > 1 ? 's' : ''} of your own. <a href="#/review/deck/own">Review them</a> · <button class="link" id="ownclear">Delete my cards</button></p>` : ''}
  <h2 id="checks">Accuracy and how content is checked</h2>
  <p>The content was written for this site from standard organic chemistry, but <b>no chemist has reviewed it yet</b>. What a machine checks when the content is built, and again on every upload before the site changes:</p>
  <ul>${Object.entries({ 'Arrow pushing': CHECKS.Mechanism, 'Predict the product': CHECKS.Predict, Syntheses: CHECKS.Synthesis, Rankings: CHECKS.Ranking, 'Naming and drawing': CHECKS.Name, 'Aromatic or not?': CHECKS.Aromatic, 'Energy diagrams': CHECKS.Energy, 'Reagent roles': CHECKS.Reagent, Sugars: CHECKS.Sugars, 'Amino acids and peptides': CHECKS.Amino, Spectra: CHECKS.Spectra, 'Topic questions and cards': CHECKS.Card }).map(([k, v]) => `<li><b>${k}.</b> ${esc(v.replace(/^Machine-checked: /, ''))}</li>`).join('')}</ul>
  <p>Known limits: stereochemistry is not checked in most product problems (each one says so); pKa and bond energies are rounded textbook values; only the major product is accepted unless a problem lists alternatives.</p>
  <h2 id="a11y">Accessibility</h2>
  <p>The aim is that every drill works from a keyboard and with a screen reader, in every theme. What is in place, and checked on every upload where a machine can check it:</p>
  <ul><li><b>Keyboard.</b> Open Atoms and bonds to edit a structure by keyboard. Choose an atom, add a branch or connect two numbers to close a ring. In arrow pushing, Tab to a lone pair or bond and press Enter, then Tab to where the electrons go and press Enter (Escape cancels); each spot is announced by name, and each arrow drawn is read out in words.</li>
    <li><b>Text alternatives.</b> Every structure picture has a text alternative: its name, its formula in words and its SMILES. Every mechanism has a written transcript in Watch mode.</li>
    <li><b>Contrast.</b> Text, links, buttons and focus outlines are tested against WCAG AA contrast in all seven themes. High contrast is one of the themes.</li>
    <li><b>Motion and color.</b> Animations follow your device’s reduced-motion setting (or the choice under Customize). A color-blind-safe palette for arrows and answers, with dashed wrong arrows, is under Chemistry display.</li>
    <li><b>Feedback.</b> Right-or-wrong messages are announced to screen readers.</li></ul>
  <p>Known gaps: free rotation and repositioning a drawn atom use a pointer. The model also has keyboard controls for turning, axis views and zoom. The atom list offers a keyboard route for changing connectivity and formal charges. If something gets in your way, flag it or <a href="#/feedback">send feedback</a> and it will be fixed first.</p>
  <p><a href="#/corrections">Answer key corrections and unscored retries</a></p>
  ${reportPanel(S.flags)}
  ${offlineControls}
  <details id="offline-tools"><summary>Which tools work offline?</summary>
    <ul><li><b>Lessons and exams</b> · the saved site includes the guide, mock exams, answer keys and spectra.</li>
    <li><b>Drawing and synthesis</b> · 550 diagrams are prepared in advance. RDKit draws other structures and checks products locally.</li>
    <li><b>Naming</b> · all 48 drill targets and selected common names work offline. An unlisted name needs your approval for an online OPSIN check. A service failure costs no attempt.</li>
    <li><b>3D models</b> · the collection contains 268 model records. WebGL is needed to rotate them. A 2D drawing remains available without it.</li>
    <li><b>Online only</b> · additional molecule searches use PubChem, OPSIN or the NCI resolver after you choose an online lookup. External references and sending reports also need a connection.</li></ul></details>
  <h2>Your data</h2>
  <p>Progress is stored in this browser. To switch devices, export your progress here and import it on the other device.</p>
  <p>If you send a message from the <a href="#/feedback">Feedback</a> page, it goes to Google Firebase, where only the site’s owner can read it. It contains your message, the page you came from, the site’s version and your email address if you add one. Nothing is sent to Firebase unless you press Send.</p>
  ${consentPanel()}
  <div class="row"><button id="export">Export progress</button><button id="pickBackup">Import progress</button><input type="file" id="import" accept="application/json" hidden>
    <button id="undoImport" hidden>Undo last import</button></div>
  ${erasePanel}
  <p id="datamsg" aria-live="polite" class="note"></p>
  <section id="previewImport" class="card" aria-label="Compare progress" tabindex="-1" hidden></section>
  <h2>How scheduling works</h2>
  <p>Reviews use FSRS, the scheduler modern Anki uses: each card has a stability (how long until you'd likely forget it) and a difficulty, updated from your answers. New cards step through 1 and 10 minutes before their first day-long interval.</p>
  <h2>Credits</h2>
  <ul><li>3D viewer: <a href="https://3dmol.csb.pitt.edu/" target="_blank" rel="noopener">3Dmol.js</a> (BSD-3-Clause). Rego and Koes, <i>Bioinformatics</i> 2015.</li>
  <li>Structures, pictures and properties: <a href="https://pubchem.ncbi.nlm.nih.gov/" target="_blank" rel="noopener">PubChem</a>, U.S. National Library of Medicine.</li>
  <li>Optional online name parsing and source checks for the naming drill · <a href="https://www.ebi.ac.uk/opsin/" target="_blank" rel="noopener">OPSIN</a> (MIT), Lowe et al., <i>J. Chem. Inf. Model.</i> 2011.</li>
  <li>3D models for structures PubChem doesn't have: <a href="https://cactus.nci.nih.gov/chemical/structure" target="_blank" rel="noopener">NCI/CADD Chemical Identifier Resolver</a>.</li>
  <li>Scheduling: <a href="https://github.com/open-spaced-repetition" target="_blank" rel="noopener">FSRS</a> formulas and default weights (MIT).</li></ul>`;
pages.about.after = ([part]) => {
  bindConsent(app);
  if (part === 'checks') document.getElementById('checks')?.scrollIntoView();
  prefs.bindPanel(show, TKEY);
  app.querySelectorAll('[data-disp]').forEach(sel => sel.onchange = () => { S.display = { ...(S.display || {}), [sel.dataset.disp]: sel.value || undefined }; save(); applyDisplay(); });
  app.querySelectorAll('[data-theme-pick]').forEach(b => b.onclick = () => { applyTheme(b.dataset.themePick); app.querySelectorAll('[data-theme-pick]').forEach(x => x.classList.toggle('pri', x === b)); });
  const num = (el, lo, hi, key) => el.onchange = e => { S[key] = Math.max(lo, Math.min(hi, Number(e.target.value) || lo)); save(); updateDue(); };
  num($('#npd'), 0, 100, 'newPerDay'); num($('#maxivl'), 7, 3650, 'maxIvl');
  $('#cot').onchange = e => { S.cardsOnToday = e.target.checked; save(); updateDue(); };
  $('#nord').onchange = e => { S.newOrder = e.target.value; save(); };
  $('#ret').oninput = e => { $('#retv').textContent = Math.round(e.target.value * 100) + '%'; };
  $('#ret').onchange = e => { S.retention = Number(e.target.value); save(); };
  const addOwn = (front, back, ch) => { front = front.trim(); back = back.trim(); if (!front || !back) return false; if (S.own.some(o => o.front === front)) return false; S.own.push({ front, back, ch }); return true; };
  $('#ownf').onsubmit = e => { e.preventDefault(); if (addOwn($('#ownq').value, $('#owna').value, Number($('#ownch').value))) { save(); buildCards(); show(); } };
  $('#bulkgo').onclick = () => {
    let n = 0;
    for (const line of $('#bulk').value.split('\n')) { const p = line.split(/\t| \| /); if (p.length >= 2 && addOwn(p[0], p[1], Number(p[2]) || 0)) n++; }
    save(); buildCards(); $('#bulkmsg').textContent = `Added ${n} card${n === 1 ? '' : 's'}.`;
  };
  const oc = $('#ownclear'); if (oc) oc.onclick = e => { if (e.target.dataset.sure) { S.own = []; save(); buildCards(); show(); } else { e.target.dataset.sure = 1; e.target.textContent = 'Tap again to delete them'; } };
  bindReports(app,S.flags);
  const clear = $('#clearflags'); if (clear) clear.onclick = () => { S.flags = []; save(); show(); };
  $('#export').onclick = exportProgress;
  $('#pickBackup').onclick = () => $('#import').click();
  bindBackup({ active: () => !!volatileExam, message: $('#datamsg'), panel: $('#previewImport'),
    input: $('#import'), undo: $('#undoImport') });
  bindOffline(app);
  bindErase(app,exportProgress,erasePersonal);
};

const ERASE_EVENT='hydride-seek-erased';
function erasePersonal(categories) {
  const clear=k=>localStorage.removeItem(k);
  const study=categories.has('study'), style=categories.has('appearance'), notes=categories.has('notebook');
  if (study) {
    const retain=(!style && S.display) ? {display:S.display} : {};
    if (!replaceAll(retain)) throw Error('Storage unavailable');
    forgetExam();clear(EXAM_KEY);
    Log.init('hydride-seek-log');clear('hydride-seek-log');
  } else if (style) {
    delete S.display;
    if (!save()) throw Error('Storage unavailable');
  }
  if (notes) clear(Notebook.KEY);
  if (notes || study) clearImportSnapshot();
  if (categories.has('lookups')) clear('hydride-seek-mol');
  if (style) for (const key of [TKEY,'hydride-seek-prefs','hs-wspeed','hs-wbig']) clear(key);
  // Invalidate in-memory caches in other open windows, including delayed log writes.
  localStorage.setItem(ERASE_EVENT,JSON.stringify([...categories]));
  clear(ERASE_EVENT);
  location.reload();
}
addEventListener('storage',e=>{
  if (e.key!==ERASE_EVENT || !e.newValue) return;
  const categories=JSON.parse(e.newValue);
  if (categories.includes('study')) Log.init('hydride-seek-log');
  if (categories.length===1 && categories[0]==='appearance') return;
  location.reload();
});

// ---- drawing drill ----
// A named target is assessed locally by connectivity, like a prediction without an E/Z field.
let drawQ = null;
function pickDraw(ch) {
  const pool = names.filter(n => !ch || n.ch === ch);
  const score = n => { const r = S.draws?.[n.name]; return r ? r.right / (r.tries + 1) : -1; };
  return pool.map(n => [score(n) + Math.random() * 0.6, n]).sort((a, b) => a[0] - b[0])[0][1];
}
async function checkDrawing(sk, target) {
  const result = await examine(sk);
  if (result.status !== 'valid') return { msg: `<p class="no">${esc(result.message)}</p>` };
  const { key, smiles:smi, rd } = result;
  if (key.slice(0,14) === target.key.slice(0,14)) return { ok:true, smi, msg:'<p class="ok">✓ Correct connectivity.</p>' };
  return { smi, msg: `<p class="no">${esc(mismatch(rd, smi, [target.smiles]))} <a href="#/mol/${encodeURIComponent('smiles:' + smi)}" target="_blank">See what you drew</a></p>` };
}
pages.draw = ([kind, ch]) => {
  const target = kind === 'name' ? names.find(n => n.name === decodeURIComponent(ch)) : null;
  if (kind === 'name' && !target) return notFound();
  ch = kind === 'ch' ? Number(ch) : 0;
  if (kind === 'ch' && !names.some(n => n.ch === ch)) return notFound();
  if (!drawQ || drawQ.ch !== ch || drawQ.done || drawQ.target !== target) drawQ = { ch, target, n: target || pickDraw(ch), done: false, tries: 0, score: drawQ?.ch === ch ? drawQ.score : [0, 0] };
  const n = drawQ.n;
  return `<h1>Drawing drill</h1>
    <p class="muted">Draw the skeletal structure for the name. This drill checks atom connectivity only. It does not score stereochemistry. ${drawQ.score[1] ? `Score this session: ${drawQ.score[0]} / ${drawQ.score[1]}.` : ''}</p>
    <div class="card"><p class="tag">Skill: ${esc(n.skill)} · <a href="#/ch/${n.ch}">topic ${n.ch}</a></p>
    <p class="q" style="font-size:1.4rem"><b>${esc(n.name)}</b></p>
    <div id="sk"></div>
    <div class="row" style="margin-top:.5rem"><button class="pri" id="dcheck">Check drawing</button><button id="dgive">${icon('answer')} Show answer</button></div>
    <div id="dfb" aria-live="polite" style="margin-top:.5rem"></div></div>
    <p class="note">Drawing checks run on this device with RDKit.</p>`;
};
pages.draw.after = () => {
  if (!$('#dfb')) return;
  const n = drawQ.n, fb = $('#dfb');
  const sk = createSketcher($('#sk'));
  const finish = ok => {
    Log.add({ id: 'name:' + n.name, kind: 'draw', score: ok });
    S.draws ||= {}; const r = S.draws[n.name] ||= { right: 0, tries: 0 };
    r.tries++; if (ok) r.right++;
    drawQ.score[1]++; if (ok) drawQ.score[0]++; drawQ.done = true; save();
    fb.innerHTML += `<p>Answer:</p>${molImg(n.smiles, n.name, 200)}
      <div class="row"><button class="pri" id="dnext">Next name</button><a class="btn" href="#/mol/${encodeURIComponent(n.name)}">See it in 3D</a>${flagButton('Draw ' + n.name)}</div>`;
    $('#dnext').onclick = () => { if (drawQ.target) location.hash = '#/draw'; else show(); };
  };
  $('#dgive').onclick = () => { if (!drawQ.done) finish(false); };
  $('#dcheck').onclick = async () => {
    if (drawQ.done) return;
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const button = $('#dcheck');
    button.disabled = true;
    const r = await checkDrawing(sk, n);
    button.disabled = false;
    if (!button.isConnected || drawQ.done) return;
    fb.innerHTML = r.msg;
    if (r.smi) drawQ.tries++;
    if (r.ok) finish(drawQ.tries === 1); else if (drawQ.tries >= 3) finish(false);
  };
};

// ---- games and challenges ----
// Seeded random numbers, so everyone gets the same daily challenge on the same date.
const seeded = seed => { let a = parseInt(cardId(seed), 36) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (arr, rnd = Math.random) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
// Keep the distinguishing condition if the first clause is just a label.
const shortDoes = r => {
  const first = r.does.split(/(?<=[a-z0-9)])[.:;] /i)[0].replace(/\.$/, '');
  return first.length < 32 ? r.does : first;
};
function reagentQ(rnd = Math.random) {
  const pick = distinctChanges(shuffle(reagents, rnd), shortDoes).slice(0, 4), right = pick[0];
  return { prompt: `Which reagent does this? <b>${linkMols(esc(shortDoes(right)))}</b>`, opts: shuffle(pick.map(r => r.r), rnd), right: right.r, ch: right.ch };
}
const mcq = q => `<p>${q.prompt}</p><div class="choices col">${q.opts.map(o => `<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>`;
function bindMcq(q, done) {
  const t0 = Date.now();
  app.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
    const ok = b.dataset.o === q.right;
    Log.add({ id: reagentId(q.right), kind: 'reagent', score: ok, ms: Date.now() - t0, given: b.dataset.o, want: q.right });
    app.querySelectorAll('[data-o]').forEach(x => {
      x.disabled = true;
      const correct = x.dataset.o === q.right;
      if (correct) x.classList.add('right');
      x.insertAdjacentHTML('beforeend',answerMark(correct,x===b));
    });
    if (!ok) b.classList.add('wrong');
    done(ok);
  });
}
const dailyDone = () => Object.keys(S.daily || {}).length;
function dailyStreak() {
  const has = d => S.daily?.[d]; let n = 0, i = has(today()) ? 0 : 1;
  while (has(new Date(Date.now() - i * 864e5).toLocaleDateString('en-CA'))) { n++; i++; }
  return n;
}
const today = () => new Date().toLocaleDateString('en-CA');
const BADGES = [
  ['Fr', 'First reaction', 'Answer your first review', () => S.hist.length >= 1],
  ['Ce', 'Century', 'Answer 100 reviews', () => S.hist.length >= 100],
  ['Ro', 'On a roll', 'Review 7 days in a row', () => stats().streak >= 7],
  ['Bk', 'Bookworm', 'Read 5 topics', () => Object.keys(S.read).length >= 5],
  ['Cv', 'Cover to cover', 'Read all topics', () => Object.keys(S.read).length >= guide.chapters.length],
  ['Lt', 'Long-term memory', '50 cards with intervals of 3 weeks or more', () => stats().mature >= 50],
  ['Nm', 'Namer', 'Name 10 structures right on the first try', () => Object.values(S.names || {}).reduce((s, r) => s + r.right, 0) >= 10],
  ['Sk', 'Sketch artist', 'Draw 10 structures right on the first try', () => Object.values(S.draws || {}).reduce((s, r) => s + r.right, 0) >= 10],
  ['Rr', 'Reagent rush', 'Score 15 in Reagent Rush', () => (S.best?.rush || 0) >= 15],
  ['Mt', 'Matchmaker', 'Finish Reagent Match in under 40 s', () => S.best?.match && S.best.match < 40],
  ['Dy', 'Daily habit', 'Finish 3 daily challenges', () => dailyDone() >= 3],
  ['Pf', 'Perfect day', 'Get 5 / 5 on a daily challenge', () => Object.values(S.daily || {}).some(d => d.score === 5)],
  ['Mx', 'Arrow pusher', 'Finish 10 mechanisms', () => Object.keys(S.mech || {}).length >= 10],
  ['Rk', 'Ranker', 'Get 25 rankings right on the first try', () => Object.values(S.rank || {}).filter(Boolean).length >= 25],
  ['Is', 'Isomer hunter', 'Find every isomer of a formula', () => Object.values(S.iso || {}).some(x => x.all)],
  ['Gs', 'Group seeker', 'Spot every group in 15 molecules', () => (S.best?.seek || 0) >= 15],
  ['Pk', 'pKa duelist', 'Win 12 pKa duels in a row', () => (S.best?.pka || 0) >= 12],
  ['Me', 'Memory lane', 'Clear Molecule Memory in under 25 flips', () => S.best?.memory && S.best.memory <= 25],
];
const studyGroups = () => filters(reagents, [...(COURSE?.maps || []), ...Object.values(S.course?.maps || {})], guide.chapters);
pages.play = async ([game]) => {
  if (game === 'study') {
    try { COURSE ||= await requestFile('data/course-maps.json'); } catch { /* Topic filters also work without sample maps. */ }
    return studyPage(esc, studyGroups());
  }
  if (game === 'daily') return dailyPage();
  if (game === 'rush') return rushPage();
  if (game === 'match') return matchPage();
  if (game === 'isomers') return isoPage();
  if (game === 'seek') return seekPage();
  if (game === 'pka') return pkaPage();
  if (game === 'memory') return memPage();
  const d = S.daily?.[today()];
  return `<h1>Play</h1>
    <div class="grid">
      <a class="tile" href="#/play/daily"><b>📅 Daily challenge</b><small>Five questions, the same for everyone today: reagents, a name and a drawing.${d ? ` Done today: ${d.score} / 5.` : ''} Streak: ${dailyStreak()} day${dailyStreak() === 1 ? '' : 's'}.</small></a>
      <a class="tile" href="#/play/study"><b>Untimed reagent practice</b><small>Choose a course or topic, explain the change and revisit mistakes in reverse.</small></a>
      <a class="tile" href="#/play/rush"><b>⚡ Reagent Rush</b><small>60 seconds: match reagents to what they do. Best: ${S.best?.rush || 0}.</small></a>
      <a class="tile" href="#/play/match"><b>🧩 Reagent Match</b><small>Pair six reagents with their reactions against the clock. Best: ${S.best?.match ? S.best.match + ' s' : '–'}.</small></a>
      <a class="tile" href="#/play/isomers"><b>🔍 Isomer Hunt</b><small>Draw every isomer of a formula: C₄H₁₀O has seven.</small></a>
      <a class="tile" href="#/play/seek"><b>🕵️ Group Seek</b><small>Spot the functional groups hiding in real molecules. Best streak: ${S.best?.seek || 0}.</small></a>
      <a class="tile" href="#/play/pka"><b>⚖️ pKa Duel</b><small>Two acids, one winner. Best streak: ${S.best?.pka || 0}.</small></a>
      <a class="tile" href="#/play/memory"><b>🧠 Molecule Memory</b><small>Flip cards to match structures with names. Best: ${S.best?.memory ? S.best.memory + ' flips' : '–'}.</small></a>
      <a class="tile" href="#/mech"><b>⤵ Arrow pushing</b><small>Drag electrons through real mechanisms, step by step.</small></a>
      <a class="tile" href="#/rank"><b>⇅ Rank it</b><small>Order compounds by acidity, nucleophilicity, stability and more.</small></a>
      <a class="tile" href="#/draw"><b>✏️ Drawing drill</b><small>Read a name, draw the structure, get it checked.</small></a>
      <a class="tile" href="#/name"><b>🏷️ Naming drill</b><small>See a structure, type its name.</small></a>
    </div>
    <h2>Badges: your periodic table</h2><p class="muted">Each badge is an element you discover. ${BADGES.filter(b => { try { return b[3](); } catch { return false; } }).length} of ${BADGES.length} found.</p>
  <div class="ptable">${BADGES.map(([sym, t, how, test], i) => { let on = false; try { on = !!test(); } catch {} return `<div class="el${on ? ' on' : ''}" title="${esc(how)}"><span class="z">${i + 1}</span><b>${sym}</b><span class="nm">${esc(t)}</span><small>${esc(how)}</small></div>`; }).join('')}</div>`;
};
pages.play.after = ([game]) => ({ study: () => bindStudy(esc, studyGroups(), shuffle, show), daily: dailyAfter, rush: rushAfter, match: matchAfter, isomers: isoAfter, seek: seekAfter, pka: pkaAfter, memory: memAfter }[game] || (() => {}))();

// Daily: 3 reagent questions, 1 naming, 1 drawing, chosen by the date.
let daily = null;
function dailyPage() {
  const date = today();
  if (S.daily?.[date] && (!daily || daily.date !== date || daily.i >= 5)) {
    const d = S.daily[date];
    return `<h1>Daily challenge</h1><div class="card"><p>Today's score: <b>${d.score} / 5</b>. ${d.score === 5 ? 'Perfect!' : ''}</p><div class="daily-dots">${d.res.map(x => `<i class="${x ? 'ok' : 'no'}"></i>`).join('')}</div>
      <p>Streak: ${dailyStreak()} day${dailyStreak() === 1 ? '' : 's'}. A new challenge comes tomorrow.</p><div class="row"><button id="dshare">Copy result</button><a class="btn" href="#/play">More games</a></div></div>`;
  }
  if (!daily || daily.date !== date) {
    const rnd = seeded('hs-daily-' + date), ns = shuffle(names, rnd);
    daily = { date, i: 0, res: [], qs: [reagentQ(rnd), reagentQ(rnd), reagentQ(rnd)], name: ns[0], draw: ns[1] };
  }
  const i = daily.i;
  const dots = `<div class="daily-dots">${[0, 1, 2, 3, 4].map(k => `<i class="${k < daily.res.length ? (daily.res[k] ? 'ok' : 'no') : ''}"></i>`).join('')}</div>`;
  let body;
  if (i < 3) body = mcq(daily.qs[i]);
  else if (i === 3) body = `<p>Name this structure:</p>${molImg(daily.name.smiles, 'the molecule to name', 220)}
    <form id="dnf" class="row" style="margin-top:.5rem"><input type="text" id="dnin" aria-label="Your predicted name" placeholder="Type the name" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1"><button class="pri">Check</button></form>`;
  else body = `<p>Draw <b>${esc(daily.draw.name)}</b>:</p><div id="sk"></div><button class="pri" id="dcheck" style="margin-top:.5rem">Check drawing</button>`;
  return `<h1>Daily challenge</h1><p class="muted">Question ${i + 1} of 5 · ${date}</p>${dots}<div class="card">${body}<div id="dfb" aria-live="polite" style="margin-top:.5rem"></div></div>`;
}
function dailyAfter() {
  const share = $('#dshare');
  if (share) { share.onclick = () => { const d = S.daily[today()]; navigator.clipboard.writeText(`Isomentor daily ${today()}: ${d.score}/5 ${d.res.map(x => x ? '🟩' : '🟥').join('')}`).then(() => share.textContent = 'Copied'); }; return; }
  const fb = $('#dfb');
  const step = ok => {
    daily.res.push(ok); daily.i++;
    fb.innerHTML += `<button class="pri" id="dnext">${daily.i < 5 ? 'Next' : 'See score'}</button>`;
    if (daily.i === 5) { S.daily ||= {}; S.daily[daily.date] = { score: daily.res.filter(Boolean).length, res: daily.res }; save(); }
    $('#dnext').onclick = () => { if (drawQ.target) location.hash = '#/draw'; else show(); }; $('#dnext').focus();
  };
  if (daily.i < 3) return bindMcq(daily.qs[daily.i], ok => { fb.innerHTML = ok ? '<p class="ok">✓ Right</p>' : '<p class="no">Not this one.</p>'; step(ok); });
  if (daily.i === 3) {
    let tries = 0;
    $('#dnf').onsubmit = async e => {
      e.preventDefault(); const v = $('#dnin').value.trim(); if (!v || fb.querySelector('#dnext')) return;
      return checkName(v,$('#dnin'),fb,opsinKey,key=>{
        tries++;
        const ok = key === daily.name.key;
        if (ok || tries >= 2) { Log.add({ id: 'name:' + daily.name.name, kind: 'name', score: ok }); fb.innerHTML = ok ? '<p class="ok">✓ Correct</p>' : `<p class="no">Not quite. One answer: <b>${esc(daily.name.name)}</b></p>`; step(ok); }
        else fb.innerHTML = `<p class="no">${key === null ? "OPSIN can't read that name." : key.slice(0, 14) === daily.name.key.slice(0, 14) ? 'Right skeleton; check the stereochemistry.' : 'That names a different structure.'} One more try.</p>`;
      });
    };
    $('#dnin').focus(); return;
  }
  const sk = createSketcher($('#sk'));
  let tries = 0;
  $('#dcheck').onclick = async () => {
    if (fb.querySelector('#dnext')) return;
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const button = $('#dcheck');
    button.disabled = true;
    const r = await checkDrawing(sk, daily.draw);
    button.disabled = false;
    if (!button.isConnected || fb.querySelector('#dnext')) return;
    if (!r.smi) { fb.innerHTML = r.msg; return; }
    tries++;
    if (r.ok || tries >= 2) { fb.innerHTML = r.ok ? r.msg : `<p class="no">Not quite. The answer:</p>${molImg(daily.draw.smiles, daily.draw.name, 180)}`; step(!!r.ok); }
    else fb.innerHTML = r.msg + '<p class="muted">One more try.</p>';
  };
}

// Reagent Rush: as many as you can in 60 s.
let rush = null;
function rushPage() {
  if (!rush || rush.over) {
    return `<h1>⚡ Reagent Rush</h1><div class="card"><p>60 seconds. Each question shows what a reaction does; pick the reagent. A wrong answer costs 3 seconds.</p>
      ${rush?.over ? `<p>Score: <b>${rush.score}</b>${rush.score >= (S.best?.rush || 0) && rush.score ? ' · new best!' : ` · best ${S.best?.rush || 0}`}</p>${rush.missed.length ? `<details><summary>Review your misses</summary>${reagentTable(rush.missed)}</details>` : ''}` : ''}
      <button class="pri" id="rgo">${rush?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play/study">Untimed practice</a> <a class="btn" href="#/play">All games</a></div>`;
  }
  rush.q = reagentQ();
  return `<h1>⚡ Reagent Rush</h1><p class="row" style="justify-content:space-between"><span class="timer" id="rt">${Math.ceil(rush.left())}s</span><span>Score: <b>${rush.score}</b></span></p><div class="card">${mcq(rush.q)}</div>`;
}
function rushAfter() {
  const go = $('#rgo');
  if (go) { go.onclick = () => { const end = Date.now() + 60000; rush = { score: 0, missed: [], end, left: () => Math.max(0, (rush.end - Date.now()) / 1000) }; show(); }; return; }
  const owner = rush;
  const active = () => rush === owner && !owner.over && location.hash.startsWith('#/play/rush');
  const tick = setInterval(() => {
    if (!active()) return clearInterval(tick);
    const el = $('#rt'); if (el) el.textContent = Math.ceil(rush.left()) + 's';
    if (rush.left() <= 0) { clearInterval(tick); rush.over = true; S.best ||= {}; if (rush.score > (S.best.rush || 0)) S.best.rush = rush.score; save(); show(); }
  }, 250);
  bindMcq(rush.q, ok => {
    if (ok) rush.score++; else { rush.end -= 3000; rush.missed.push(reagents.find(r => r.r === rush.q.right)); }
    setTimeout(() => { clearInterval(tick); if (!active()) return; if (rush.left() <= 0) { rush.over = true; S.best ||= {}; if (rush.score > (S.best.rush || 0)) S.best.rush = rush.score; save(); } show(); }, ok ? 250 : 900);
  });
}

// Reagent Match: tap a reagent, then its reaction.
let match = null;
function matchPage() {
  if (!match || match.over) {
    return `<h1>🧩 Reagent Match</h1><div class="card"><p>Pair six reagents with what they do, as fast as you can. Tap one on the left, then its partner on the right.</p>
      ${match?.over ? `<p>Time: <b>${match.time} s</b> with ${match.miss} miss${match.miss === 1 ? '' : 'es'}${match.time <= (S.best?.match || Infinity) ? ' · new best!' : ` · best ${S.best.match} s`}</p>` : ''}
      <button class="pri" id="mgo">${match?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play/study">Untimed practice</a> <a class="btn" href="#/play">All games</a></div>`;
  }
  return `<h1>🧩 Reagent Match</h1><p class="row" style="justify-content:space-between"><span class="timer" id="mt">0s</span><span id="match-misses">Misses: ${match.miss}</span></p>
    <p id="match-status" role="status">Choose a reagent or a reaction to start a pair.</p>
    <div class="matchgrid">${match.left.map((r, i) => `<button data-l="${i}" aria-pressed="false" class="${match.gone.has(r.r) ? 'gone' : ''}">${esc(r.r)}</button><button data-r="${i}" aria-pressed="false" class="${match.gone.has(match.right[i].r) ? 'gone' : ''}">${esc(shortDoes(match.right[i]))}</button>`).join('')}</div>`;
}
function matchAfter() {
  const go = $('#mgo');
  if (go) { go.onclick = () => { const pick = distinctChanges(shuffle(reagents), shortDoes).slice(0, 6); match = { left: pick, right: shuffle(pick), gone: new Set(), miss: 0, start: Date.now() }; show(); }; return; }
  const tick = setInterval(() => { if (!location.hash.startsWith('#/play/match') || match.over) return clearInterval(tick); const el = $('#mt'); if (el) el.textContent = Math.floor((Date.now() - match.start) / 1000) + 's'; }, 250);
  let sel = null;
  app.querySelectorAll('[data-l],[data-r]').forEach(b => b.onclick = () => {
    const side = b.dataset.l != null ? 'l' : 'r', r = side === 'l' ? match.left[b.dataset.l] : match.right[b.dataset.r];
    const status = $('#match-status');
    if (sel) {
      sel.b.classList.remove('sel');
      sel.b.setAttribute('aria-pressed','false');
    }
    if (!sel || sel.side === side) {
      sel = { side, r, b };
      b.classList.add('sel'); b.setAttribute('aria-pressed','true');
      status.textContent = side==='l' ? 'Reagent selected. Choose its reaction.' : 'Reaction selected. Choose its reagent.';
      return;
    }
    if (sel.r === r) {
      status.textContent = `Matched ${r.r}. ${5-match.gone.size} pairs left.`;
      match.gone.add(r.r); sel.b.classList.add('gone'); b.classList.add('gone'); sel = null;
      if (match.gone.size === 6) { clearInterval(tick); match.over = true; match.time = Math.round((Date.now() - match.start) / 1000) + match.miss * 2; S.best ||= {}; if (!S.best.match || match.time < S.best.match) S.best.match = match.time; save(); show(); }
    } else {
      match.miss++;
      $('#match-misses').textContent = 'Misses: '+match.miss;
      status.textContent = 'That reagent gives a different reaction. Try another pair. Two seconds added.';
      [sel.b, b].forEach(x => { x.classList.add('bad'); setTimeout(() => x.classList.remove('bad'), 300); }); sel = null;
    }
  });
}

// ---- molecule games ----
const sub = f => f.replace(/\d+/g, d => [...d].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''));

// Isomer Hunt: draw every constitutional isomer of a formula.
let iso = null;
function isoPage() {
  if (!iso) {
    return `<h1>🔍 Isomer Hunt</h1>${hySays('Same atoms, different connections. How many can you find?', 'wow', 60)}
      <p>Pick a formula, then draw its constitutional isomers one at a time (rings count; cis/trans versions count as one). Each drawing is checked for the right formula and against the ones you've already found.</p>
      <div class="grid">${fun.isomers.map(([f, n, lv]) => { const r = S.iso?.[f]; return `<button class="tile" data-f="${f}"><b>${sub(f)}</b><small>${n} isomers · ${lv}${r ? ` · best ${r.best}/${n}${r.all ? ' ✓' : ''}` : ''}</small></button>`; }).join('')}</div>`;
  }
  return `<h1>🔍 Isomer Hunt: ${sub(iso.f)}</h1><p>Found <b>${iso.found.length}</b> of ${iso.n}. ${iso.found.length === iso.n ? '🎉 All of them!' : ''}</p>
    <div class="isofound">${iso.found.map(x => `<a href="#/mol/${encodeURIComponent('smiles:' + x.smi)}" target="_blank">${molImg(x.smi, 'an isomer you found', 96)}</a>`).join('')}${Array(iso.n - iso.found.length).fill('<span class="isoslot">?</span>').join('')}</div>
    ${iso.found.length < iso.n ? `<div class="card"><div id="sk"></div><div class="row" style="margin-top:.5rem"><button class="pri" id="icheck">Check this isomer</button><span id="iform" class="tag"></span></div><div id="ifb" aria-live="polite"></div></div>` : ''}
    <div class="row"><button id="iquit">${iso.found.length === iso.n ? 'Pick another formula' : 'Give up and pick another'}</button></div>`;
}
function isoAfter() {
  app.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { const [f, n] = fun.isomers.find(x => x[0] === b.dataset.f); iso = { f, n, found: [] }; show(); });
  const q = $('#iquit'); if (q) q.onclick = () => { iso = null; show(); };
  if (!$('#sk')) return;
  const fb = $('#ifb');
  let sk = null;
  sk = createSketcher($('#sk'), () => { const f = sk?.formula?.(); const el = $('#iform'); if (el) el.textContent = f ? 'Your drawing: ' + sub(f) : ''; });
  $('#icheck').onclick = async () => {
    const f = sk.formula();
    if (!f) { fb.textContent = sk.inspect().message || 'Check the formal charges. This game expects a neutral structure.'; return; }
    if (f !== iso.f) { fb.innerHTML = `<p class="no">That's ${sub(f)}, not ${sub(iso.f)}. Count your carbons and hydrogens.</p>`; return; }
    fb.innerHTML = '<p class="muted">Checking…</p>';
    const result = await examine(sk);
    if (!fb.isConnected) return;
    if (result.status !== 'valid') { fb.textContent = result.message; return; }
    const { smiles:smi, key } = result;
    const k = key.slice(0, 14);
    if (iso.found.some(x => x.k === k)) { fb.innerHTML = '<p class="no">You already found that one. It may just be drawn differently.</p>'; return; }
    iso.found.push({ k, smi });
    S.iso ||= {}; const r = S.iso[iso.f] ||= { best: 0 }; r.best = Math.max(r.best, iso.found.length); if (iso.found.length === iso.n) r.all = true; save();
    toast(iso.found.length === iso.n ? '🎉 Every isomer found!' : '✓ New isomer');
    show();
  };
}

// Group Seek: which functional groups are hiding in this molecule?
let seek = null;
function seekPage() {
  if (!seek || seek.over) {
    return `<h1>🕵️ Group Seek</h1>${hySays('Functional groups love hiding in big molecules. Find every one.', 'peek', 64)}
      <div class="card"><p>Each round shows a real molecule. Tick every functional group in it, then check. Get one wrong and the run ends.</p>
      ${seek?.over ? `<p>Run: <b>${seek.score}</b> molecule${seek.score === 1 ? '' : 's'}${seek.best ? ' · new best!' : ` · best ${S.best?.seek || 0}`}</p>` : ''}
      <button class="pri" id="sgo">${seek?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play">All games</a></div>`;
  }
  const [name] = seek.q;
  return `<h1>🕵️ Group Seek</h1><p>Streak: <b>${seek.score}</b></p><div class="card"><div class="seekrow">${namedFigure(name,220)}<div>
    <p><b style="text-transform:capitalize">${esc(name)}</b>: which groups are here?</p>
    <div class="checks">${fun.groups.map(g => `<label><input type="checkbox" value="${esc(g)}"> ${esc(g)}</label>`).join('')}</div>
    <button class="pri" id="scheck">Check</button><div id="sfb" aria-live="polite"></div></div></div></div>`;
}
function seekAfter() {
  const go = $('#sgo');
  if (go) { go.onclick = () => { seek = { score: 0, order: shuffle(fun.seek), i: 0 }; seek.q = seek.order[0]; show(); }; return; }
  $('#scheck').onclick = () => {
    if ($('#snext')) return;
    const picked = [...app.querySelectorAll('.checks input:checked')].map(x => x.value), want = seek.q[1];
    const ok = picked.length === want.length && want.every(g => picked.includes(g));
    app.querySelectorAll('.checks label').forEach(l => {
      const input = l.querySelector('input'), present = want.includes(input.value);
      l.className = present ? (input.checked ? 'right' : 'missed') : input.checked ? 'wrong' : '';
      const tag = {right:'Found', missed:'Missed', wrong:'Absent'}[l.className];
      if (tag) {
        const text = document.createElement('b');
        text.textContent = ' · ' + tag;
        l.append(text);
      }
      input.disabled = true;
    });
    $('#scheck').disabled = true;
    $('#sfb').innerHTML = `<p class="${ok ? 'ok' : 'no'}">${ok ? '✓ Found them all.' : `Check the labels. ${want.filter(g=>!picked.includes(g)).length} missed, ${picked.filter(g=>!want.includes(g)).length} absent.`}</p><button class="pri" id="snext">${ok ? 'Next molecule' : 'See result'}</button>`;
    $('#snext').onclick = () => {
      if (ok) { seek.score++; seek.i = (seek.i + 1) % seek.order.length; seek.q = seek.order[seek.i]; }
      else { seek.over = true; S.best ||= {}; seek.best = seek.score > (S.best.seek || 0); if (seek.best) S.best.seek = seek.score; save(); }
      show();
    };
  };
}

// pKa Duel: tap the stronger acid.
let duel = null;
function duelQ() { let a, b; do { [a, b] = shuffle(fun.pka).slice(0, 2); } while (Math.abs(a[2] - b[2]) < 2); return [a, b]; }
function pkaPage() {
  if (!duel || duel.over) {
    return `<h1>⚖️ pKa Duel</h1>${hySays('Lower pKa, stronger acid. The more stable the conjugate base, the happier the proton is to leave.', 'happy', 60)}
      <div class="card"><p>Two compounds face off. Tap the stronger acid. One mistake ends the streak.</p>
      ${duel?.over ? `<p>Streak: <b>${duel.score}</b>${duel.best ? ' · new best!' : ` · best ${S.best?.pka || 0}`}</p>` : ''}
      <button class="pri" id="pgo">${duel?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play">All games</a></div>`;
  }
  return `<h1>⚖️ pKa Duel</h1><p>Streak: <b>${duel.score}</b></p><div class="duel">${duel.q.map((c, i) => `<button data-d="${i}"><b>${esc(c[0])}</b><small>${esc(c[1])}</small></button>`).join('<span class="vs">vs</span>')}</div><div id="pfb" aria-live="polite"></div>`;
}
function pkaAfter() {
  const go = $('#pgo');
  if (go) { go.onclick = () => { duel = { score: 0, q: duelQ() }; show(); }; return; }
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
    if ($('#pnext')) return;
    const [a, c] = duel.q, strong = a[2] < c[2] ? 0 : 1, ok = Number(b.dataset.d) === strong;
    Log.add({ id: 'pka:' + duel.q[strong][0], kind: 'pka', score: ok, given: duel.q[Number(b.dataset.d)][0], want: duel.q[strong][0] });
    app.querySelectorAll('[data-d]').forEach((x, i) => {
      x.disabled = true;
      x.classList.add(i === strong ? 'right' : 'wrong');
      x.querySelector('small').textContent += ` · pKa ≈ ${duel.q[i][2]} · ${i===strong?'Stronger':'Weaker'} acid`;
    });
    $('#pfb').innerHTML = `<p class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${esc(duel.q[strong][1])} is stronger by about ${Math.round(Math.abs(a[2] - c[2]))} pKa units (a factor of 10${String(Math.round(Math.abs(a[2] - c[2]))).replace(/\d/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}).</p><button class="pri" id="pnext">${ok ? 'Next duel' : 'See result'}</button>`;
    $('#pnext').onclick = () => { if (ok) { duel.score++; duel.q = duelQ(); } else { duel.over = true; S.best ||= {}; duel.best = duel.score > (S.best.pka || 0); if (duel.best) S.best.pka = duel.score; save(); } show(); };
    $('#pnext').focus();
  });
}

// Molecule Memory: flip cards to match structures with names.
let mem = null;
function memPage() {
  if (!mem || mem.over) {
    return `<h1>🧠 Molecule Memory</h1><div class="card"><p>Twelve cards: six structures and their six names. Flip two at a time and find the pairs.</p>
      ${mem?.over ? `<p>Cleared in <b>${mem.flips}</b> flips${mem.best ? ' · new best!' : ` · best ${S.best?.memory}`}</p>` : ''}
      <button class="pri" id="mgo2">${mem?.over ? 'Play again' : 'Start'}</button> <a class="btn" href="#/play">All games</a></div>`;
  }
  return `<h1>🧠 Molecule Memory</h1><p>Flips: <b>${mem.flips}</b> · pairs ${mem.got.size} / 6</p><div class="memgrid">${mem.cards.map((c, i) => `<button data-m="${i}" class="mem${mem.got.has(c.n) ? ' got' : ''}${mem.open.includes(i) ? ' open' : ''}"><span class="back">⌬</span><span class="face">${c.img ? namedFigure(c.n,110,'Structure card') : esc(c.n)}</span></button>`).join('')}</div>`;
}
function memAfter() {
  const go = $('#mgo2');
  if (go) { go.onclick = () => { const ns = shuffle(fun.memory).slice(0, 6); mem = { cards: shuffle(ns.flatMap(n => [{ n, img: 1 }, { n }])), open: [], got: new Set(), flips: 0 }; show(); }; return; }
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
    const i = Number(b.dataset.m);
    if (mem.lock || mem.open.includes(i) || mem.got.has(mem.cards[i].n)) return;
    mem.open.push(i); mem.flips++; b.classList.add('open');
    if (mem.open.length === 2) {
      const [x, y] = mem.open.map(k => mem.cards[k]);
      if (x.n === y.n) { mem.got.add(x.n); mem.open = []; toast('✓ ' + x.n);
        if (mem.got.size === 6) { mem.over = true; S.best ||= {}; mem.best = !S.best.memory || mem.flips < S.best.memory; if (mem.best) S.best.memory = mem.flips; save(); setTimeout(show, 700); return; }
        setTimeout(show, 300);
      } else { mem.lock = true; setTimeout(() => { mem.open = []; mem.lock = false; show(); }, 1100); }
    }
  });
}

// ---- mechanisms: drag the electrons ----
let PATHS = { mols: {}, pairs: [], picks: [], paths: [] };
let TRENDS = [];
let MECHS = null, RANKS = null, RXN = null, NOTES = { mech: {}, predict: {} };
const getJSON = async (u, cache) => cache || (await fetch(u)).json();
function deckDue(deck, wrap = true) {
  const n = cards.filter(c => c.deck === deck && isDue(c.id)).length, seen = cards.filter(c => c.deck === deck && S.cards[c.id]?.reps).length;
  const b = n ? `<a class="btn${wrap ? ' pri' : ''}" href="#/review/deck/${deck}">Review ${n} due</a>` : seen ? `<span class="muted">Nothing due · ${seen} in your reviews</span>` : '';
  return wrap && b ? `<div class="row">${b}</div>` : b;
}
// First attempts on the Mechanisms and Rank pages also schedule the item, so it comes back for review.
// Clean solve → Good, solved after a hint or a wrong check → Hard, answer shown or wrong order → Again.
function scheduleFirst(id, g) { if (S.cards[id]?.reps) return; grade(id, g); updateDue(); }
const mechDone = id => !!S.mech?.[id];
// After Check: how many are right, why each numbered arrow is wrong, and a nudge toward the next one.
function linkArrowEdits(fb,sim) {
  fb.addEventListener('click',e=>{
    const btn=e.target.closest('[data-edit-arrow]');
    if(btn)sim.edit(+btn.dataset.editArrow);
  });
}
function arrowFeedback(r, m, i) {
  const x = explainCheck(r, m, i, NOTES.mech[m.id]);
  return `<p class="${x.bad.length ? 'no' : 'muted'}"><b>${esc(x.title)}</b></p>${x.bad.length ? `<ol class="whyarrows">${x.bad.map((w,index) => `<li data-number="${x.numbers[index]}">${esc(w)} <button type="button" data-edit-arrow="${x.numbers[index]-1}">Edit arrow ${x.numbers[index]}</button></li>`).join('')}</ol>` : ''}${x.next ? `<p>${esc(x.next)}</p>` : ''}${x.bad.length ? '<p class="muted ins-small">Edit either endpoint, or remove the arrow from the diagram or the list.</p>' : ''}`;
}
let mcur = null; // { m, i, sim, solvedRaw, revealed }

function mechTried(m) {
  if (S.mech?.[m.id]) return true;
  const count=m.count ?? m.steps.length;
  for (let i=0;i<count;i++) if (S.cards[mechCardId(m.id,i)]) return true;
  return false;
}
const mechTabs = (m, mode) => `<nav class="mtabs" aria-label="Mode"><a class="btn" href="#/mech/${m.id}"${mode === 'try' ? ' aria-current="page"' : ''}>${icon('edit')} Try it</a><a class="btn" href="#/mech/${m.id}/watch"${mode === 'watch' ? ' aria-current="page"' : ''}>${icon('play')} Watch it</a></nav>`;

// ---- Watch mode: the answer's arrows drawn one at a time, each with a caption ----
// A step plays as: the starting picture, then each arrow in turn, then what the step made (its explanation).
let mw = null; // { m, i, a, playing, speed, big, stepPause }
const watchPhases = st => st.arrows.length ? st.arrows.length + 2 : 1;
const arrowSay = (st, k) => st.say?.[k] || describeArrow(st, st.arrows[k]);
function watchCaption(m, i, a) {
  const st = m.steps[i], n = st.arrows.length;
  const note = NOTES.mech[m.id];
  if (!n) return `<b>Result.</b> ${esc(m.summary)}${note ? `<br><span class="ins-small"><b>Why this pathway?</b> ${esc(note.whynot)}</span>` : ''}`;
  if (a === 0) return `<b>Step ${i + 1} of ${m.steps.length - (m.steps.at(-1).arrows.length ? 0 : 1)}.</b> ${n} arrow${n > 1 ? 's' : ''} to come.${i === 0 && note ? ` <span class="ins-small">Conditions: ${esc(note.conditions)}</span>` : ''}`;
  if (a <= n) return `<span class="tag">Arrow ${a} of ${n}</span> ${esc(arrowSay(st, a - 1))}`;
  return `<b>What this step made.</b> ${esc(st.after)}`;
}
function watchHTML(m) {
  if (mw?.m !== m) mw = { m, i: 0, a: 0, playing: false, speed: Number(localStorage.getItem('hs-wspeed')) || 1, big: localStorage.getItem('hs-wbig') === '1', stepPause: true };
  const speeds = [0.5, 0.75, 1, 1.5, 2];
  return `<div class="steps" id="wsteps"></div>
    <div class="card mechcard"><label class="watch-jump">Jump to step
        <select id="wjump">${m.steps.map((s,i) => `<option value="${i}">${i+1}. ${esc(s.note.replace(/^Step \d+ of \d+:\s*/i,''))}</option>`).join('')}</select></label>
      <p class="mcap${mw.big ? ' big' : ''}" id="wcap" tabindex="-1" aria-live="polite"></p><div id="mech"></div>
      <div id="wchange" class="step-change"></div>
      <div class="mplay" role="group" aria-label="Playback">
        <button id="wprevs" title="Previous step" aria-label="Previous step">⏮</button><button id="wprev" title="Back one (←)" aria-label="Back one">◀</button>
        <button class="pri" id="wplay" title="Play or pause (space)"></button>
        <button id="wnext" title="Forward one (→)" aria-label="Forward one">▶</button><button id="wnexts" title="Next step" aria-label="Next step">⏭</button>
        <label>Speed <select id="wspeed">${speeds.map(v => `<option value="${v}"${v === mw.speed ? ' selected' : ''}>${v}×</option>`).join('')}</select></label>
        <label><input type="checkbox" id="wbig"${mw.big ? ' checked' : ''}> Larger captions</label>
        <label><input type="checkbox" id="wstop"${mw.stepPause ? ' checked' : ''}> Pause after each step</label></div>
      <div class="row">
        <button id="wreplay">Replay this step</button><button id="wpredict">Predict next</button>
        <button id="wgroup">Show arrows together</button><button id="wstart">Before step</button><button id="wresult">After step</button>
      </div>
      <div id="wquestion" hidden>
        <label>Which electron source participates in this step?<select id="wsource"></select></label>
        <button id="wtry">Check source</button><p role="status" id="wprompt"></p>
      </div>
      <details class="mtrans"><summary>Every arrow, in words</summary><div id="wtrans">
        ${m.steps.map((s,k) => `<p><button class="link" data-step="${k}">Step ${k+1}</button> ${esc(s.arrows.length ? s.note : m.summary)}</p>
          ${s.arrows.length ? `<ol>${s.arrows.map((_,j) => `<li><button data-step="${k}" data-arrow="${j+1}">${esc(arrowSay(s,j))}</button></li>`).join('')}</ol><p class="muted">${esc(s.after)}</p>` : ''}`).join('')}
      </div></details>
      <div class="row">${['sn1','sn2','hbr'].includes(m.id) ? `<a class="btn" href="#/energy/${m.id}">Inspect the energy diagram</a>` : ''}
      ${m.id==='sn2'?'<a class="btn" href="#/mech/intro/try">Finish a guided example</a>':m.id==='e2'?'<a class="btn" href="#/mech/intro/compare">Compare conditions</a>':''}
      ${m.ch ? `<a class="btn" href="#/ch/${m.ch}">Read the topic</a>` : ''}<a class="btn" href="#/mech/${m.id}">Try it yourself</a>${flagButton('Mechanism ' + m.id + ' (watch)')}</div></div>`;
}
// The inventory includes spectator ions even where the next diagram omits them.
const changes = {
  sn2:[['O–C','C–Br','O becomes neutral and Br becomes Br⁻. Total charge stays −1. There is no intermediate.']],
  sn1:[['None','C–Br','C becomes positive and Br becomes negative. Total charge stays zero.'],
    ['C–O','None','C becomes neutral and the water oxygen becomes positive. Br⁻ remains.'],
    ['O–H on the second water','O–H on the oxonium ion','The alcohol is neutral. H₃O⁺ and Br⁻ balance.']],
  hbr:[['C–H','H–Br and the π part of C=C','The middle C becomes positive and Br becomes negative. Total charge stays zero.'],
    ['C–Br','None','Carbon and bromine both become neutral.']],
  e2:[['O–H and the π part of C=C','C–H and C–Br','Ethoxide becomes neutral ethanol. Bromine leaves as Br⁻. Total charge stays −1.']]
};
let wTimer = null;
function watchAfter(m) {
  clearTimeout(wTimer);
  const total = m.steps.length;
  let replaying = false;
  const paint = (animate, group = false, resultOf = null) => {
    mw.resultOf = resultOf;
    const st = m.steps[mw.i], n = st.arrows.length;
    const shown = !n ? 0 : Math.min(mw.a, n);
    createMech($('#mech'), st, { interactive: false, shown, animate: group ? 'all' : animate && mw.a >= 1 && mw.a <= n, label: `Mechanism step ${mw.i + 1}: ${n ? shown + ' of ' + n + ' arrows shown' : 'result'}` });
    $('#mech svg').style.setProperty('--adur', (0.9 / mw.speed) + 's');
    $('#wcap').innerHTML = group ? '<b>Arrows together</b> · ' + esc(st.after) : watchCaption(m, mw.i, mw.a);
    const change = $('#wchange');
    change.innerHTML = n > 1 && m.id !== 'sn2' ? '<p>These arrows describe one step. The separate captions explain electron flow within that step.</p>' : '';
    const inventory=changes[m.id]?.[mw.resultOf ?? (n ? mw.i : mw.i-1)];
    if (inventory) {
      const [formed,broken,charges]=inventory;
      change.innerHTML=`<b>${mw.resultOf!=null || !n ? 'After' : shown ? 'One concerted change' : 'Before'} · Step ${(mw.resultOf ?? (n ? mw.i : mw.i-1))+1}</b>
        <p><strong>Formed</strong> · ${formed} &nbsp; <strong>Broken</strong> · ${broken}</p><p>${charges}</p>`;
      if (mw.resultOf!=null) $('#wcap').innerHTML='<b>After this step.</b> '+esc(m.steps[mw.resultOf].after);
    }
    $('#wgroup').hidden = !n;
    $('#wstart').disabled = !mw.a && !!n && mw.resultOf==null;
    $('#wresult').disabled = !n;
    $('#wgroup').textContent = n > 1 ? 'Show arrows together' : 'Show arrow';
    $('#wsteps').innerHTML = m.steps.map((_, k) => `<span class="${k < mw.i ? 'done' : k === mw.i ? 'on' : ''}"></span>`).join('');
    $('#wplay').textContent = mw.playing ? '⏸ Pause' : atEnd() ? '↺ Replay' : atStop() ? '▶ Continue' : '▶ Play';
    $('#wjump').value = String(mw.i);
    $('#wreplay').hidden = $('#wpredict').hidden = !n;
    $('#wquestion').hidden = true;
    for (const button of $('#wtrans').querySelectorAll('[data-step]')) {
      const active = +button.dataset.step === mw.i && +(button.dataset.arrow || 0) === mw.a;
      if (active) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    }
  };
  const atEnd = () => mw.i === total - 1 && mw.a >= watchPhases(m.steps[mw.i]) - 1;
  const atStop = () => (mw.stepPause || replaying) && mw.a === watchPhases(m.steps[mw.i])-1;
  const forward = () => { if (mw.a < watchPhases(m.steps[mw.i]) - 1) mw.a++; else if (mw.i < total - 1) { mw.i++; mw.a = 0; } else return false; return true; };
  const back = () => { if (mw.a > 0) mw.a--; else if (mw.i > 0) { mw.i--; mw.a = watchPhases(m.steps[mw.i]) - 1; } };
  // How long each phase stays up before playback moves on.
  const dwell = () => { const st = m.steps[mw.i], n = st.arrows.length; return (!n ? 3500 : mw.a === 0 ? 1600 : mw.a <= n ? 2600 : 4200) / mw.speed; };
  const tick = () => {
    if (!mw.playing) return;
    if (document.hidden || !forward()) { stop(); paint(false); return; }
    if (atEnd() || atStop()) stop();
    paint(true);
    if (mw.playing) wTimer = setTimeout(tick, dwell());
  };
  const stop = () => { mw.playing = replaying = false; clearTimeout(wTimer); };
  const play = () => {
    if (mw.playing) { stop(); paint(false); return; }
    if (atEnd()) { mw.i = 0; mw.a = 0; }
    else if (atStop()) forward();
    mw.playing = !atEnd();
    paint(false);
    if (mw.playing) wTimer = setTimeout(tick, dwell());
  };
  const jump = (step,arrow=0) => {
    stop(); mw.i = step; mw.a = arrow;
    paint(false);
    $('#wcap').focus();
    $('#wcap').scrollIntoView({block:'center'});
  };
  $('#wjump').onchange = e => { stop(); mw.i = +e.target.value; mw.a = 0; paint(false); };
  $('#wtrans').onclick = e => {
    const b = e.target.closest('[data-step]');
    if (b) jump(+b.dataset.step, +(b.dataset.arrow||0));
  };
  $('#wreplay').onclick = () => { jump(mw.i); replaying = true; play(); };
  $('#wpredict').onclick = () => {
    const s = m.steps[mw.i];
    const i = mw.a >= s.arrows.length && m.steps[mw.i+1]?.arrows.length ? mw.i+1 : mw.i;
    stop(); mw.i = i; mw.a = 0; paint(false);
    const st = m.steps[i], source = $('#wsource');
    const name = id => {
      const k = st.atoms.findIndex(a => a.id === id);
      return (st.atoms[k].t || 'C') + ' (' + (k+1) + ')';
    };
    const choices = new Map();
    st.atoms.filter(a=>a.lp).forEach(a=>choices.set('lp:'+a.id,'Lone pair on '+name(a.id)));
    st.bonds.forEach(([a,b])=>choices.set('b:'+a+'-'+b, 'Bond '+name(a)+' to '+name(b)));
    source.replaceChildren(new Option('Choose a source',''));
    for (const [key,label] of choices) source.add(new Option(label,key));
    $('#wquestion').hidden = false;
    $('#wprompt').textContent = 'Step '+(i+1)+' · '+st.note;
    source.focus();
    $('#wtry').onclick = () => {
      const uses = f => normalizePlace(f) === normalizePlace(source.value);
      const offered = [st.arrows,...(st.alts||[])].flat().find(([f])=>uses(f));
      $('#wprompt').textContent = !source.value ? 'Pick a lone pair or a bond first.' : offered
        ? 'Correct. '+describeArrow(st,offered)+' Use Replay this step to see the whole change.'
        : 'That pair stays in place in the worked step. Which electrons can form a new bond or leave a breaking one?';
    };
  };
  $('#wplay').onclick = play;
  $('#wstop').onchange = e => { mw.stepPause = e.target.checked; if (!mw.playing) paint(false); };
  $('#wgroup').onclick = () => { stop(); mw.a = m.steps[mw.i].arrows.length; paint(true, true); };
  $('#wstart').onclick = () => { stop(); if (mw.resultOf!=null) mw.i=mw.resultOf; else if (!m.steps[mw.i].arrows.length && mw.i) mw.i--; mw.a = 0; paint(false); };
  $('#wresult').onclick = () => { stop(); const prev=mw.i; if (mw.i < total - 1) { mw.i++; mw.a = 0; } else mw.a = watchPhases(m.steps[mw.i]) - 1; paint(false,false,prev); };
  $('#wnext').onclick = () => { stop(); forward(); paint(false); };
  $('#wprev').onclick = () => { stop(); back(); paint(false); };
  $('#wnexts').onclick = () => { stop(); if (mw.i < total - 1) { mw.i++; mw.a = 0; } paint(false); };
  $('#wprevs').onclick = () => { stop(); if (mw.a === 0 && mw.i > 0) mw.i--; mw.a = 0; paint(false); };
  $('#wspeed').onchange = e => { mw.speed = Number(e.target.value); localStorage.setItem('hs-wspeed', mw.speed); };
  $('#wbig').onchange = e => { mw.big = e.target.checked; localStorage.setItem('hs-wbig', mw.big ? '1' : '0'); $('#wcap').classList.toggle('big', mw.big); };
  keyHandler = e => {
    if (e.target.closest?.('input,select,textarea,button,summary,a,[contenteditable]')) return;
    if (e.key === ' ') { e.preventDefault(); play(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); $('#wnext').click(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); $('#wprev').click(); }
  };
  paint(false);
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden || !mw?.playing) return;
  clearTimeout(wTimer);
  mw.playing = false;
  const play = $('#wplay');
  if (play) play.textContent = '▶ Resume';
});
addEventListener('hashchange', () => { clearTimeout(wTimer); if (mw) mw.playing = false; });

pages.mech = ([id, mode]) => {
  if (id === 'intro') return intro(mode);
  if (!MECHS) return `<h1>⤵ Arrow pushing</h1><p class="muted">Loading mechanisms…</p>`;
  if (id && mode === 'watch') {
    const m = MECHS.find(x => x.id === id); if (!m) return notFound();
    return `<p class="crumbs"><a href="#/mech">Arrow pushing</a> · ${esc(m.kind)}</p><h1>${esc(m.title)}</h1>${mechTabs(m, 'watch')}${watchHTML(m)}`;
  }
  if (!id) {
    const kinds = [...new Set(MECHS.map(m => m.kind))];
    const done = MECHS.filter(m => mechDone(m.id)).length;
    return `<h1>⤵ Arrow pushing</h1>
      <div class="card"><h2>First time drawing arrows?</h2><p>Follow two electron pairs through a proton transfer, then finish a different example.</p>
      <div class="row"><a class="btn pri" href="#/mech/intro">Show me one</a><a class="btn" href="#/mech/intro/try">Let me try</a><a class="btn" href="#/mech/intro/compare">Compare SN2 and E2</a></div></div>
      ${hySays('Electrons flow from where they are (a lone pair or a bond) to where they are wanted (an atom or between two atoms). Tap a source and then a destination, or drag between them.', 'wow', 64)}
      <div class="card howto"><b>How it works</b><ol>
        <li>Tap a <b>lone pair</b> (a pair of dots) or the middle of a <b>bond</b>. The source gets a ring. Use Cancel to start over.</li>
        <li>Tap an <b>atom</b> or a <b>bond</b> where the electrons go. For crowded diagrams, open Choose by name to select both ends.</li>
        <li>Use <b>Inspect atoms</b> to enlarge a label and follow its bonds. Fit restores the whole diagram.</li>
        <li>Draw every arrow for the step, then press <b>Check</b>. To fix one arrow, choose <b>Edit</b>. Both endpoints stay in place until you replace it.</li></ol>
        <p class="muted">${done} of ${MECHS.length} mechanisms finished. Steps you try are also saved as review cards, under Practice.</p>
        ${deckDue('mech')}</div>
      ${kinds.map(k => `<h2>${esc(k)}</h2><div class="grid">${MECHS.filter(m => m.kind === k).map(m => `<a class="tile${mechDone(m.id) ? ' done' : ''}" href="#/mech/${m.id}"><b>${mechDone(m.id) ? '✓ ' : ''}${esc(m.title)}</b><small>${m.steps.filter(s => s.arrows.length).length} step${m.steps.filter(s => s.arrows.length).length > 1 ? 's' : ''} · ${esc(m.summary)}</small></a>`).join('')}</div>`).join('')}`;
  }
  const m = MECHS.find(x => x.id === id);
  if (!m) return notFound();
  if (mcur?.m !== m) mcur = { m, i: 0, revealed: false };
  const st = m.steps[mcur.i], last = mcur.i === m.steps.length - 1, idx = MECHS.indexOf(m), next = MECHS[idx + 1];
  const nArrows = st.arrows.length;
  return `<p class="crumbs"><a href="#/mech">Arrow pushing</a> · ${esc(m.kind)}</p><h1>${esc(m.title)}</h1>${mechTabs(m, 'try')}${NOTES.mech[m.id] ? `<p class="muted ins-small"><b>Conditions:</b> ${esc(NOTES.mech[m.id].conditions)}</p>` : ''}
    <div class="steps">${m.steps.map((_, k) => `<span class="${k < mcur.i ? 'done' : k === mcur.i ? 'on' : ''}"></span>`).join('')}</div>
    <div class="card mechcard"><p class="mnote" tabindex="-1">${esc(st.note)}${nArrows ? ` <span class="tag">${arrowCount(st)}</span>` : ''}</p>
      <div class="term-list" data-term-list="lone pair,nucleophile,electrophile,leaving group"><small>Look up</small></div>
      <div id="mech"></div>
      ${nArrows ? `<div class="row" id="mctl"><button class="pri" id="mcheck">Check</button><button id="mhint">${icon('hint')} Hint</button><button id="mundo">Undo</button><button id="mclear">Clear</button><button id="mshow" class="ghost">${icon('answer')} Show answer</button></div>
      <div id="mfb" aria-live="polite"></div>${diagramKey("mech")}`
      : `<p class="ok">🎉 ${esc(m.summary)}</p>${NOTES.mech[m.id] ? `<p><b>Why this pathway?</b> ${esc(NOTES.mech[m.id].whynot)}</p>` : ''}${hySays(mcur.revealed ? 'Try it again without peeking. Arrows stick better the second time.' : 'Nice pushing. Every mechanism is just these same few moves in a new order.', mcur.revealed ? 'happy' : 'wow', 56)}
         <div class="row">${next ? `<a class="btn pri" href="#/mech/${next.id}">Next: ${esc(next.title)}</a>` : ''}<button id="magain">Do it again</button><a class="btn" href="#/mech/${m.id}/watch">${icon('play')} Watch it</a><a class="btn" href="#/mech">All mechanisms</a>${m.ch ? `<a class="btn" href="#/ch/${m.ch}">Read the topic</a>` : ''}</div>`}
    </div>`;
};
pages.mech.after = async ([id, mode]) => {
  if (id === 'intro') return mountIntro(mode);
  if (!MECHS) { MECHS = await getJSON('data/mechanisms.json'); show(); return; }
  if (id && mode === 'watch') { const m = MECHS.find(x => x.id === id); if (m) watchAfter(m); return; }
  if (!id || !mcur) return;
  const m = mcur.m, st = m.steps[mcur.i];
  const fb = $('#mfb');
  const tally = {};
  const sim = createMech($('#mech'), st, {
    onEdit:()=>fb?.replaceChildren(),
    onSolved: () => {
      $('#mctl').hidden = true;
      if (st.arrows.length) { Log.add({ id: mechCardId(m.id, mcur.i), kind: 'mech', score: !tally.first, extra:{result:tally.first || 'right'} }); scheduleFirst(mechCardId(m.id, mcur.i), tally.first ? 2 : 3); }
      fb.innerHTML = `<p class="ok">✓ ${esc(st.after)}</p><button class="pri" id="mnext">Next step →</button>`;
      $('#mnext').onclick = advance; $('#mnext').focus();
    }
  });
  function advance() {
    mcur.i++;
    if (mcur.i === m.steps.length - 1 && !mcur.revealed) { S.mech ||= {}; S.mech[m.id] = today(); save(); }
    const page=location.hash;
    show().then(()=>{ if (page===location.hash) $('.mechcard .mnote')?.focus(); });
  }
  if (!$('#mcheck')) { const a = $('#magain'); if (a) a.onclick = () => { mcur = null; show(); }; return; }
  linkArrowEdits(fb,sim);
  $('#mcheck').onclick = () => {
    if (sim.resumeEdit()) return;
    const r = sim.check();
    if (!r.wrong && !r.missing) return;
    if (r.items.length) tally.first ||= 'miss'; // Check with nothing drawn isn't a mistake
    fb.innerHTML = arrowFeedback(r, m, mcur.i)+coachCue(arrowCue(r,st));
  };
  $('#mhint').onclick = () => {
    const h = sim.hint(); tally.first ||= 'assisted';
    fb.innerHTML = h ? `<p class="muted">💡 Start at ${esc(h)}. Look for the ring. Where do those electrons want to go?</p>` : '<p class="muted">Every arrow is there. Press Check.</p>';
  };
  $('#mundo').onclick = () => { sim.undo(); fb.innerHTML = ''; };
  $('#mclear').onclick = () => { sim.clear(); fb.innerHTML = ''; };
  $('#mshow').onclick = () => {
    $('#mctl').hidden = true;
    mcur.revealed = true; sim.reveal(); Log.add({ id: mechCardId(m.id, mcur.i), kind: 'mech', score: 0, extra:{result:tally.first || 'revealed'} }); scheduleFirst(mechCardId(m.id, mcur.i), 1);
    fb.innerHTML = `<p class="muted">Here's how the electrons move. ${esc(st.after)}</p><button class="pri" id="mnext">Next step →</button>`;
    $('#mnext').onclick = advance; $('#mnext').focus();
  };
};

// ---- topic paths (js/path.js) ----
// Answers here are logged for Progress and Insights but don't add review cards: the topic's return visits and mixed
// practice bring the same patterns back with different problems.
const itemCard = item => { const id = cardId(item); return cards.find(c => c.id === id); };
const LOGKIND = { mech: 'mech', rxn: 'predict', rank: 'rank' };
// A drill can finish after a retry or a hint. Keep its earliest outcome
// even when the last interaction was a correct solution.
function mountDrill(c,done) {
  let first;
  const work={draft:{},save(){},record(r){first ||= r;}};
  return mountInteractive(c,(g,why,got)=>done(g,why,{
    ...got,result:first || got?.result || (g>=3?'right':'miss')
  }),work);
}
const pathCtx = () => ({ $, S, save, show, today, DATA: PATHS, itemCard, cardBody, mount: mountDrill, flag: cardFlag,
  afterNote: c => c.kind === 'mech' && !c.m.steps[c.i + 1]?.arrows.length && NOTES.mech[c.m.id] ? `<p><b>Why this pathway?</b> ${esc(NOTES.mech[c.m.id].whynot)}</p>` : '',
  record(item, g, got) {
    const c = itemCard(item);
    Log.add({ id: c.id, kind: LOGKIND[c.kind] || 'pair', score: got.result === "right", ...got, extra:{result:got.result} });
    // Every step drawn without being shown: the mechanism counts as finished on its own page too.
    if (c.kind === 'mech' && !S.mech?.[c.m.id]) {
      const last = Object.assign({}, ...Object.values(S.path || {}).map(x => x.last), { [item]: g });
      if (c.m.steps.every((s, i) => !s.arrows.length || last[`mech:${c.m.id}:${i}`] > 1)) { S.mech ||= {}; S.mech[c.m.id] = today(); }
    }
  } });
pages.path = args => Path.render(pathCtx(), args) ?? notFound();
pages.path.after = args => Path.after(pathCtx(), args);
// ---- mixed practice (js/mix.js) ----
let trendIds = null; // card id → problem id, for reading the answer log by pattern
const mixCtx = () => ({ ...pathCtx(), sourceFor:id=>keyDetails(keysForCourse().mixed(id)), TRENDS, chapter,quiz:quizTopic,
  flagProblem:item=>flagButton('Mixed practice '+item),
  recordConcept:(item,grade,got)=>Log.add({id:item,kind:'concept',score:grade>=3,...got,extra:{result:grade>=3?"right":"miss"}}),
  answers: () => { trendIds ||= new Map(TRENDS.flatMap(t => t.items.map(x => [x.startsWith('concept:')?x:cardId(x), x]))); return Log.all().filter(e => trendIds.has(e[1])).map(e => ({ t: e[0], item: trendIds.get(e[1]), ok: !Log.wrong(e) })); } });
pages.mix = args => Mix.render(mixCtx(), args) ?? notFound();
pages.mix.after = args => Mix.after(mixCtx(), args);

// ---- ranking drills ----
let rk = null; // { list, i, order:[], checked }
const rankCats = () => [...new Set(RANKS.map(x => x.cat))];
pages.corrections = ([filter]) => correctionsPage(filter,keysForCourse(),priorItems(S,Log.all()));
let retryRun=null;
pages.rank = ([cat,id]) => {
  if (!RANKS) return `<h1>⇅ Rank it</h1><p class="muted">Loading…</p>`;
  if (!cat) {
    return `<h1>⇅ Rank it</h1>${hySays('Acidity, nucleophilicity, carbocation stability… these trends run all of organic chemistry. Put them in order!', 'happy', 64)}
      <div class="card"><p>Tap the choices in the direction stated. Some comparisons allow a tied pair. The question tells you when that applies. Tap a placed item to take it back.</p>
      <p class="muted">${Object.values(S.rank || {}).filter(Boolean).length} of ${RANKS.length} sets right on the first try.</p>
      <div class="row"><a class="btn pri" href="#/rank/all">Mixed practice</a>${deckDue('rank', false)}</div>
      <p class="note">Sets you try are also saved as review cards, under Practice. <a href="#/corrections">Answer key corrections</a> include unscored retries.</p></div>
      <div class="grid">${rankCats().map(c => { const sets = RANKS.filter(x => x.cat === c), ok = sets.filter(x => S.rank?.[x.id]).length;
        return `<a class="tile" href="#/rank/${encodeURIComponent(c)}"><b>${esc(c)}</b><small>${ok} / ${sets.length} mastered</small><div class="bar"><i style="width:${(100 * ok / sets.length).toFixed(0)}%"></i></div></a>`; }).join('')}</div>`;
  }
  const c = decodeURIComponent(cat);
  if (c==='retry') {
    const item=RANKS.find(x=>x.id===id);
    if (!item || !changeFor(id)) return notFound();
    if (retryRun?.list[0]!==item) retryRun={list:[item],i:0,score:0,unscored:true};
  } else if (!rk || rk.cat !== c) {
    const pool = c === 'all' ? RANKS : RANKS.filter(x => x.cat === c);
    if (!pool.length) return notFound();
    // Unmastered sets first, each group shuffled.
    rk = { cat: c, list: [...shuffle(pool.filter(x => !S.rank?.[x.id])), ...shuffle(pool.filter(x => S.rank?.[x.id]))], i: 0, score: 0 };
  }
  const run=c==='retry'?retryRun:rk;
  if (run.i >= run.list.length) {
    return `<h1>⇅ ${esc(c === 'all' ? 'Mixed practice' : c)}</h1>${hySays(`You ranked ${run.score} of ${run.list.length} sets right on the first try.`, run.score === run.list.length ? 'wow' : 'happy', 64)}
      <div class="row"><button class="pri" id="ragain">Go again</button><a class="btn" href="#/rank">All categories</a></div>`;
  }
  const set = run.list[run.i];
  if (!run.cur || run.cur.id !== set.id) run.cur = { id: set.id, shown: shuffle(set.items.map((x, k) => ({ ...x, k }))), order: [], checked: false, tries: 0 };
  const cur = run.cur;
  const pair=cur.checked && !cur.repair && firstInversion(cur.order,set);
  const wait=pair || (cur.checked && whyPending(set,cur));
  return `<p class="crumbs"><a href="#/rank">Rank it</a> · ${esc(set.cat)} · ${run.unscored?`<a href="#/corrections/${set.id}">Unscored retry</a>`:`${run.i + 1} of ${run.list.length}`}</p>
    <h1 class="rq">${esc(set.q)}</h1>${rankScope(set)}
    <div class="rankwrap${cur.checked?' submitted':''}"><div><h3>Choices</h3><div class="rpool">${cur.shown.map(it => cur.order.includes(it.k) ? '' : `<button data-rk="${it.k}">${esc(it[0])}</button>`).join('') || '<p class="muted">All placed.</p>'}</div></div>
    <div><h3>Your order <small class="muted">${direction(set)}</small></h3><ol class="rorder">${cur.order.map((k, pos) => { const it = set.items[k]; const compare=pair && [pair.start,pair.start+1].includes(pos);
      const st = compare ? 'rank-pair' : cur.checked && !wait ? (placed(set,k,pos) ? 'right' : 'wrong') : '';
      return `<li><button data-rb="${k}" class="${st}" ${cur.checked?'disabled':''}>${compare?'<b>Compare · </b>':''}${esc(it[0])}${cur.checked && !wait?markPosition(set,k,pos):''}${cur.checked && !wait && it[1] ? `<small>${esc(it[1])}</small>` : ''}</button></li>`; }).join('')}${Array(set.items.length - cur.order.length).fill('<li class="slot"></li>').join('')}</ol></div></div>
    <div class="row" ${cur.checked?'hidden':''}><button class="pri" id="rcheck" ${cur.order.length < set.items.length || cur.checked ? 'disabled' : ''}>Check</button>${cur.checked ? '' : '<button id="rreset">Reset</button>'}</div>
    <div id="rfb">${cur.checked ? (pair ? repairHTML(set,pair) : repairResult(set,cur)+
      (whyPending(set,cur) ? whyHTML(set,cur) : whyResult(set,cur)+rankFeedback(set,cur,{unscored:run.unscored}))) : ''}</div>
    ${flagButton('Ranking '+set.id)}`;
};
function repairHTML(set,pair) {
  const a=set.items[pair.before][0],b=set.items[pair.after][0];
  return `<section class="card pair-repair"><h2 tabindex="-1">Compare positions ${pair.start+1} and ${pair.start+2}</h2>
    <p>You placed <b>${esc(a)}</b> before <b>${esc(b)}</b>. The key reverses this pair. Leave the other positions aside for now.</p>
    ${coachCue(({Acidity:'Draw both conjugate bases. Which one stabilizes the negative charge more effectively?',
      Carbocations:'Draw the empty p orbital on each carbocation. Look for adjacent bonds or lone pairs that can donate into it.',
      Basicity:'Locate the lone pair on each base. Is one already delocalized?',
      Nucleophiles:'Check the solvent and the size of the attacking group before comparing charge.',
      'Physical properties':'Compare the intermolecular attractions before looking at molecular size.'})[set.cat])}
    <form id="rank-repair">
      <label for="rank-thought">Which structural difference could put ${esc(b)} first? Explain how it affects the property in the question.</label>
      <textarea id="rank-thought" rows="3" required maxlength="360" aria-describedby="rank-private"></textarea>
      <p id="rank-private" class="note">Self-check only. This note disappears when you retry or move on.</p>
      <div class="row"><button class="pri">Compare my reasoning</button>
        <button type="button" id="rank-unsure">Too close to tell or missing conditions</button></div>
    </form></section>`;
}
function repairResult(set,cur) {
  if (!cur.repair) return '';
  const {after,before,text}=cur.repair;
  const item=i=>`<b>${esc(set.items[i][0])}</b>${set.items[i][1]?' · '+esc(set.items[i][1]):''}`;
  const good=NOTES.rankwhy?.[set.id];
  return `<section class="card pair-repair"><h2 tabindex="-1">Just this pair</h2>
    <p>In the key, ${item(after)} comes before ${item(before)}.</p>
    ${text?`<p><b>Your reasoning</b> · ${esc(text)}</p>`:
      '<p>These two entries are in different groups under the stated assumptions. Similar measurements or different conditions can make a pair hard to separate. If the prompt leaves out a deciding condition, flag this ranking for review.</p>'}
    ${!whyPending(set,cur) && good?`<p><b>Factors in this set</b> · ${good.map(id=>esc(NOTES.factors[id])).join(' · ')}</p>`:''}
    </section>`;
}
// Rank and justify: after the first check, pick what mainly decides the order (before the explanation shows).
const whyPending = (set, cur) => NOTES.rankwhy?.[set.id] && cur.tries === 1 && cur.why == null;
function whyHTML(set, cur) {
  const ok = rankCorrect(set,cur.order), good = NOTES.rankwhy[set.id];
  const others=distractors(set).filter(f=>!good.includes(f) && NOTES.factors[f]);
  cur.whyOpts ||= shuffle([good[0], ...shuffle(others).slice(0,3)]);
  return `<div class="card justify"><p class="${ok ? 'ok' : 'no'}">${ok ? '✓ Order right.' : 'Not quite.'} <b>${esc(reasonQuestion(set))}</b></p>
    <div class="choices col">${cur.whyOpts.map(f => `<button data-why="${f}">${esc(NOTES.factors[f])}</button>`).join('')}</div></div>`;
}
function whyResult(set, cur) {
  if (cur.why == null || !NOTES.rankwhy?.[set.id]) return '';
  const good = NOTES.rankwhy[set.id], ok = good.includes(cur.why);
  const sentence=id=>esc(NOTES.factors[id].replace(/[.]+$/,''))+'.';
  return `<p class="${ok ? 'ok' : 'no'}"><b>${ok ? '✓ Correct reason' : 'Review your reasoning'}</b> · ${sentence(cur.why)}${ok?'':`<br>Look for this factor · ${sentence(good[0])}`}</p>`;
}
function rankFeedback(set, cur, { buttons = true, gaveUp = false, unscored = false } = {}) {
  const ok = !gaveUp && rankCorrect(set,cur.order);
  return `<div class="card"><p class="${ok ? 'ok' : 'no'}">${ok ? '✓ Correct order.' : gaveUp ? 'Compare your attempt with the reference order.' : `Not quite: ${cur.order.filter((k, p) => placed(set,k,p)).length} of ${set.items.length} in the right place.`}</p>
    ${ok ? '' : `<p><b>Reference order</b></p><ol class="rcorrect">${set.items.map(it => `<li>${esc(it[0])}${it[1] ? ` <small class="muted">${esc(it[1])}</small>` : ''}</li>`).join('')}</ol>`}
    ${tieNote(set)}<p>${esc(set.why)}</p>
    ${buttons?keyDetails(keysForCourse().get(rankCardId(set.id))):''}
    ${unscored?'<p class="note">This retry leaves your score and review dates unchanged.</p>':''}
    ${buttons ? `<div class="row">${ok ? '' : '<button id="rretry">Try again</button>'}${unscored?`<a class="btn pri" id="rreturn" href="#/corrections/${set.id}">Back to the correction</a>`:'<button class="pri" id="rnext">Next →</button>'}</div>` : ''}</div>`;
}
pages.rank.after = async ([cat]) => {
  if (!RANKS) { RANKS = await getJSON('data/rankings.json'); show(); return; }
  if (!cat) return;
  const a = $('#ragain'); if (a) { a.onclick = () => { rk = null; show(); }; return; }
  const run=cat==='retry'?retryRun:rk;
  if (!run || !$('#rcheck')) return;
  const set = run.list[run.i], cur = run.cur;
  app.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { cur.order.push(Number(b.dataset.rk)); show(); });
  app.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => { if (cur.checked) return; cur.order = cur.order.filter(k => k !== Number(b.dataset.rb)); show(); });
  const r = $('#rreset'); if (r) r.onclick = () => { cur.order = []; show(); };
  if ($('#rank-repair')) {
    const repair=text=>{
      cur.repair={...firstInversion(cur.order,set),text};
      show();
    };
    const box=$('#rank-thought');
    box.oninput=()=>box.setCustomValidity('');
    $('#rank-repair').onsubmit=e=>{
      e.preventDefault();
      if (box.value.trim()) repair(box.value.trim());
      else {box.setCustomValidity('Enter a reason or select the uncertainty option.');box.reportValidity();}
    };
    $('#rank-unsure').onclick=()=>repair('');
    $('.pair-repair h2').focus();return;
  }
  app.querySelectorAll('[data-why]').forEach(b => b.onclick = () => {
    cur.why = b.dataset.why;
    const good = NOTES.rankwhy[set.id];
    if (!run.unscored) Log.add({ id: 'why:' + set.id, kind: 'rankwhy', score: good.includes(cur.why), given: cur.why, want: good[0] });
    show();
  });
  if ($('[data-why]')) { ($('.pair-repair h2') || $('[data-why]')).focus(); return; }
  $('#rcheck').onclick = () => {
    cur.checked = true; cur.tries++;
    const ok = rankCorrect(set,cur.order);
    if (run.unscored) { show(); return; }
    S.rank ||= {};
    if (cur.tries === 1) Log.add({ id: rankCardId(set.id), kind: 'rank', score: ok, extra:{result:ok?'right':'miss'}, given: cur.order.join(','), want: set.items.map((_, i) => i).join(',') });
    if (cur.tries === 1) { if (ok) rk.score++; if (ok || !(set.id in S.rank)) S.rank[set.id] = ok; save(); scheduleFirst(rankCardId(set.id), ok ? 3 : 1); }
    show();
  };
  const rt = $('#rretry'); if (rt) rt.onclick = () => { cur.checked = false; cur.order = []; delete cur.repair; show(); };
  $('#rreturn')?.focus();
  const n = $('#rnext'); if (n) { n.onclick = () => { rk.i++; rk.cur = null; show(); }; n.focus(); }
};

// ---- Aromatic or not? Classify each ring as aromatic, antiaromatic or nonaromatic ----
let aro = null; // { list, i, score, pick }
const AROCLS = [['aromatic', 'Aromatic'], ['antiaromatic', 'Antiaromatic'], ['nonaromatic', 'Nonaromatic']];
pages.aromatic = () => {
  const all = NOTES.aromatic || [];
  if (!all.length) return `<h1>⬡ Aromatic or not?</h1><p class="muted">Loading…</p>`;
  if (!aro) aro = { list: [...shuffle(all.filter(x => !S.aro?.[x.id])), ...shuffle(all.filter(x => S.aro?.[x.id]))], i: 0, score: 0, pick: null };
  if (aro.i >= aro.list.length) return `<h1>⬡ Aromatic or not?</h1>${hySays(`${aro.score} of ${aro.list.length} right.`, aro.score === aro.list.length ? 'wow' : 'happy', 64)}
    <div class="row"><button class="pri" id="aroagain">Go again</button><a class="btn" href="#/ch/17">Topic 17</a></div>`;
  const x = aro.list[aro.i], done = aro.pick != null, ok = aro.pick === x.answer;
  return `<p class="crumbs"><a href="#/ch/17">Topic 17</a> · Aromatic or not? · ${aro.i + 1} of ${aro.list.length}</p>
    <div class="card"><p class="muted ins-small">Aromatic: cyclic, flat, a p orbital on every ring atom, 4n + 2 π electrons. Antiaromatic: the same but 4n. Anything else is nonaromatic.</p>
      <figure class="aro-mol">${molImg(x.smiles, x.name, 200)}</figure><p class="q" style="text-align:center">${esc(x.name)}</p>
      <div class="choices">${AROCLS.map(([k, l]) => `<button data-aro="${k}"${done ? ' disabled' : ''} class="${done && k === x.answer ? 'right' : done && k === aro.pick ? 'wrong' : ''}">${l}</button>`).join('')}</div>
      ${done && x.pi != null && aro.pi == null ? `<p id="aroq" class="${ok ? 'ok' : 'no'}">${ok ? '✓ Right.' : `✗ It's ${x.answer}.`} Now: how many π electrons are in the ring's p-orbital system?</p>
        <div class="choices">${[2, 4, 6, 8, 10].map(v => `<button data-aropi="${v}" aria-describedby="aroq">${v}</button>`).join('')}</div>` : ''}
      ${done && (x.pi == null || aro.pi != null) ? `<p id="arores" class="${ok ? 'ok' : 'no'}">${ok ? '✓ Right.' : `✗ It's ${x.answer}.`}${x.pi != null ? ` ${aro.pi === x.pi ? '✓' : '✗'} ${x.pi} π electrons.` : ''} ${esc(x.why)}</p><div class="row"><button class="pri" id="aronext" aria-describedby="arores">Next →</button>${flagButton('Aromatic ' + x.id)}</div>` : ''}</div>`;
};
pages.aromatic.after = () => {
  const a = $('#aroagain'); if (a) { a.onclick = () => { aro = null; show(); }; return; }
  const x = aro?.list[aro.i]; if (!x) return;
  app.querySelectorAll('[data-aro]').forEach(b => b.onclick = () => {
    if (aro.pick != null) return;
    aro.pick = b.dataset.aro; const ok = aro.pick === x.answer;
    if (ok) aro.score++;
    S.aro ||= {}; if (ok || !(x.id in S.aro)) S.aro[x.id] = ok; save();
    Log.add({ id: 'aro:' + x.id, kind: 'aro', score: ok, given: aro.pick, want: x.answer });
    show();
  });
  app.querySelectorAll('[data-aropi]').forEach(b => b.onclick = () => {
    aro.pi = Number(b.dataset.aropi);
    Log.add({ id: 'aro:' + x.id + ':pi', kind: 'aro', score: aro.pi === x.pi, given: String(aro.pi), want: String(x.pi) });
    show();
  });
  const n = $('#aronext'); if (n) { n.onclick = () => { aro.i++; aro.pick = null; aro.pi = null; show(); }; n.focus(); }
  else app.querySelector('[data-aropi]')?.focus();
};

// ---- Reagent roles: name the role, choose the reagent, or predict what it does (roles and conditions in reagents.json) ----
let rr = null; // { mode, scope, qs, i, score, pick }
const RRMODES = [['mix', 'Mixed'], ['role', 'Name the role'], ['pick', 'Choose the reagent'], ['does', 'Predict the transformation']];
const RRSCOPE = [['org2', 'Org II (topics 16–25)'], ['all', 'All reagents']];
const rrPool = scope => reagents.filter(r => r.role && (scope === 'all' || (r.ch >= 16 && r.ch <= 25)));
function rrQuestions(mode, scope, n = 12) {
  const pool = rrPool(scope), seen = S.rr || {};
  // Unseen and last-missed reagents first, then the rest.
  const order = [...shuffle(pool.filter(r => !seen[r.r])), ...shuffle(pool.filter(r => seen[r.r]))].slice(0, n);
  const roles = [...new Set(pool.map(x => x.role))];
  return order.map((r, k) => {
    const m = mode === 'mix' ? ['role', 'pick', 'does'][k % 3] : mode;
    if (m === 'role') return { m, r, right: r.role, opts: shuffle([r.role, ...shuffle(roles.filter(x => x !== r.role)).slice(0, 3)]) };
    // Distractors: two with the same role where possible (the tempting ones), then any others; never the same text.
    const val = x => m === 'pick' ? x.r : x.does, used = new Set([r.r, r.does]), dist = [];
    const take = (list, upTo) => { for (const x of list) { if (dist.length >= upTo) return; if (used.has(x.r) || used.has(x.does)) continue; used.add(x.r); used.add(x.does); dist.push(val(x)); } };
    const same = shuffle(pool.filter(x => x.role === r.role)), other = shuffle(pool.filter(x => x.role !== r.role));
    take(same, 2); take(other, 3); take(same, 3);
    return { m, r, right: val(r), opts: shuffle([val(r), ...dist]) };
  });
}
pages.roles = () => {
  if (!reagents?.length) return `<h1>⚗ Reagent roles</h1><p class="muted">Loading…</p>`;
  const head = `<h1>⚗ Reagent roles</h1>`;
  if (!rr?.qs) {
    const m = rr?.mode || 'mix', sc = rr?.scope || 'org2';
    return `${head}${hySays('Every reagent has a job: hydride source, oxidant, base, carbon nucleophile… Know the job and you can predict the product.', 'happy', 64)}
      <div class="card"><p class="q">What to practice</p>
        <div class="choices">${RRMODES.map(([k, l]) => `<button data-rrmode="${k}" class="${k === m ? 'right' : ''}" aria-pressed="${k === m}">${l}</button>`).join('')}</div>
        <div class="choices">${RRSCOPE.map(([k, l]) => `<button data-rrscope="${k}" class="${k === sc ? 'right' : ''}" aria-pressed="${k === sc}">${l} (${rrPool(k).length})</button>`).join('')}</div>
        <div class="row"><button class="pri" id="rrgo">Start 12 questions</button><a class="btn" href="#/reagents">Reagent table</a></div>
        <p class="muted ins-small">Name the role: what job does the reagent do? Choose the reagent: which one makes this change? Predict the transformation: what does this reagent do? Each answer shows the usual conditions.</p></div>`;
  }
  if (rr.i >= rr.qs.length) return `${head}${hySays(`${rr.score} of ${rr.qs.length} right.`, rr.score === rr.qs.length ? 'wow' : 'happy', 64)}
    <div class="row"><button class="pri" id="rragain">Go again</button><button id="rrsetup">Change settings</button><a class="btn" href="#/reagents">Reagent table</a></div>`;
  const q = rr.qs[rr.i], done = rr.pick != null, ok = rr.pick === q.right, r = q.r;
  const prompt = q.m === 'role' ? `What role does <b>${esc(r.r)}</b> play?` : q.m === 'pick' ? `Which reagent does this? <span class="rrdoes">${esc(r.does)}</span>` : `What does <b>${esc(r.r)}</b> do?`;
  return `<p class="crumbs"><a href="#/reagents">Reagents</a> · Reagent roles · ${rr.i + 1} of ${rr.qs.length} · ${RRMODES.find(x => x[0] === q.m)[1]}</p>
    <div class="card"><p class="q">${prompt}</p>
      <div class="choices rrchoices">${q.opts.map((o, k) => `<button data-rr="${k}"${done ? ' disabled' : ''} class="${done && o === q.right ? 'right' : done && o === rr.pick ? 'wrong' : ''}">${esc(o)}${done?answerMark(o===q.right,o===rr.pick):''}</button>`).join('')}</div>
      ${done ? `<p id="rrres" class="${ok ? 'ok' : 'no'}">${ok ? '✓ Right.' : '✗ Not quite.'} <b>${esc(r.r)}</b>: ${esc(r.role.toLowerCase())}. ${esc(r.does)}</p>
        <p class="ins-small">Conditions: ${esc(r.conditions)} <a href="#/ch/${r.ch}">Topic ${r.ch}</a></p>
        <div class="row"><button class="pri" id="rrnext" aria-describedby="rrres">Next →</button>${flagButton('Reagent roles: ' + r.r)}</div>` : ''}</div>`;
};
pages.roles.after = () => {
  app.querySelectorAll('[data-rrmode]').forEach(b => b.onclick = () => { rr = { ...rr, mode: b.dataset.rrmode }; show(); });
  app.querySelectorAll('[data-rrscope]').forEach(b => b.onclick = () => { rr = { ...rr, scope: b.dataset.rrscope }; show(); });
  const go = $('#rrgo'); if (go) { go.onclick = () => { const mode = rr?.mode || 'mix', scope = rr?.scope || 'org2'; rr = { mode, scope, qs: rrQuestions(mode, scope), i: 0, score: 0, pick: null }; show(); }; return; }
  const ag = $('#rragain'); if (ag) ag.onclick = () => { rr = { ...rr, qs: rrQuestions(rr.mode, rr.scope), i: 0, score: 0, pick: null }; show(); };
  const su = $('#rrsetup'); if (su) su.onclick = () => { rr = { mode: rr.mode, scope: rr.scope }; show(); };
  const q = rr?.qs?.[rr.i]; if (!q) return;
  app.querySelectorAll('[data-rr]').forEach(b => b.onclick = () => {
    if (rr.pick != null) return;
    rr.pick = q.opts[Number(b.dataset.rr)]; const ok = rr.pick === q.right;
    if (ok) rr.score++;
    S.rr ||= {}; S.rr[q.r.r] = ok; save();
    Log.add({ id: `rr:${q.m}:${reagentId(q.r.r)}`, kind: 'rr', score: ok, given: rr.pick, want: q.right });
    show();
  });
  const n = $('#rrnext'); if (n) { n.onclick = () => { rr.i++; rr.pick = null; show(); }; n.focus(); }
};

// ---- MO builder: fill the π molecular orbitals of a conjugated system (Hückel energies, generated) ----
// Linear chain of n p orbitals: E = α + 2β·cos(kπ/(n+1)). Ring of n: E = α + 2β·cos(2πk/n) (the Frost circle).
// β is negative, so a larger cosine means a lower (more bonding) orbital. Nothing here is stored content.
const MOSYS = [
  ['ethene', 'ethene', 2, 2, false], ['allylc', 'allyl cation', 3, 2, false], ['allylr', 'allyl radical', 3, 3, false], ['allyla', 'allyl anion', 3, 4, false],
  ['butadiene', '1,3-butadiene', 4, 4, false], ['pentadienylc', 'pentadienyl cation', 5, 4, false], ['hexatriene', '1,3,5-hexatriene', 6, 6, false],
  ['cpropc', 'cyclopropenyl cation', 3, 2, true], ['cbd', 'cyclobutadiene (if flat)', 4, 4, true], ['cpc', 'cyclopentadienyl cation', 5, 4, true],
  ['cpa', 'cyclopentadienyl anion', 5, 6, true], ['benzene', 'benzene', 6, 6, true], ['tropylium', 'tropylium cation', 7, 6, true], ['cot', 'cyclooctatetraene (if flat)', 8, 8, true],
];
function moOrbitals(n, cyc) {
  const xs = Array.from({ length: n }, (_, i) => cyc ? 2 * Math.cos(2 * Math.PI * i / n) : 2 * Math.cos((i + 1) * Math.PI / (n + 1)));
  const orbs = xs.map((x, i) => ({ x: Math.round(x * 1000) / 1000, k: i })).sort((a, b) => b.x - a.x);
  // Levels: orbitals with the same energy (degenerate).
  orbs.forEach((o, i) => { o.lvl = i && orbs[i - 1].x === o.x ? orbs[i - 1].lvl : (i ? orbs[i - 1].lvl + 1 : 0); });
  return orbs;
}
function moFill(orbs, e) {
  const fill = orbs.map(() => 0), lv = [...new Set(orbs.map(o => o.lvl))];
  for (const L of lv) {
    const ix = orbs.map((o, i) => o.lvl === L ? i : -1).filter(i => i >= 0);
    for (const i of ix) if (e > 0) { fill[i]++; e--; } // Hund: one in each first
    for (const i of ix) if (e > 0) { fill[i]++; e--; }
  }
  return fill;
}
let mo = null;
pages.mo = () => {
  if (!mo) mo = { list: shuffle(MOSYS), i: 0, score: 0 };
  if (mo.i >= mo.list.length) return `<h1>π MO builder</h1>${hySays(`${mo.score} of ${mo.list.length} without a slip.`, 'wow', 64)}<div class="row"><button class="pri" id="moagain">Go again</button><a class="btn" href="#/ch/16">Topic 16</a></div>`;
  const [id, name, n, e, cyc] = mo.list[mo.i];
  mo.cur ||= { id, orbs: moOrbitals(n, cyc), fill: Array(n).fill(0), phase: 'fill', slips: 0, msg: '' };
  const c = mo.cur, W = 380, H = 300, cx = 190, y = x => 150 + 60 * x;
  // Orbital positions: on the Frost polygon for rings, side by side per level for chains.
  const pos = c.orbs.map(o => {
    if (cyc) { const th = 2 * Math.PI * o.k / n; return { x: cx + 120 * Math.sin(th), y: 150 + 120 * Math.cos(th) }; }
    const same = c.orbs.filter(q => q.lvl === o.lvl), j = same.indexOf(o);
    return { x: cx + (j - (same.length - 1) / 2) * 70, y: y(o.x) };
  });
  const arrows = f => f === 2 ? '↑↓' : f === 1 ? '↑' : '';
  const marks = c.homo != null || c.lumo != null;
  const svg = `<svg class="mosvg" viewBox="0 0 ${W} ${H}" role="group" aria-label="π molecular orbital energy diagram for ${esc(name)}">
    <text x="8" y="16" class="molab">energy ↑</text><line x1="20" x2="${W - 20}" y1="150" y2="150" class="moalpha"/><text x="${W - 22}" y="145" text-anchor="end" class="molab">α (nonbonding)</text>
    ${cyc ? `<circle cx="${cx}" cy="150" r="120" class="mofrost"/><polygon points="${pos.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" class="mofrost"/>` : ''}
    ${c.orbs.map((o, i) => { const p = pos[i], tag = c.homo === i ? 'HOMO' : c.lumo === i ? 'LUMO' : '';
      return `<g class="moorb${tag ? ' mark' : ''}"><line x1="${p.x - 22}" x2="${p.x + 22}" y1="${p.y}" y2="${p.y}"/>
        <text x="${p.x}" y="${p.y - 6}" text-anchor="middle" class="moe">${arrows(c.fill[i])}</text>
        ${tag ? `<text x="${p.x + 26}" y="${p.y + 4}" class="molab">${tag}</text>` : ''}
        <rect x="${p.x - 26}" y="${p.y - 22}" width="52" height="30" class="mohit" data-orb="${i}" tabindex="0" role="button" aria-label="Orbital ${i + 1} from the bottom, ${c.fill[i]} electrons"/></g>`; }).join('')}
  </svg>`;
  const placed = c.fill.reduce((a, b) => a + b, 0);
  const prompt = { fill: `Tap an orbital to add an electron (tap again to add a second, a third time to empty it). Place all ${e} π electrons. <b>${placed} of ${e} placed.</b>`,
    homo: 'Now tap the <b>HOMO</b>, the highest occupied orbital.', lumo: 'Now tap the <b>LUMO</b>, the lowest unoccupied orbital.',
    q: cyc ? 'Flat and fully conjugated: is this ring <b>aromatic</b> or <b>antiaromatic</b>?' : 'How many <b>nodes</b> does the HOMO have?', done: '' }[c.phase];
  const qbtns = c.phase !== 'q' ? '' : `<div class="choices">${(cyc ? ['Aromatic', 'Antiaromatic'] : Array.from({ length: n }, (_, k) => String(k))).map(v => `<button data-moq="${v}">${v}</button>`).join('')}</div>`;
  return `<p class="crumbs"><a href="#/ch/16">Topic 16</a> · π MO builder · ${mo.i + 1} of ${mo.list.length}</p>
    <div class="card"><h2 style="margin-top:0">${esc(name)} <small class="muted">${n} p orbitals, ${e} π electrons</small></h2>
      <p class="muted ins-small">${cyc ? 'For a ring, the orbitals sit at the corners of the ring drawn point-down inside a circle (a Frost circle).' : 'For a chain, the lowest orbital has no nodes, and each orbital up adds one.'} Orbitals below the line are bonding, on it nonbonding, above it antibonding.</p>
      ${svg}<p>${prompt}</p>${qbtns}<p id="momsg" aria-live="polite">${c.msg}</p>
      <div class="row">${c.phase === 'fill' ? '<button class="pri" id="mocheck">Check filling</button><button id="moclear">Clear</button>' : ''}${c.phase === 'done' ? `<button class="pri" id="monext">Next →</button>` : ''}</div></div>`;
};
pages.mo.after = () => {
  const ag = $('#moagain'); if (ag) { ag.onclick = () => { mo = null; show(); }; return; }
  const c = mo.cur, [id, , n, e, cyc] = mo.list[mo.i], right = moFill(c.orbs, e);
  const lvOf = i => c.orbs[i].lvl;
  const tap = i => {
    if (c.phase === 'fill') { c.fill[i] = (c.fill[i] + 1) % 3; c.msg = ''; return show(); }
    if (c.phase === 'homo') {
      const top = Math.max(...c.orbs.map((o, k) => right[k] ? o.lvl : -1));
      if (lvOf(i) === top) { c.homo = i; c.phase = 'lumo'; c.msg = '<span class="ok">✓ That\'s the HOMO.</span>'; }
      else { c.slips++; c.msg = '<span class="no">Not that one: find the highest orbital that has any electrons.</span>'; }
      return show();
    }
    if (c.phase === 'lumo') {
      const low = Math.min(...c.orbs.map((o, k) => right[k] === 0 ? o.lvl : 99));
      if (lvOf(i) === low && right[i] === 0) { c.lumo = i; c.phase = 'q'; c.msg = '<span class="ok">✓ That\'s the LUMO.</span>'; }
      else { c.slips++; c.msg = '<span class="no">Not that one: find the lowest orbital with no electrons at all.</span>'; }
      return show();
    }
  };
  app.querySelectorAll('[data-orb]').forEach(r => { r.onclick = () => tap(Number(r.dataset.orb)); r.onkeydown = ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); tap(Number(r.dataset.orb)); } }; });
  const ck = $('#mocheck'); if (ck) ck.onclick = () => {
    const placed = c.fill.reduce((a, b) => a + b, 0);
    if (placed !== e) { c.msg = `<span class="no">${placed} placed; this system has ${e} π electrons.</span>`; return show(); }
    const lv = [...new Set(c.orbs.map(o => o.lvl))];
    const ok = lv.every(L => { const ix = c.orbs.map((o, k) => o.lvl === L ? k : -1).filter(k => k >= 0);
      return ix.map(k => c.fill[k]).sort().join() === ix.map(k => right[k]).sort().join(); });
    if (ok) { c.fill = right.slice(); c.phase = 'homo'; c.msg = '<span class="ok">✓ Filled from the bottom up' + (lv.some(L => c.orbs.filter(o => o.lvl === L).length > 1 && c.orbs.some((o, k) => o.lvl === L && right[k] === 1)) ? ', with one electron in each orbital of the same energy before any pair (Hund\'s rule).' : '.') + '</span>'; }
    else { c.slips++; c.msg = '<span class="no">Not quite. Fill the lowest orbitals first, two electrons each. Orbitals with the same energy get one electron each before any gets a second.</span>'; }
    show();
  };
  const cl = $('#moclear'); if (cl) cl.onclick = () => { c.fill.fill(0); c.msg = ''; show(); };
  app.querySelectorAll('[data-moq]').forEach(b => b.onclick = () => {
    let ok, why;
    if (cyc) { const want = e % 4 === 2 ? 'Aromatic' : 'Antiaromatic'; ok = b.dataset.moq === want;
      why = want === 'Aromatic' ? `Every bonding orbital is full and nothing is left over: ${e} = 4n + 2. That closed shell is aromatic.` : `${e} = 4n: the last two electrons sit unpaired in two orbitals of the same energy. That open shell is antiaromatic.`; }
    else { const k = c.orbs[c.homo].lvl, want = String(k); ok = b.dataset.moq === want;
      why = `The HOMO is orbital ${k + 1} from the bottom, so it has ${k} node${k === 1 ? '' : 's'}.`; }
    if (!ok) c.slips++;
    c.msg = `<span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'} ${why}</span>`; c.phase = 'done';
    Log.add({ id: 'mo:' + id, kind: 'mo', score: c.slips === 0 });
    if (c.slips === 0) mo.score++;
    show();
  });
  const nx = $('#monext'); if (nx) { nx.onclick = () => { mo.i++; mo.cur = null; show(); }; nx.focus(); }
};

let workshopModule, worksheetModule;
pages.workshop = async ([id]) => {
  if (id==='sheet') return (worksheetModule=await import('./worksheet.js')).sheet();
  workshopModule ||= await import('./workshop.js');
  if (!id) return workshopModule.overview(S,today());
  return skills.some(s=>s.id===id)?'<div id="skill-lab"></div>':notFound();
};
pages.workshop.after = ([id])=>{
  if (id==='sheet') return worksheetModule.bindSheet();
  const skill=skills.find(s=>s.id===id);
  if (skill) workshopModule.mount($('#skill-lab'),skill,{S,save,day:today,record:Log.add,flag:flagButton});
};
let chairModule;
pages.chairs = async () => (chairModule = await import('./chairs.js')).render();
pages.chairs.after = () => chairModule.mount();
let changeModule;
pages.changes = async () => (changeModule = await import('./changes.js')).render();
pages.changes.after = () => changeModule.mount(app,Log.add);
let butaneModule;
pages.butane = async () => (butaneModule = await import('./butane.js')).render();
pages.butane.after = () => butaneModule.mount();

// ---- Energy diagrams ----
let energyModule;
pages.energy = async () => {
  energyModule ||= await import('./energy.js');
  return '<h1>Energy diagrams</h1><div id="energy"></div>';
};
pages.energy.after = ([id]) => {
  if (!NOTES.energy?.length) { $('#energy').textContent='Diagrams unavailable. Check your connection and retry.'; return; }
  energyModule.lesson($('#energy'),NOTES.energy,MECHS,id,Log.add,flagButton);
};

// ---- reactions: predict the product, and multi-step synthesis ----
// The same local toolkit draws and checks reaction structures. Only load it on demand.
// An image data URL keeps the generated SVG isolated and supports the site's text alternatives.
customElements.define('mol-figure', class extends HTMLElement {
  async connectedCallback() {
    if (this.querySelector('img')) return;
    const { size,lookup } = this.dataset;
    let {smiles}=this.dataset;
    let mol;
    try {
      if (lookup) smiles=(await localName(lookup))?.smiles;
      if (!smiles) return;
      let svg=(await drawing(smiles).catch(()=>null))?.svg;
      if (!this.isConnected) return;
      if (!svg) {
        // Keep the text alternative on Today if a drawing chunk is unavailable.
        if (this.closest('.motd')) return;
        const sp=await import('./spec.js'),rd=await sp.loadRDKit();
        if (!this.isConnected) return;
        mol=rd.get_mol(smiles);
        if (!mol?.is_valid()) return;
        svg=mol.get_svg(Number(size),Number(size));
      }
      const img = new Image(Number(size), Number(size));
      img.alt = this.textContent; img.className = 'molimg';
      img.src = svgURL(svg);
      this.replaceChildren(img);
    } catch { /* Keep the structure in words when the toolkit is unavailable. */ }
    finally { mol?.delete(); }
  }
});
const molImg = (smi, alt, size = 180) => `<mol-figure data-smiles="${esc(smi)}" data-size="${size}" style="width:${size}px">${esc(structAlt(smi, alt))}</mol-figure>`;
function predictHTML(x,reference=false) {
  return `<dialog class="pk-dialog" aria-label="Expanded drawing area"></dialog>
    <div class="pk-task"><div class="pk-heading"><p class="crumbs">${esc(x.type)}${x.ch ? ` · <a href="#/ch/${x.ch}">topic ${x.ch}</a>` : ''}</p><button type="button" id="pkexpand" aria-haspopup="dialog">Expand editor</button></div>
    <div class="rxnrow"><figure>${molImg(x.start, x.sname)}<figcaption>${esc(x.sname)}</figcaption></figure>
      <div class="rxnarrow"><span>${reference?`<a id="pk-reference" href="#/reagents/for/${esc(x.id)}" aria-label="Look up reagents for ${esc(x.reagents)}" title="Open reagent reference">${esc(x.reagents)}</a>`:esc(x.reagents)}</span><svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8h112M106 2l10 6-10 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></div>
      <figure class="qmark" id="pkprod"><span>?</span><figcaption>major product</figcaption></figure></div>
    <p class="q">${esc(x.prompt || 'Draw the major organic product.')}</p>
    <p class="note">${x.geometry ? 'Two checks · draw the connectivity, then select the geometry.' : 'Connectivity only · no stereochemistry score.'}</p>
    <div id="pksk"></div>${x.geometry ? geometryChoices() : ''}
    <div class="row" id="pkctl"><button class="pri" id="pkcheck">Check drawing</button><button id="pkhint">${icon('hint')} Hint</button><button id="pkshow" class="ghost">${icon('answer')} Show answer</button></div><div id="pkhints"></div>
    <div id="pkfb" aria-live="polite" tabindex="-1"></div></div>`;
}
// done(suggestedGrade, why): first try right → Good, right after a miss → Hard, shown or three misses → Again.
function predictHints(x) {
  // Reagents named in the problem that the reagent table knows: what each one does.
  const known = reagents.filter(r => { const name = r.r.split(' (')[0].trim(); return name.length > 1 && x.reagents.includes(name); })
    .sort((a, b) => b.r.length - a.r.length).slice(0, 2);
  const first = x.why.split(/(?<=\.)\s/)[0];
  return [
    known.length ? `What the reagents do: ${known.map(r => `<b>${esc(r.r.split(' (')[0])}</b>: ${esc(r.does)}`).join(' ')}` : `Reaction type: <b>${esc(x.type)}</b>. What does that do to the starting material?`,
    `The key idea: ${esc(first)}`,
  ];
}
function mountPredict(x, done, work) {
  const draft = work?.draft || {}, fb = $('#pkfb'), controls = $('#pkctl'), check = $('#pkcheck');
  let { misses = 0, hints = 0 } = draft, over = false;
  const sk = createSketcher($('#pksk'), graph => { draft.graph = graph; work?.save(); }, draft.graph);
  // Move the same live controls into a native modal. This preserves the draft
  // and undo stack, and keeps keyboard focus inside until Escape or collapse.
  const panel = $('.pk-task'), dialog = $('.pk-dialog'), expand = $('#pkexpand');
  const collapse = () => {
    if (dialog.open) dialog.close();
    dialog.after(panel);
    expand.textContent = 'Expand editor';
    expand.setAttribute('aria-haspopup', 'dialog');
    expand.focus({ preventScroll:true });
  };
  dialog.oncancel = e => { e.preventDefault(); collapse(); };
  expand.onclick = () => {
    if (dialog.open) return collapse();
    dialog.append(panel);
    expand.removeAttribute('aria-haspopup');
    expand.textContent = 'Collapse editor';
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  const feedback = () => fb.scrollIntoView({ block:'nearest' });
  const radios = app.querySelectorAll('[name=geometry]');
  for (const r of radios) {
    r.checked = r.value === draft.geometry;
    r.onchange = () => { draft.geometry = r.value; work?.save(); };
  }
  // Hints in stages: what the reagents do, then the key idea; the answer itself stays behind Show answer.
  const ladder = predictHints(x);
  $('#pkhints').innerHTML = ladder.slice(0, hints).map(t => `<p class="muted">💡 ${t}</p>`).join('');
  $('#pkhint').disabled = hints >= ladder.length;
  $('#pkhint').onclick = () => {
    if (over || hints >= ladder.length) return;
    $('#pkhints').insertAdjacentHTML('beforeend', `<p class="muted">💡 ${ladder[hints++]}</p>`);
    draft.hints = hints; work?.record('assisted'); work?.save();
    $('#pkhints').scrollIntoView({ block:'nearest' });
    if (hints >= ladder.length) $('#pkhint').disabled = true;
  };
  const finish = (ok, msg) => {
    if (dialog.open) collapse();
    expand.hidden = true;
    over = true; controls.hidden = true;
    for (const r of radios) r.disabled = true;
    $('#pksk').inert = true;
    const product = x.geometry === 'Z' ? 'CC/C=C\\CC' : x.geometry === 'E' ? 'CC/C=C/CC' : x.product;
    $('#pkprod').outerHTML = `<figure>${molImg(product, x.geometry ? x.geometry + '-3-hexene' : 'Product')}<figcaption>${x.geometry ? x.geometry + '-3-hexene' : 'product'}</figcaption></figure>`;
    const wn = NOTES.predict[x.id];
    fb.innerHTML = `${msg}${x.geometry ? geometryFeedback(x.geometry) : ''}<p>${esc(x.why)}</p>${wn ? `<p><b>Why not something else?</b> ${esc(wn)}</p>` : ''}${x.stereo ? `<p class="note">${esc(x.stereo)}</p>` : ''}`;
    feedback();
    const helped = misses || hints;
    done(ok ? (helped ? 2 : 3) : 1, ok ? (misses ? 'Right after a miss, so Hard is suggested.' : hints ? 'Right with a hint, so Hard is suggested.' : 'Right on the first try, so Good is suggested.') : 'Not this time, so Again is suggested: it comes back soon.');
  };
  $('#pkshow').onclick = () => { if (!over) { work?.record('revealed'); finish(false, '<p class="muted">Here is the major product.</p>'); } };
  $('#pkcheck').onclick = async () => {
    if (over) return;
    const geometry = draft.geometry;
    if (x.geometry && !geometry) {
      fb.innerHTML = '<p class="no">Choose E or Z before submitting.</p>';
      radios[0].focus(); return;
    }
    check.disabled = true;
    fb.innerHTML = '<p class="muted">Checking on this device…</p>';
    const checked = await examine(sk);
    check.disabled = false;
    if (over || !controls.isConnected) return;
    if (geometry !== draft.geometry) { fb.textContent = 'Your choice changed. Submit again.'; return; }
    if (checked.status !== 'valid') { fb.textContent = checked.message; feedback(); return; }
    const { smiles:smi } = checked;
    const { hit, correct, note } = judgePrediction(x, checked, geometry);
    work?.record(correct ? 'right' : 'miss', [smi, geometry].filter(Boolean).join(' · '), note);
    if (hit >= 0 && !correct) {
      misses++; draft.misses = misses; work?.save();
      return finish(false, '<p class="no">Connectivity correct. The alkene geometry is reversed.</p>');
    }
    if (hit === 0) return finish(true, '<p class="ok">✓ That\'s the major product.</p>');
    if (hit > 0) return finish(true, '<p class="ok">✓ That\'s one of the products. The page shows the other one.</p>');
    draft.misses = ++misses; work?.save();
    fb.innerHTML = `<p class="no">${esc(note)} ${misses < 3 ? 'Edit your drawing and try again.' : ''} <a href="#/mol/${encodeURIComponent('smiles:' + smi)}" target="_blank">See what you drew</a></p>`;
    if (misses >= 3) finish(false, fb.innerHTML);
    else feedback();
  };
}
function synthHTML(x) {
  return `<p class="crumbs">Synthesis${x.ch ? ` · <a href="#/ch/${x.ch}">topic ${x.ch}</a>` : ''}</p><h3 style="margin-top:0">${esc(x.title)}</h3>
    <div class="rxnrow"><figure>${molImg(x.start, x.sname, 150)}<figcaption>${esc(x.sname)}</figcaption></figure>
      <div class="rxnarrow"><span>${x.steps.length} step${x.steps.length > 1 ? 's' : ''}</span><svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8h112M106 2l10 6-10 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></div>
      <figure>${molImg(x.target, x.tname, 150)}<figcaption>${esc(x.tname)}</figcaption></figure></div>
    <ol class="synsteps" id="synsteps"></ol><div id="synfb" aria-live="polite"></div>`;
}
// The synthesis steps (reagent, mechanism family, stereochemistry) live in js/synth.js, loaded on first use.
let synMod = null;
const synthMod = async () => synMod ||= await import('./synth.js');
function mountSynth(x, done, work) {
  const host = $('#synsteps');
  return synthMod().then(m => host?.isConnected && m.mountSynth(x, done, synthCtx(), work));
}

async function toNotebook(entry) { const nb = await import('./notebook.js'); location.hash = '#/notebook/' + nb.add(entry); }
function addOwnCard(front, back, ch = 0) { front = front.trim(); back = back.trim(); if (!front || !back || S.own.some(o => o.front === front)) return false; S.own.push({ front, back, ch }); save(); buildCards(); updateDue(); return true; }
const synthCtx = () => ({ esc, hySays, flagButton, app, show, molImg, RXN, chapter, rxnCardId, scheduleFirst, shuffle, reagents, toNotebook, addOwnCard,
  synthData: () => synthMod().then(m => m.load()), mechList: async () => MECHS ||= await getJSON('data/mechanisms.json') });
pages.studio = async args => (await (await synthMod()).render(args, synthCtx())) ?? notFound();
pages.studio.after = async args => (await synthMod()).after(args, synthCtx());
pages.retro = async args => (await (await synthMod()).renderRetro(args, synthCtx())) ?? notFound();
pages.retro.after = async args => (await synthMod()).afterRetro(args, synthCtx());
pages.notebook = async args => (await Notebook.render(args, synthCtx())) ?? notFound();
pages.notebook.after = args => Notebook.after(args, synthCtx());
let rxq = null; // { mode, list, i, score }
pages.rxn = ([mode, id]) => {
  if (!RXN) return `<h1>⚗ Reactions</h1><p class="muted">Loading…</p>`;
  if (!mode) {
    const pd = RXN.predict.filter(x => S.rxn?.[x.id]).length, sd = RXN.synth.filter(x => S.rxn?.[x.id]).length;
    const topics = [...new Set(RXN.predict.map(x => x.ch))].sort((a, b) => a - b);
    return `<h1>⚗ Reactions</h1>${hySays('Starting material, reagents… what comes out? Then put whole routes together, one step at a time.', 'happy', 64)}
      <div class="grid"><a class="tile" href="#/rxn/predict"><b>🧪 Predict the product</b><small>${RXN.predict.length} problems. Draw the major product; it's checked by structure. ${pd} right on the first try.</small></a>
        <a class="tile" href="#/rxn/synth"><b>🛠 Synthesis</b><small>${RXN.synth.length} routes, ${RXN.synth.reduce((n, x) => n + x.steps.length, 0)} steps. Pick the reagent for each step. ${sd} solved cleanly.</small></a>
        <a class="tile" href="#/studio"><b>🧭 Synthesis studio</b><small>Each route forward, backward and with its reasons; open retrosynthesis under a constraint; your synthesis notebook.</small></a></div>
      <div class="row">${deckDue('rxn', false)} ${deckDue('synth', false)}</div>
      <h2>Predict by topic</h2><div class="grid">${topics.map(t => { const xs = RXN.predict.filter(x => x.ch === t), ok = xs.filter(x => S.rxn?.[x.id]).length;
        return `<a class="tile" href="#/rxn/predict/${t}"><b>${t}. ${esc(chapter(t)?.title || '')}</b><small>${ok} / ${xs.length}</small><div class="bar"><i style="width:${(100 * ok / xs.length).toFixed(0)}%"></i></div></a>`; }).join('')}</div>
      <p class="note">Problems you try are also saved as review cards, under Practice. Product drawings are checked on your device using RDKit.</p>`;
  }
  const key = mode + ':' + (id || '');
  if (!rxq || rxq.key !== key) {
    // id is a topic number, or (from the finder) one problem's id, which then comes first.
    const one = id && isNaN(Number(id)) ? (mode === 'synth' ? RXN.synth : RXN.predict).find(x => x.id === id) : null;
    const pool = mode === 'synth' || one ? (mode === 'synth' ? RXN.synth : RXN.predict).filter(x => !one || x.ch === one.ch) : RXN.predict.filter(x => !id || x.ch === Number(id));
    if (!pool.length) return notFound();
    const rest = pool.filter(x => x !== one);
    rxq = { key, mode, list: [...(one ? [one] : []), ...shuffle(rest.filter(x => !S.rxn?.[x.id])), ...shuffle(rest.filter(x => S.rxn?.[x.id]))], i: 0, score: 0 };
  }
  const label = mode === 'synth' ? 'Synthesis' : id ? `Predict · topic ${rxq.list[0]?.ch ?? id}` : 'Predict the product';
  if (rxq.i >= rxq.list.length) return `<h1>⚗ ${label}</h1>${hySays(`${rxq.score} of ${rxq.list.length} right on the first try.`, 'wow', 64)}<div class="row"><button class="pri" id="rxagain">Go again</button><a class="btn" href="#/rxn">All reactions</a></div>`;
  const x = rxq.list[rxq.i];
  return `<p class="crumbs"><a href="#/rxn">Reactions</a> · ${rxq.i + 1}/${rxq.list.length}</p>
    <div class="card">${mode === 'synth' ? synthHTML(x) : predictHTML(x,true)}<div id="rxnext" hidden class="row"><button class="pri" id="rxn">Next →</button>${flagButton((mode === 'synth' ? 'Synthesis ' : 'Predict ') + x.id)}</div></div>`;
};
pages.rxn.after = async ([mode]) => {
  if (!RXN) { RXN = await getJSON('data/reactions.json'); buildCards(); show(); return; }
  if (!mode) return;
  const a = $('#rxagain'); if (a) { a.onclick = () => { rxq = null; show(); }; return; }
  const x = rxq.list[rxq.i];
  let first;
  const work={draft:{},record(result){first ||= result;},save(){}};
  if ($('#pk-reference')) $('#pk-reference').addEventListener('click',e=>{
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    work.draft.hints=Math.max(1,work.draft.hints || 0);
    work.record('assisted');
  });
  (mode === 'synth' ? mountSynth : mountPredict)(x, g => {
    first ||= g===3?'right':'miss';
    if (first!=='right' && g===3) g=2;
    Log.add({ id: rxnCardId(x.id), kind: mode === 'synth' ? 'synth' : 'predict', score: first==='right', extra:{result:first} });
    S.rxn ||= {}; if (!(x.id in S.rxn) || g === 3) S.rxn[x.id] = g === 3; if (g === 3) rxq.score++; save();
    scheduleFirst(rxnCardId(x.id), g);
    $('#rxnext').hidden = false; $('#rxn').onclick = () => { rxq.i++; show(); }; $('#rxn').focus({ preventScroll: true });
  },work);
};

// ---- insights ----
// What your mistakes have in common (inspage.js lays it out, insights.js does the statistics). Each card is described
// by its topic, its deck, and for the interactive decks its mechanism type, reaction type or ranking category.
const reagentId = name => cardId(`What does this reagent do? ${name}`);
const cardOf = itemId => cards.find(c => c.id === itemId);
const nameOf = itemId => itemId.startsWith('name:') ? names.find(n => n.name === itemId.slice(5)) : null;
// Spectroscopy log items are spec:<skill>:<item>; each skill is a facet Insights can single out (such as "IR: carbonyl type").
const SPEC_SKILLS = { measured:['Measured mass spectra',14,'measured'], nmr: ['¹H NMR assignment', 15, 'nmr'], count1h: ['counting ¹H signals', 15, 'count'], count13c: ['counting ¹³C signals', 15, 'count'],
  ircarbonyl: ['IR: carbonyl type', 14, 'ir'], irxh: ['IR: O–H and N–H', 14, 'ir'], irother: ['IR: other bands', 14, 'ir'], msn: ['MS: nitrogen rule', 14, 'ms'],
  mshal: ['MS: Cl and Br patterns', 14, 'ms'], msloss: ['MS: common losses', 14, 'ms'], dou: ['degrees of unsaturation', 14, 'ms'], sid: ['structure ID puzzles', 15, 'sid'] };
function describeItem(itemId) {
  const f = [], topic = ch => { const c = chapter(ch); if (c) f.push(['ch' + ch, `topic ${ch}: ${c.title}`, 'topic']); };
  if (itemId.startsWith('why:')) { const set = RANKS?.find(r => r.id === itemId.slice(4)); const w = NOTES.rankwhy?.[itemId.slice(4)];
    if (set) f.push(['rc:' + set.cat, `rankings: ${set.cat.toLowerCase()}`, 'rankcat']); if (w) f.push(['rw:' + w[0], `reasons: ${NOTES.factors[w[0]].split(':')[0].toLowerCase()}`, 'reason']);
    f.push(['deck:why', 'ranking reasons', 'deck']); return { features: f }; }
  if (/^(sf|ss|sb|sr|ro):/.test(itemId)) { const [p, sid, k] = itemId.split(':'), x = RXN?.synth.find(s => s.id === sid);
    if (x) topic(x.ch); f.push(['deck:' + p, { sf: 'synthesis: mechanism families', ss: 'synthesis: stereochemistry', sb: 'synthesis: working backward', sr: 'synthesis: reasons (self-graded)', ro: 'open retrosynthesis' }[p], 'deck']); return { features: f }; }
  if (itemId.startsWith('sug:')) { topic(24); f.push(['deck:sugar', 'sugars drill', 'deck']); return { features: f }; }
  if (itemId.startsWith('aa:')) { topic(25); f.push(['deck:amino', 'amino acids drill', 'deck']); return { features: f }; }
  if (itemId.startsWith('spec:')) { const k = itemId.split(':')[1], sk = SPEC_SKILLS[k]; if (sk) { topic(sk[1]); f.push(['deck:spec', 'spectroscopy drills', 'deck'], ['sp:' + k, 'spectroscopy: ' + sk[0], 'specskill']); } return { features: f }; }
  if (itemId.startsWith('mo:')) { topic(16); f.push(['deck:mo', 'MO builder', 'deck']); return { features: f }; }
  if (itemId.startsWith('concept:')) { const t=TRENDS.find(t=>t.items.includes(itemId)); if(t) topic(t.ch); return {features:f}; }
  if (itemId.startsWith('skill:')) { const s=skills.find(s=>s.id===itemId.split(':')[1]); if (s) topic(s.ch); return {features:f}; }
  if (itemId.startsWith('en:')) { topic(({barriers:6,sn1:7,sn2:7,hbr:8,hydration:8,eas:12,brabs:6,clabs:6,ionize:7})[itemId.slice(3)] || 16); f.push(['deck:energy', 'energy diagrams', 'deck']); return { features: f }; }
  if (itemId.startsWith('rr:')) { const r = reagents.find(x => reagentId(x.r) === itemId.split(':')[2]); if (r) { topic(r.ch); f.push(['role:' + r.role, `reagent roles: ${r.role.toLowerCase()}`, 'reagrole']); }
    f.push(['deck:rr', 'reagent roles', 'deck']); return { features: f }; }
  if (itemId.startsWith('aro:')) { topic(17); f.push(['deck:aro', 'aromatic or not', 'deck']); const a = NOTES.aromatic?.find(x => x.id === itemId.slice(4).split(':')[0]); if (a) f.push(['aro:' + a.answer, `${a.answer} rings`, 'aroclass']); return { features: f }; }
  const n = nameOf(itemId);
  if (n) { topic(n.ch); f.push(['sk:' + n.skill, `naming and drawing: ${n.skill}`, 'naming']); return { features: f }; }
  const c = cardOf(itemId); if (!c) return { features: [] };
  if (c.ch) topic(c.ch);
  if (c.deck !== 'own') f.push(['deck:' + c.deck, DECKS[c.deck].toLowerCase(), 'deck']);
  if (c.kind === 'mech') f.push(['mk:' + c.m.kind, `${c.m.kind.toLowerCase()} mechanisms`, 'mechkind']);
  if (c.kind === 'rxn' && c.x.type) f.push(['rt:' + c.x.type, `${c.x.type} reactions`, 'rxntype']);
  if (c.kind === 'pair') f.push(['pk:' + c.x.k[0], `pairs decided by: ${c.x.k[0][0].toLowerCase() + c.x.k[0].slice(1)}`, 'pairkey']);
  if (c.kind === 'rank') f.push(['rc:' + c.set.cat, `rankings: ${c.set.cat.toLowerCase()}`, 'rankcat']);
  return { features: f };
}
const cut = (t, n = 56) => t.length > n ? t.slice(0, n - 1) + '…' : t;
function itemLabel(itemId) {
  if (itemId.startsWith('name:')) return itemId.slice(5);
  if (itemId.startsWith('why:')) { const set = RANKS?.find(r => r.id === itemId.slice(4)); return set ? cut('Why? ' + set.q) : itemId; }
  if (/^(sf|ss|sb|sr):/.test(itemId)) { const [p, sid, k] = itemId.split(':'), x = RXN?.synth.find(s => s.id === sid);
    return cut(`${{ sf: 'Family', ss: 'Stereo', sb: 'Backward', sr: 'Reasons' }[p]}: ${x ? x.title : sid}${k ? `, step ${Number(k) + 1}` : ''}`); }
  if (itemId.startsWith('ro:')) return 'Retrosynthesis: ' + itemId.slice(3);
  if (itemId.startsWith('sug:')) return 'Sugars: ' + itemId.slice(4).split(':')[0];
  if (itemId.startsWith('aa:')) return 'Amino acids: ' + itemId.slice(3).split(':')[0];
  if (itemId.startsWith('spec:')) { const [, k, id, sub] = itemId.split(':'), m = SPEC?.find(x => x.id === id); return cut(`${SPEC_SKILLS[k]?.[0] || 'Spectra'}: ${m ? m.name : id}${sub ? ' (' + sub + ')' : ''}`); }
  if (itemId.startsWith('mo:')) return 'MO builder: ' + (MOSYS.find(x => x[0] === itemId.slice(3))?.[1] || itemId.slice(3));
  if (itemId.startsWith('concept:')) return TRENDS.find(t=>t.questions?.[itemId])?.questions[itemId].prompt || 'Mixed practice';
  if (itemId.startsWith('skill:')) return skills.find(s=>s.id===itemId.split(':')[1])?.title || 'Guided lesson';
  if (itemId.startsWith('en:')) return 'Energy diagram: ' + (NOTES.energy?.find(x => x.id === itemId.slice(3))?.title || itemId.slice(3));
  if (itemId.startsWith('aro:')) return 'Aromatic? ' + (NOTES.aromatic?.find(x => x.id === itemId.slice(4).split(':')[0])?.name || itemId.slice(4));
  if (itemId.startsWith('pka:')) return 'pKa: ' + itemId.slice(4);
  if (itemId.startsWith('rr:')) { const r = reagents.find(x => reagentId(x.r) === itemId.split(':')[2]); return cut('Reagent roles: ' + (r ? r.r : itemId.slice(3))); }
  const c = cardOf(itemId); if (!c) return itemId;
  if (c.kind === 'mech') return `${c.m.title}, step ${c.i + 1}`;
  if (c.kind === 'rxn') return `${c.x.sname} + ${c.x.reagents}`;
  if (c.kind === 'synth') return `${c.x.sname} → ${c.x.tname}`;
  if (c.kind === 'rank') return cut(`${c.set.cat}: ${c.set.q}`);
  if (c.deck === 'reagent') return c.front.replace('What does this reagent do? ', '');
  return cut(c.front.replace(/<[^>]+>/g, ''));
}
function itemHref(itemId) {
  if (itemId.startsWith('name:')) return '#/mol/' + encodeURIComponent(itemId.slice(5));
  if (itemId.startsWith('why:')) { const set = RANKS?.find(r => r.id === itemId.slice(4)); return set ? '#/rank/' + encodeURIComponent(set.cat) : null; }
  if (itemId.startsWith('aro:')) return '#/aromatic';
  if (itemId.startsWith('rr:')) return '#/roles';
  if (/^(sf|ss|sb|sr):/.test(itemId)) { const [p, sid] = itemId.split(':'); return `#/studio/${sid}/${p === 'sb' ? 'back' : p === 'sr' ? 'why' : 'fwd'}`; }
  if (itemId.startsWith('ro:')) return '#/retro/' + itemId.slice(3);
  if (itemId.startsWith('sug:draw:')) return '#/drawsugar';
  if (itemId.startsWith('sug:')) return '#/sugars';
  if (itemId.startsWith('aa:')) return '#/amino';
  if (itemId.startsWith('spec:measured:')) return '#/spec/measured/'+encodeURIComponent(itemId.split(':')[2]);
  if (itemId.startsWith('spec:')) return '#/spec/' + (SPEC_SKILLS[itemId.split(':')[1]]?.[2] || '');
  if (itemId.startsWith('mo:')) return '#/mo';
  if (itemId.startsWith('concept:')) return '#/mix/'+(TRENDS.find(t=>t.items.includes(itemId))?.id || '');
  if (itemId.startsWith('skill:')) return '#/workshop/'+encodeURIComponent(itemId.split(':')[1]);
  if (itemId.startsWith('en:')) return '#/energy/'+encodeURIComponent(itemId.slice(3));
  const c = cardOf(itemId); if (!c) return null;
  return c.deck === 'pair' ? '#/path/' + c.ch : c.kind === 'mech' ? '#/mech/' + c.m.id : c.kind === 'rank' ? '#/rank/' + encodeURIComponent(c.set.cat) : c.kind === 'rxn' || c.kind === 'synth' ? '#/rxn'
    : c.deck === 'reagent' ? '#/reagents' : c.ch ? '#/ch/' + c.ch : null;
}
// Rankings: the pairs you put the wrong way round (the higher one placed below the lower one), across every set.
function rankSwaps(answers) {
  const m = new Map(); let n = 0;
  for (const a of answers) {
    if (a.kind !== 'rank' || !a.wrong || !a.given) continue;
    const set = cardOf(a.id)?.set, order = a.given.split(',').map(Number); if (!set || order.length !== set.items.length) continue;
    n++;
    for (let i = 0; i < order.length; i++) for (let j = i + 1; j < order.length; j++) if (band(set,order[i]) > band(set,order[j])) {
      const hi = set.items[order[j]][0], lo = set.items[order[i]][0], k = set.id + '|' + hi + '|' + lo, b = m.get(k) || { set, hi, lo, n: 0 }; b.n++; m.set(k, b);
    }
  }
  return { n, pairs: [...m.values()].sort((a, b) => b.n - a.n) };
}
function insightsExtras(answers) {
  const rs = rankSwaps(answers);
  return `<div class="card"><h2>Rankings put the wrong way round</h2>${rs.n ? `<p class="ins-small muted">From ${rs.n} ranking${rs.n === 1 ? '' : 's'} you got wrong on the first try: each pair you placed upside down, most often first.</p>
    <table class="ins-tbl"><thead><tr><th>Should come first</th><th>You put it below</th><th>Ranking</th><th>Times</th></tr></thead><tbody>${rs.pairs.slice(0, 8).map(p => `<tr><td>${esc(p.hi)}</td><td>${esc(p.lo)}</td><td class="ins-small"><a href="#/rank/${encodeURIComponent(p.set.cat)}">${esc(p.set.cat)}</a></td><td>${p.n}</td></tr>`).join('')}</tbody></table>`
    : '<p class="muted">No ranking wrong on the first try yet. Rank it shows these.</p>'}</div>`;
}
// Two reagents side by side: what each one does.
function compareReagents(a, b) {
  const side = x => { const r = reagents.find(r => r.r === x); return `<div><b>${esc(x)}</b>${r ? `<p class="ins-small">${linkMols(esc(r.does))}</p>${r.ch ? `<p class="ins-small"><a href="#/ch/${r.ch}">Topic ${r.ch}</a></p>` : ''}` : ''}</div>`; };
  return `<div class="ins-cmp">${side(a)}${side(b)}</div>`;
}
// Review these: the items' started cards, as a review session right now (it counts as a normal review).
function practiceItems(items) {
  const want = new Set(items), list = cards.filter(c => want.has(c.id) && S.cards[c.id]?.reps);
  if (!list.length) return 0;
  clearReviewHistory();
  session = { key: 'insights:', queue: shuffle(list).slice(0, 60), done: 0, scopeOk: c => want.has(c.id) };
  location.hash = '#/review/insights';
  return list.length;
}
let insMod = null;
const insSite = () => ({ app, esc, recent: answers=>recentMistakes(answers,cardOf,itemLabel,itemHref), describe: describeItem, label: itemLabel, href: itemHref, lang: '',
  family: { topic: 'Topics', deck: 'Kinds of card', mechkind: 'Mechanism types', rxntype: 'Reaction types', rankcat: 'Ranking categories', reagrole: 'Reagent roles', pairkey: 'What decides a pair', naming: 'Naming skills', time: 'Time of day', session: 'Long sessions' },
  kind: { q: 'Review: topic questions', g: 'Review: reagents', o: 'Review: my cards', m: 'Review: arrow pushing', k: 'Review: rankings', x: 'Review: predict the product', s: 'Review: synthesis', p: 'Review: compare and choose',
    mech: 'Arrow pushing', pair: 'Compare and choose', rank: 'Rank it', predict: 'Predict the product', synth: 'Synthesis', name: 'Naming', draw: 'Drawing', reagent: 'Reagent quizzes (games)', pka: 'pKa Duel', aro: 'Aromatic or not?', mo: 'MO builder', energy: 'Energy diagrams', rr: 'Reagent roles', sugar: 'Sugars drill', amino: 'Amino acids drill', sfam: 'Synthesis: mechanism family', sst: 'Synthesis: stereochemistry', sback: 'Synthesis: backward', reason: 'Synthesis reasons (self-graded)', retro: 'Open retrosynthesis' },
  intro: 'What your mistakes have in common: topics, mechanism and reaction types, ranking categories, naming skills, time of day and more, from every answer you give (reviews, arrow pushing, rankings, reactions, naming, drawing and games).',
  examples: 'groups you miss more often than your mix of exercises predicts (elimination mechanisms, say, or one topic), reagents you mix up, the pairs you rank upside down',
  isItem: x => reagents.some(r => r.r === x), itemOf: x => reagents.some(r => r.r === x) ? reagentId(x) : null, compare: compareReagents, extras: insightsExtras, practice: practiceItems });
// ---- Sugars and Amino acids drills (js/bio.js, data/bio.json; loaded on first use) ----
let bioMod = null, BIO = null;
const bioCtx = () => ({ esc, hySays, flagButton, app, show, Log });
for (const w of ['sugars', 'amino']) {
  pages[w] = async () => { [bioMod, BIO] = await Promise.all([bioMod || import('./bio.js'), BIO || requestFile('data/bio.json')]); return bioMod.render(w, BIO, bioCtx()); };
  pages[w].after = () => bioMod?.after(w, BIO, bioCtx());
}
pages.drawsugar = async () => { [bioMod, BIO] = await Promise.all([bioMod || import('./bio.js'), BIO || requestFile('data/bio.json')]); return bioMod.renderDraw(BIO, bioCtx()); };
pages.drawsugar.after = () => bioMod?.afterDraw(BIO, bioCtx());
// Spectra: ¹H NMR, signal counts, IR, mass spec and structure-ID puzzles (js/specpage.js and js/spec.js; RDKit.js loads
// from vendor/ only on these pages).
let specMod = null, SPEC = null;
const specSite = () => ({ spectra: SPEC, app, show, S, save, Log, hySays, flagButton, createSketcher, scheduleFirst: (id, g) => scheduleFirst(sidCardId(id), g) });
let measuredPage, measuredData;
pages.spec = async args => {
  if (args[0]==='evidence') return Evidence.indexHTML(cards);
  if (args[0]==='measured') {
    const [page,data]=await Promise.all([measuredPage || import('./measured-page.js'),measuredData || requestFile('data/measured.json')]);
    if (!measuredData) page.validate(data);
    measuredPage=page;
    measuredData=data;
    return measuredPage.render(measuredData,specSite(),args[1]);
  }
  specMod ||= await import('./specpage.js');
  return specMod.render(specSite(),args);
};
pages.spec.after = args => {
  if (args[0]==='measured') return measuredPage.mount(measuredData,specSite());
  if (args[0]!=='evidence') return specMod?.after(specSite(),args);
};
// Build a molecule (js/build.js, data/build.json).
let buildMod = null, BUILD = null;
pages.build = async () => { [buildMod, BUILD] = await Promise.all([buildMod || import('./build.js'), BUILD || requestFile('data/build.json')]); return buildMod.render(BUILD, { esc, app }); };
pages.build.after = () => buildMod?.after(BUILD, { esc, app, molImg });
// Course map, study plan and mock exams (js/course.js, loaded on these pages only).
let courseMod = null, COURSE = null;
const courseCtx = () => ({ app, esc, rich, hySays, S, save, show, guide, cards, MECHS, RXN, RANKS, DATA: COURSE, runSet, mechTried, today,
  log: () => Log.all(), weakIds: async () => {
    const I = await import('./insights.js'), answers = I.prepare(Log.all(), Log.wrong);
    return I.readiness(answers).ready ? [...new Set(I.patterns(answers, describeItem).filter(t => t.sig && t.z > 0).flatMap(t => t.missed))].filter(id => S.cards[id]?.reps) : [];
  } });
for (const w of ['course', 'plan', 'mock']) {
  pages[w] = async args => { [courseMod, COURSE] = await Promise.all([courseMod || import('./course.js'), COURSE || requestFile('data/course-maps.json')]); return courseMod.render(w, courseCtx(), args); };
  pages[w].after = args => courseMod?.after(w, courseCtx(), args);
}
pages.insights = async ([p]) => { insMod ||= await import('./inspage.js'); return insMod.render(insSite(), p); };
pages.insights.after = () => insMod?.after(insSite());

// ---- flags and how content is checked ----
// No chemist has reviewed the content, so each item says what a machine did check, and flags carry
// enough (the page, your last answer) for a fix. Flags stay here until sent from the Feedback page, copied or reported on GitHub.
const CHECKS = {
  Spectra: 'Machine-checked: each name and structure give the same InChIKey (OPSIN and RDKit), integrations add up to the formula, splitting follows n+1 from the structure, every shift lies in its textbook region, about 25 familiar compounds land within 0.3 ppm of typical values, signal counts match classic answers, and puzzle drawings are compared by InChI. Model spectra are calculated from tables. The measured comparison uses eight Empa peak lists from MassBank with individual source records. The build verifies the records, peak counts and instrument settings. An independent chemistry review of the lesson is pending.',
  Mechanism: 'Machine-checked: every arrow starts and ends on a real atom, lone pair or bond, and the bonds the arrows make and break match the next picture.',
  Comparison: 'Partly machine-checked: every structure has the right formula and four bonds to each carbon. Which pathway wins, and why, was written for this site and has not been reviewed by a chemist.',
  Predict: 'Machine-checked: the drawing is checked locally against the connectivity block of each accepted InChIKey. The two 3-hexyne reductions also require a separate E/Z choice. The chemistry itself has not been reviewed by a chemist.',
  Synthesis: 'Machine-checked: each step leads to the next, the last one is the target, the wrong reagent choices differ from the right one, every step has a mechanism family and a stereochemistry from fixed lists with wrong choices that differ from the answer, and backward decoys are never a real precursor of that product in any route. The families, stereochemistry, reasons and disconnections were written for this site and have not been reviewed by a chemist. Your own reasons are self-graded.',
  Retrosynthesis: 'Machine-checked: every intermediate in the key has an InChIKey, every starting material meets the constraint, every route ends at the target and uses only the cards on offer. Your drawings are compared by InChIKey; a route not in our key is never marked wrong. The routes were written for this site and have not been reviewed by a chemist.',
  Ranking: 'Machine-checked: where numbers are shown, they run in the order of the answer. Use the stated reference conditions. Some pairs are graded as equivalent. Approximate values still need independent chemical review.',
  Name: 'Machine-checked: the name and the structure give the same InChIKey (through OPSIN and PubChem).',
  Draw: 'RDKit checks connectivity locally. Drawing the correct connectivity does not demonstrate stereochemical accuracy.',
  Energy: 'Machine-checked: every answer is computed from the diagram itself (highest peak, valleys, lower barrier, lower product). The energies are illustrative.',
  Aromatic: 'Partly machine-checked: every ring written in aromatic notation is marked aromatic. The rest, and the reasons, were written for this site and have not been reviewed by a chemist.',
  Reagent: 'Partly machine-checked: every reagent has one of a fixed list of roles and its usual conditions, and wrong choices never repeat the right answer. The roles and descriptions were written for this site and have not been reviewed by a chemist.',
  Sugars: 'Machine-checked: every answer is computed from the stored configuration of each sugar (D or L from the last stereocenter, mirror images, Haworth up or down, epimers differing at one center), and wrong choices never repeat the right one. The sugar list and linkages were written for this site and have not been reviewed by a chemist.',
  Amino: 'Machine-checked: charges and isoelectric points are computed from cited pKa values (Wikipedia, CC BY-SA 4.0), charge questions use only pH values at least 1.5 units from every pKa, and a pI within 0.1 counts as right. Enzyme cuts are computed by rule. Not reviewed by a chemist.',
  Card: 'Written for this site. Text answers can\'t be machine-checked, and no chemist has reviewed them yet.',
  Topic: 'Written for this site. No chemist has reviewed it yet.',
};
const checkKind = where => Object.keys(CHECKS).find(k => where.startsWith(k)) || 'Card';
const flagged = where => S.flags.find(f => f.where === where.slice(0, 160));
function flagButton(where) {
  const f = flagged(where), k = checkKind(where);
  return `<span class="flagwrap">${f ? `<span class="muted">You flagged this (${esc(f.at)}).</span>` : `<button class="link" data-flag="${esc(where)}">Flag a mistake</button>`}<a class="checknote" href="#/about/checks" title="${esc(CHECKS[k])}">How this is checked</a></span>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-flag]'); if (!b) return;
  const w = b.closest('.flagwrap');
  w.innerHTML = `<input type="text" placeholder="What looks wrong? (optional)" style="width:16rem"> <button class="link">Save flag</button>`;
  const inp = w.querySelector('input'); inp.focus();
  const done = () => {
    S.flags.push({where:b.dataset.flag.slice(0,160),note:inp.value.trim().slice(0,300),at:new Date().toLocaleDateString('en-CA')});
    save(); w.innerHTML = `<span class="muted">Flagged and saved in this browser. <a href="#/feedback" data-sendflag="${S.flags.length - 1}">Send it to the site’s owner</a> now, or later from <a href="#/about/checks">About</a>.</span>`;
  };
  w.querySelector('button').onclick = done;
  inp.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); done(); } };
});
// ---- feedback ----
pages.feedback = () => Feedback.page(show).html;
pages.feedback.after = () => Feedback.page(show).bind(app);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-sendflag]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  Feedback.pick(a.dataset.sendflag === 'all' ? [...S.flags] : [S.flags[a.dataset.sendflag]].filter(Boolean));
});

// ---- router ----
const notFound = () => `<h1>Not found</h1>${hySays("I'm good at hiding, but this page is even better at it.", 'peek', 80)}<p><a href="#/learn">Back to topics</a></p>`;
let keyHandler = null;
// ---- Finder: Ctrl+K (or ⌘K, or /) from any page jumps to a topic, mechanism, problem, ranking or page ----
const PAGES = [['#/', 'Today'],['#/spec/measured','Model vs. measured · experimental mass spectra · isotopes · halogens · MassBank'],['#/corrections','Answer key corrections · errata and unscored retries'],['#/chains','Parent chain and numbering · name branched alkanes'],['#/changes','What changed? Resonance, equilibrium and rotation'],['#/spec/evidence','Spectral evidence · IR and NMR'],['#/workshop','Guided lessons'],['#/workshop/sheet','Printable worksheet'],...skills.map(s=>[skillRoute(s),s.title]), ['#/learn', 'Learn (topics)'], ['#/exams', 'Exams'], ['#/mix', 'Mixed practice'], ['#/path/7', 'Substitution and elimination: draw, compare, check'], ['#/review', 'Review cards (flashcards)'], ['#/practice', 'Practice (all drills)'], ['#/practice/set', 'Practice set or timed exam'], ['#/course', 'Course map'], ['#/plan', 'Study plan'], ['#/mock', 'Mock exams'], ['#/build', 'Build a molecule'], ['#/mech', 'Mechanisms'], ['#/rxn', 'Reactions'], ['#/rank', 'Rankings'], ['#/aromatic', 'Aromatic or not? (drill)'], ['#/mo', 'π MO builder (drill)'], ['#/energy', 'Energy diagrams (drill)'], ['#/chairs', 'Cyclohexane chair flip · axial and equatorial'], ['#/butane', 'Butane rotation · Newman projections, anti and gauche conformations'], ['#/roles', 'Reagent roles (drill)'], ['#/spec', 'Spectra: NMR, IR, mass spec, structure ID'], ['#/sugars', 'Sugars (drill)'], ['#/amino', 'Amino acids and peptides (drill)'], ['#/studio', 'Synthesis studio (route view)'], ['#/retro', 'Open retrosynthesis'], ['#/notebook', 'Synthesis notebook'],
  ['#/drawsugar', 'Draw sugars'], ['#/name', 'Naming drill'], ['#/draw', 'Drawing drill'], ['#/play', 'Play'], ['#/play/study', 'Untimed reagent practice by course or topic'], ['#/mol', 'Molecules'], ['#/reagents', 'Reagents'], ['#/ref', 'Quick reference'],
  ['#/glossary', 'Glossary'], ['#/insights', 'Insights'], ['#/stats', 'Stats'], ['#/about', 'About'], ['#/feedback', 'Feedback · report a problem or suggest an idea'], ['#/about/checks', 'How content is checked']];
let indexedCards, index, glossary;
async function getIndex() {
  if (summary) await ensureCourse();
  if (missing.has("guide")) return {entries:[],words:new Set()};
  if (index && indexedCards === cards && glossary) return index;
  glossary ||= await requestFile('guide/glossary.md',true).catch(()=>'');
  indexedCards = cards;
  index = buildIndex({ pages:PAGES, guide, mechs:MECHS, rxn:RXN, ranks:RANKS, reagents, cards, spectra:SPEC, glossary });
  return index;
}
function openFinder() { if (guide) finder(getIndex); }
document.getElementById('findbtn')?.addEventListener('click', openFinder);
document.addEventListener('keydown', e => {
  const inField = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
  if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !inField && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); e.stopImmediatePropagation(); openFinder(); }
}, true);
document.addEventListener('keydown', e => keyHandler && !e.target.closest?.('dialog') && keyHandler(e));
let showTurn = 0, starting = true;
async function show() {
  if (starting) return;
  clearInterval(pTimer);
  const turn = ++showTurn;
  const [name, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  keyHandler = null;
  if (viewer) { try { viewer.clear(); } catch {} viewer = null; }
  if (summary && !menuPages.has(name)) {
    app.setAttribute('aria-busy','true');
    try { await ensureCourse(name); }
    catch { if (turn===showTurn) pageFailure(); return; }
    finally { app.removeAttribute('aria-busy'); }
    if (turn!==showTurn) return;
  }
  // A fixed set whose entire roster is here can run even if another deck is offline.
  const runnable = name === 'review' && args[0] === 'practice' && guide && (session?.practice || savedExam());
  const blocked = runnable ? [] : requiredMissing(name, args);
  if (blocked.length) { unavailable(blocked); return; }
  try {
    await renderPage(name, args, turn);
  } catch (error) {
    if (turn === showTurn) {
      clearInterval(pTimer); keyHandler = null;
      console.warn('Unable to render study page', error);
      pageFailure();
    }
  }
}
async function renderPage(name, args, turn) {
  if (name === 'review' && args[0] === 'practice' && !courseMod && savedExam()?.practice.mock) {
    courseMod = await import('./course.js');
    if (turn !== showTurn) return;
  }
  const page = pages[name] || notFound;
  const html = await page(args);
  if (turn !== showTurn) return; // a newer page opened while this one was loading
  const offer = ['', 'practice', 'exams', 'mock'].includes(name) ? savedExam() : null;
  const warn = missing.size && ['', 'learn', 'ch', 'practice', 'exams', 'search', 'stats', 'insights', 'plan', 'course'].includes(name);
  app.innerHTML = (warn ? fileNotice([...missing]) : '') + (offer ? resumeBanner(offer.practice) : '') + html;
  app.querySelectorAll('.exam-results table').forEach(table => {
    const titles = [...table.querySelectorAll('th')].map(th => th.textContent);
    table.querySelectorAll('tbody tr').forEach(row => [...row.cells].forEach((cell, i) => cell.dataset.label = titles[i]));
  });
  if (offer) $('#discardExam').onclick = () => {
    if (confirm('Discard this attempt and its saved answers?')) { forgetExam(); show(); }
  };
  if (name === 'review' && session?.practice?.exam && session.queue.length) {
    app.insertAdjacentHTML('afterbegin', '<p class="note" id="examSave" role="status"></p>');
    saveNotice();
  }
  app.classList.toggle('reading', name === 'ch' || name === 'spec');
  const section = sectionFor(name,args,session?.practice?.mock);
  countVisit(section);
  prefs.markNav(a => a.getAttribute('href') === section);
  const active = activityInfo(name,args, {
    reaction: name === 'rxn' && args[0] ? rxq?.list[rxq.i] : null,
    spectra: SPEC, nmrId: app.querySelector('[data-nmr-id]')?.dataset.nmrId,
    synthesis: RXN?.synth || [], title: titleFor(name,args,{skills,PATHS,chapter,MECHS}), hash: location.hash
  });
  document.title = (active.title ? active.title + ' · ' : '') + 'Isomentor';
  const crumbs = app.querySelector('.crumbs');
  if (crumbs && active.bookmark) {
    const bookmark = document.createElement('a');
    bookmark.textContent = active.bookmark;
    bookmark.href = active.href;
    bookmark.title = 'Link to this exercise';
    crumbs.append(' · ',bookmark);
  }
  if (active.resume) {
    S.lastVisit = { h: active.href, t: active.title, at: Date.now() }; save();
  }
  if (page.after) await page.after(args);
  if (turn!==showTurn) return;
  if (name==='ch' || name==='mech') for (const section of app.querySelectorAll('.lesson-sheet,.electron-lesson,.mechcard:has([data-term-list])')) defineTerms(section);
  for (const block of app.querySelectorAll('.lesson-sheet,.notation-sample,.rxnarrow,.pk-heading,.mechcard .crumbs,.whatcan,.skill-reasons,.chem-prose,#rt')) markChemistry(block);
  if (['glossary','ref','ch'].includes(name)) markChemistry(app);

}
const trail=createTrail(app,{
  take(){
    const state={rxq,drawQ,keyHandler};
    if (location.hash.startsWith('#/reagents') || app.querySelector('#pk-reference')) rxq=null;
    if (app.querySelector('#dcheck')) drawQ=null;
    return state;
  },
  restore(state) {
    ++showTurn;clearInterval(pTimer);
    if (viewer) {try {viewer.clear();} catch {} viewer=null;}
    ({rxq,drawQ,keyHandler}=state);
    prefs.markNav(a=>a.getAttribute('href')==='#/practice');
  }
});
addEventListener('hashchange', event=>{
  Feedback.track(event.oldURL);
  retryRun=null;
  if (!location.hash.startsWith('#/review')) session=null;
  if (!location.hash.startsWith('#/play/rush')) rush=rush?.over?rush:null;
  if (!location.hash.startsWith('#/play/match')) match=match?.over?match:null;
  if (!location.hash.startsWith('#/play/isomers')) iso=null;
  if (trail.change(event)) return;
  const target=location.hash;
  show().then(()=>{
    if (target!==location.hash) return;
    trail.banner();app.focus({preventScroll:true});
  });
  scrollTo(0,0);
});
startCourse().then(() => { starting = false; return show(); }).catch(() => { starting = false; pageFailure(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
