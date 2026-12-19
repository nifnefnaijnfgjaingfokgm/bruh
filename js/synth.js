import { routeStrip,bindStrip,displayedRoute,variant,bindVariant } from './route-view.js';
import { requestFile } from './catalog.js';
// Synthesis studio, loaded on first use by app.js. Data: data/synth.json, built by tools/build_synth.py.
//  - Route view (#/studio/<id>): Forward (at each step pick the reagent, name the mechanism family and give the
//    stereochemistry), Backward (from the target: which precursor, then the disconnection) and Why (each step's
//    reason and an alternative that fails). Every step is attempted before its explanation shows.
//  - Open retrosynthesis (#/retro/<id>): build a route from transformation cards under a constraint. Each drawn
//    intermediate is checked by InChIKey against the routes stored in the key. A route that isn't in the key is
//    never marked wrong: it is "not in our key", and the learner can flag it.
// The pure helpers at the top are tested in Node (tests/data.test.js).
import { S, save } from './store.js';
import * as Log from './log.js';
import { createSketcher } from './sketch.js';
import { examine } from './drawing-check.js';

let D = null;
export const load = async () => D ||= await requestFile('data/synth.json');

const mix = (arr, rnd) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
/** The three choices for a step's mechanism family ('f') or stereochemistry ('s'), as codes, shuffled. */
export const objChoices = (st, which, rnd = Math.random) => mix(which === 'f' ? [st.f, ...st.fd] : [st.s, ...st.sd], rnd);
/** The name of what step k starts from. */
export const precursorName = (x, k) => k === 0 ? x.sname : x.steps[k - 1].mname;
/** Backward choices for step k: the real precursor and two decoys, never something that any route turns into this product. */
export function backChoices(syn, x, k, rnd = Math.random) {
  const right = precursorName(x, k), prod = x.steps[k].mid, pname = x.steps[k].mname;
  const makers = new Set();
  for (const s of syn) s.steps.forEach((st, j) => { if (prod && st.mid === prod) makers.add(precursorName(s, j)); });
  const namesOf = s => [s.sname, s.tname, ...s.steps.map(st => st.mname)].filter(Boolean);
  const pool = [...new Set(syn.flatMap(namesOf))].filter(n => n !== right && n !== pname && !makers.has(n));
  const near = pool.filter(n => syn.some(s => s.ch === x.ch && namesOf(s).includes(n)));
  return mix([right, ...mix(near.length >= 2 ? near : pool, rnd).slice(0, 2)], rnd);
}
/**
 * Judge one step of an open retrosynthesis. prior: the learner's earlier steps ({ key }), start: the chosen start's SMILES,
 * key: the first 14 characters of the drawn intermediate's InChIKey. Verdicts:
 *   key     the intermediate is the next one on a route in the key, made with one of its cards;
 *   card    the intermediate is the next one on a route in the key, but the key makes it with another card;
 *   skip    the intermediate is further along a route in the key (one card doing several steps?);
 *   rejoin  after leaving the key, the route comes back to an intermediate in it;
 *   off     not in the key. Never "wrong".
 */
export function judgeStep(p, start, prior, card, key) {
  const n = prior.length;
  const onKey = p.routes.filter(r => r.start === start && r.steps.length > n && prior.every((e, j) => r.steps[j].key === e.key));
  const here = onKey.filter(r => r.steps[n].key === key);
  if (here.length) {
    const ok = here.find(r => r.steps[n].cards.includes(card)), r = ok || here[0];
    return { v: ok ? 'key' : 'card', want: r.steps[n].cards, note: r.steps[n].note || '' };
  }
  for (const r of p.routes) { const i = r.steps.findIndex(st => st.key === key); if (i >= 0) return { v: onKey.length || !n ? 'skip' : 'rejoin', want: r.steps[i].cards, note: '' }; }
  return { v: 'off' };
}
/** Carbon atoms in a SMILES string (C or aromatic c, not Cl). */
export const carbons = smi => (smi.match(/C(?!l)|c/g) || []).length;

// ---------- shared bits ----------
const arrowSvg = '<svg viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8h112M106 2l10 6-10 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
const $ = s => document.querySelector(s);
const fam = c => D.fams[c]?.label || c, ster = c => D.stereo[c] || c;
const famLink = (c, esc) => D.fams[c]?.mech ? ` <a href="#/mech/${D.fams[c].mech}">(see a mechanism)</a>` : '';
const studio = id => (S.studio ||= {})[id] ||= {};

// ---------- forward: one synthesis, three objectives per step ----------
/**
 * Mounts a synthesis whose markup app.js's synthHTML wrote (#synsteps, #synfb). At each step: the reagent, then the
 * mechanism family, then the stereochemistry. done(suggestedGrade, why) when the route is finished.
 */
export async function mountSynth(x, done, ctx, work) {
  const host = $('#synsteps');
  await load();
  if (!host?.isConnected) return;
  const { esc, molImg, shuffle } = ctx, notes = D.steps[x.id] || [];
  const draft = work?.draft.route || {};
  let { i = 0, phase = 'r', misses = 0, objMiss = 0, hints = 0 } = draft;
  const opts = draft.opts || x.steps.map(st => shuffle([st.r, ...st.wrong])), hinted = draft.hinted || {}, first = draft.first || {};
  const tried = Object.fromEntries(Object.entries(draft.tried || {}).map(([k, v]) => [k, new Set(v)]));
  const oc = draft.oc || x.steps.map((_, k) => notes[k] ? { f: objChoices(notes[k], 'f'), s: objChoices(notes[k], 's') } : null);
  function persist() {
    if (!work) return;
    work.draft.route = { i, phase, misses, objMiss, hints, opts, hinted, first, oc,
      tried: Object.fromEntries(Object.entries(tried).map(([k, v]) => [k, [...v]])) };
    work.save();
  }
  const doneLine = (st, k) => `<li class="done"><span class="reag">${esc(st.r)}</span>${notes[k] ? `<small class="muted">${esc(fam(notes[k].f))} · ${esc(ster(notes[k].s))}</small>` : ''}
    ${st.mid ? `<figure>${molImg(st.mid, st.mname, 110)}<figcaption>${esc(st.mname)}</figcaption></figure>` : `<p class="muted">→ ${esc(st.mname)}</p>`}${notes[k] ? `<p class="muted">${esc(notes[k].why)}</p>` : ''}</li>`;
  const ask = k => {
    const t = tried[k + phase] ||= new Set(), btn = (val, label) => `<button data-sy="${esc(val)}"${t.has(val) ? ' class="wrong" disabled' : ''}>${esc(label)}</button>`;
    if (phase === 'r') return `<p>Step ${k + 1}: which reagent? <button class="link" id="syhint">Hint</button></p>${hinted[k] ? `<p class="muted">💡 This step should make <b>${esc(x.steps[k].mname || 'the next intermediate')}</b>.</p>` : ''}<div class="choices col">${opts[k].map(o => btn(o, o)).join('')}</div>`;
    const head = `<p><span class="reag">${esc(x.steps[k].r)}</span></p>`;
    if (phase === 'f') return `${head}<p>What kind of reaction is this step?</p><div class="choices col">${oc[k].f.map(c => btn(c, fam(c))).join('')}</div>`;
    return `${head}<p class="muted">${esc(fam(notes[k].f))}</p><p>What happens to the stereochemistry?</p><div class="choices col">${oc[k].s.map(c => btn(c, ster(c))).join('')}</div>`;
  };
  const draw = () => {
    if (i < x.steps.length) persist();
    $('#synsteps').innerHTML = x.steps.map((st, k) => k < i ? doneLine(st, k) : k === i ? `<li class="now">${ask(k)}</li>` : `<li class="later">Step ${k + 1}</li>`).join('');
    const hb = $('#syhint'); if (hb) hb.onclick = () => { if (!hinted[i]) { hinted[i] = true; hints++; work?.record('assisted'); draw(); } };
    document.querySelectorAll('[data-sy]').forEach(b => b.onclick = () => pick(b.dataset.sy, b));
  };
  const right = () => phase === 'r' ? x.steps[i].r : phase === 'f' ? notes[i].f : notes[i].s;
  const pick = (val, b) => {
    const want = right(), key = i + phase, ok = val === want;
    if (phase !== 'r' && !(key in first)) {
      first[key] = ok;
      Log.add({ id: `${phase === 'f' ? 'sf' : 'ss'}:${x.id}:${i}`, kind: phase === 'f' ? 'sfam' : 'sst', score: ok ? 1 : 0, given: phase === 'f' ? fam(val) : ster(val), want: phase === 'f' ? fam(want) : ster(want) });
    }
    if (!ok) {
      (tried[key] ||= new Set()).add(val); b.classList.add('wrong'); b.disabled = true;
      if (phase === 'r') misses++; else objMiss++;
      work?.record('miss', 'Step ' + (i + 1) + ' · ' + (phase === 'f' ? fam(val) : phase === 's' ? ster(val) : val),
        `At step ${i + 1}, check the ${phase === 'r' ? 'reagent' : phase === 'f' ? 'reaction family' : 'stereochemistry'}. The key uses ${phase === 'r' ? want : phase === 'f' ? fam(want) : ster(want)}.`); persist();
      $('#synfb').innerHTML = phase === 'r' ? `<p class="no">That one won't work here.${misses === 1 ? ' Think about what the next intermediate needs.' : ''}</p>`
        : phase === 'f' ? '<p class="no">Not this family. What bond forms, and what attacks what?</p>' : '<p class="no">Not quite. Does a stereocenter or a C=C form, and from which face?</p>';
      return;
    }
    $('#synfb').innerHTML = '';
    if (phase === 'r' && notes[i]) phase = 'f';
    else if (phase === 'f') phase = 's';
    else { phase = 'r'; i++; }
    draw(); if (i === x.steps.length) end();
  };
  const end = () => {
    const cost = misses + hints * 0.5 + objMiss * 0.5;
    $('#synfb').innerHTML = `<p class="${cost ? 'muted' : 'ok'}">${cost ? `Done, with ${misses} wrong reagent${misses === 1 ? '' : 's'}${objMiss ? ` and ${objMiss} wrong family or stereochemistry pick${objMiss === 1 ? '' : 's'}` : ''}.` : '✓ Every reagent, family and stereochemistry right on the first pick.'}</p>
      <p>${esc(x.why)}</p><p class="row"><a class="btn" href="#/studio/${x.id}/why">Why each step works</a><a class="btn" href="#/studio/${x.id}/back">Work it backward</a></p>`;
    work?.record(cost === 0 ? 'right' : 'miss', x.steps.map(st => st.r).join(' → '));
    studio(x.id).f = 1; save();
    done(cost === 0 ? 3 : cost <= 1 ? 2 : 1, cost === 0 ? 'No wrong picks or hints, so Good is suggested.' : cost <= 1 ? 'One wrong pick or a couple of hints, so Hard is suggested.' : 'Several wrong picks, so Again is suggested.');
  };
  draw();
}

// ---------- the studio pages ----------
const variantLink='<a class="btn" href="#/studio/s_cishex/variant">Plan a different alkene</a>';
const TABS = [['fwd', 'Forward'], ['back', 'Backward'], ['why', 'Why']];
let bk = null, why = null, rt = null; // per-page state: backward walk, revealed why steps, open retrosynthesis

export async function render([id, tab], ctx) {
  await load();
  const { esc, hySays, RXN, chapter, molImg } = ctx;
  if (!id) {
    const byCh = {};
    for (const x of RXN.synth) (byCh[x.ch] ||= []).push(x);
    const done = x => S.studio?.[x.id] || {};
    return `<h1>🛠 Synthesis studio</h1>${hySays('Work a route forward, then backward from the target, then say why each step works. Or build your own route, and keep the good ones in your notebook.', 'happy', 64)}
      <div class="grid"><a class="tile" href="#/retro"><b>🧩 Open retrosynthesis</b><small>${D.retro.length} targets under a constraint. Build a route from transformation cards; each intermediate is checked against the key.</small></a>
        <a class="tile" href="#/notebook"><b>📓 Synthesis notebook</b><small>Your targets, disconnections, routes and strategy notes, kept in this browser. Export as Markdown or print.</small></a></div>
      <h2>Route view</h2><p class="muted">Each route has three tabs: Forward (reagent, mechanism family and stereochemistry at every step), Backward (from the target, one disconnection at a time) and Why.</p>
      ${Object.keys(byCh).map(Number).sort((a, b) => a - b).map(ch => `<h3>${ch}. ${esc(chapter(ch)?.title || '')}</h3><div class="grid">${byCh[ch].map(x => `<a class="tile${done(x).f && done(x).b ? ' done' : ''}" href="#/studio/${x.id}"><b>${esc(x.title)}</b><small>${esc(x.sname)} → ${esc(x.tname)} · ${x.steps.length} step${x.steps.length > 1 ? 's' : ''}${done(x).f ? ' · forward ✓' : ''}${done(x).b ? ' · backward ✓' : ''}</small></a>`).join('')}</div>`).join('')}`;
  }
  const original = RXN.synth.find(s => s.id === id);
  if (!original) return null;
  const x=displayedRoute(original),st=studio(id),cis=id==='s_cishex';
  if (cis && tab==='variant') return variant(ctx);
  tab = TABS.some(t => t[0] === tab) ? tab : 'fwd';
  const head = `<p class="crumbs"><a href="#/studio">Synthesis studio</a> · <a href="#/ch/${x.ch}">topic ${x.ch}</a>${cis?' · <a href="#/ch/11">Return to Topic 11</a>':''}</p><h1>${esc(x.title)}</h1>
    <div class="rxnrow"><figure>${molImg(x.start, x.sname, 140)}<figcaption>${esc(x.sname)}</figcaption></figure><div class="rxnarrow"><span>${x.steps.length} step${x.steps.length > 1 ? 's' : ''}</span>${arrowSvg}</div>
      <figure>${molImg(x.target, x.tname, 140)}<figcaption>${esc(x.tname)}</figcaption></figure></div>
    <nav class="tabs" aria-label="Route view">${TABS.map(([t, l]) => `<a href="#/studio/${x.id}/${t}"${t === tab ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>${routeStrip(x,st)}`;
  const foot = `<div class="row" style="margin-top:.6rem"><button id="tonb">Save to my notebook</button>${cis && st.b ? variantLink:''}${ctx.flagButton('Synthesis ' + x.id)}</div>`;
  if (tab === 'fwd') return `${head}<div class="card"><ol class="synsteps" id="synsteps"></ol><div id="synfb" aria-live="polite"></div></div>${foot}`;
  if (tab === 'back') {
    const prior=st.backward;
    bk = { x, k: prior?.k ?? x.steps.length - 1, picks: {}, misses: prior?.misses || 0, opts: prior?.opts || {} };
    for (const [i,values] of Object.entries(prior?.picks || {})) bk.picks[i]=new Set(values);
    return `${head}<div class="card"><p class="muted">Start at the target and undo one step at a time.</p><ol class="synsteps backsteps" id="bksteps"></ol><div id="bkfb" aria-live="polite"></div></div>${foot}`;
  }
  if (why?.x !== original) why = { x: original, shown: new Set() };
  return `${head}<div class="card"><ol class="synsteps" id="whysteps"></ol></div>
    <div class="card"><h2 style="margin-top:0">In your own words</h2><p class="muted">Why this route, in this order? Write it, then check yourself against the key's points.</p>
      <textarea id="myreason" rows="3" style="width:100%" placeholder="For example: which group must go on first, and why.">${esc(studio(x.id).note || '')}</textarea>
      <div class="row"><button class="pri" id="selfcheck">Check myself</button></div><div id="selfout" aria-live="polite"></div>
      <p class="note">Free-text answers are self-graded: there is no machine check of what you wrote.</p></div>${foot}`;
}

export function after([id, tab], ctx) {
  if (!id || !D) return;
  const { esc, RXN, molImg } = ctx, original = RXN.synth.find(s => s.id === id); if (!original) return;
  const x=displayedRoute(original);
  if (id==='s_cishex' && tab==='variant') return bindVariant(studio(id),save);
  bindStrip(x,studio(id),save);
  const notes = D.steps[x.id] || [];
  const nb = $('#tonb'); if (nb) nb.onclick = () => ctx.toNotebook(entryFromSynth(x, notes));
  tab = TABS.some(t => t[0] === tab) ? tab : 'fwd';
  if (tab === 'fwd') return mountSynth(x, g => {
    delete studio(id).draft;
    Log.add({ id: ctx.rxnCardId(x.id), kind: 'synth', score: g === 3 ? 1 : 0 });
    S.rxn ||= {}; if (!(x.id in S.rxn) || g === 3) S.rxn[x.id] = g === 3; save();
    ctx.scheduleFirst(ctx.rxnCardId(x.id), g);
  }, ctx,{draft:(studio(id).draft ||= {}),save,record(){}});
  if (tab === 'back') {
    const remember=()=>{
      if (bk.k<0) delete studio(id).backward;
      else studio(id).backward={k:bk.k,misses:bk.misses,opts:bk.opts,
        picks:Object.fromEntries(Object.entries(bk.picks).map(([i,values])=>[i,[...values]]))};
      save();
    };
    const fig = (smi, name, size = 110) => smi ? `<figure>${molImg(smi, name, size)}<figcaption>${esc(name)}</figcaption></figure>` : `<p><b>${esc(name)}</b></p>`;
    const paint = () => {
      const rows = [`<li class="done">${fig(x.target, x.tname)}<small class="muted">the target</small></li>`];
      for (let k = x.steps.length - 1; k >= 0; k--) {
        if (k > bk.k) { rows.push(`<li class="done"><p>⟸ ${esc(notes[k]?.disc || '')}</p><span class="reag">made with ${esc(x.steps[k].r)}</span>${fig(k ? x.steps[k - 1].mid : x.start, k ? x.steps[k - 1].mname : x.sname)}</li>`); continue; }
        if (k === bk.k) {
          const o = bk.opts[k] ||= backChoices(RXN.synth, x, k), t = bk.picks[k] ||= new Set();
          rows.push(`<li class="now"><p>What was <b>${esc(x.steps[k].mname || 'this')}</b> made from, one step back?</p><div class="choices col">${o.map(n => `<button data-bk="${esc(n)}"${t.has(n) ? ' class="wrong" disabled' : ''}>${esc(n)}</button>`).join('')}</div></li>`);
        } else rows.push(`<li class="later">One more step back</li>`);
        break;
      }
      $('#bksteps').innerHTML = rows.join('');
      document.querySelectorAll('[data-bk]').forEach(b => b.onclick = () => {
        const k = bk.k, right = precursorName(x, k), ok = b.dataset.bk === right;
        if (!bk.picks[k].size) Log.add({ id: `sb:${x.id}:${k}`, kind: 'sback', score: ok ? 1 : 0, given: b.dataset.bk, want: right });
        if (!ok) { bk.picks[k].add(b.dataset.bk); bk.misses++; remember(); $('#bkfb').innerHTML = '<p class="no">That doesn\'t lead here in one step. Which bond or group did the last step make?</p>'; paint(); return; }
        bk.picks[k].add(right); bk.k--; remember(); $('#bkfb').innerHTML = ''; paint();
        if (bk.k < 0) { studio(x.id).b = 1; save(); $('#bkfb').innerHTML = `<p class="${bk.misses ? 'muted' : 'ok'}">${bk.misses ? `Back at the start, with ${bk.misses} wrong pick${bk.misses > 1 ? 's' : ''}.` : '✓ Back at the starting material with no wrong picks.'}</p><p class="row"><a class="btn" href="#/studio/${x.id}/why">Why each step works</a>${id==='s_cishex'?variantLink:''}</p>`; }
      });
    };
    return paint();
  }
  // Why: a step's reasons show once it has been attempted (forward or backward), or on request.
  const st = studio(x.id), seen = k => st.f || st.b || why.shown.has(k);
  const paintWhy = () => {
    $('#whysteps').innerHTML = x.steps.map((s, k) => { const n = notes[k];
      if (!n) return `<li><span class="reag">${esc(s.r)}</span></li>`;
      if (!seen(k)) return `<li><p>Step ${k + 1}: ${esc(s.mname)}</p><p class="muted">Try this route forward or backward first.</p><button class="link" data-show="${k}">Show this step anyway</button></li>`;
      return `<li><span class="reag">Step ${k + 1}: ${esc(s.r)} → ${esc(s.mname)}</span>
        <p><b>Why it works:</b> ${esc(n.why)}</p><p><b>Why not ${esc(n.fail[0])}?</b> ${esc(n.fail[1])}</p>
        <p class="muted">${esc(fam(n.f))}${famLink(n.f, esc)} · ${esc(ster(n.s))}</p><p class="muted">Backward: ${esc(n.disc)}</p></li>`; }).join('') +
      `<li class="done"><p><b>The route as a whole:</b> ${esc(x.why)}</p></li>`;
    document.querySelectorAll('[data-show]').forEach(b => b.onclick = () => { why.shown.add(Number(b.dataset.show)); paintWhy(); });
  };
  paintWhy();
  $('#myreason').oninput = e => { studio(x.id).note = e.target.value.slice(0, 2000); save(); };
  $('#selfcheck').onclick = () => {
    const points = [x.why, ...notes.map(n => n.why)];
    for (let k = 0; k < x.steps.length; k++) why.shown.add(k);
    paintWhy();
    $('#selfout').innerHTML = `<p>Tick each point your answer covered:</p><ul class="checklist">${points.map((p, k) => `<li><label><input type="checkbox" data-pt="${k}"> ${esc(p)}</label></li>`).join('')}</ul><button id="selfgrade">Done</button>`;
    $('#selfgrade').onclick = () => {
      const got = document.querySelectorAll('[data-pt]:checked').length;
      Log.add({ id: 'sr:' + x.id, kind: 'reason', score: got === points.length ? 1 : 0, given: `${got}/${points.length}` });
      $('#selfout').innerHTML = `<p class="${got === points.length ? 'ok' : 'muted'}">You covered ${got} of ${points.length} points (self-graded).${got < points.length ? ' The ones you missed are worth a second read above.' : ''}</p>`;
    };
  };
}

/** A notebook entry from a route in the key. */
export function entryFromSynth(x, notes) {
  return {
    target: x.tname, smiles: x.target, src: 'synth:' + x.id, strategy: S.studio?.[x.id]?.note || '',
    disc: x.steps.map((_, k) => notes[k]?.disc || '').reverse().filter(Boolean).join('\n'),
    steps: [{ r: '', p: x.sname, fam: '', mech: '', note: 'starting material' }, ...x.steps.map((s, k) => ({ r: s.r, p: s.mname, fam: notes[k]?.f || '', mech: notes[k] ? D.fams[notes[k].f]?.mech || '' : '', note: '' }))],
  };
}

// ---------- open retrosynthesis ----------
export const unverified=path=>path.some(e=>e.v!=='key');
function proposal(rt,esc) {
  if (!unverified(rt.path)) return '';
  const selected=rt.unclear ?? rt.path.findIndex(e=>e.v!=='key');
  return `<section class="route-proposal"><h2>Review an unlisted route</h2>
    <p>This proposal stays ungraded. Which step needs checking? Compare the bonds you change and the allowed starting materials with a route in the key.</p>
    <p><b>Constraint</b> · ${esc(rt.p.constraint)}</p>
    <label>Step to check <select id="rt-unclear">${rt.path.map((e,k)=>`<option value="${k}" ${selected===k?'selected':''}>${k+1} · ${esc(e.card)}</option>`).join('')}</select></label>
    <label>Why might your step work? <textarea rows="3" maxlength="5000" id="rt-reason">${esc(rt.reason || '')}</textarea></label>
    <p>Save this proposal to your notebook to keep your explanation.</p>
    ${rt.showKey?'':'<details><summary>Compare with a route from the key</summary>'+esc(reference(rt))+'</details>'}</section>`;
}
function reference({p,start}) {
  const r=p.routes.find(r=>r.start===start) || p.routes[0];
  return [p.starts.find(s=>s.smi===r.start)?.name || r.start,...r.steps.map(s=>s.cards.join(' or ')+' → '+s.mname)].join(' · ');
}
export function proposalEntry(rt) {
  const {p,path}=rt,unclear=rt.unclear ?? path.findIndex(e=>e.v!=='key'),pending=unverified(path);
  return {target:p.tname,smiles:p.target,src:'retro:'+p.id,strategy:rt.reason || '',
    disc:pending?`Ungraded proposal · check transformation ${unclear+1} (${path[unclear].card})\nConstraint · ${p.constraint}\nExample in the key · ${reference(rt)}`:'',
    steps:[{r:'',p:p.starts.find(s=>s.smi===rt.start)?.name || rt.start || '',note:'starting material'},
      ...path.map((e,k)=>({r:e.card,p:e.smi,note:pending && k===unclear?'Check this transformation':e.v!=='key'?'Unverified':''}))]};
}

export async function renderRetro([id], ctx) {
  await load();
  const { esc, hySays, molImg } = ctx;
  if (!id) return `<h1>🧩 Open retrosynthesis</h1>${hySays('Here is a target and a rule about what you may start from. Pick a starting material, then add one transformation card at a time and draw what it makes.', 'happy', 64)}
    <div class="grid">${D.retro.map(p => `<a class="tile${S.retro?.[p.id] ? ' done' : ''}" href="#/retro/${p.id}"><b>${esc(p.tname)}</b><small>${esc(p.constraint)}${S.retro?.[p.id] ? ' · solved in our key' : ''}</small></a>`).join('')}</div>
    <p class="note">How this is checked: each intermediate you draw is compared by InChIKey with the routes in our key (several routes can be accepted). A route that isn't in our key is not marked wrong; you can flag it for a look. RDKit checks drawings on this device.</p>`;
  const p = D.retro.find(r => r.id === id); if (!p) return null;
  if (rt?.p !== p) rt = { p, start: null, path: [], over: false, showKey: false };
  const cur = rt.path.length ? rt.path.at(-1) : null;
  const curFig = cur ? (cur.smi ? `${molImg(cur.smi, 'your intermediate', 120)}` : '') : '';
  const verdictText = { key: '✓ In our key.', card: '✓ This intermediate is in our key. Our key makes it with a different card.', skip: 'This intermediate is in our key, but further along: our key takes more than one step to get there.', rejoin: '✓ Back on a route in our key.', off: 'Not in our key.' };
  const path = rt.path.map((e, k) => `<li class="done"><span class="reag">${esc(e.card)}</span><figure>${molImg(e.smi, 'step ' + (k + 1), 110)}<figcaption>${esc(verdictText[e.v])}</figcaption></figure></li>`).join('');
  const keyList = () => `<h3>Routes in our key</h3>${p.routes.map((r, i) => `<p><b>Route ${i + 1}</b> from ${esc(p.starts.find(s => s.smi === r.start)?.name || r.start)}:</p><ol class="synsteps">${r.steps.map(s => `<li><span class="reag">${esc(s.cards.join(' or '))}</span>${molImg(s.mid, s.mname, 100)}<small>${esc(s.mname)}${s.note ? ` (${esc(s.note)})` : ''}</small></li>`).join('')}</ol>`).join('')}<p>${esc(p.why)}</p>`;
  return `<p class="crumbs"><a href="#/studio">Synthesis studio</a> · <a href="#/retro">Open retrosynthesis</a> · <a href="#/ch/${p.ch}">topic ${p.ch}</a></p>
    <h1>Make ${esc(p.tname)}</h1><div class="rxnrow"><figure>${molImg(p.target, p.tname, 150)}<figcaption>target: ${esc(p.tname)}</figcaption></figure></div>
    <p class="q">${esc(p.constraint)}</p>
    <div class="card">${!rt.start ? `<p>Choose a starting material:</p><div class="grid">${p.starts.map(s => `<button class="tile" data-start="${esc(s.smi)}">${molImg(s.smi, s.name, 90)}<b>${esc(s.name)}</b><small>${s.c} carbon${s.c === 1 ? '' : 's'}</small></button>`).join('')}</div>`
      : `<ol class="synsteps"><li class="done"><span class="reag">start</span><figure>${molImg(rt.start, 'start', 110)}<figcaption>${esc(p.starts.find(s => s.smi === rt.start)?.name || '')}</figcaption></figure></li>${path}</ol>
      ${rt.over ? '' : `<label>Transformation card <select id="rtcard"><option value="">Choose a card…</option>${p.cards.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
        <p class="q">Draw what this card makes from ${cur ? 'your last intermediate' : 'the starting material'}.</p><div id="rtsk"></div>
        <div class="row"><button class="pri" id="rtcheck">Check this step</button>${rt.path.length ? '<button id="rtundo">Undo last step</button>' : '<button id="rtrestart">Choose another start</button>'}<button class="ghost" id="rtkey">Show our routes</button></div>`}`}
      <div id="rtfb" aria-live="polite">${rt.msg || ''}</div>${proposal(rt,esc)}${rt.showKey ? keyList() : ''}</div>
    <div class="row">${rt.over || rt.path.length ? '<button id="rttonb">Save to my notebook</button>' : ''}${ctx.flagButton('Retrosynthesis ' + p.id + (rt.path.length ? ': ' + rt.path.map(e => e.card + ' → ' + e.smi).join('; ') : ''))}</div>`;
}

export function afterRetro([id], ctx) {
  const { esc } = ctx;
  if (!id || !rt || rt.p.id !== id) return;
  const p = rt.p, rerender = () => ctx.show();
  document.querySelectorAll('[data-start]').forEach(b => b.onclick = () => { rt.start = b.dataset.start; rt.msg = ''; rerender(); });
  const key = $('#rtkey'); if (key) key.onclick = () => { if (!rt.over && !unverified(rt.path)) Log.add({ id: 'ro:' + p.id, kind: 'retro', score: 0 }); rt.showKey = true; rt.over = true; rerender(); };
  const rs = $('#rtrestart'); if (rs) rs.onclick = () => { rt.start = null; rt.msg = ''; rerender(); };
  const un = $('#rtundo'); if (un) un.onclick = () => { rt.path.pop(); if (rt.unclear>=rt.path.length) delete rt.unclear; if (!unverified(rt.path)) delete rt.reason; rt.msg = ''; rerender(); };
  if ($('#rt-reason')) {
    $('#rt-unclear').onchange=e=>{rt.unclear=Number(e.target.value);};
    $('#rt-reason').oninput=e=>{rt.reason=e.target.value;};
  }
  const tn = $('#rttonb'); if (tn) tn.onclick = () => ctx.toNotebook(proposalEntry(rt));
  const host = $('#rtsk'); if (!host) return;
  const sk = createSketcher(host), fb = $('#rtfb');
  $('#rtcheck').onclick = async () => {
    const card = $('#rtcard').value;
    if (!card) { fb.innerHTML = '<p class="no">Choose a transformation card first.</p>'; return; }
    const button = $('#rtcheck'); button.disabled = true;
    fb.textContent = 'Checking on this device…';
    const answer = await examine(sk);
    button.disabled = false;
    if (!host.isConnected) return;
    if (card !== $('#rtcard').value) { fb.textContent = 'Your card changed. Check again.'; return; }
    if (answer.status !== 'valid') { fb.textContent = answer.message; return; }
    const k = answer.key.slice(0,14), smi = answer.smiles;
    const here = rt.path.length ? rt.path.at(-1).key : p.starts.find(s => s.smi === rt.start)?.key;
    if (k === here) { fb.innerHTML = '<p class="no">That is what you already have. What does the card change?</p>'; return; }
    const j = judgeStep(p, rt.start, rt.path, card, k);
    rt.path.push({ card, smi, key: k, v: j.v });
    const wantTxt = j.want ? ` Our key uses ${j.want.map(esc).join(' or ')}.` : '';
    const msgs = { key: `<p class="ok">✓ In our key.${j.note ? ` (${esc(j.note)})` : ''}</p>`, card: `<p class="muted">✓ This intermediate is in our key, but made with another card.${wantTxt} If yours works too, flag it so we can add it.</p>`,
      skip: `<p class="muted">That intermediate is in our key, but further along a route: our key takes more steps to reach it.${wantTxt}</p>`, rejoin: '<p class="ok">✓ Back on a route in our key.</p>',
      off: '<p class="muted">Not in our key. That doesn\'t make it wrong: our key lists only some routes. Check the step yourself, flag the route if you think it works, or undo the step and try another card.</p>' };
    rt.msg = msgs[j.v];
    if (k === p.tkey) {
      rt.over = true; const clean = rt.path.every(e => e.v === 'key');
      if (clean) { (S.retro ||= {})[p.id] = 1; save(); }
      // Only a route in the key is logged as right; one outside it is never logged as a mistake.
      if (clean) Log.add({ id: 'ro:' + p.id, kind: 'retro', score: 1, given: rt.path.map(e => e.v).join(',') });
      rt.msg += clean ? `<p class="ok">✓ You reached ${esc(p.tname)} by a route in our key.</p><p>${esc(p.why)}</p>` : `<p class="muted">You reached ${esc(p.tname)}. Parts of your route are not in our key; that doesn't make them wrong. Compare with our routes, and flag yours if it works.</p>`;
      rt.showKey = true;
    }
    rerender();
  };
}
