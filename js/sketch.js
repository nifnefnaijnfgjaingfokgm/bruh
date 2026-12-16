// A small skeletal-structure sketcher. Tap to add a carbon (or tap an atom to grow the chain),
// drag from an atom to draw a bond, tap a bond to cycle single → double → triple.
// toSmiles() writes the drawing as SMILES with implied hydrogens, for checking and lookup.
const L = 40, VW = 400, VH = 280, NS = 'http://www.w3.org/2000/svg';
const ELEMENTS = ['C', 'N', 'O', 'F', 'Cl', 'Br', 'I', 'S'];

export function createSketcher(host, onChange = () => {}, draft = null) {
  let atoms = [], bonds = [], tool = 'C';
  if (Array.isArray(draft?.atoms) && Array.isArray(draft.bonds) &&
      draft.atoms.every(a => a && ELEMENTS.includes(a.el) && Number.isFinite(a.x) && Number.isFinite(a.y)) &&
      draft.bonds.every(b => b && draft.atoms[b.a] && draft.atoms[b.b] && [1, 2, 3].includes(b.order))) {
    atoms = draft.atoms; bonds = draft.bonds;
  }
  const hist = [];
  host.innerHTML = `<div class="sk-tools">${ELEMENTS.map(e => `<button type="button" data-t="${e}">${e}</button>`).join('')}
    <button type="button" data-t="ring6" title="Cyclohexane ring">⬡ ring</button><button type="button" data-t="benz" title="Benzene ring">⌬ benzene</button>
    <button type="button" data-t="erase">Erase</button><button type="button" data-a="undo">Undo</button><button type="button" data-a="clear">Clear</button></div>
    <svg class="sk" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="Structure drawing area"></svg>
    <p class="note">Tap to add a carbon, and tap an atom to grow the chain. Drag from an atom to draw a bond; tap a bond to make it double or triple. To change an atom, pick an element and tap the atom. Hydrogens are implied.</p>`;
  const svg = host.querySelector('svg');
  const setTool = t => { tool = t; host.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('pri', b.dataset.t === t)); };
  setTool('C');
  host.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
  host.querySelector('[data-a="undo"]').onclick = () => { const h = hist.pop(); if (h) { [atoms, bonds] = JSON.parse(h); draw(); } };
  host.querySelector('[data-a="clear"]').onclick = () => { if (atoms.length) { snap(); atoms = []; bonds = []; draw(); } };

  const snap = () => { hist.push(JSON.stringify([atoms, bonds])); if (hist.length > 50) hist.shift(); };
  const pt = e => { const r = svg.getBoundingClientRect(); return { x: (e.clientX - r.left) * VW / r.width, y: (e.clientY - r.top) * VH / r.height }; };
  const clamp = p => ({ x: Math.min(VW - 12, Math.max(12, p.x)), y: Math.min(VH - 12, Math.max(12, p.y)) });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hitAtom = (p, r = 14) => { let best = -1, bd = r; atoms.forEach((a, i) => { const d = dist(a, p); if (d < bd) { bd = d; best = i; } }); return best; };
  const hitBond = p => bonds.findIndex(b => {
    const A = atoms[b.a], B = atoms[b.b], dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(A.x + t * dx - p.x, A.y + t * dy - p.y) < 8;
  });
  const bondIdx = (a, b) => bonds.findIndex(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const neighbors = i => bonds.filter(b => b.a === i || b.b === i).map(b => b.a === i ? b.b : b.a);
  const addAtom = (p, el = 'C') => { const q = hitAtom(p, 8); if (q >= 0) return q; atoms.push({ ...clamp(p), el }); return atoms.length - 1; };
  const addBond = (a, b, order = 1) => { if (a !== b && bondIdx(a, b) < 0) bonds.push({ a, b, order }); };

  // Where a new bond from atom i should point: zigzag off a chain end, otherwise into the widest gap.
  function freeSpot(i) {
    const A = atoms[i], ns = neighbors(i).map(j => Math.atan2(atoms[j].y - A.y, atoms[j].x - A.x));
    let cands = [];
    if (!ns.length) cands = [-Math.PI / 6];
    else if (ns.length === 1) {
      // Zigzag: turn the opposite way (up or down) from the bond that led here.
      const inc = Math.sin(ns[0] + Math.PI);
      cands = [ns[0] + 2 * Math.PI / 3, ns[0] - 2 * Math.PI / 3];
      if (Math.abs(inc) > 0.1) cands.sort((u, v) => (Math.sign(Math.sin(u)) === Math.sign(inc)) - (Math.sign(Math.sin(v)) === Math.sign(inc)));
    } else for (let k = 0; k < 12; k++) cands.push(k * Math.PI / 6);
    const gap = th => Math.min(...ns.map(n => { const d = Math.abs(((th - n) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return d; }), Math.PI);
    const crowd = p => atoms.reduce((s, a) => s + (a === A ? 0 : 1 / Math.max(dist(a, p), 1)), 0);
    let best = null, bs = -Infinity;
    cands.forEach((th, k) => {
      const p = clamp({ x: A.x + L * Math.cos(th), y: A.y + L * Math.sin(th) });
      const sc = (ns.length >= 2 ? gap(th) * 10 : -k * 0.5) - crowd(p) * 20;
      if (sc > bs) { bs = sc; best = p; }
    });
    return best;
  }
  function ring(p, aromatic) {
    let c = p, start = 0;
    const i = hitAtom(p);
    if (i >= 0) {
      const A = atoms[i], ns = neighbors(i);
      let dx = 0, dy = -1;
      if (ns.length) { dx = ns.reduce((s, j) => s + A.x - atoms[j].x, 0); dy = ns.reduce((s, j) => s + A.y - atoms[j].y, 0); const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n; }
      c = { x: A.x + dx * L, y: A.y + dy * L }; start = Math.atan2(A.y - c.y, A.x - c.x);
    } else start = -Math.PI / 2;
    const idx = [...Array(6)].map((_, k) => addAtom({ x: c.x + L * Math.cos(start + k * Math.PI / 3), y: c.y + L * Math.sin(start + k * Math.PI / 3) }));
    idx.forEach((a, k) => addBond(a, idx[(k + 1) % 6], aromatic && k % 2 === 0 ? 2 : 1));
  }

  let drag = null;
  svg.addEventListener('pointerdown', e => {
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    drag = { p: pt(e), atom: hitAtom(pt(e)), bond: hitBond(pt(e)), moved: false };
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || drag.atom < 0 && !ELEMENTS.includes(tool)) return;
    const q = pt(e); if (dist(q, drag.p) > 8) drag.moved = true;
    if (drag.moved && ELEMENTS.includes(tool)) { const from = drag.atom >= 0 ? atoms[drag.atom] : drag.p; draw({ x1: from.x, y1: from.y, x2: q.x, y2: q.y }); }
  });
  svg.addEventListener('pointerup', e => {
    if (!drag) return;
    const d = drag; drag = null;
    const q = pt(e);
    snap();
    if (tool === 'erase') {
      if (d.atom >= 0) { bonds = bonds.filter(b => b.a !== d.atom && b.b !== d.atom).map(b => ({ ...b, a: b.a > d.atom ? b.a - 1 : b.a, b: b.b > d.atom ? b.b - 1 : b.b })); atoms.splice(d.atom, 1); }
      else if (d.bond >= 0) bonds.splice(d.bond, 1);
      else hist.pop();
    } else if (tool === 'ring6' || tool === 'benz') ring(d.p, tool === 'benz');
    else if (!d.moved) {
      if (d.atom >= 0) {
        if (atoms[d.atom].el !== tool) atoms[d.atom].el = tool;
        else { const j = addAtom(freeSpot(d.atom)); addBond(d.atom, j); }
      } else if (d.bond >= 0) bonds[d.bond].order = bonds[d.bond].order % 3 + 1;
      else addAtom(d.p, tool);
    } else {
      const from = d.atom >= 0 ? d.atom : addAtom(d.p, tool);
      let to = hitAtom(q);
      if (to < 0 || to === from) {
        const A = atoms[from], th = Math.round(Math.atan2(q.y - A.y, q.x - A.x) / (Math.PI / 6)) * Math.PI / 6;
        to = addAtom({ x: A.x + L * Math.cos(th), y: A.y + L * Math.sin(th) }, tool);
      }
      addBond(from, to);
    }
    draw();
  });

  function draw(preview) {
    const dark = document.documentElement.classList.contains('dark'), ink = dark ? '#e6efe9' : '#1d2a24';
    const labeled = i => atoms[i].el !== 'C' || !neighbors(i).length;
    let h = '';
    for (const b of bonds) {
      const A = atoms[b.a], B = atoms[b.b];
      let dx = B.x - A.x, dy = B.y - A.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const s = labeled(b.a) ? 11 : 0, t = labeled(b.b) ? 11 : 0;
      const x1 = A.x + dx * s, y1 = A.y + dy * s, x2 = B.x - dx * t, y2 = B.y - dy * t, nx = -dy, ny = dx;
      const offs = b.order === 1 ? [0] : b.order === 2 ? [-3, 3] : [-5, 0, 5];
      for (const o of offs) h += `<line x1="${x1 + nx * o}" y1="${y1 + ny * o}" x2="${x2 + nx * o}" y2="${y2 + ny * o}" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    const col = { O: '#d33', N: '#36c', F: '#2a2', Cl: '#2a2', Br: '#a52', I: ink, S: '#c90', C: ink };
    atoms.forEach((a, i) => {
      if (labeled(i)) h += `<circle cx="${a.x}" cy="${a.y}" r="10" fill="${dark ? '#1c2421' : '#fff'}"/><text x="${a.x}" y="${a.y}" fill="${col[a.el]}" font-size="16" font-weight="600" text-anchor="middle" dominant-baseline="central">${a.el}</text>`;
      else h += `<circle cx="${a.x}" cy="${a.y}" r="3" fill="${ink}" opacity=".25"/>`;
    });
    if (preview) h += `<line x1="${preview.x1}" y1="${preview.y1}" x2="${preview.x2}" y2="${preview.y2}" stroke="#888" stroke-width="2" stroke-dasharray="4 4"/>`;
    if (!atoms.length) h += `<text x="${VW / 2}" y="${VH / 2}" fill="#888" font-size="14" text-anchor="middle">Tap here to start drawing</text>`;
    svg.innerHTML = h;
    if (!preview) onChange({ atoms, bonds });
  }
  draw();

  // SMILES: a depth-first walk; bonds that close rings get ring-closure numbers.
  function toSmiles() {
    if (!atoms.length) return '';
    const adj = atoms.map(() => []);
    bonds.forEach((b, i) => { adj[b.a].push([b.b, i]); adj[b.b].push([b.a, i]); });
    const seen = new Set(), tree = new Set(), ringB = new Set();
    const walk = (u, pe) => { seen.add(u); for (const [v, bi] of adj[u]) { if (bi === pe) continue; if (seen.has(v)) { if (!tree.has(bi)) ringB.add(bi); continue; } tree.add(bi); walk(v, bi); } };
    const sym = o => o === 2 ? '=' : o === 3 ? '#' : '';
    const open = new Map(), free = [];
    let nextNum = 1;
    const num = n => n < 10 ? String(n) : '%' + n;
    const write = (u, pe) => {
      let s = atoms[u].el;
      for (const [, bi] of adj[u]) if (ringB.has(bi)) {
        if (open.has(bi)) { s += sym(bonds[bi].order) + num(open.get(bi)); free.push(open.get(bi)); open.delete(bi); }
        else { const n = free.length ? free.sort((a, b) => a - b).shift() : nextNum++; open.set(bi, n); s += num(n); }
      }
      const kids = adj[u].filter(([, bi]) => tree.has(bi) && bi !== pe);
      kids.forEach(([v, bi], k) => { const sub = sym(bonds[bi].order) + write(v, bi); s += k < kids.length - 1 ? '(' + sub + ')' : sub; });
      return s;
    };
    const parts = [];
    atoms.forEach((_, i) => { if (!seen.has(i)) { walk(i, -1); parts.push(write(i, -1)); } });
    return parts.join('.');
  }
  // Molecular formula in Hill order (C, H, then alphabetical), with hydrogens filled in by normal valence.
  // Returns null if an atom has too many bonds or the drawing is in more than one piece.
  function formula() {
    if (!atoms.length) return null;
    const VAL = { C: 4, N: 3, O: 2, S: 2, F: 1, Cl: 1, Br: 1, I: 1 }, n = {};
    for (let i = 0; i < atoms.length; i++) {
      const used = bonds.filter(b => b.a === i || b.b === i).reduce((t, b) => t + b.order, 0), h = VAL[atoms[i].el] - used;
      if (h < 0) return null;
      n[atoms[i].el] = (n[atoms[i].el] || 0) + 1; n.H = (n.H || 0) + h;
    }
    if (toSmiles().includes('.')) return null;
    const order = ['C', 'H', ...Object.keys(n).filter(k => k !== 'C' && k !== 'H').sort()];
    return order.filter(k => n[k]).map(k => k + (n[k] > 1 ? n[k] : '')).join('');
  }
  return { toSmiles, formula, clear: () => { atoms = []; bonds = []; hist.length = 0; draw(); }, count: () => atoms.length };
}
