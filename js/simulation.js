import {rankScope,rankCorrect,rankText,direction} from './rank-policy.js';
import { promptHTML, mountEvidence } from './evidence.js';
// Independent mock exams. All sections submit once. No solution, hint,
// correctness styling or difficulty rating is mounted before the exam ends.
import { esc } from './md.js';
import { createMech, describeArrow, arrowKey } from './mech.js';
import { explainArrow } from './why.js';
import { createSketcher } from './sketch.js';
import { geometryChoices } from './product.js';
import { examine, judgePrediction } from './drawing-check.js';
import { rankingNote } from './answer-key.js';

export function simulationHTML(c, scope, remaining, { molImg, rich }) {
  let body;
  if (c.kind === 'evidence') body=promptHTML(c.x,molImg);
  else if (c.kind === 'mech') {
    const st = c.m.steps[c.i];
    body = `<h2>Draw the electron movement</h2><p>${esc(st.note)}</p><div id="mech"></div>
      <div class="row"><button id="mundo">Undo arrow</button><button id="mclear">Clear arrows</button></div>`;
  } else if (c.kind === 'rank') {
    body = `<h2>${esc(c.set.q)}</h2><p>Choose in order (${direction(c.set)}). Select a placed item to remove it.</p>${rankScope(c.set)}
      <div class="rankwrap"><div><h3>Choices</h3><div class="rpool" id="rpool"></div></div>
      <div><h3>Your order</h3><ol class="rorder" id="rorder"></ol></div></div>`;
  } else if (c.kind === 'rxn') {
    const x = c.x;
    body = `<h2>Predict the major product</h2>
      <p>${x.geometry ? 'Draw the connectivity and choose the alkene geometry. Both are required.' : 'Only atom connectivity is assessed. Stereochemistry is outside this item.'}</p>
      <div class="rxnrow"><figure>${molImg(x.start, x.sname)}<figcaption>${esc(x.sname)}</figcaption></figure>
      <div class="rxnarrow">${esc(x.reagents)}</div><figure class="qmark">?</figure></div>
      <p>${esc(x.prompt || 'Draw the major organic product.')}</p>
      <div id="pksk"></div>${x.geometry ? geometryChoices() : ''}`;
  } else if (c.kind === 'synth') {
    const x = c.x;
    body = `<h2>Plan a route</h2><p>Choose the reagent, reaction family and stereochemical outcome for each step. The full sequence earns credit.</p>
      <div class="rxnrow"><figure>${molImg(x.start, x.sname, 150)}<figcaption>${esc(x.sname)}</figcaption></figure>
      <div class="rxnarrow">${x.steps.length} steps →</div>
      <figure>${molImg(x.target, x.tname, 150)}<figcaption>${esc(x.tname)}</figcaption></figure></div><div id="simRoute"></div>`;
  } else {
    body = `<h2>Written answer</h2><p class="q">${rich(c.front)}</p><p>You’ll compare this with the key after the exam. Self-assessed points are separate.</p>
      <textarea id="simText" aria-label="Your answer" maxlength="2000"></textarea>`;
  }
  return `<p class="tag">${scope} · ${remaining} left</p><section class="card simulation">${body}
    <p id="simStatus" role="status"></p>
    <p class="note">Submitting or skipping locks this question. Feedback follows the final item.</p>
    <div class="row"><button class="pri" id="simSubmit" disabled>${remaining === 1 ? 'Submit and finish' : 'Submit and continue'}</button>
      <button id="simSkip">Skip question</button></div></section>`;
}

export function arrowResult(step, arrows) {
  const keys = new Set(arrows.map(arrowKey));
  return keys.size === arrows.length && [step.arrows, ...(step.alts || [])].some(set =>
    set.length === keys.size && set.every(a => keys.has(arrowKey(a))));
}

function routeControls(host, x, module, data, draft, shuffle, save) {
  const fields = [];
  x.steps.forEach((st, index) => {
    const info = data.steps[x.id]?.[index];
    fields.push({ index, label: 'Reagent', want: st.r, choices: [st.r, ...st.wrong], text: v => v });
    if (info) {
      fields.push({ index, label: 'Reaction family', want: info.f, choices: module.objChoices(info, 'f'), text: v => data.fams[v]?.label || v });
      fields.push({ index, label: 'Stereochemistry', want: info.s, choices: module.objChoices(info, 's'), text: v => data.stereo[v] || v });
    }
  });
  draft.options ||= fields.map(f => shuffle(f.choices));
  draft.selected ||= {};
  host.innerHTML = x.steps.map((_, i) => `<fieldset><legend>Step ${i + 1}</legend>${fields.map((f, k) => f.index !== i ? '' :
    `<label>${f.label}<select data-route="${k}"><option value="">Choose…</option>${draft.options[k].map((value, j) =>
      `<option value="${j}"${draft.selected[k] === j ? ' selected' : ''}>${esc(f.text(value))}</option>`).join('')}</select></label>`).join('')}</fieldset>`).join('');
  host.querySelectorAll('select').forEach(el => el.onchange = () => {
    const k = el.dataset.route;
    if (el.value === '') delete draft.selected[k]; else draft.selected[k] = Number(el.value);
    save();
  });
  save();
  return () => {
    const values = fields.map((f, k) => draft.options[k][draft.selected[k]]);
    if (values.some(v => v == null)) return { error: 'Choose an option for every step.' };
    const i = fields.findIndex((f, k) => f.want !== values[k]), f = fields[i];
    return { result: i < 0 ? 'right' : 'miss', given: fields.map((f, k) => f.text(values[k])).join(' · '),
      note: f ? `Step ${f.index + 1} · ${f.label}. The key uses ${f.text(f.want)}.` : '' };
  };
}

export async function mountSimulation(c, { draft, save, submit, shuffle, notes }) {
  const root = document.querySelector('.simulation');
  const $ = sel => root.querySelector(sel);
  const go = $('#simSubmit'), skip = $('#simSkip'), status = $('#simStatus');
  skip.onclick = () => { if (confirm('Skip this question for zero points? You cannot return until the exam ends.')) submit(null); };
  let collect, resumeEdit;
  if (c.kind === 'evidence') collect=mountEvidence(root,c.x,{draft,save,shuffle});
  else if (c.kind === 'mech') {
    const step = c.m.steps[c.i];
    const sim = createMech($('#mech'), step, { initial: draft.arrows, onEdit(items) { draft.arrows = items; save(); } });
    resumeEdit = sim.resumeEdit;
    $('#mundo').onclick = () => sim.undo(); $('#mclear').onclick = () => sim.clear();
    collect = () => {
      const arrows = draft.arrows || [];
      if (!arrows.length) return { error: 'Draw your arrows or skip the question.' };
      const ok = arrowResult(step, arrows);
      const wrong = arrows.find(a => ![step.arrows, ...(step.alts || [])].flat().some(b => arrowKey(a) === arrowKey(b)));
      return { result: ok ? 'right' : 'miss', given: arrows.map(a => describeArrow(step, a)).join(', '),
        note: ok ? '' : wrong ? explainArrow(c.m, c.i, wrong, notes.mech[c.m.id]) : 'Compare the complete set of arrows with the worked mechanism.' };
    };
  } else if (c.kind === 'rank') {
    const set = c.set, order = draft.order ||= [], shown = draft.shown ||= shuffle(set.items.map((_, k) => k));
    const draw = () => {
      $('#rpool').innerHTML = shown.filter(i => !order.includes(i)).map(i => `<button data-rk="${i}">${esc(set.items[i][0])}</button>`).join('');
      $('#rorder').innerHTML = order.map(i => `<li><button data-rb="${i}">${esc(set.items[i][0])}</button></li>`).join('');
      root.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { order.push(+b.dataset.rk); draw(); ($('#rpool button') || go).focus(); });
      root.querySelectorAll('[data-rb]').forEach(b => b.onclick = () => { order.splice(order.indexOf(+b.dataset.rb), 1); draw(); $('#rpool button').focus(); });
      save();
    };
    draw();
    collect = () => order.length !== set.items.length ? { error: 'Place each compound once.' }
      : { result: rankCorrect(set,order) ? 'right' : 'miss',
        given: rankText(set,order), note: rankingNote(set, order) };
  } else if (c.kind === 'rxn') {
    const sk = createSketcher($('#pksk'), graph => { draft.graph = graph; save(); }, draft.graph);
    for (const r of root.querySelectorAll('[name=geometry]')) {
      r.checked = draft.geometry === r.value;
      r.onchange = () => { draft.geometry = r.value; save(); };
    }
    collect = async () => {
      const geometry = draft.geometry;
      if (c.x.geometry && !geometry) return { error: 'Choose the geometry before submitting.' };
      const response = await examine(sk);
      if (response.status !== 'valid') return { error: response.message };
      if (geometry !== draft.geometry) return { error: 'Your answer changed. Submit again.' };
      const { correct, note } = judgePrediction(c.x, response, geometry);
      return { result: correct ? 'right' : 'miss', given: [response.smiles, geometry].filter(Boolean).join(' · '), note };
    };
  } else if (c.kind === 'synth') {
    const mod = await import('./synth.js'), data = await mod.load();
    if (!root.isConnected) return;
    collect = routeControls($('#simRoute'), c.x, mod, data, draft, shuffle, save);
  } else {
    const text = $('#simText'); text.value = draft.text || '';
    text.oninput = () => { draft.text = text.value; save(); };
    collect = () => text.value.trim() ? { result: 'self', given: text.value.trim() } : { error: 'Write your response or skip the question.' };
  }
  go.disabled = false;
  go.onclick = async () => {
    if (go.disabled || resumeEdit?.()) return;
    go.disabled = skip.disabled = true;
    try {
      const response = await collect();
      if (!root.isConnected) return;
      if (response.error) status.textContent = response.error;
      else { submit(response); return; }
    } catch { status.textContent = 'Unable to check this response. Retry when connected or skip the question.'; }
    go.disabled = skip.disabled = false;
  };
}
