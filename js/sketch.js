// A small skeletal-structure sketcher. Tap to add a carbon (or tap an atom to grow the chain),
// drag from an atom to draw a bond, tap a bond to cycle single → double → triple.
// toSmiles() writes the drawing as SMILES with implied hydrogens, for checking and lookup.
import { elements as ELEMENTS, validDraft, inspectGraph, writeSmiles } from './structure.js';
import { controls, listControls } from './sketch-controls.js';
const L = 40, VW = 400, VH = 280;

export function createSketcher(host, onChange = () => {}, draft = null) {
  let { atoms, bonds } = validDraft(draft) ? structuredClone(draft) : { atoms: [], bonds: [] };
  let tool = 'C', revision = 0, camera = null, drag = null;
  const hist = [], future = [], graph = () => ({ atoms, bonds });
  host.innerHTML = controls;
  host.classList.add('sketcher');
  const svg = host.querySelector('svg'), status = host.querySelector('.sk-status');
  const setTool = t => {
    tool = t;
    host.querySelectorAll('[data-t]').forEach(b => {
      b.classList.toggle('pri', b.dataset.t === t);
      b.setAttribute('aria-pressed', String(b.dataset.t === t));
    });
    status.textContent = ({
      plus: 'Tap an atom to toggle +1.', minus: 'Tap an atom to toggle −1.',
      nitro: 'Tap the atom that will carry the nitro group.',
      move: 'Drag an atom to move it.', erase: 'Tap an atom or bond to remove it.',
      benz: 'Tap to place a benzene ring.', ring6: 'Tap to place a six-membered ring.'
    })[t] || 'Tap to add or change an atom. Tap a bond to change its order.';
  };
  setTool('C');
  host.querySelectorAll('[data-t]').forEach(b => b.onclick = () => setTool(b.dataset.t));
  const view = () => {
    if (camera) return camera;
    if (!atoms.length) return { x: 0, y: 0, w: VW, h: VH };
    const xs = atoms.map(a => a.x), ys = atoms.map(a => a.y);
    const x = Math.min(...xs), y = Math.min(...ys), right = Math.max(...xs), bottom = Math.max(...ys);
    const w = Math.max(160, right-x+80, (bottom-y+80)*VW/VH), h = w * VH/VW;
    return { x:(right+x-w)/2, y:(bottom+y-h)/2, w,h };
  };
  const pt = e => {
    const q = new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return { x: q.x, y: q.y };
  };
  const bounds = () => {
    if (camera) return;
    if (atoms.some(a => a.x < 25 || a.x > VW-25 || a.y < 25 || a.y > VH-25)) camera = view();
    else camera = { x: 0, y: 0, w: VW, h: VH };
  };
  bounds();
  const snapshot = () => JSON.stringify(graph());
  const history = (take, put) => {
    if (!take.length) return;
    put.push(snapshot());
    ({ atoms, bonds } = JSON.parse(take.pop()));
    camera = null; bounds(); changed();
  };
  function changed(index) {
    revision++;
    if (atoms.some(a => a.x < camera.x + 26 || a.y < camera.y + 26 ||
        a.x > camera.x + camera.w - 26 || a.y > camera.y + camera.h - 26)) {
      camera = null; camera = view();
    }
    list.sync(index); draw(); onChange(structuredClone(graph()));
  }
  function change(fn) {
    const old = snapshot(), index = fn();
    if (!validDraft(graph())) {
      ({ atoms,bonds } = JSON.parse(old));
      draw(); status.textContent = 'This charge or structure is outside the editor’s supported set. Your drawing is unchanged.'; return;
    }
    if (old === snapshot()) { draw(); return; }
    hist.push(old); if (hist.length > 100) hist.shift();
    future.length = 0; changed(index);
  }
  const empty = () => { atoms = []; bonds = []; camera = null; bounds(); };
  const actions = {
    undo: () => history(hist, future), redo: () => history(future, hist),
    clear: () => change(empty), fit: () => { camera = null; camera = view(); draw(); }
  };
  host.querySelectorAll('[data-a]').forEach(btn => {
    const k = btn.dataset.a;
    if (Object.hasOwn(actions,k)) btn.onclick = actions[k];
    if (['zoomin','zoomout','left','right','up','down'].includes(k)) btn.onclick = () => {
      const v = view(), w = Math.max(110,Math.min(2000,v.w * (k === 'zoomin' ? .75 : k === 'zoomout' ? 4/3 : 1))), h = w * VH/VW;
      const dx = k === 'left' ? -1 : k === 'right' ? 1 : 0, dy = k === 'up' ? -1 : k === 'down' ? 1 : 0;
      camera = { x:v.x+(v.w-w)/2 + dx*v.w/4, y:v.y+(v.h-h)/2 + dy*v.h/4,w,h }; draw();
    };
  });
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const hitAtom = (p, r = 14) => { let best = -1, bd = r; atoms.forEach((a, i) => { const d = dist(a, p); if (d < bd) { bd = d; best = i; } }); return best; };
  const hitBond = p => bonds.findIndex(b => {
    const A = atoms[b.a], B = atoms[b.b], dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(A.x + t * dx - p.x, A.y + t * dy - p.y) < 8;
  });
  const bondIdx = (a, b) => bonds.findIndex(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  const neighbors = i => bonds.filter(b => b.a === i || b.b === i).map(b => b.a === i ? b.b : b.a);
  const addAtom = (p, el = 'C') => { const q = hitAtom(p, 8); if (q >= 0) return q; atoms.push({ ...p, el }); return atoms.length - 1; };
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
    }
    for (let k = 0; k < 12; k++) cands.push(k * Math.PI / 6);
    const gap = th => Math.min(...ns.map(n => { const d = Math.abs(((th - n) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return d; }), Math.PI);
    const crowd = p => atoms.reduce((s, a) => s + (a === A ? 0 : 1 / Math.max(dist(a, p), 1)), 0);
    let best = null, bs = -Infinity;
    cands.forEach((th, k) => {
      const p = { x: A.x + L * Math.cos(th), y: A.y + L * Math.sin(th) };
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


  function removeAtom(i) {
    bonds = bonds.filter(b => b.a !== i && b.b !== i).map(b =>
      ({ ...b, a: b.a > i ? b.a - 1 : b.a, b: b.b > i ? b.b - 1 : b.b }));
    atoms.splice(i, 1);
  }
  function nitro(i) {
    const n = freeSpot(i), a = atoms[i], angle = Math.atan2(n.y-a.y,n.x-a.x);
    const oxygen = delta => ({ x:n.x + L*Math.cos(angle+delta), y:n.y + L*Math.sin(angle+delta) });
    const p = oxygen(Math.PI/3), q = oxygen(-Math.PI/3);
    if ([n,p,q].some(pos => hitAtom(pos,15) >= 0)) return false;
    const j = atoms.length;
    atoms.push({ ...n, el:'N', charge:1 }, { ...p, el:'O' }, { ...q, el:'O', charge:-1 });
    addBond(i,j); addBond(j,j+1,2); addBond(j,j+2);
    return true;
  }
  function edit(action, data) {
    const { a, b, el, charge, order } = data;
    if (action === 'nitro') {
      let added = false;
      change(() => { added = nitro(a); return a; });
      if (!added) status.textContent = 'Move nearby atoms to make space for the nitro group.';
      return;
    }
    change(() => {
      if (action === 'replace') { ({ atoms,bonds } = data); camera = null; camera = view(); return 0; }
      if (action === 'delete') { removeAtom(a); return -1; }
      if (action === 'change') { Object.assign(atoms[a], { el, charge }); return a; }
      if (action === 'add') {
        const p = a >= 0 ? freeSpot(a) : { x: atoms.length ? Math.max(...atoms.map(x => x.x)) + 55 : 160, y:140 };
        const i = atoms.length; atoms.push({ ...p, el, charge });
        if (a >= 0) addBond(a,i,order);
        return i;
      }
      const j = bondIdx(a,b);
      if (action === 'cut') { if (j >= 0) bonds.splice(j,1); }
      if (action === 'connect') { if (j >= 0) bonds[j].order = order; else addBond(a,b,order); }
      return a;
    });
  }
  const list = listControls(host, { graph: () => ({ atoms, bonds, revision, get info() { return inspectGraph(graph()); } }), edit, redraw: () => draw() });

  function cancel(e) {
    if (drag?.id !== e.pointerId) return;
    drag = null; draw();
  }
  svg.addEventListener('pointercancel', cancel);
  svg.addEventListener('lostpointercapture', cancel);
  svg.addEventListener('pointerdown', e => {
    if (drag || e.button !== 0) return;
    e.preventDefault(); svg.setPointerCapture(e.pointerId);
    const p = pt(e);
    drag = { id:e.pointerId, p, atom:hitAtom(p), bond:hitBond(p), moved:false };
    if (drag.atom < 0 && drag.bond >= 0 && ELEMENTS.includes(tool))
      status.textContent = 'Release for a ' + ['single','double','triple'][bonds[drag.bond].order % 3] + ' bond.';
  });
  svg.addEventListener('pointermove', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const q = pt(e); if (dist(q,drag.p) > 6) drag.moved = true;
    if (tool === 'move' && drag.atom >= 0 && drag.moved) {
      const old = atoms[drag.atom]; atoms[drag.atom] = { ...old, ...q }; draw({ moving:true }); atoms[drag.atom] = old;
    } else if (drag.moved && ELEMENTS.includes(tool)) {
      const from = drag.atom >= 0 ? atoms[drag.atom] : drag.p;
      draw({ x1:from.x, y1:from.y, x2:q.x, y2:q.y });
    }
  });
  svg.addEventListener('pointerup', e => {
    if (!drag || drag.id !== e.pointerId) return;
    const d = drag, q = pt(e); drag = null;
    if (['nitro','plus','minus','move'].includes(tool) && d.atom < 0) {
      status.textContent = 'Choose an existing atom.'; return;
    }
    if (tool === 'nitro') { edit(tool, { a:d.atom }); return; }
    change(() => {
      if (tool === 'move') {
        if (d.moved && !atoms.some((a,i) => i !== d.atom && dist(a,q) < 22)) Object.assign(atoms[d.atom], q);
      } else if (tool === 'plus' || tool === 'minus') {
        const a = atoms[d.atom], charge = tool === 'plus' ? 1 : -1;
        a.charge = a.charge === charge ? 0 : charge;
      } else if (tool === 'erase') {
        if (d.atom >= 0) removeAtom(d.atom);
        else if (d.bond >= 0) bonds.splice(d.bond,1);
      } else if (tool === 'ring6' || tool === 'benz') ring(d.p,tool === 'benz');
      else if (!d.moved) {
        if (d.atom >= 0) {
          if (atoms[d.atom].el !== tool) Object.assign(atoms[d.atom], { el:tool, charge:0 });
          else { const j = addAtom(freeSpot(d.atom)); addBond(d.atom,j); }
        } else if (d.bond >= 0) bonds[d.bond].order = bonds[d.bond].order % 3 + 1;
        else addAtom(d.p,tool);
      } else {
        const from = d.atom >= 0 ? d.atom : addAtom(d.p,tool);
        let to = hitAtom(q);
        if (to < 0 || to === from) {
          const A = atoms[from], th = Math.round(Math.atan2(q.y-A.y,q.x-A.x)/(Math.PI/6))*Math.PI/6;
          to = addAtom({ x:A.x + L*Math.cos(th), y:A.y + L*Math.sin(th) },tool);
        }
        addBond(from,to);
      }
      return d.atom >= 0 && tool !== 'erase' ? d.atom : atoms.length - 1;
    });
  });
  // Prefer a superscript on the right. Move into a gap when a bond
  // would cross the sign, as in the N–O bonds of an attached nitro group.
  function signPosition(i) {
    const a = atoms[i], angles = neighbors(i).map(j => Math.atan2(atoms[j].y-a.y, atoms[j].x-a.x));
    let best = 0, score = -Infinity;
    for (const [rank,angle] of [-45,-90,-135,0,180,45,135,90].entries()) {
      const theta = angle * Math.PI/180;
      const space = Math.min(1.04,...angles.map(t => Math.acos(Math.cos(theta-t)))) - .04*rank;
      if (space > score) { best = theta; score = space; }
    }
    return `x="${a.x + Math.cos(best)*17}" y="${a.y + Math.sin(best)*17}"`;
  }
  function draw(preview) {
    const ink = 'var(--ink)', cameraBox = view();
    svg.setAttribute('viewBox', [cameraBox.x,cameraBox.y,cameraBox.w,cameraBox.h].join(' '));
    host.querySelector('.sk-pan').hidden = !atoms.some(a => a.x < cameraBox.x+20 || a.x > cameraBox.x+cameraBox.w-20 || a.y < cameraBox.y+20 || a.y > cameraBox.y+cameraBox.h-20);
    const labeled = i => atoms[i].el !== 'C' || atoms[i].charge || !neighbors(i).length;
    let h = '';
    for (const b of bonds) {
      const A = atoms[b.a], B = atoms[b.b];
      let dx = B.x - A.x, dy = B.y - A.y; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
      const s = labeled(b.a) ? 11 : 0, t = labeled(b.b) ? 11 : 0;
      const x1 = A.x + dx * s, y1 = A.y + dy * s, x2 = B.x - dx * t, y2 = B.y - dy * t, nx = -dy, ny = dx;
      const offs = b.order === 1 ? [0] : b.order === 2 ? [-3, 3] : [-5, 0, 5];
      for (const o of offs) h += `<line x1="${x1 + nx * o}" y1="${y1 + ny * o}" x2="${x2 + nx * o}" y2="${y2 + ny * o}" stroke="${ink}" stroke-width="2.2" stroke-linecap="round"/>`;
    }
    atoms.forEach((a,i) => {
      const tone = a.el === 'O' ? 'var(--bad)' : a.el === 'N' ? 'var(--sk-n)' : ink;
      if (labeled(i)) {
        h += `<circle cx="${a.x}" cy="${a.y}" r="10" fill="var(--card)"/><text x="${a.x}" y="${a.y}" fill="${tone}" font-size="18" font-weight="650" text-anchor="middle" dominant-baseline="central">${a.el}</text>`;
        if (a.charge) h += `<text class="sk-charge" ${signPosition(i)} dominant-baseline="central" text-anchor="middle" font-size="18" font-weight="700" fill="${ink}">${a.charge > 0 ? '+' : '−'}</text>`;
      } else h += `<circle cx="${a.x}" cy="${a.y}" r="3" fill="${ink}" opacity=".25"/>`;
      if (list.numbered()) {
        if (list.selected() === i) h += `<circle cx="${a.x}" cy="${a.y}" r="14" fill="none" stroke="var(--acc)" stroke-dasharray="3 2" stroke-width="1.8"/>`;
        h += `<text x="${a.x-10}" y="${a.y-8}" text-anchor="end" font-size="13" font-weight="700" fill="${ink}" class="sk-num">${i+1}</text>`;
      }
    });
    if (preview && !preview.moving) h += `<line x1="${preview.x1}" y1="${preview.y1}" x2="${preview.x2}" y2="${preview.y2}" stroke="var(--acc)" stroke-width="2" stroke-dasharray="4 4"/>`;
    if (!atoms.length) h += `<text x="${cameraBox.x+cameraBox.w/2}" y="${cameraBox.y+cameraBox.h/2}" fill="var(--muted)" font-size="${cameraBox.w/24}" text-anchor="middle">Tap to begin or open the atom list</text>`;
    svg.innerHTML = h;
    if (preview) return;
    const info = inspectGraph(graph());
    const name = info.formula ? info.formula + (info.net ? ' · charge ' + (info.net > 0 ? '+' : '') + info.net : '') : '';
    host.querySelector('.sk-readout').textContent = name;
    svg.setAttribute('aria-label', `Structure drawing area. ${atoms.length} atoms, ${bonds.length} bonds. ${name}`);
    status.textContent = !atoms.length ? 'Select an element, then tap to add or drag to connect.' : info.message ||
      `${name} · ${atoms.length} atoms · ${bonds.length} bonds`;
    for (const [action, length] of [['undo',hist.length],['redo',future.length],['clear',atoms.length]])
      host.querySelectorAll(`[data-a="${action}"]`).forEach(btn => btn.disabled = !length);
  }
  list.sync(atoms.length-1); draw();
  onChange(structuredClone(graph()));
  return {
    toSmiles: () => writeSmiles(graph()), inspect: () => inspectGraph(graph()),
    formula() { const g = inspectGraph(graph()); return g.net ? null : g.formula || null; },
    clear() { empty(); future.length = hist.length = 0; changed(-1); },
    count: () => atoms.length, revision: () => revision
  };
}
