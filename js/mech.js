// Arrow-pushing trainer. Each step shows atoms, bonds and lone pairs. The learner drags from an
// electron source (a lone pair or a bond) to a target (an atom, or a bond), and each drag draws a
// curved arrow. Check compares the drawn arrows with the step's answer.
// Sources: "lp:ID" or "b:ID1-ID2". Targets: "ID" (atom) or "b:ID1-ID2" (bond). Bond keys are sorted.
const NS = 'http://www.w3.org/2000/svg';
const bkey = (a, b) => 'b:' + [a, b].sort().join('-');
const norm = s => s.startsWith('b:') ? bkey(...s.slice(2).split('-')) : s;
export const arrowKey = ([f, t]) => norm(f) + '>' + norm(t);

// Watch mode passes shown (how many of the answer's arrows to draw) and animate (draw the last one in).
export function createMech(host, step, { onSolved = () => {}, initial = [], onEdit = null, interactive = true, shown = null, animate = false, label = '' } = {}) {
  const W = step.w || 520, H = step.h || 240;
  const atoms = Object.fromEntries(step.atoms.map(a => [a.id, a]));
  const bonds = step.bonds.map(([a, b, o = 1, style]) => ({ a, b, o, style, k: bkey(a, b) }));
  const answerSets = [step.arrows, ...(step.alts || [])], answers = answerSets.map(set => new Set(set.map(arrowKey)));
  const validPlace = k => typeof k === 'string' && (Object.hasOwn(atoms, k.replace(/^lp:/, '')) || bonds.some(b => b.k === k));
  let drawn = initial.filter(a => Array.isArray(a) && a.length === 2 && a.every(validPlace)), marks = null, solved = !step.arrows.length;
  const cx = step.atoms.reduce((s, a) => s + a.x, 0) / step.atoms.length, cy = step.atoms.reduce((s, a) => s + a.y, 0) / step.atoms.length;
  const labeled = a => a.t !== '';
  // Labels like "OH", "OCH₃" or "HO" carry lone pairs on one letter: line that letter up with the atom's position.
  const ELS = /^(Br|Cl|[BCNOFSPI])$/;
  const anchor = a => {
    if (!a.lp || [...a.t].length < 2 || ELS.test(a.t)) return 'middle';
    return /[ONS]$/.test(a.t) ? 'end' : /^[ONS]/.test(a.t) ? 'start' : 'middle';
  };
  const labelR = a => !labeled(a) ? 0 : anchor(a) !== 'middle' ? 11 : 7 + 4.2 * [...a.t].length;

  // Lone pairs go in the directions farthest from bonds and from each other.
  const lpPos = {};
  for (const a of step.atoms) {
    if (!a.lp) continue;
    const used = bonds.filter(b => b.a === a.id || b.b === a.id).map(b => { const o = atoms[b.a === a.id ? b.b : b.a]; return Math.atan2(o.y - a.y, o.x - a.x); });
    if (anchor(a) === 'start') used.push(0); else if (anchor(a) === 'end') used.push(Math.PI);
    const picks = [];
    const angs = a.lpa ? a.lpa.map(d => d * Math.PI / 180) : null;
    for (let k = 0; k < a.lp; k++) {
      if (angs) { picks.push(angs[k]); continue; }
      let best = 0, bs = -1;
      for (let c = 0; c < 8; c++) {
        const th = c * Math.PI / 4 - Math.PI / 2;
        const d = Math.min(Math.PI, ...[...used, ...picks].map(u => Math.abs(((th - u) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI)));
        if (d > bs + 1e-6) { bs = d; best = th; }
      }
      picks.push(best);
    }
    const r = anchor(a) !== 'middle' ? 14 : Math.max(15, labelR(a) * 0.75 + 6);
    lpPos[a.id] = picks.map(th => ({ x: a.x + r * Math.cos(th), y: a.y + r * Math.sin(th), th }));
  }

  const pointOf = (id, toward) => {
    if (id.startsWith('lp:')) {
      const ps = lpPos[id.slice(3)] || [{ x: atoms[id.slice(3)].x, y: atoms[id.slice(3)].y }];
      return toward ? ps.reduce((b, p) => Math.hypot(p.x - toward.x, p.y - toward.y) < Math.hypot(b.x - toward.x, b.y - toward.y) ? p : b) : ps[0];
    }
    if (id.startsWith('b:')) { const [p, q] = id.slice(2).split('-').map(i => atoms[i]); return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }; }
    const a = atoms[id]; if (!toward) return a;
    const d = Math.hypot(toward.x - a.x, toward.y - a.y) || 1, r = Math.max(10, labelR(a));
    return { x: a.x + (toward.x - a.x) / d * r, y: a.y + (toward.y - a.y) / d * r };
  };
  function curve(f, t, cls = '', num = 0) {
    const p0 = pointOf(f, typeof t === 'string' ? pointOf(t) : t), p1 = typeof t === 'string' ? pointOf(t, p0) : t;
    const mx = (p0.x + p1.x) / 2, my = (p0.y + p1.y) / 2, dx = p1.x - p0.x, dy = p1.y - p0.y, len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if ((mx + nx - cx) ** 2 + (my + ny - cy) ** 2 < (mx - nx - cx) ** 2 + (my - ny - cy) ** 2) { nx = -nx; ny = -ny; }
    const bend = Math.min(60, 18 + len * 0.3), qx = mx + nx * bend, qy = my + ny * bend;
    const ang = Math.atan2(p1.y - qy, p1.x - qx), h = 9;
    const head = `M${p1.x} ${p1.y}L${p1.x - h * Math.cos(ang - 0.45)} ${p1.y - h * Math.sin(ang - 0.45)}L${p1.x - h * Math.cos(ang + 0.45)} ${p1.y - h * Math.sin(ang + 0.45)}Z`;
    return `<g class="arrow ${cls}"><path d="M${p0.x} ${p0.y}Q${qx} ${qy} ${p1.x} ${p1.y}" fill="none" stroke-width="2.4" pathLength="1"/>${num ? `<circle class="anum" cx="${(mx + qx) / 2}" cy="${(my + qy) / 2}" r="9"/><text class="anumt" x="${(mx + qx) / 2}" y="${(my + qy) / 2}" text-anchor="middle" dominant-baseline="central">${num}</text>` : ''}<path d="${head}"/></g>`;
  }

  // Keyboard: Tab to an electron source (a lone pair or a bond) and press Enter, then Tab to the target (an atom or a
  // bond) and press Enter. Escape cancels. Each place is announced by name; a live region says what was drawn.
  let kSel = null, kFocus = null;
  const nameOf = id => { const a = atoms[id]; const t = (a.t || 'C').replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)); return `${t}, atom ${step.atoms.indexOf(a) + 1}`; };
  const placeName = (k, kind) => kind === 'lp' ? `lone pair on ${nameOf(k.slice(3))}` : kind === 'bond' ? (([p, q]) => `bond between ${nameOf(p)} and ${nameOf(q)}`)(k.slice(2).split('-')) : nameOf(k);
  const kb = (k, kind) => {
    const can = solved ? false : kSel ? kind !== 'lp' && k !== kSel : kind !== 'atom';
    return can ? ` tabindex="0" role="button" data-k="${k}" aria-label="${kSel ? 'Arrow to the ' : 'Start an arrow at the '}${placeName(k, kind)}"` : '';
  };
  host.innerHTML = `<svg class="mech" viewBox="0 0 ${W} ${H}" role="${interactive ? 'group' : 'img'}" aria-label="${label || (interactive ? 'Mechanism step: drag from lone pairs or bonds to draw arrows' : 'Mechanism step')}"></svg>`;
  const svg = host.querySelector('svg');
  const say = interactive ? Object.assign(document.createElement('p'), { className: 'sr-only' }) : null;
  if (say) { say.setAttribute('aria-live', 'polite'); host.append(say); }
  function draw(preview) {
    if (!preview && onEdit) onEdit(drawn.map(a => [...a]));
    let h = '', hA = '', hB = '', hL = '';
    for (const b of bonds) {
      const A = atoms[b.a], B = atoms[b.b];
      let dx = B.x - A.x, dy = B.y - A.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const s = labeled(A) ? labelR(A) * 0.8 + 2 : 0, t = labeled(B) ? labelR(B) * 0.8 + 2 : 0;
      const x1 = A.x + dx * s, y1 = A.y + dy * s, x2 = B.x - dx * t, y2 = B.y - dy * t, nx = -dy, ny = dx;
      const offs = b.o === 1 ? [0] : b.o === 2 ? [-3.2, 3.2] : [-5.5, 0, 5.5];
      const dash = b.style === 'dash' ? ' stroke-dasharray="4 4"' : '';
      for (const o of offs) h += `<line x1="${x1 + nx * o}" y1="${y1 + ny * o}" x2="${x2 + nx * o}" y2="${y2 + ny * o}" class="bond"${dash}/>`;
      if (interactive) hB += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="hit" data-src="${b.k}" data-tgt="${b.k}"${kb(b.k, 'bond')}/>`;
    }
    for (const a of step.atoms) {
      const an = anchor(a);
      if (labeled(a)) h += `<text x="${a.x + (an === 'start' ? -6.5 : an === 'end' ? 6.5 : 0)}" y="${a.y}" class="atom${a.hl ? ' hl' : ''}" text-anchor="${an}" dominant-baseline="central">${a.t}</text>`;
      // The charge sits up and to the right of the label, or at angle ca (degrees) where a bond is in the way.
      const ca = a.ca == null ? null : a.ca * Math.PI / 180, qx = ca == null ? a.x + labelR(a) * 0.75 + 4 : a.x + 22 * Math.cos(ca), qy = ca == null ? a.y - 13 : a.y + 22 * Math.sin(ca);
      if (a.c) h += `<circle cx="${qx}" cy="${qy}" r="7" class="chgring"/><text x="${qx}" y="${qy}" class="chg" text-anchor="middle" dominant-baseline="central">${a.c === '-' ? '−' : a.c}</text>`;
      for (const p of lpPos[a.id] || []) {
        const ox = 3.2 * Math.cos(p.th + Math.PI / 2), oy = 3.2 * Math.sin(p.th + Math.PI / 2);
        h += `<circle cx="${p.x + ox}" cy="${p.y + oy}" r="2.1" class="lp"/><circle cx="${p.x - ox}" cy="${p.y - oy}" r="2.1" class="lp"/>`;
        if (interactive && p === lpPos[a.id][0]) hL += `<circle cx="${p.x}" cy="${p.y}" r="9" class="hit lphit" data-src="lp:${a.id}"${kb('lp:' + a.id, 'lp')}/>`;
        else if (interactive) hL += `<circle cx="${p.x}" cy="${p.y}" r="9" class="hit lphit" data-src="lp:${a.id}"/>`;
      }
      if (interactive) hA += `<circle cx="${a.x}" cy="${a.y}" r="${Math.max(11, labelR(a))}" class="hit" data-tgt="${a.id}"${kb(a.id, 'atom')}/>`;
    }
    h += hA + hB + hL;
    // Wrong arrows are numbered, so each one's explanation (js/why.js) can point at it.
    let wrongNo = 0;
    drawn.forEach((ar, i) => { const bad = marks && !marks[i]; h += curve(ar[0], ar[1], marks ? (bad ? 'bad' : 'good') : 'user', bad ? ++wrongNo : 0); });
    if (step.show) step.arrows.forEach(ar => { h += curve(ar[0], ar[1], 'shown'); });
    if (shown != null) step.arrows.slice(0, shown).forEach((ar, i) => { h += curve(ar[0], ar[1], 'shown' + ((animate === 'all' || (animate && i === shown - 1)) ? ' anim' : '')); });
    if (preview) h += curve(preview.f, preview.p, 'preview');
    if (kSel) { const p = pointOf(kSel); h += `<circle cx="${p.x}" cy="${p.y}" r="13" class="hintring ksel"/>`; }
    svg.innerHTML = h;
    if (kFocus) { svg.querySelector(`[data-k="${kFocus}"]`)?.focus(); kFocus = null; }
  }
  draw();

  if (interactive) {
    const pt = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; };
    let drag = null;
    const targetAt = p => {
      let best = null, bd = 18;
      for (const a of step.atoms) { const d = Math.hypot(a.x - p.x, a.y - p.y); if (d < Math.max(bd, labelR(a)) && d < (best?.d ?? 99)) best = { id: a.id, d }; }
      if (best) return best.id;
      for (const b of bonds) {
        const A = atoms[b.a], B = atoms[b.b], dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / (dx * dx + dy * dy)));
        if (Math.hypot(A.x + t * dx - p.x, A.y + t * dy - p.y) < 10) return b.k;
      }
      return null;
    };
    svg.addEventListener('pointerdown', e => {
      if (solved) return;
      // Starting on an atom that has a lone pair means that lone pair (easier to hit with a finger).
      const on = e.target.closest?.('[data-tgt]')?.dataset.tgt;
      const src = e.target.closest?.('[data-src]')?.dataset.src || (atoms[on]?.lp ? 'lp:' + on : null);
      if (!src) {
        // Tapping an arrow you drew removes it.
        const g = e.target.closest?.('.arrow.user,.arrow.bad,.arrow.good');
        if (g) { const i = [...svg.querySelectorAll('.arrow')].indexOf(g); if (i >= 0 && i < drawn.length) { drawn.splice(i, 1); marks = null; draw(); } }
        return;
      }
      e.preventDefault(); svg.setPointerCapture(e.pointerId); drag = { f: src };
    });
    svg.addEventListener('keydown', e => {
      const k = e.target.closest?.('[data-k]')?.dataset.k;
      if (e.key === 'Escape' && kSel) { e.preventDefault(); e.stopPropagation(); kFocus = kSel; kSel = null; draw(); say.textContent = 'Arrow canceled.'; return; }
      if (!k || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault(); e.stopPropagation();
      if (!kSel) { kSel = k; kFocus = null; draw(); say.textContent = `Arrow starts at the ${placeName(k, k.startsWith('lp:') ? 'lp' : 'bond')}. Now Tab to where the electrons go and press Enter; Escape cancels.`; svg.querySelector('[data-k]')?.focus(); return; }
      const f = kSel, done = !drawn.some(d => arrowKey(d) === arrowKey([f, k])) && !(f.startsWith('lp:') && k === f.slice(3));
      if (done) { drawn.push([f, k]); marks = null; }
      kSel = null; kFocus = f; draw();
      say.textContent = done ? `${drawn.length} arrow${drawn.length > 1 ? 's' : ''} drawn: ${describeArrow(step, [f, k])}` : 'That arrow is already drawn.';
    });
    svg.addEventListener('pointermove', e => { if (drag) draw({ f: drag.f, p: pt(e) }); });
    svg.addEventListener('pointerup', e => {
      if (!drag) return;
      const f = drag.f; drag = null;
      const t = targetAt(pt(e));
      if (t && t !== f && !(f.startsWith('lp:') && t === f.slice(3)) && !drawn.some(d => arrowKey(d) === arrowKey([f, t]))) { drawn.push([f, t]); marks = null; }
      draw();
    });
  }

  return {
    check() {
      const got = drawn.map(arrowKey);
      // Grade against whichever accepted answer set matches best.
      let best = answers[0], bs = -1;
      for (const a of answers) { const sc = got.filter(k => a.has(k)).length - got.filter(k => !a.has(k)).length; if (sc > bs) { bs = sc; best = a; } }
      marks = got.map(k => best.has(k));
      const right = marks.filter(Boolean).length, wrong = marks.length - right, missing = best.size - right;
      draw();
      if (!wrong && !missing) { solved = true; onSolved(); }
      // items: each drawn arrow and whether it is right; missAt: the first answer arrow not drawn yet (-1 if none).
      const missAt = answerSets[answers.indexOf(best)].findIndex(a => !got.includes(arrowKey(a)));
      return { right, wrong, missing, total: best.size, items: drawn.map((arrow, i) => ({ arrow: [...arrow], ok: marks[i] })), missAt };
    },
    hint() {
      const got = new Set(drawn.map(arrowKey));
      const miss = step.arrows.find(a => !got.has(arrowKey(a)));
      if (!miss) return null;
      const p = pointOf(miss[0]);
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('cx', p.x); ring.setAttribute('cy', p.y); ring.setAttribute('r', 13); ring.setAttribute('class', 'hintring');
      svg.append(ring);
      return miss[0].startsWith('lp:') ? 'a lone pair' : 'a bond';
    },
    reveal() { drawn = step.arrows.map(a => [...a]); marks = drawn.map(() => true); solved = true; draw(); },
    clear() { drawn = []; marks = null; draw(); },
    undo() { drawn.pop(); marks = null; draw(); },
  };
}

// One arrow in words, for Watch mode's captions and transcript: "The lone pair on O forms a bond to C."
export function describeArrow(step, [f, t]) {
  const atoms = Object.fromEntries(step.atoms.map(a => [a.id, a]));
  // A label like "HO" or "OCH₃" names a group; its lone pairs sit on the heteroatom, so name that.
  // Hydrogens in a label (CH₂, H₃B) are dropped, so captions name the atom: C, B.
  const name = id => { const a = atoms[id]; if (!a) return id; const t = a.t || 'C'; return (a.lp && t.match(/Br|Cl|[NOSFPI]/)?.[0]) || t.replace(/^PPh₃$/, 'P').replace(/^H[₀-₉]*(?=[A-Z])/, '').replace(/([A-Za-z])H[₀-₉]*$/, '$1'); };
  const order = (p, q) => step.bonds.find(([a, b]) => (a === p && b === q) || (a === q && b === p))?.[2] || 1;
  // In a double or triple bond, an arrow moves the electrons of one π bond, not the whole bond.
  const bond = k => { const [p, q] = k.slice(2).split('-'), o = order(p, q); return [p, q, o === 1 ? `the ${name(p)}–${name(q)} bond` : `a π bond of ${name(p)}${o === 2 ? '=' : '≡'}${name(q)}`]; };
  const more = (p, q) => order(p, q) === 1 ? 'a double' : 'a triple';
  const has = (p, q) => step.bonds.some(([a, b]) => (a === p && b === q) || (a === q && b === p));
  if (f.startsWith('lp:')) {
    const a = f.slice(3);
    if (t.startsWith('b:')) { const [p, q, b] = bond(t); return (a === p || a === q) ? `The lone pair on ${name(a)} moves into ${b}, making it ${more(p, q)} bond.` : `The lone pair on ${name(a)} moves toward ${b}.`; }
    return has(a, t) ? `The lone pair on ${name(a)} makes ${more(a, t)} bond to ${name(t)}.` : `The lone pair on ${name(a)} forms a new bond to ${name(t)}.`;
  }
  const [p, q, b] = bond(f);
  if (t.startsWith('b:')) { const [r, u] = bond(t); return has(r, u) ? `The electrons of ${b} move to the ${name(r)}–${name(u)} bond, making it ${more(r, u)} bond.` : `The electrons of ${b} form a new ${name(r)}–${name(u)} bond.`; }
  if (t === p || t === q) return `${b[0].toUpperCase() + b.slice(1)} breaks; its electrons move onto ${name(t)}.`;
  return `The electrons of ${b} form a new bond to ${name(t)}.`;
}
