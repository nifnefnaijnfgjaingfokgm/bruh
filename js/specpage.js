import { diagramKey, answerMark } from './diagram-key.js';
import { bindChoices } from './evidence.js';
// Spectra pages (#/spec): ¹H NMR assignment, signal counting, IR, mass spectrometry and structure-ID puzzles.
// Loaded only when one of these pages opens (like Insights); RDKit.js loads after that, the first time a page needs it.
// The site passes helpers in `site` so this file doesn't reach into app.js.
import * as SP from './spec.js';

export const CSS = `.sp-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:.6rem;margin:.6rem 0}
.sp-mol{background:#fff;border-radius:10px;display:block;margin:.3rem auto;max-width:100%;height:auto}
.sp-spec{width:100%;height:auto;display:block;background:var(--card);border:1px solid var(--line);border-radius:.5rem;touch-action:manipulation}
.sp-spec text{fill:var(--ink);font-size:11px;font-family:inherit}.sp-spec .ax{stroke:var(--ink);stroke-width:1;opacity:.6}.sp-spec .grid{stroke:var(--line);stroke-width:1}
.sp-spec .ln{stroke:var(--ink);stroke-width:1.4}.sp-spec .curve{fill:none;stroke:var(--ink);stroke-width:1.3}
.sp-spec .hit{fill:transparent;cursor:pointer}.sp-spec .hit:hover,.sp-spec .hit:focus{fill:color-mix(in srgb,var(--acc) 14%,transparent);outline:none}
.sp-spec .hit:is(.sel,.done,:focus-visible){stroke:var(--ink);stroke-width:1.6;vector-effect:non-scaling-stroke}
.sp-spec .hit.done{stroke-dasharray:5 3}
.sp-spec .sel{fill:color-mix(in srgb,var(--acc) 22%,transparent)}.sp-spec .done{fill:color-mix(in srgb,#2a9d5c 16%,transparent)}
.sp-spec .lab{font-size:10px;opacity:.85}.sp-spec .tagd{fill:var(--acc);font-weight:600}
.sp-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.8rem;align-items:start}@media (max-width:700px){.sp-two{grid-template-columns:1fr}}
.sp-tbl{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}.sp-tbl td,.sp-tbl th{text-align:left;padding:.2rem .45rem;border-bottom:1px solid var(--line)}
.sp-chips{display:flex;flex-wrap:wrap;gap:.35rem;margin:.4rem 0}.sp-chips button{min-width:2.4rem}
.sp-zoom{margin:.4rem 0;padding:.4rem .6rem;border:1px dashed var(--line);border-radius:.5rem}
.sp-signals{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr));gap:.45rem;margin-block:.5rem}
.sp-signals button{display:grid;gap:.12rem;text-align:left;font-variant-numeric:tabular-nums;min-height:48px;line-height:1.35}
.sp-signals button[aria-pressed=true]{outline:2px solid var(--acc);outline-offset:1px}
.sp-signals button small{font-size:.85rem}
.sp-detail{max-width:19rem;margin:auto;display:block}
.sp-chips button{min-width:44px;min-height:44px}
.sp-label{font-size:.9rem;color:var(--muted,inherit)}`;

let RD = null, data = null, state = {};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const sub = SP.subscript;
const LABEL = '<p class="sp-label">Approximate teaching spectrum generated from the structure using tabulated shifts and bands. Splitting uses a first-order model.</p>';
const loadingHTML = '<p class="muted" id="sp-load">Loading the structure toolkit (RDKit.js, about 7.5 MB the first time; after that it works offline)…</p>';

async function ready() {
  data ??= await fetch(new URL('../data/spectra.json', import.meta.url)).then(r => r.json());
  RD ??= await SP.loadRDKit();
  return { RD, data };
}
const graphs = new Map();
function g(m) { if (!graphs.has(m.id)) graphs.set(m.id, SP.readMol(RD, m.smiles)); return graphs.get(m.id); }

/* ---------- pictures ---------- */
const PALETTE = [[0.95, 0.45, 0.35], [0.3, 0.6, 0.95], [0.35, 0.8, 0.45], [0.95, 0.75, 0.25], [0.75, 0.45, 0.9], [0.3, 0.85, 0.85], [0.95, 0.5, 0.75], [0.6, 0.6, 0.6], [0.6, 0.8, 0.3], [0.9, 0.6, 0.4]];
/** The structure as SVG from RDKit; notes = { atomIndex: 'a' } letters next to atoms, colors = { atomIndex: k } palette entries. */
export function structureSVG(smiles, { notes = {}, colors = {}, w = 300, h = 220, alt = 'Structure' } = {}) {
  const ent = Object.entries(notes);
  const mol = RD.get_mol(ent.length ? `${smiles} |atomProp:${ent.map(([i, t]) => `${i}.atomNote.${t}`).join(':')}|` : smiles) || RD.get_mol(smiles);
  if (!mol) return '';
  try {
    const atoms = Object.keys(colors).map(Number), hc = Object.fromEntries(atoms.map(i => [i, PALETTE[colors[i] % PALETTE.length]]));
    const svg = mol.get_svg_with_highlights(JSON.stringify({ width: w, height: h, atoms, highlightAtomColors: hc, bonds: [], annotationFontScale: 0.9, backgroundColour: [1, 1, 1, 1] }));
    return `<figure role="img" aria-label="${esc(alt)}" style="margin:0">${svg.replace(/<\?xml[^>]*>/, '').replace('<svg ', '<svg class="sp-mol" ')}</figure>`;
  } finally { mol.delete(); }
}

/* ---------- ¹H spectrum drawing ---------- */
const binom = n => { let r = [1]; for (let i = 0; i < n; i++) r = r.map((v, k) => v + (r[k - 1] || 0)).concat(1); return r; };
/** Lines of a multiplet as [offset in Hz, relative height]. */
function lines(s) {
  let out = [[0, 1]];
  for (const p of s.parts || []) {
    const b = binom(p.n), next = [];
    for (const [o, h] of out) b.forEach((v, k) => next.push([o + (k - p.n / 2) * p.J, h * v]));
    out = next;
  }
  if (s.mult === 'm' && !(s.parts || []).length) out = [[-6, .6], [-3, .9], [0, 1], [3, .85], [6, .55], [9, .3]];
  const tot = out.reduce((t, x) => t + x[1], 0);
  return out.map(([o, h]) => [o, h / tot]);
}
const MHZ_DRAW = 60; // lines drawn as on a 60 MHz instrument, so multiplets are visible at this scale
export function nmrSVG(sig, { pick = null, done = new Set(), max = null, showMult = false, id = 'nmr' } = {}) {
  const W = 640, H = 230, L = 20, R = 620, top = 28, base = 190;
  const hi = max ?? Math.max(10, Math.ceil(Math.max(...sig.map(s => s.shift)) + 0.8));
  const x = d => L + (hi - d) / hi * (R - L);
  const peaks = sig.map(s => ({ s, ls: lines(s) }));
  const tall = Math.max(...peaks.map(p => Math.max(...p.ls.map(l => l[1])) * p.s.n * (p.s.br ? 0.35 : 1)));
  const yOf = v => base - v / tall * (base - top - 22);
  let body = '';
  for (let d = 0; d <= hi; d++) body += `<line class="grid" x1="${x(d)}" x2="${x(d)}" y1="${top - 10}" y2="${base}"/><text x="${x(d)}" y="${base + 14}" text-anchor="middle">${d}</text>`;
  body += `<line class="ax" x1="${L}" x2="${R}" y1="${base}" y2="${base}"/><text x="${(L + R) / 2}" y="${H - 4}" text-anchor="middle">δ (ppm)</text>`;
  peaks.forEach(({ s, ls }, k) => {
    if (s.br) body += `<path class="curve" d="M${x(s.shift + 0.35)},${base} Q${x(s.shift)},${yOf(s.n * 0.35)} ${x(s.shift - 0.35)},${base}"/>`;
    else for (const [o, v] of ls) { const xx = x(s.shift + o / MHZ_DRAW); body += `<line class="ln" x1="${xx}" x2="${xx}" y1="${base}" y2="${yOf(v * s.n)}"/>`; }
    const span = s.br ? 0.4 : Math.max(0.12, (Math.max(...ls.map(l => l[0])) - Math.min(...ls.map(l => l[0]))) / MHZ_DRAW / 2 + 0.08);
    const x0 = x(s.shift + span), x1 = x(s.shift - span), peakTop = s.br ? yOf(s.n * 0.35) : Math.min(...ls.map(([, v]) => yOf(v * s.n)));
    body += `<text class="lab" x="${x(s.shift)}" y="${Math.max(top - 2, peakTop - 6)}" text-anchor="middle">${s.n}H${showMult ? ' ' + s.mult : ''}</text>`;
    const cls = pick === k ? 'hit sel' : done.has(k) ? 'hit done' : 'hit';
    if (id==='nmr') body += `<rect class="${cls}" data-${id}="${k}" tabindex="0" role="button" aria-pressed="${pick===k}" aria-label="Signal at ${s.shift.toFixed(2)} ppm, ${s.n}H, ${SP.multName(s.mult)}${done.has(k)?', assigned to '+s.label:''}"  x="${Math.min(x0, x1)}" y="${top - 16}" width="${Math.max(16, Math.abs(x1 - x0))}" height="${base - top + 16}" rx="4"/>`;
  });
  return `<svg class="sp-spec" viewBox="0 0 ${W} ${H}" role="group" aria-label="¹H NMR spectrum, ${sig.length} signals">${body}</svg>`;
}
/** A close-up of one multiplet with its spacing in Hz. */
function zoomSVG(s) {
  const ls = lines(s), W = 300, H = 110, span = Math.max(20, ...ls.map(l => Math.abs(l[0]))) * 1.3, mx = Math.max(...ls.map(l => l[1]));
  const x = o => W / 2 + o / span * (W / 2 - 10);
  const body = s.br ? `<path class="curve" d="M20,90 Q150,10 280,90"/>` : ls.map(([o, v]) => `<line class="ln" x1="${x(o)}" x2="${x(o)}" y1="90" y2="${90 - v / mx * 70}"/>`).join('');
  const J = (s.J || []).map(j => `J ≈ ${j} Hz`).join(', ');
  return `<div class="sp-zoom"><svg class="sp-spec" viewBox="0 0 ${W} ${H}" style="max-width:300px" role="img" aria-label="Close-up: ${SP.multName(s.mult)}${J ? ', ' + J : ''}">${body}<line class="ax" x1="10" x2="${W - 10}" y1="90" y2="90"/></svg>
    <p class="ins-small" style="margin:.2rem 0">${s.shift.toFixed(2)} ppm · ${s.n}H · ${SP.multName(s.mult)}${s.br ? ' (broad)' : ''}${J ? ' · ' + J : ''}</p></div>`;
}

/* ---------- IR drawing ---------- */
export function irSVG(bands, { mark = null, labels = false, id = 'ir' } = {}) {
  const W = 640, H = 230, L = 34, R = 626, top = 14, base = 190;
  const x = v => L + (4000 - v) / 3500 * (R - L), y = t => top + (100 - t) / 100 * (base - top);
  let path = '';
  for (let v = 4000; v >= 500; v -= 4) path += (v === 4000 ? 'M' : 'L') + x(v).toFixed(1) + ',' + y(SP.irCurve(bands, v)).toFixed(1);
  let body = '';
  for (const v of [4000, 3500, 3000, 2500, 2000, 1500, 1000, 500]) body += `<line class="grid" x1="${x(v)}" x2="${x(v)}" y1="${top}" y2="${base}"/><text x="${x(v)}" y="${base + 14}" text-anchor="middle">${v}</text>`;
  body += `<line class="ax" x1="${L}" x2="${R}" y1="${base}" y2="${base}"/><text x="${(L + R) / 2}" y="${H - 4}" text-anchor="middle">wavenumber (cm⁻¹)</text>`;
  body += `<text x="4" y="${top + 8}">%T</text><path class="curve" d="${path}"/>`;
  if (mark != null) body += `<line x1="${x(mark)}" x2="${x(mark)}" y1="${top}" y2="${base}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 3"/>`;
  if (labels) bands.filter(b => b.diag || b.tag === 'sp3 CH').forEach((b, k) => { if (b.tag === 'sp3 CH' && k % 2) return; body += `<text class="lab tagd" x="${x(b.at)}" y="${Math.min(base - 4, y(SP.irCurve(bands, b.at)) + 12 + (k % 2) * 11)}" text-anchor="middle">${b.at}</text>`; });
  if (id==='ir') body += `<rect class="hit" data-${id}="area" x="${L}" y="${top}" width="${R - L}" height="${base - top}" tabindex="0" role="button" aria-label="IR spectrum: tap a band, or use the arrow keys and Enter"/>`;
  return `<svg class="sp-spec" viewBox="0 0 ${W} ${H}" role="group" aria-label="IR spectrum">${body}</svg>`;
}
const irX = (svg, ev) => { const r = svg.getBoundingClientRect(), vx = (ev.clientX - r.left) / r.width * 640; return 4000 - (vx - 34) / (626 - 34) * 3500; };

/* ---------- MS drawing ---------- */
function msSVG(peaks, { lo, hi, note = '' } = {}) {
  const W = 640, H = 200, L = 34, R = 626, top = 16, base = 164;
  lo ??= Math.max(0, Math.min(...peaks.map(p => p[0])) - 10); hi ??= Math.max(...peaks.map(p => p[0])) + 8;
  const x = m => L + (m - lo) / (hi - lo) * (R - L), y = v => base - v / 100 * (base - top);
  let body = `<line class="ax" x1="${L}" x2="${R}" y1="${base}" y2="${base}"/><text x="${(L + R) / 2}" y="${H - 4}" text-anchor="middle">m/z${note}</text>`;
  const step = hi - lo > 120 ? 20 : hi - lo > 50 ? 10 : 2;
  for (let m = Math.ceil(lo / step) * step; m <= hi; m += step) body += `<text x="${x(m)}" y="${base + 14}" text-anchor="middle">${m}</text>`;
  for (const [m, v, lab] of peaks) body += `<line class="ln" x1="${x(m)}" x2="${x(m)}" y1="${base}" y2="${y(v)}" stroke-width="3"/>${lab ? `<text class="lab tagd" x="${x(m)}" y="${y(v) - 4}" text-anchor="middle">${lab}</text>` : ''}`;
  return `<svg class="sp-spec" viewBox="0 0 ${W} ${H}" role="img" aria-label="Mass spectrum: ${peaks.map(p => `m/z ${p[0]} at ${Math.round(p[1])}%`).join(', ')}">${body}</svg>`;
}

/* ---------- hub ---------- */
function hub(site) {
  const sid = site.S.spec?.sid || {}, solved = Object.values(sid).filter(v => v === 'solved').length;
  return `<h1>🔬 Spectra</h1>${site.hySays('Read a spectrum the way you would on an exam: count, place, split, then build the structure.', 'happy', 64)}
    <div class="sp-tiles">
      <a class="tile" href="#/spec/evidence"><b>Rule out a structure</b><small>Choose between isomers. Check the formula, observed bands and missing evidence.</small></a>
      <a class="tile" href="#/spec/nmr"><b>¹H NMR: assign the peaks</b><small>40 structures. Tap a peak, then the H that cause it.</small></a>
      <a class="tile" href="#/spec/count"><b>How many signals?</b><small>¹H and ¹³C, by symmetry. Any structure: draw your own.</small></a>
      <a class="tile" href="#/spec/ir"><b>IR: find the band</b><small>Tap the telling band and name the group. Endless variants.</small></a>
      <a class="tile" href="#/spec/measured"><b>Model vs. measured</b><small>Compare real mass spectra with isotope patterns. Four examples and four new problems.</small></a>
      <a class="tile" href="#/spec/ms"><b>Mass spec</b><small>Nitrogen rule, Cl and Br patterns, unsaturation, common losses.</small></a>
      <a class="tile" href="#/spec/sid"><b>Structure ID puzzles</b><small>Formula, IR and NMR: draw the structure. ${solved} of 25 solved.</small></a>
    </div>
    <div class="card"><h3>How these spectra are made</h3><p>The <a href="#/spec/measured">measured comparison</a> uses experimental peak lists from Empa via MassBank. Each sample includes its source and acquisition conditions.</p><p>For the other exercises, the site builds a <b>teaching spectrum</b> from the structure with standard tables (¹H and ¹³C shift increments, n+1 splitting, IR band positions, isotope masses). It is first-order and approximate: real spectra have overlapping peaks, second-order patterns and shifts that move a few tenths of a ppm.</p>
    <p>Signal counts come from the structure's symmetry, worked out by RDKit.js. They are topological: where two H on one CH₂ are diastereotopic, the page says so.</p></div>
    <p><a href="#/ch/14">Topic 14: IR and mass spectrometry</a> · <a href="#/ch/15">Topic 15: NMR</a></p>`;
}

/* ---------- ¹H NMR assignment ---------- */
function nmrPick(site) {
  const pool = data.filter(m => m.use === 'nmr'), seen = site.S.spec?.nmr || {};
  const fresh = pool.filter(m => !seen[m.id]);
  return pick(fresh.length ? fresh : pool);
}
function signalText(s) {
  return s.shift.toFixed(2) + ' ppm · ' + s.n + 'H · ' + SP.multName(s.mult) +
    (s.br ? ' (broad)' : '') + (s.J?.length ? ' · J ≈ ' + s.J.join(', ') + ' Hz' : '');
}
function signalList(st) {
  const { sig, sel, done, candidates } = st;
  const buttons = sig.map((s, k) => {
    const parts = signalText(s).split(' · ');
    return `<button type="button" data-signal="${k}" aria-pressed="${sel === k}"${candidates && !candidates.includes(k) ? ' hidden' : ''}>
      <strong>${parts.slice(0, 2).join(' · ')}${done.has(k) ? ' ✓ ' + s.label : ''}${sel===k?' · Selected':''}</strong>
      <small>${parts.slice(2).join(' · ')}</small></button>`;
  });
  const overlap = sig.some((s, k) => sig.some((t, j) => k !== j && s.shift === t.shift));
  return `<section aria-label="Signal list"><p class="note">${overlap ? 'Two signals share a shift in this teaching model. Use their splitting patterns to tell them apart.' : 'Choose any signal by shift, integration and splitting.'}</p>
    ${candidates ? '<p role="status"><b>Overlapping peaks.</b> Which signal did you mean? <button class="link" id="nall">Show all</button></p>' : ''}
    <div class="sp-signals">${buttons.join('')}</div></section>`;
}
function vinylDetail(sig) {
  const cis = sig.find(s => s.cisToH === true), trans = sig.find(s => s.cisToH === false);
  const ref = sig.find(s => s.kind === 'vinyl' && s.cisToH === undefined);
  if (!ref || !cis || !trans) return '';
  return `<figure style="margin:0"><svg class="sp-detail" role="img" aria-label="Styrene. H ${cis.label} is cis to H ${ref.label}. H ${trans.label} is trans to H ${ref.label}." viewBox="0 0 260 104">
    <path d="M95 49H165M95 55H165M95 52L60 26M95 52L60 78M165 52L200 26M165 52L200 78" stroke="currentColor" stroke-width="2.5" fill="none"/>
    <g fill="currentColor" text-anchor="middle" font-size="18">
    <text x="41" y="24">H (${ref.label})</text><text x="41" y="92">Ph</text>
    <text x="219" y="24">H (${cis.label})</text><text x="219" y="92">H (${trans.label})</text></g></svg>
    <figcaption class="note">Ph is the phenyl ring. Compare each terminal H with H (${ref.label}). Across this bond, the trans pair has the larger coupling.</figcaption></figure>`;
}
function nmrPage(site, id) {
  const st = state.nmr;
  if (!st || (id && st.m.id !== id)) {
    const m = id ? data.find(x => x.id === id && x.use === 'nmr') : nmrPick(site);
    if (!m) return '<p>Not found.</p>';
    const sig = SP.protonNMR(g(m));
    // A letter must not encode the shift rank. Keep the mapping stable through retries.
    const labels = shuffle(sig.map(s => s.label));
    sig.forEach((s, k) => { s.label = labels[k]; });
    state.nmr = { m, sig, sel: null, done: new Map(), tries: 0, firstRight: 0, wrongOn: new Set(), msg: '' };
  }
  const { m, sig, sel, done, msg } = state.nmr, gr = g(m);
  const notes = {}, colors = {};
  sig.forEach((s, k) => s.atoms.forEach(a => { notes[a] = notes[a] ? notes[a] + '/' + s.label : s.label; if (done.has(k)) colors[a] = k; }));
  const letters = sig.map(s => s.label).sort(), finished = done.size === sig.length;
  return `<p class="crumbs" data-nmr-id="${esc(m.id)}"><a href="#/spec">Spectra</a> · ¹H NMR assignment</p><h1>${esc(m.name)}</h1>
    <p class="muted">${sub(gr.formula.text)}. Tap a peak, then the letter of the H that cause it. Letters sit on the atom that carries those H.</p>
    <div class="sp-two"><div>${structureSVG(m.smiles, { notes, colors, alt: `Structure of ${m.name} with letters a to ${letters.at(-1)} on the H-bearing atoms` })}${m.id === 'styrene' ? vinylDetail(sig) : ''}</div>
    <div>${sel != null ? '<div tabindex="0" role="group" aria-label="Signal close-up">' + zoomSVG(sig[sel]) + '</div>' : '<p class="muted ins-small">Select a peak or use the signal list to see it close up.</p>'}</div></div>
    ${nmrSVG(sig, { pick: sel, done: new Set(done.keys()), id: 'nmr' })}${LABEL}
    ${signalList(state.nmr)}
    ${diagramKey('nmr',{open:state.nmr.keyOpen})}
    <div role="status" id="nstatus">${msg}</div>
    ${sel != null ? `<div class="row"><button id="nprev">Previous signal</button><button id="nforward">Next signal</button></div>` : ''}
    ${sel != null && !done.has(sel) ? `<p id="nquestion">Which H produce ${signalText(sig[sel])}?</p><div class="sp-chips" role="group" aria-labelledby="nquestion">${letters.map(l => {
      const k = sig.findIndex(s => s.label === l);
      return `<button data-nl="${k}" aria-describedby="nstatus"${done.has(k) ? ' disabled' : ''}>${l}</button>`;
    }).join('')}</div>` : ''}
    ${finished ? `<div class="card"><p class="ok">All ${sig.length} peaks assigned, ${state.nmr.firstRight} right on the first try.</p>
      <table class="sp-tbl"><tr><th>δ</th><th>H</th><th>Pattern</th><th></th></tr>${sig.map(s => `<tr><td>${s.shift.toFixed(2)}</td><td>${s.n}H</td><td>${SP.multName(s.mult)}${s.br ? ', broad' : ''}</td><td class="ins-small">${esc(s.why)}</td></tr>`).join('')}</table>
      <div class="row" style="margin-top:.5rem"><button class="pri" id="nnext">Next structure →</button>${site.flagButton('Spectra NMR ' + m.id)}</div></div>` : ''}`;
}
function nmrWhy(sig, k, l) {
  const s = sig[k], t = sig[l];
  if (s.n !== t.n && !s.merged) return `This peak integrates to ${s.n}H, but ${t.label} has ${t.n}H. Integration counts the H in each environment.`;
  if (s.mult !== t.mult) return `This peak is a ${SP.multName(s.mult)}${s.parts?.length ? ` (${s.parts.map(p => p.n).join(' + ')} neighboring H)` : ''}; ${t.label} would be a ${SP.multName(t.mult)}${t.parts?.length ? ` (${t.parts.map(p => p.n).join(' + ')} neighboring H, n+1)` : ''}.`;
  return `Same size and pattern, so the shift decides: ${s.shift.toFixed(1)} ppm fits ${SP.shiftRegion(s.shift)[0] || 'this region'}; ${t.label} should sit near ${t.shift.toFixed(1)} ppm.`;
}
const nmrSkill = s => s.kind === 'ArH' ? 'ar' : s.kind === 'vinyl' ? 'vinyl' : ['COOH', 'OH', 'ArOH', 'NH', 'NHamide'].includes(s.kind) ? 'xh' : s.kind === 'CHO' ? 'cho' : s.shift >= 3 ? 'hetero' : 'alkyl';
function nmrAfter(site) {
  const st = state.nmr, app = site.app;
  const key = app.querySelector('.diagram-key');
  if (key) key.ontoggle = () => { st.keyOpen = key.open; };
  const redraw = async selector => {
    await site.show();
    if (state.nmr === st) app.querySelector(selector)?.focus();
  };
  const select = k => {
    st.sel = k; st.msg = ''; st.candidates = null;
    redraw(st.done.has(k) ? '#nforward' : '[data-nl]:enabled');
  };
  const peaks = [...app.querySelectorAll('[data-nmr]')];
  peaks.forEach((r, k) => {
    r.onclick = e => {
      const hits = peaks.flatMap((p, i) => {
        const box = p.getBoundingClientRect();
        return e.clientX >= box.left && e.clientX <= box.right ? [i] : [];
      });
      if (hits.length <= 1) return select(k);
      st.candidates = hits; st.sel = null; st.msg = ''; redraw('[data-signal]:not([hidden])');
    };
    r.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(k); } };
  });
  app.querySelectorAll('[data-signal]').forEach(b => b.onclick = () => select(Number(b.dataset.signal)));
  const all = app.querySelector('#nall');
  if (all) all.onclick = () => { st.candidates = null; redraw('[data-signal]'); };
  for (const [id, offset] of [['#nprev', -1], ['#nforward', 1]]) {
    const button = app.querySelector(id);
    if (button) button.onclick = () => select((st.sel + offset + st.sig.length) % st.sig.length);
  }
  app.querySelectorAll('[data-nl]').forEach(b => b.onclick = () => {
    const k = st.sel, l = Number(b.dataset.nl), s = st.sig[k], ok = k === l;
    const first = !st.wrongOn.has(k);
    if (ok) {
      st.done.set(k, l); if (first) st.firstRight++;
      st.msg = `<p class="ok">✓ ${s.label}: ${esc(s.why)}</p>`; st.sel = null;
      // Log one first attempt per peak. A prior miss is already recorded below.
      if (first) site.Log.add({ id: `spec:nmr:${st.m.id}:${nmrSkill(s)}`, kind: 'spec', score: true, given: st.sig[l].label, want: s.label });
    } else {
      st.wrongOn.add(k); st.msg = `<p class="no">✗ Not ${st.sig[l].label}. ${esc(nmrWhy(st.sig, k, l))}</p>`;
      if (first) site.Log.add({ id: `spec:nmr:${st.m.id}:${nmrSkill(s)}`, kind: 'spec', score: false, given: st.sig[l].label, want: s.label });
    }
    if (st.done.size === st.sig.length) { const S = site.S; S.spec ||= {}; S.spec.nmr ||= {}; S.spec.nmr[st.m.id] = st.firstRight === st.sig.length ? 'clean' : 'done'; site.save(); }
    const next = st.sig.findIndex((s, i) => !st.done.has(i));
    redraw(!ok ? '[data-nl]:enabled' : next < 0 ? '#nnext' : '[data-signal="' + next + '"]');
  });
  const n = app.querySelector('#nnext'); if (n) { n.onclick = () => { state.nmr = null; location.hash === '#/spec/nmr' ? site.show() : (location.hash = '#/spec/nmr'); }; n.focus(); }
}

/* ---------- signal count ---------- */

const countLink='<a href="#/spec/count/compare">When can the count change?</a>';
function countNote(c,signals) {
  return `<aside class="count-note">
    <p><b>What the count means</b> · These are predicted environments. Different environments can overlap at similar shifts. A multiplet can have several lines from a single environment. Exchange can broaden an OH or NH signal.</p>
    ${signals.some(e=>e.merged>1)?'<p><b>Overlapping ring signals.</b> One letter here marks multiple aromatic environments with similar estimated shifts. The total counts those environments separately.</p>':''}
    ${c.note?`<p><b>Check the CH₂ hydrogens.</b> ${esc(c.note)}</p>`:''}
    <p>${countLink}</p></aside>`;
}
function compareCounts() {
  const row=(smi,name,why)=>{
    const c=SP.signalCount(SP.readMol(RD,smi));
    return `<section class="card"><h2>${name}</h2>${structureSVG(smi,{alt:name})}
      <p><b>${c.H} proton ${c.H===1?'environment':'environments'}</b> by connectivity</p><p>${why}</p></section>`;
  };
  return `<p class="crumbs"><a href="#/spec/count">Count signals</a> · <a href="#/ch/15">Topic 15</a></p>
    <h1>When can the count change?</h1>
    <p>Compare proton environments in an achiral solvent. Count the OH proton in 2-butanol and assume the OH peak can be seen.</p>
    <div class="sp-two">${row('CC(C)=O','Acetone','The carbonyl has two identical methyl groups. Symmetry relates them and rapid methyl rotation averages the three H in each group. All six H share a shift.')}
    ${row('CCC(C)O','2-Butanol','The two methyl groups have different neighbors. Add one CH, the OH and a CH₂. The simple model groups both CH₂ hydrogens together. Look at the stereocenter next door.')}</div>
    <form class="card" id="count-explain"><h2>Defend your count for 2-butanol</h2>
    <p>How many ¹H environments or resolved signal groups would you report? Choose a model or explain a possible observation. This comparison is ungraded.</p>
    <label>Count <select required name="total"><option value="">Choose…</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
    <label>Reason <select required name="why"><option value="">Choose…</option><option value="simple">Group H by connectivity</option>
    <option value="distinct">Treat the two CH₂ protons separately</option>
    <option value="overlap">Two distinct CH₂ shifts overlap</option>
    <option value="split">Count each line in a multiplet</option></select></label>
    <button class="pri">Check explanation</button><div role="status" id="count-result"></div></form>`;
}
function explainCount(form) {
  form.onsubmit=e=>{
    e.preventDefault();
    const {total,why}=Object.fromEntries(new FormData(form));
    const match={simple:'5',distinct:'6',overlap:'5'}[why]===total;
    const reason={
      simple:'The introductory model counts two CH₃ groups, one CH₂ group, a CH and the OH. That gives four carbon-bound groups plus OH.',
      distinct:'Replace one CH₂ hydrogen with D, then try the other. The products are diastereomers because the adjacent stereocenter stays fixed. These diastereotopic H can give two different shifts.',
      overlap:'If those two CH₂ shifts cannot be resolved, you might see one fewer group than the number of environments.',
      split:'Spin–spin coupling can split one signal into a multiplet. Count environments, not individual lines.'
    }[why];
    form.querySelector('#count-result').innerHTML=`<p><b>${match?'That explanation fits.':'Recheck what you counted.'}</b> ${reason}</p>`;
  };
}

function countPage(site, mode) {
  if (mode === 'compare') return compareCounts();
  if (mode === 'draw') return `<p class="crumbs"><a href="#/spec">Spectra</a> · <a href="#/spec/count">How many signals?</a> · your own structure</p>
    <h1>Count the signals in any structure</h1><p class="muted">Draw a structure; the page shows each set of equivalent atoms in one color.</p>
    <div id="sk"></div><div class="row" style="margin-top:.5rem"><button class="pri" id="cdo">Count</button></div><div id="cout" aria-live="polite"></div>`;
  let st = state.count;
  if (!st || st.next) {
    const pool = data, m = pick(pool.filter(x => x.id !== st?.m?.id)), gr = g(m);
    st = state.count = { m, c: SP.signalCount(gr), h: null, cc: null, score: st?.score || [0, 0] };
  }
  const { m, c, h, cc } = st, answered = h != null && cc != null;
  const btns = (key, val, right) => Array.from({ length: 10 }, (_, k) => k + 1).map(v => `<button data-${key}="${v}"${val != null ? ' disabled' : ''} class="${val != null && v === right ? 'right' : val === v ? 'wrong' : ''}">${v}${val!=null?answerMark(v===right,val===v):''}</button>`).join('');
  let pic = structureSVG(m.smiles, { alt: `Structure of ${m.name}` });
  const sig=answered ? SP.protonNMR(g(m)) : [];
  if (answered) {
    const colors = {}, notes = {};
    sig.forEach((s, k) => s.atoms.forEach(a => { colors[a] = k; notes[a] = notes[a] ? notes[a] + '/' + s.label : s.label; }));
    pic = structureSVG(m.smiles, { notes, colors, alt: `Structure of ${m.name}, H environments lettered` });
  }
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · How many signals? ${st.score[1] ? `· ${st.score[0]} / ${st.score[1]}` : ''}</p>
    <h1>${esc(m.name)}</h1>${pic}
    <p>Use the introductory model. Group the H on each saturated CH₂. For a terminal alkene, distinguish the two H if the opposite carbon carries two different groups. Include OH and NH where present. Ignore splitting and overlap.</p>
    <p><b>Predicted ¹H environments?</b></p><div class="sp-chips">${btns('ch', h, c.H)}</div>
    <p><b>Predicted ¹³C environments?</b></p><div class="sp-chips">${btns('cc', cc, c.C)}</div>
    ${answered ? `<p class="${h === c.H && cc === c.C ? 'ok' : 'no'}">${h === c.H ? '✓' : '✗'} ${c.H} ¹H environment${c.H !== 1 ? 's' : ''} (lettered by environment). ${cc === c.C ? '✓' : '✗'} ${c.C} ¹³C environment${c.C !== 1 ? 's' : ''}: one per set of equivalent carbons.</p>
      ${countNote(c,sig)}
      <div class="row"><button class="pri" id="cnext">Next →</button><a class="btn" href="#/spec/count/draw">Draw your own</a>${site.flagButton('Spectra count ' + m.id)}</div>` : `<p class="ins-small"><a href="#/spec/count/draw">Or draw your own structure to count</a> · ${countLink}</p>`}`;
}
function countAfter(site, mode) {
  if (mode === 'compare') return explainCount(site.app.querySelector('#count-explain'));
  const app = site.app;
  if (mode === 'draw') {
    const sk = site.createSketcher(app.querySelector('#sk'));
    app.querySelector('#cdo').onclick = () => {
      const info = sk.inspect(), out = app.querySelector('#cout');
      if (!info.smiles || info.net) { out.textContent = info.message || 'This counting model expects a neutral molecule.'; return; }
      const smi = info.smiles;
      const gr = SP.readMol(RD, smi);
      if (!gr) { out.innerHTML = '<p class="no">That drawing isn\'t a valid structure.</p>'; return; }
      const c = SP.signalCount(gr), sig = SP.protonNMR(gr), carb = SP.carbonNMR(gr), colors = {}, notes = {};
      sig.forEach((s, k) => s.atoms.forEach(a => { colors[a] = k; notes[a] = notes[a] ? notes[a] + '/' + s.label : s.label; }));
      out.innerHTML = `${structureSVG(smi, { notes, colors, alt: 'Your structure, H environments lettered' })}
        <p><b>${c.H}</b> ¹H environment${c.H !== 1 ? 's' : ''} and <b>${c.C}</b> ¹³C environment${c.C !== 1 ? 's' : ''}. ${sub(gr.formula.text)}.</p>${countNote(c,sig)}
        <details><summary>Show the teaching ¹H and ¹³C spectra</summary>${nmrSVG(sig, { showMult: true, id: 'nmrv' })}
        <p class="ins-small">¹³C (approximate): ${carb.map(x => `${x.shift}`).join(', ')} ppm</p>${LABEL}</details>`;
    };
    return;
  }
  const st = state.count;
  const ans = () => {
    if (st.h == null || st.cc == null) return site.show();
    const okH = st.h === st.c.H, okC = st.cc === st.c.C;
    st.score[1]++; if (okH && okC) st.score[0]++;
    site.Log.add({ id: 'spec:count1h:' + st.m.id, kind: 'spec', score: okH, given: String(st.h), want: String(st.c.H) });
    site.Log.add({ id: 'spec:count13c:' + st.m.id, kind: 'spec', score: okC, given: String(st.cc), want: String(st.c.C) });
    site.show();
  };
  app.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { if (st.h == null) { st.h = Number(b.dataset.ch); ans(); } });
  app.querySelectorAll('[data-cc]').forEach(b => b.onclick = () => { if (st.cc == null) { st.cc = Number(b.dataset.cc); ans(); } });
  const n = app.querySelector('#cnext'); if (n) { n.onclick = () => { st.next = true; site.show(); }; n.focus(); }
}

/* ---------- IR ---------- */
const PRIMARY = new Set(['C=O ketone', 'C=O aldehyde', 'C=O ester', 'C=O acid', 'C=O amide', 'C=O acid chloride', 'C=O anhydride', 'acid OH', 'alcohol OH', 'amine NH', 'amide NH', 'nitrile', 'alkyne CH', 'nitro']);
const irSkill = tag => tag.startsWith('C=O') ? 'ircarbonyl' : /OH|NH/.test(tag) ? 'irxh' : 'irother';
function irPage(site) {
  let st = state.ir;
  if (!st || st.next) {
    const pool = data.filter(m => SP.irBands(g(m)).some(b => PRIMARY.has(b.tag)));
    const m = pick(pool.filter(x => x.id !== st?.m?.id));
    st = state.ir = { m, bands: SP.irBands(g(m)), at: null, band: null, named: null, score: st?.score || [0, 0] };
  }
  const { m, bands, band, named } = st, done = named != null;
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · IR: find the band ${st.score[1] ? `· ${st.score[0]} / ${st.score[1]}` : ''}</p>
    <h1>Which band tells you the group?</h1>
    <p class="muted">${done ? '' : 'Tap the band (above 1500 cm⁻¹) that best shows this compound\'s functional group, then name it. Keyboard: focus the spectrum, move with ← →, Enter to pick.'}</p>
    ${irSVG(bands, { mark: st.at, labels: done, id: 'ir' })}<p class="sp-label">Teaching spectrum generated from a table of band positions.</p>
    <div aria-live="polite">${band && !done ? `<p>You picked the band at about <b>${band.at} cm⁻¹</b>. What is it?</p><div class="sp-chips">${st.opts.map(t => `<button data-irn="${esc(t)}">${esc(SP.IR_TAGS[t] || t)}</button>`).join('')}</div>` : ''}
    ${st.at != null && !band && !done ? '<p class="no">No telling band there. Look for a strong or distinctive band above 1500 cm⁻¹ (C–H just below 3000 is in almost everything).</p>' : ''}</div>
    ${done ? `<div class="card"><p class="${st.right ? 'ok' : 'no'}">${st.right ? '✓' : '✗'} ${esc(band.label)} at ${band.at} cm⁻¹.${st.right ? '' : ` You said: ${esc(SP.IR_TAGS[named] || named)}.`}</p>
      <div class="sp-two"><div>${structureSVG(m.smiles, { alt: `Structure of ${m.name}` })}<p style="text-align:center">${esc(m.name)}</p></div>
      <div><table class="sp-tbl">${bands.filter(b => b.diag || b.tag === 'sp3 CH').filter((b, k, a) => a.findIndex(x => x.tag === b.tag) === k).map(b => `<tr><td>${b.at}</td><td>${esc(b.label)}</td></tr>`).join('')}</table></div></div>
      <div class="row"><button class="pri" id="irnext">Next spectrum →</button>${site.flagButton('Spectra IR ' + m.id)}</div></div>` : ''}`;
}
function irAfter(site) {
  const st = state.ir, app = site.app, svg = app.querySelector('.sp-spec'), area = app.querySelector('[data-ir]');
  const choose = v => {
    if (st.named != null) return;
    const near = st.bands.filter(b => b.diag && Math.abs(b.at - v) < Math.max(60, b.w * 0.7)).sort((a, b) => Math.abs(a.at - v) - Math.abs(b.at - v))[0];
    st.at = Math.round(v); st.band = near && near.at > 1500 && near.tag !== 'sp3 CH' ? near : null;
    // Six names to choose from: the right one, other carbonyls when it is a C=O, and other common groups.
    if (st.band) { const t = st.band.tag, same = [...PRIMARY].filter(x => x !== t && x.startsWith('C=O') === t.startsWith('C=O')), other = [...PRIMARY, 'sp2 CH', 'alkene', 'ring'].filter(x => x !== t && !same.includes(x));
      st.opts = shuffle([t, ...shuffle(same).slice(0, 3), ...shuffle(other)].slice(0, 6)); }
    site.show();
  };
  if (area) {
    area.onclick = e => choose(irX(svg, e));
    area.onkeydown = e => {
      if (st.named != null) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); st.kb = Math.max(500, Math.min(4000, (st.kb ?? 3000) + (e.key === 'ArrowLeft' ? 25 : -25))); st.at = st.kb; st.band = null; site.show().then(() => app.querySelector('[data-ir]')?.focus()); }
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(st.kb ?? 3000); }
    };
  }
  app.querySelectorAll('[data-irn]').forEach(b => b.onclick = () => {
    st.named = b.dataset.irn; st.right = st.named === st.band.tag;
    st.score[1]++; if (st.right) st.score[0]++;
    site.Log.add({ id: `spec:${irSkill(st.band.tag)}:${st.m.id}`, kind: 'spec', score: st.right, given: st.named, want: st.band.tag });
    site.show();
  });
  const n = app.querySelector('#irnext'); if (n) { n.onclick = () => { st.next = true; site.show(); }; n.focus(); }
}

/* ---------- mass spectrometry ---------- */
function lossesOf(gr) {
  const out = [], has = id => gr.groups.some(x => x.id === id), A = gr.atoms;
  if (has('alcohol')) out.push([18, 'H₂O (water)', 'Alcohols often lose water (M − 18).']);
  for (const e of gr.groups.filter(x => x.id === 'ester')) {
    const r = A[e.atoms[4]];
    if (r.h === 3) out.push([31, 'OCH₃ (methoxy)', 'Methyl esters lose ·OCH₃ (M − 31) to give an acylium ion.']);
    if (r.h === 2 && r.nb.length === 2 && r.nb.some(n => A[n.i].h === 3)) out.push([45, 'OCH₂CH₃ (ethoxy) or COOH', 'Ethyl esters lose ·OCH₂CH₃ (M − 45) to give an acylium ion.']);
  }
  if (has('acid')) out.push([45, 'OCH₂CH₃ (ethoxy) or COOH', 'Carboxylic acids lose ·COOH (M − 45); M − 17 (·OH) is common too.']);
  if (has('ketone') || has('aldehyde')) {
    for (const grp of gr.groups.filter(x => x.id === 'ketone' || x.id === 'aldehyde')) {
      const c = grp.atoms[grp.id === 'ketone' ? 1 : 0];
      for (const n of A[c].nb) { const b = A[n.i]; if (n.o !== 1) continue;
        if (b.el === 'C' && b.h === 3) out.push([15, 'CH₃ (methyl radical)', 'α-cleavage next to C=O: a methyl radical leaves (M − 15).']);
        if (b.el === 'C' && b.h === 2 && b.nb.length === 2 && A[b.nb.find(m => m.i !== c).i].h === 3) out.push([29, 'CHO or C₂H₅ (ethyl)', 'α-cleavage next to C=O: an ethyl radical leaves (M − 29).']); }
      if (grp.id === 'aldehyde') out.push([29, 'CHO or C₂H₅ (ethyl)', 'Aldehydes lose ·CHO (M − 29) as well as H· (M − 1).']);
    }
  }
  if (A.some(a => a.el === 'C' && !a.ar && a.h === 0 && a.nb.filter(n => A[n.i].h === 3).length === 3)) out.push([15, 'CH₃ (methyl radical)', 'A tert-butyl group loses a methyl radical easily (M − 15): the cation left is tertiary.']);
  return out.filter((x, k, a) => a.findIndex(y => y[0] === x[0]) === k);
}
function msQuestion() {
  const kinds = ['n', 'hal', 'dou', 'loss'], kind = pick(kinds);
  if (kind === 'dou') {
    const c = SP.randomFormula(Math.random), d = SP.dou(c);
    return { kind, skill: 'dou', id: 'dou', q: `How many degrees of unsaturation (rings + π bonds) does <b>${sub(SP.formulaText(c))}</b> have?`, opts: [0, 1, 2, 3, 4, 5, 6].map(String), want: String(d),
      why: `DoU = (2C + 2 + N − H − X) / 2 = (2·${c.C} + 2${c.N ? ' + ' + c.N : ''} − ${c.H}${c.Cl || c.Br ? ' − 1' : ''}) / 2 = ${d}. Oxygen doesn't change it.` };
  }
  if (kind === 'hal') {
    const halo = data.filter(m => SP.haloKey(g(m).formula.count) !== 'none'), keys = Object.keys(SP.HALO_PATTERNS);
    const m = Math.random() < 0.5 ? pick(halo) : pick(data), c = g(m).formula.count, key = SP.haloKey(c);
    if (!key) return msQuestion();
    const M = SP.nominalMass(c), pat = SP.HALO_PATTERNS[key], top = Math.max(...pat);
    const peaks = pat.map((v, k) => [M + 2 * k, v / top * 100, k ? `M+${2 * k}` : 'M']);
    return { kind, skill: 'mshal', id: key, m, q: 'The molecular-ion region looks like this. Which halogens does the molecule have?', svg: msSVG(peaks, { lo: M - 6, hi: M + 8 }), opts: keys, labels: SP.HALO_NAMES, want: key,
      why: `${SP.HALO_NAMES[key][0].toUpperCase() + SP.HALO_NAMES[key].slice(1)}: ${key === 'none' ? 'no M+2 peak worth mentioning.' : key === 'Cl' ? 'M : M+2 about 3 : 1 (³⁵Cl and ³⁷Cl).' : key === 'Br' ? 'M : M+2 about 1 : 1 (⁷⁹Br and ⁸¹Br).' : key === 'Cl2' ? 'M : M+2 : M+4 about 9 : 6 : 1.' : key === 'Br2' ? 'M : M+2 : M+4 about 1 : 2 : 1.' : 'M : M+2 : M+4 about 3 : 4 : 1.'} This one is ${m.name}, M = ${M}.` };
  }
  if (kind === 'loss') {
    const cands = data.map(m => [m, lossesOf(g(m))]).filter(x => x[1].length);
    const [m, ls] = pick(cands), [loss, want, why] = pick(ls), M = SP.nominalMass(g(m).formula.count);
    const peaks = [[M, 35, 'M⁺'], [M - loss, 100, `${M - loss}`]];
    if (g(m).groups.some(x => x.id === 'arene')) peaks.push([77, 30, '77']);
    return { kind, skill: 'msloss', id: String(loss), m, q: `${esc(m.name)} (M = ${M}) gives a big peak at m/z ${M - loss}. What was lost?`, svg: msSVG(peaks, { lo: Math.min(...peaks.map(p => p[0])) - 10, hi: M + 6 }),
      opts: shuffle([...new Set([want, ...shuffle(SP.LOSSES.map(l => l[1]).filter(l => l !== want)).slice(0, 4)])]), want, why: `M − ${loss}: ${why}` };
  }
  const m = pick(data), c = g(m).formula.count, M = SP.nominalMass(c), N = c.N || 0;
  return { kind: 'n', skill: 'msn', id: N % 2 ? 'odd' : 'even', m, q: `A compound's molecular ion is at m/z ${M}. What does the nitrogen rule say about its N atoms?`, svg: msSVG([[M, 40, 'M⁺'], [M - 15, 22], [Math.round(M / 2), 100]]),
    opts: ['even', 'odd'], labels: { even: 'An even number (0, 2, …)', odd: 'An odd number (1, 3, …)' }, want: N % 2 ? 'odd' : 'even',
    why: `${M} is ${M % 2 ? 'odd' : 'even'}, so the number of N atoms is ${M % 2 ? 'odd' : 'even'}. It is ${m.name}, ${sub(g(m).formula.text)}, with ${N} N.` };
}
function msPage(site) {
  let st = state.ms;
  if (!st || st.next) st = state.ms = { q: msQuestion(), given: null, score: st?.score || [0, 0] };
  const { q, given } = st, done = given != null;
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · Mass spec ${st.score[1] ? `· ${st.score[0]} / ${st.score[1]}` : ''}</p>
    <h1>Mass spectrometry</h1><p>${q.q}</p>${q.svg || ''}
    <div class="sp-chips">${q.opts.map(o => `<button data-ms="${esc(o)}"${done ? ' disabled' : ''} class="${done && o === q.want ? 'right' : done && o === given ? 'wrong' : ''}">${esc(q.labels?.[o] || o)}${done?answerMark(o===q.want,o===given):''}</button>`).join('')}</div>
    ${done ? `<p class="${given === q.want ? 'ok' : 'no'}">${given === q.want ? '✓' : '✗'} ${q.why}</p><div class="row"><button class="pri" id="msnext">Next →</button>${site.flagButton('Spectra MS ' + q.kind + ' ' + q.id)}</div>` : ''}
    <p class="sp-label">Nominal masses from the most common isotopes (C 12, H 1, N 14, O 16, ³⁵Cl, ⁷⁹Br). This exercise uses a model. <a href="#/spec/measured">Compare with measured peaks</a></p>`;
}
function msAfter(site) {
  const st = state.ms, app = site.app;
  app.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => {
    if (st.given != null) return;
    st.given = b.dataset.ms; const ok = st.given === st.q.want;
    st.score[1]++; if (ok) st.score[0]++;
    site.Log.add({ id: `spec:${st.q.skill}:${st.q.id}`, kind: 'spec', score: ok, given: st.given, want: st.q.want });
    site.show();
  });
  const n = app.querySelector('#msnext'); if (n) { n.onclick = () => { st.next = true; site.show(); }; n.focus(); }
}

/* ---------- structure-ID puzzles ---------- */
export const puzzles = list => list.filter(m => m.use === 'puzzle');
function sidList(site) {
  const sid = site.S.spec?.sid || {}, list = puzzles(data);
  const next = list.find(m => sid[m.id] !== 'solved');
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · Structure ID</p><h1>Structure ID puzzles</h1>
    <p>Each puzzle gives a formula, an IR spectrum, a ¹H NMR spectrum and ¹³C shifts. Pin three clues and draw the structure. The connectivity and supporting evidence are checked separately on this device. Hints come in steps: unsaturation, then IR groups, then NMR pieces, then the answer.</p>
    ${next ? `<p><a class="btn pri" href="#/spec/sid/${next.id}">Next unsolved puzzle →</a></p>` : '<p class="ok">All 25 solved.</p>'}
    <div class="sp-chips">${list.map((m, k) => `<a class="btn" href="#/spec/sid/${m.id}" aria-label="Puzzle ${k + 1}${sid[m.id] ? ', ' + sid[m.id] : ''}">${sid[m.id] === 'solved' ? '✓ ' : sid[m.id] ? '· ' : ''}${k + 1}. ${sub(g(m).formula.text)}</a>`).join('')}</div>
    <p class="muted ins-small">Tried puzzles join your reviews as cards, so they come back when you're about to forget how you solved them.</p>`;
}
/** The puzzle's clues as HTML. */
export function puzzleHTML(m) {
  const gr = g(m), sig = SP.protonNMR(gr), carb = SP.carbonNMR(gr), M = SP.nominalMass(gr.formula.count);
  return `<p><b>${sub(gr.formula.text)}</b> · M⁺ = ${M}${SP.haloKey(gr.formula.count) !== 'none' ? ` (with an M+2 pattern for ${SP.HALO_NAMES[SP.haloKey(gr.formula.count)]})` : ''}</p>
    <h3>IR</h3>${irSVG(SP.irBands(gr), { id: 'irp' })}
    <p class="ins-small">Selected absorptions in cm⁻¹ · ${SP.irBands(gr).filter(b=>b.diag || b.tag==='sp3 CH').map(b=>b.at+(b.w>100?' broad':'')).join(' · ')}</p>
    <h3>¹H NMR</h3>${nmrSVG(sig, { showMult: true, id: 'nmrp' })}
    <table class="sp-tbl"><tr><th>δ (ppm)</th><th>Integration</th><th>Pattern</th></tr>${sig.map(s => `<tr><td>${s.shift.toFixed(1)}</td><td>${s.n}H</td><td>${SP.multName(s.mult)}${s.br ? ', broad' : ''}</td></tr>`).join('')}</table>
    <h3>¹³C NMR</h3><p>${carb.map(c => `≈${c.shift}`).join(', ')} ppm (${carb.length} signals)</p>${LABEL}`;
}
function hintText(m, k) {
  const gr = g(m), d = SP.dou(gr.formula.count);
  if (k === 1) return `Degrees of unsaturation: <b>${d}</b>. ${d >= 4 ? 'Four or more usually means a benzene ring (three C=C and a ring).' : d === 0 ? 'No rings or π bonds: everything is single-bonded.' : `${d} ring${d > 1 ? 's' : ''} or π bond${d > 1 ? 's' : ''}.`}`;
  if (k === 2) { const tags = [...new Set(SP.irBands(gr).filter(b => b.diag).map(b => b.tag))]; return `IR shows: ${tags.length ? tags.map(t => esc(SP.IR_TAGS[t] || t)).join('; ') : 'no strong group bands, only C–H'}.`; }
  if (k === 3) { const p = SP.nmrPieces(SP.protonNMR(gr)); return p.length ? `The ¹H NMR has ${p.map(esc).join('; ')}.` : 'Match each signal\'s integration with its splitting: n neighbors give n+1 lines.'; }
  return `It's <b>${esc(m.name)}</b>.`;
}
// Choose one real assignment and two families absent from this spectrum.
// These cues use the teaching model's own bands, without fabricating measured values.
const families=[
  [/^acid OH|^alcohol OH/,'Broad O–H stretch'],[/^C=O/,'Carbonyl C=O stretch'],
  [/^nitrile/,'Nitrile C≡N stretch'],[/^alkyne CH/,'Sharp terminal ≡C–H stretch'],
  [/^(amine|amide) NH/,'N–H stretch'],[/^ring/,'Aromatic ring stretches'],
  [/^C–X/,'C–Cl or C–Br stretch'],[/^C–O/,'Single-bond C–O stretch']
];
export function puzzleClues(gr) {
  const bands=SP.irBands(gr),signals=SP.protonNMR(gr);
  const matches=([pattern])=>bands.some(b=>pattern.test(b.tag));
  const [pattern,label]=families.find(matches);
  const positions=bands.filter(b=>pattern.test(b.tag)).map(b=>b.at).join(' and ');
  // Do not ask about one of two signals that round to the same displayed shift.
  const ppm=s=>s.shift.toFixed(1);
  const signal=signals.find(s=>!s.br && signals.filter(v=>ppm(s)===ppm(v)).length===1) || signals[0];
  const d=SP.dou(gr.formula.count),n=signal.n;
  const sizes=[n,n>1?n-1:3,n+1].map(x=>x+'H');
  return [
    {key:'dou',label:'Formula',prompt:'How many degrees of unsaturation?',
      options:[...new Set([d,0,1,2,3,4,5,6])].sort((a,b)=>a-b).map(String),answer:String(d),
      why:'Count a halogen like H. For this formula, (2C + 2 + N − H − halogens) / 2 = '+d+'.'},
    {key:'ir',label:'IR',prompt:'Which assignment fits this trace?',
      options:[label,...families.filter(row=>!matches(row)).slice(0,2).map(row=>row[1])],answer:label,
      why:label+' near '+positions+' cm⁻¹ in this model. Use the formula and NMR to narrow the possibilities.'},
    {key:'protons',label:'¹H NMR',prompt:'How many protons contribute to the signal at '+ppm(signal)+' ppm?',
      options:sizes,answer:sizes[0],
      why:'The integral at '+ppm(signal)+' ppm is '+n+'H. Splitting describes coupling, while the area tells you how many H contribute.'}
  ];
}
export function checkClues(fs,answers) {
  const missing=fs.find(f=>!f.options.includes(answers[f.key]));
  if (missing) return {missing};
  const missed=fs.filter(f=>answers[f.key]!==f.answer);
  return {missed,count:fs.length-missed.length,given:fs.map(f=>f.label+' · '+answers[f.key]).join(' / ')};
}
/** Mount a puzzle on its page or as a review card. Preserve the first outcome across retries. */
export async function mountPuzzle(site, host, m, done, { log = true,work } = {}) {
  await ready();
  if (!host.isConnected) return;
  const draft=work?.draft || {},st=draft.sid ||= {hints:0,tries:0};
  const fs=puzzleClues(g(m)),save=()=>work?.save();
  host.innerHTML = `${puzzleHTML(m)}
    <h3>Pin your evidence</h3><p>Use the supplied formula and both spectra. A complete solution needs all three clues and the correct connectivity.</p>
    <div class="sid-clues"></div><span role="status" id="sid-missing"></span><h3>Your structure</h3><div id="sidsk"></div>
    <div class="row" style="margin-top:.5rem"><button class="pri" id="sidcheck">Check</button><button id="sidhint">Hint 1 of 4</button></div>
    <div id="sidhints"></div><div id="sidfb" tabindex="-1" aria-live="polite"></div>`;
  const answers=bindChoices(host.querySelector('.sid-clues'),fs,draft,save,shuffle);
  const sk=site.createSketcher(host.querySelector('#sidsk'),graph=>{draft.graph=graph;save();},draft.graph);
  const fb=host.querySelector('#sidfb'),hint=host.querySelector('#sidhint'),check=host.querySelector('#sidcheck');
  const want=SP.flatKey(RD,m.smiles);
  function first(result,given='',note='') {
    if (st.result) return;
    st.result=result;
    work?.record(result,given,note);save();
    if (log) site.Log.add({id:'spec:sid:'+m.id,kind:'spec',score:result==='right',extra:{result}});
  }
  function finish(reveal) {
    check.disabled=hint.disabled=true;
    host.querySelectorAll('.sid-clues input').forEach(el=>el.disabled=true);
    fb.innerHTML+=`${structureSVG(m.smiles,{alt:'Structure of '+m.name})}<p style="text-align:center">${esc(m.name)}</p>
      <details><summary>Explain the three clues</summary>${fs.map(f=>`<p>${esc(f.why)}</p>`).join('')}</details>`;
    const S=site.S;S.spec ||= {};S.spec.sid ||= {};
    if (!reveal || !S.spec.sid[m.id]) S.spec.sid[m.id]=reveal?'tried':'solved';
    site.save();
    const clean=st.result==='right';
    done(reveal?1:clean?3:2,reveal?'You opened the key.':clean?'All three clues and the structure were correct on the first try.':'Completed after help or a retry.',{result:st.result});
  }
  check.onclick=()=>{
    const clues=checkClues(fs,answers);
    const missing=host.querySelector('#sid-missing');
    missing.textContent='';
    if (clues.missing) {
      fb.textContent='';
      const group=host.querySelector(`[data-pin="${clues.missing.key}"]`);
      group.append(missing);
      missing.textContent='Choose your '+clues.missing.label+' evidence first.';
      group.addEventListener('change',()=>{missing.textContent='';},{once:true});
      host.querySelector(`[data-pin="${clues.missing.key}"] input`).focus();return;
    }
    const info=sk.inspect();
    if (!info.smiles || info.net) {fb.textContent=info.message || 'Draw one neutral structure.';return;}
    const key=SP.flatKey(RD,info.smiles),dr=key && SP.readMol(RD,info.smiles);
    if (!dr) {fb.textContent='Check your drawing for invalid bonds.';return;}
    const structure=key===want,complete=structure && !clues.missed.length;
    const note=`Structure ${structure?'correct':'incorrect'}. Evidence ${clues.count} of 3 supported.`;
    st.tries++;first(complete?'right':'miss',info.smiles+' / '+clues.given,note);
    const wf=g(m).formula.text,f=dr.formula.text;
    const reason=f!==wf?`Your structure is ${sub(f)}. Match ${sub(wf)}.`:
      `The formula fits. Compare your signal counts (${SP.signalCount(dr).H} ¹H, ${SP.signalCount(dr).C} ¹³C) and splitting with the spectra.`;
    fb.innerHTML=`<p class="${complete?'ok':'no'}">${esc(note)}</p>${structure?'':`<p>${reason}</p>`}
      ${clues.missed.map(f=>`<p><b>Review ${f.label}</b> · ${esc(f.why)}</p>`).join('')}`;
    if (complete) finish(false);
    else if (clues.missed.length) {
      const back=document.createElement('button');back.textContent='Return to the first unsupported clue';
      back.onclick=()=>host.querySelector(`[data-pin="${clues.missed[0].key}"] input:checked`).focus();
      fb.append(back);
    }
    fb.focus();
  };
  function showHints() {
    host.querySelector('#sidhints').innerHTML=Array.from({length:st.hints},(_,i)=>`<p>${hintText(m,i+1)}</p>`).join('');
    hint.textContent=st.hints>=3?'Show the answer':`Hint ${st.hints+1} of 4`;
  }
  showHints();
  hint.onclick=()=>{
    st.hints++;first('assisted');showHints();save();
    if (st.hints>=4) {fb.innerHTML='<p>Answer shown.</p>';finish(true);}
  };
}
function sidPage(site, id) {
  const m = puzzles(data).find(x => x.id === id);
  if (!m) return sidList(site);
  const list = puzzles(data), k = list.indexOf(m), nx = list[k + 1];
  return `<p class="crumbs"><a href="#/spec">Spectra</a> · <a href="#/spec/sid">Structure ID</a> · puzzle ${k + 1} of ${list.length}</p>
    <h1>What is this compound?</h1><div id="sidhost"></div>
    <div class="row" id="sidafter" hidden>${nx ? `<a class="btn pri" href="#/spec/sid/${nx.id}">Next puzzle →</a>` : ''}<a class="btn" href="#/spec/sid">All puzzles</a>${site.flagButton('Spectra puzzle ' + m.id)}</div>`;
}

/* ---------- entry points ---------- */
export function render(site, [mode, arg] = []) {
  data ??= site.spectra;
  if (!document.getElementById('sp-css')) { const s = document.createElement('style'); s.id = 'sp-css'; s.textContent = CSS; document.head.append(s); }
  if (!mode) return hub(site);
  if (!RD || !data) return `<h1>🔬 Spectra</h1>${loadingHTML}`;
  if (mode === 'nmr') return nmrPage(site, arg);
  if (mode === 'count') return countPage(site, arg);
  if (mode === 'ir') return irPage(site);
  if (mode === 'ms') return msPage(site);
  if (mode === 'sid') return arg ? sidPage(site, arg) : sidList(site);
  return hub(site);
}
export async function after(site, args = []) {
  const [mode, arg] = args;
  if (!mode) return;
  if (!RD || !data) {
    const h = location.hash;
    try { await ready(); } catch (e) { const el = document.getElementById('sp-load'); if (el) el.outerHTML = `<p class="err">Couldn't load RDKit.js (${esc(e.message)}). The spectra pages need it once; try again online.</p>`; return; }
    if (location.hash === h) site.show();
    return;
  }
  if (mode === 'nmr') return nmrAfter(site);
  if (mode === 'count') return countAfter(site, arg);
  if (mode === 'ir') return irAfter(site);
  if (mode === 'ms') return msAfter(site);
  if (mode === 'sid' && arg) {
    const m = puzzles(data).find(x => x.id === arg), host = site.app.querySelector('#sidhost');
    if (m && host) mountPuzzle(site, host, m, grade => { site.app.querySelector('#sidafter').hidden = false; site.scheduleFirst?.(m.id, grade); });
  }
}
/** For tests: the loaded data and toolkit. */
export const _ready = ready;
