import { mechanismView } from './mech-view.js';
import { arrowInput } from './arrow-input.js';
// Arrow-pushing trainer. Each step shows atoms, bonds and lone pairs. Select or drag from an
// electron source (a lone pair or a bond) to a target (an atom, or a bond), and each pair draws a
// curved arrow. Check compares the drawn arrows with the step's answer.
// Sources: "lp:ID" or "b:ID1-ID2". Targets: "ID" (atom) or "b:ID1-ID2" (bond). Bond keys are sorted.
const NS = 'http://www.w3.org/2000/svg';
const bkey = (a, b) => 'b:' + [a, b].sort().join('-');
export const normalizePlace = s => s.startsWith('b:') ? bkey(...s.slice(2).split('-')) : s;
export const arrowKey = ([f, t]) => normalizePlace(f) + '>' + normalizePlace(t);

// Watch mode passes shown (how many of the answer's arrows to draw) and animate (draw the last one in).
export function createMech(host, step, { onSolved = () => {}, initial = [], onEdit = null, interactive = true, shown = null, animate = false, label = '' } = {}) {
  interactive = interactive && step.arrows.length > 0;
  const W = step.w || 520, H = step.h || 240;
  const atoms = Object.fromEntries(step.atoms.map(a => [a.id, a]));
  const bonds = step.bonds.map(([a, b, o = 1, style]) => ({ a, b, o, style, k: bkey(a, b) }));
  const answerSets = [step.arrows, ...(step.alts || [])], answers = answerSets.map(set => new Set(set.map(arrowKey)));
  const validPlace = k => typeof k === 'string' && (Object.hasOwn(atoms, k.replace(/^lp:/, '')) || bonds.some(b => b.k === k));
  const valid = initial.filter(a => Array.isArray(a) && a.length === 2 && a.every(k=>typeof k==='string'))
    .map(pair=>pair.map(normalizePlace)).filter(([f,t])=>
      [f,t].every(validPlace) && (f.startsWith('b:') || (f.startsWith('lp:') && atoms[f.slice(3)]?.lp)) &&
      !t.startsWith('lp:') && f!==t && f!=='lp:'+t);
  let drawn = [...new Map(valid.map(a=>[arrowKey(a),a])).values()], marks = null, solved = !step.arrows.length;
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
  let kSel = null, kFocus = null, editing = null;
  const nameOf = id => { const a = atoms[id]; const t = (a.t || 'C').replace(/[₀-₉]/g, d => '₀₁₂₃₄₅₆₇₈₉'.indexOf(d)); return `${t}${a.c==='-'?', negative charge':a.c==='+'?', positive charge':''}, atom ${step.atoms.indexOf(a) + 1}`; };
  const placeName = (k, kind = k.startsWith('lp:') ? 'lp' : k.startsWith('b:') ? 'bond' : 'atom') => kind === 'lp' ? `lone pair on ${nameOf(k.slice(3))}` : kind === 'bond' ? (([p, q]) => `${['','single','double','triple'][bonds.find(b=>b.k===k)?.o] || ''} bond between ${nameOf(p)} and ${nameOf(q)}`)(k.slice(2).split('-')) : nameOf(k);
  const kb = (k, kind) => {
    const can = solved ? false : kSel ? kind !== 'lp' && k !== kSel && kSel !== 'lp:'+k : kind !== 'atom';
    return can ? ` tabindex="0" role="button" data-k="${k}" aria-label="${kSel ? 'Arrow to the ' : 'Start an arrow at the '}${placeName(k, kind)}"` : '';
  };
  host.innerHTML = `<svg class="mech" viewBox="0 0 ${W} ${H}" role="${interactive ? 'group' : 'img'}"></svg>`;
  const svg = host.querySelector('svg');
  svg.setAttribute('aria-label',label || (interactive
    ? 'Mechanism step. Choose a lone pair or bond, then an atom or bond.'
    : (step.note || 'Mechanism step')+' Use Inspect atoms for labels, charges and connected atoms.'));
  const viewer = mechanismView(host, svg, step);
  let input = null, lastEdit = null;
  function draw(preview) {
    if (!preview && onEdit && lastEdit !== JSON.stringify(drawn)) {
      lastEdit = JSON.stringify(drawn);
      onEdit(drawn.map(a => [...a]));
    }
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
      h += '<g class="mv-label">';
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
      h += '</g>';
      if (interactive) hA += `<circle cx="${a.x}" cy="${a.y}" r="${Math.max(11, labelR(a))}" class="hit" data-tgt="${a.id}"${kb(a.id, 'atom')}/>`;
    }
    h += hA + hB + hL;
    // Wrong arrows are numbered, so each one's explanation (js/why.js) can point at it.
    drawn.forEach((ar, i) => { const bad = marks && !marks[i]; h += curve(ar[0], ar[1], marks ? (bad ? 'bad' : 'good') : 'user', bad ? i+1 : 0); });
    if (step.show) step.arrows.forEach(ar => { h += curve(ar[0], ar[1], 'shown'); });
    if (shown != null) step.arrows.slice(0, shown).forEach((ar, i) => { h += curve(ar[0], ar[1], 'shown' + ((animate === 'all' || (animate && i === shown - 1)) ? ' anim' : '')); });
    if (preview) h += curve(preview.f, preview.p, 'preview');
    if (kSel) { const p = pointOf(kSel); h += `<circle cx="${p.x}" cy="${p.y}" r="13" class="hintring ksel"/>`; }
    svg.innerHTML = h;
    if (!preview) {
      viewer.fit();
      if (kSel) viewer.reveal(svg.querySelector('.ksel'));
    }
    if (!preview) input?.sync(drawn, marks);
    if (kFocus) { svg.querySelector(`[data-k="${kFocus}"]`)?.focus(); kFocus = null; }
  }
  if (interactive) {
    input = arrowInput(svg, {
      atoms:step.atoms, bonds, lpPos, describe:placeName, viewer,
      editing:()=>editing, edit:i=>{editing=i;},
      locked:() => solved, selection:() => kSel,
      select:f => { kSel = f; }, redraw:draw,
      connect(f,t,keyboard) {
        if (solved) return '';
        const key=arrowKey([f,t]);
        const duplicate=drawn.some((d,i)=>i!==editing && arrowKey(d)===key);
        if (duplicate && editing!=null) return 'That arrow is already drawn. Choose another endpoint or cancel.';
        const index=editing, changed=index==null || arrowKey(drawn[index])!==key;
        if (!duplicate && changed) { drawn[index ?? drawn.length]=[f,t]; marks=null; }
        editing=null; kSel=null; kFocus=keyboard?f:null;
        draw();
        if (duplicate) return 'That arrow is already drawn.';
        const action=index==null?`Added arrow ${drawn.length}`:changed?`Updated arrow ${index+1}`:`Arrow ${index+1} is unchanged`;
        return `${action}. ${placeName(f)} to ${placeName(t)}.`;
      },
      remove(i) { if (!solved) { editing = null; kSel = null; drawn.splice(i,1); marks = null; draw(); } }
    });
  }
  draw();

  return {
    edit(i) {
      if (interactive && !solved && drawn[i]) input.begin(i,drawn[i]);
    },
    resumeEdit(){
      if (editing==null) return false;
      input.resume();
      return true;
    },
    check() {
      editing=null;
      kSel = null;
      const got = drawn.map(arrowKey);
      // Grade against whichever accepted answer set matches best.
      let best = answers[0], bs = -Infinity;
      for (const a of answers) {
        // A shorter accepted alternative may be a subset of the worked solution.
        // Prefer an exact set before breaking partial-score ties by author order.
        if (got.length === a.size && a.size === new Set(got).size && got.every(k => a.has(k))) { best = a; break; }
        const sc = got.filter(k => a.has(k)).length - got.filter(k => !a.has(k)).length;
        if (sc > bs) { bs = sc; best = a; }
      }
      marks = got.map(k => best.has(k));
      const right = marks.filter(Boolean).length, wrong = marks.length - right, missing = best.size - right;
      const finished = !wrong && !missing && !solved;
      if (finished) solved = true;
      draw();
      if (finished) onSolved();
      // items: each drawn arrow and whether it is right; missAt: the first answer arrow not drawn yet (-1 if none).
      const missAt = answerSets[answers.indexOf(best)].findIndex(a => !got.includes(arrowKey(a)));
      return { right, wrong, missing, total: best.size, items: drawn.map((arrow, i) => ({ arrow: [...arrow], ok: marks[i] })), missAt, answerIndex:answers.indexOf(best) };
    },
    hint() {
      const got = new Set(drawn.map(arrowKey));
      if (answers.some(set => set.size===got.size && [...set].every(k=>got.has(k)))) return null;
      const miss = step.arrows.find(a => !got.has(arrowKey(a)));
      if (!miss) return null;
      svg.querySelector('[data-hint-mark]')?.remove();
      const p = pointOf(miss[0]);
      const ring = document.createElementNS(NS, 'circle');
      ring.setAttribute('cx', p.x); ring.setAttribute('cy', p.y); ring.setAttribute('r', 13); ring.setAttribute('class', 'hintring');
      ring.setAttribute('data-hint-mark','');
      svg.append(ring);
      viewer.reveal(ring);
      return 'the '+placeName(normalizePlace(miss[0]));
    },
    reveal() { editing=null; kSel = null; drawn = step.arrows.map(a => [...a]); marks = drawn.map(() => true); solved = true; draw(); },
    clear() { if (solved) return; editing=null; kSel = null; drawn = []; marks = null; draw(); input?.announce('Arrows cleared.'); },
    undo() { if (solved) return; editing=null; kSel = null; drawn.pop(); marks = null; draw(); input?.announce(`${drawn.length} arrows remain.`); },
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
