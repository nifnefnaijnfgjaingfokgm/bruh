// Spectroscopy for teaching: ¹H and ¹³C NMR, IR and mass spectra worked out from a structure with rules and tables
// (no measured spectra). RDKit.js reads the structure; everything else here is plain JavaScript, so the same code runs in
// the site, in tests/index.html and in Node. Every number is an estimate for teaching, first-order and approximate.

/* ---------- RDKit, loaded only when a page needs it ---------- */
let rdP = null;
const VENDOR = new URL('../vendor/', import.meta.url).href;
/** The RDKit.js module (about 7.5 MB, fetched once and kept by the service worker). */
export function loadRDKit() {
  return rdP ??= (async () => {
    if (typeof document !== 'undefined') {
      if (!globalThis.initRDKitModule) await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = VENDOR + 'RDKit_minimal.js'; s.onload = ok; s.onerror = () => no(new Error('RDKit.js did not load'));
        document.head.append(s);
      });
      return globalThis.initRDKitModule({ locateFile: f => VENDOR + f });
    }
    const { createRequire } = await import('node:module'), { fileURLToPath } = await import('node:url');
    const init = createRequire(import.meta.url)(fileURLToPath(VENDOR + 'RDKit_minimal.js'));
    return init({ locateFile: f => fileURLToPath(VENDOR + f) });
  })().catch(e => { rdP = null; throw e; });
}
export const rdkitLoaded = () => !!rdP;

/* ---------- reading a structure ---------- */
const SYM = { 1: 'H', 5: 'B', 6: 'C', 7: 'N', 8: 'O', 9: 'F', 14: 'Si', 15: 'P', 16: 'S', 17: 'Cl', 35: 'Br', 53: 'I' };
const MASS = { H: 1, C: 12, N: 14, O: 16, F: 19, Si: 28, P: 31, S: 32, Cl: 35, Br: 79, I: 127 };

function matches(RD, mol, smarts) {
  const q = RD.get_qmol(smarts);
  try { const r = JSON.parse(mol.get_substruct_matches(q) || '[]'); return Array.isArray(r) ? r.map(m => m.atoms) : []; } finally { q.delete(); }
}

/**
 * A structure as a plain graph: atoms [{ el, h, chg, ar, ring, nb: [{ i, o }] }], with symmetry classes,
 * functional groups and the formula. Returns null if the SMILES can't be read.
 */
export function readMol(RD, smiles) {
  const mol = RD.get_mol(smiles);
  if (!mol) return null;
  try {
    if (!mol.is_valid()) return null;
    const j = JSON.parse(mol.get_json()), m = j.molecules[0];
    const da = { z: 6, impHs: 0, chg: 0, ...(j.defaults?.atom || {}) }, dbo = j.defaults?.bond?.bo ?? 1;
    const atoms = m.atoms.map(a => { a = { ...da, ...a }; return { el: SYM[a.z] || '?', z: a.z, h: a.impHs || 0, chg: a.chg || 0, ar: false, ring: false, nb: [] }; });
    for (const b of m.bonds || []) {
      const [x, y] = b.atoms, o = b.bo ?? dbo;
      atoms[x].nb.push({ i: y, o }); atoms[y].nb.push({ i: x, o });
    }
    for (const [i] of matches(RD, mol, 'a')) atoms[i].ar = true;
    for (const [i] of matches(RD, mol, '[R]')) atoms[i].ring = true;
    // Aromatic bonds count as 1.5 so that the two Kekulé forms look the same.
    for (const [x, y] of matches(RD, mol, 'a:a')) for (const [u, v] of [[x, y], [y, x]]) atoms[u].nb.find(n => n.i === v).o = 1.5;
    // E/Z: for heavy atoms on the two ends of a double bond, 'cis' or 'trans' (from the SMILES / and \ marks).
    const rel = new Map();
    for (const b of m.bonds || []) if ((b.bo ?? dbo) === 2 && b.stereoAtoms && /^(cis|trans|[EZ])$/.test(b.stereo || '')) {
      const [x, y] = b.atoms, [p, q] = b.stereoAtoms, same = b.stereo === 'cis' || b.stereo === 'Z';
      const other = (c, not, s) => atoms[c].nb.map(n => n.i).find(i => i !== not && i !== s);
      const p2 = other(x, y, p), q2 = other(y, x, q), flip = r => r === 'cis' ? 'trans' : 'cis', r0 = same ? 'cis' : 'trans';
      for (const [u, v, r] of [[p, q, r0], [p2, q, flip(r0)], [p, q2, flip(r0)], [p2, q2, r0]]) if (u != null && v != null) { rel.set(u + ',' + v, r); rel.set(v + ',' + u, r); }
    }
    const g = { smiles, atoms, rel, groups: groupsOf(RD, mol, atoms) };
    g.cls = symmetryClasses(atoms);
    g.formula = formulaOf(atoms);
    return g;
  } finally { mol.delete(); }
}

/** Topological symmetry classes: atoms that a relabeling of the graph could swap get the same number. */
export function symmetryClasses(atoms) {
  let cls = atoms.map(a => `${a.el}|${a.h}|${a.chg}|${a.ar ? 1 : 0}|${a.nb.length}`);
  const rank = keys => { const u = [...new Set(keys)].sort(); return keys.map(k => u.indexOf(k)); };
  let r = rank(cls), n = new Set(r).size;
  for (let it = 0; it < atoms.length + 1; it++) {
    const next = rank(atoms.map((a, i) => r[i] + ':' + a.nb.map(b => b.o + '-' + r[b.i]).sort().join(',')));
    const m = new Set(next).size; r = next;
    if (m === n) break; n = m;
  }
  return r;
}

export function formulaOf(atoms) {
  const c = {};
  for (const a of atoms) { c[a.el] = (c[a.el] || 0) + 1; if (a.h) c.H = (c.H || 0) + a.h; }
  const order = ['C', 'H', ...Object.keys(c).filter(k => k !== 'C' && k !== 'H').sort()];
  return { count: c, text: order.filter(k => c[k]).map(k => k + (c[k] > 1 ? c[k] : '')).join(''), mass: Object.entries(c).reduce((s, [k, v]) => s + (MASS[k] || 0) * v, 0) };
}
/** Degrees of unsaturation from element counts: (2C + 2 + N − H − X) / 2. */
export const dou = c => ((2 * (c.C || 0) + 2 + (c.N || 0) - (c.H || 0) - (c.F || 0) - (c.Cl || 0) - (c.Br || 0) - (c.I || 0)) / 2);
export const subscript = s => String(s).replace(/\d+/g, d => [...d].map(ch => '₀₁₂₃₄₅₆₇₈₉'[ch]).join(''));

/* ---------- functional groups (IR, hints, Insights) ---------- */
// Order matters: an earlier, more specific group claims its atoms first (an ester's O is not also an ether's).
export const GROUPS = [
  ['acid', 'carboxylic acid', '[CX3](=O)[OX2H1]', [0, 1, 2]],
  ['anhydride', 'anhydride', '[CX3](=O)[OX2][CX3]=O', [0, 1, 2, 3, 4]],
  ['acylcl', 'acid chloride', '[CX3](=O)Cl', [0, 1, 2]],
  ['ester', 'ester', '[#6][CX3](=O)[OX2][#6]', [1, 2, 3]],
  ['amide', 'amide', '[CX3](=O)[NX3]', [0, 1, 2]],
  ['aldehyde', 'aldehyde', '[CX3H1](=O)[#6,#1]', [0, 1]],
  ['ketone', 'ketone', '[#6][CX3](=O)[#6]', [1, 2]],
  ['nitrile', 'nitrile', 'C#N', [0, 1]],
  ['nitro', 'nitro', '[N+](=O)[O-]', [0, 1, 2]],
  ['phenol', 'phenol', '[OX2H]c', [0]],
  ['alcohol', 'alcohol', '[OX2H][CX4]', [0]],
  ['amine1', 'primary amine', '[NX3H2;!$(NC=O)][#6]', [0]],
  ['amine2', 'secondary amine', '[NX3H1;!$(NC=O)]([#6])[#6]', [0]],
  ['amine3', 'tertiary amine', '[NX3H0;!$(NC=O);!$(N=*);!$([N+])]([#6])([#6])[#6]', [0]],
  ['ether', 'ether', '[OX2]([#6])[#6]', [0]],
  ['alkyne', 'alkyne', 'C#C', [0, 1]],
  ['alkene', 'alkene', '[CX3]=[CX3]', [0, 1]],
  ['arene', 'benzene ring', 'c1ccccc1', [0, 1, 2, 3, 4, 5]],
  ['halide', 'alkyl or aryl halide', '[#6][Cl,Br,I,F]', [1]],
];
function groupsOf(RD, mol, atoms) {
  const used = new Set(), out = [];
  for (const [id, name, smarts, core] of GROUPS) {
    for (const mt of matches(RD, mol, smarts)) {
      const own = core.map(k => mt[k]);
      if (own.some(i => used.has(i))) continue;
      own.forEach(i => used.add(i));
      out.push({ id, name, atoms: mt });
    }
  }
  return out;
}
const has = (g, id) => g.groups.some(x => x.id === id);

/* ---------- what is attached to an atom (for the shift tables) ---------- */
const isCarbonyl = (g, i) => g.atoms[i].el === 'C' && g.atoms[i].nb.some(n => n.o === 2 && g.atoms[n.i].el === 'O');
/** What kind of C=O carbon atom j is: COOH, COOR (ester or anhydride), CON, COCl, CHO or COR. */
function carbonylKind(g, j) {
  const a = g.atoms[j], single = a.nb.filter(n => n.o === 1).map(n => g.atoms[n.i]);
  if (single.some(x => x.el === 'O' && x.h)) return 'COOH';
  if (single.some(x => x.el === 'O')) return 'COOR';
  if (single.some(x => x.el === 'N')) return 'CON';
  if (single.some(x => x.el === 'Cl')) return 'COCl';
  return a.h ? 'CHO' : 'COR';
}
/** The kind of substituent atom j is, seen from atom i. */
function subst(g, i, j) {
  const a = g.atoms[j], A = g.atoms;
  if (a.el === 'O') {
    if (a.h) return 'OH';
    const other = a.nb.find(n => n.i !== i);
    if (!other) return 'O';
    const o = A[other.i];
    if (isCarbonyl(g, other.i)) return 'OCO';
    if (o.ar) return 'OAr';
    return 'OR';
  }
  if (a.el === 'N') {
    if (a.chg > 0 && a.nb.some(n => A[n.i].el === 'O')) return 'NO2';
    if (a.nb.some(n => n.i !== i && isCarbonyl(g, n.i))) return 'Namide';
    if (a.nb.some(n => n.i !== i && A[n.i].ar)) return 'NAr';
    return 'N';
  }
  if (['F', 'Cl', 'Br', 'I'].includes(a.el)) return a.el;
  if (a.el === 'S') return 'S';
  if (a.el !== 'C') return 'X';
  if (a.ar) return 'Ar';
  if (a.nb.some(n => n.o === 3)) return a.nb.some(n => n.o === 3 && A[n.i].el === 'N') ? 'CN' : 'CC3';
  if (isCarbonyl(g, j)) return carbonylKind(g, j);
  if (a.nb.some(n => n.o === 2)) return 'C=C';
  return 'alkyl';
}

/* ---------- ¹H shifts ---------- */
// δ for CH₃–X, CH₂–X and CH–X (ppm), typical textbook values.
const H_ALPHA = {
  alkyl: [0.9, 1.3, 1.5], 'C=C': [1.7, 2.0, 2.3], Ar: [2.3, 2.6, 2.9], COR: [2.1, 2.4, 2.5], CHO: [2.2, 2.4, 2.4],
  COOR: [2.0, 2.3, 2.5], COOH: [2.1, 2.35, 2.55], CON: [2.0, 2.2, 2.4], COCl: [2.7, 2.9, 3.0], CN: [2.0, 2.35, 2.7],
  CC3: [1.8, 2.2, 2.6], OH: [3.4, 3.6, 3.9], OR: [3.3, 3.4, 3.6], OAr: [3.8, 4.0, 4.5], OCO: [3.7, 4.1, 4.95],
  N: [2.3, 2.5, 2.9], Namide: [2.85, 3.25, 3.9], NAr: [2.8, 3.1, 3.6], NO2: [4.3, 4.4, 4.6],
  F: [4.3, 4.45, 4.8], Cl: [3.05, 3.5, 4.1], Br: [2.7, 3.4, 4.2], I: [2.2, 3.2, 4.3], S: [2.1, 2.5, 2.9],
};
// Extra shift from a group one carbon further away (β).
const H_BETA = { OH: 0.25, OR: 0.25, OAr: 0.35, OCO: 0.3, Cl: 0.45, Br: 0.7, I: 0.9, F: 0.3, NO2: 0.6, N: 0.1, Namide: 0.15, NAr: 0.15,
  COR: 0.15, CHO: 0.15, COOR: 0.2, COOH: 0.2, CON: 0.15, COCl: 0.3, CN: 0.35, Ar: 0.3, 'C=C': 0.1, CC3: 0.2 };
// Benzene ring: δ = 7.27 + ortho/meta/para increments.
const AR_INC = {
  alkyl: [-0.18, -0.11, -0.21], 'C=C': [0.06, -0.03, -0.10], Ar: [0.37, 0.20, 0.10], F: [-0.26, 0, -0.20], Cl: [0.03, -0.02, -0.09],
  Br: [0.18, -0.08, -0.04], I: [0.39, -0.21, 0], OH: [-0.56, -0.12, -0.45], OR: [-0.48, -0.09, -0.44], OAr: [-0.29, -0.05, -0.23],
  OCO: [-0.25, 0.03, -0.13], N: [-0.75, -0.25, -0.65], NAr: [-0.75, -0.25, -0.65], Namide: [0.12, -0.07, -0.28],
  NO2: [0.95, 0.26, 0.38], CN: [0.36, 0.18, 0.28], CHO: [0.56, 0.22, 0.29], COR: [0.62, 0.14, 0.21], COOR: [0.71, 0.10, 0.21],
  COOH: [0.85, 0.18, 0.27], CON: [0.61, 0.10, 0.17], COCl: [0.84, 0.22, 0.36], CC3: [0.15, -0.02, -0.01], S: [-0.08, -0.10, -0.24],
};
// Alkene H: δ = 5.25 + Z(gem) + Z(cis) + Z(trans).
const VINYL = {
  alkyl: [0.45, -0.22, -0.28], Ar: [1.38, 0.36, -0.07], 'C=C': [1.00, -0.09, -0.23], CHO: [1.02, 0.95, 1.17], COR: [1.10, 1.12, 0.87],
  COOH: [0.97, 1.41, 0.71], COOR: [0.80, 1.18, 0.55], CON: [1.37, 0.98, 0.46], CN: [0.27, 0.75, 0.55], OR: [1.22, -1.07, -1.21],
  OCO: [2.11, -0.35, -0.64], Cl: [1.08, 0.18, 0.13], Br: [1.07, 0.45, 0.55], F: [1.54, -0.40, -1.02], N: [0.80, -1.26, -1.21],
  CC3: [0.47, 0.38, 0.12], OH: [1.22, -1.07, -1.21], OAr: [1.22, -1.07, -1.21],
};
// An alkyl substituent on an alkene or ring that carries an O or halogen (CH₂OH, CH₂Cl) is treated as alkyl.
const vinylKey = k => VINYL[k] ? k : 'alkyl';
const arKey = k => AR_INC[k] ? k : 'alkyl';

function sp3Shift(g, i) {
  const a = g.atoms[i], col = Math.max(0, Math.min(2, 3 - a.h)), heavy = a.nb.map(n => subst(g, i, n.i));
  const vals = heavy.map(k => H_ALPHA[k] || H_ALPHA.alkyl).map(v => v[col]).sort((x, y) => y - x);
  const base = H_ALPHA.alkyl[col];
  let d = vals.length ? vals[0] : base;
  for (const v of vals.slice(1)) d += 0.7 * (v - base);
  // A C=O on a benzene ring deshields its α-H more (CH₃ of acetophenone ≈ 2.6, not 2.1).
  for (const n of a.nb) if (isCarbonyl(g, n.i) && g.atoms[n.i].nb.some(m => g.atoms[m.i].ar)) { d += 0.45; break; }
  for (const n of a.nb) if (subst(g, i, n.i) === 'alkyl') for (const m of g.atoms[n.i].nb) if (m.i !== i) d += H_BETA[subst(g, n.i, m.i)] || 0;
  return d;
}
function ringPositions(g, i) {
  // For an aromatic CH in a benzene ring: substituents by ring distance (1 ortho, 2 meta, 3 para).
  const out = [], seen = new Map([[i, 0]]), q = [i];
  while (q.length) {
    const x = q.shift();
    for (const n of g.atoms[x].nb) if (g.atoms[n.i].ar && !seen.has(n.i)) { seen.set(n.i, seen.get(x) + 1); q.push(n.i); }
  }
  for (const [c, dist] of seen) if (c !== i && dist <= 3) for (const n of g.atoms[c].nb) if (!g.atoms[n.i].ar) out.push([subst(g, c, n.i), dist]);
  return out;
}
function arShift(g, i) {
  let d = 7.27;
  for (const [k, dist] of ringPositions(g, i)) d += AR_INC[arKey(k)][dist - 1] || 0;
  return d;
}
function vinylShift(g, i, sideOf) {
  const a = g.atoms[i], dbl = a.nb.find(n => n.o === 2), j = dbl.i;
  let d = 5.25;
  for (const n of a.nb) if (n.i !== j) d += VINYL[vinylKey(subst(g, i, n.i))][0];
  for (const n of g.atoms[j].nb) if (n.i !== i) {
    const z = VINYL[vinylKey(subst(g, j, n.i))], s = sideOf(n.i);
    d += s === 'cis' ? z[1] : s === 'trans' ? z[2] : (z[1] + z[2]) / 2;
  }
  return d;
}

/* ---------- ¹H NMR ---------- */
const MULT = ['s', 'd', 't', 'q', 'quint', 'sext', 'sept'];
export const MULT_NAME = { s: 'singlet', d: 'doublet', t: 'triplet', q: 'quartet', quint: 'quintet', sext: 'sextet', sept: 'septet', m: 'multiplet' };
const multOf = n => MULT[n] || 'm';

/**
 * The teaching ¹H spectrum: signals [{ shift, n, mult, J, atoms, kind, why, br }], highest shift first.
 * First-order: each group of neighbors splits by n+1; small couplings (4 bonds, geminal) are left out.
 */
export function protonNMR(g) {
  const A = g.atoms;
  // Hydrogen environments: one per symmetry class of an H-bearing atom, except that the two H of a =CH₂ on an alkene
  // carbon with two different substituents are told apart (one is cis to each substituent).
  const envs = [], envOf = new Map(); // atom index → env(s)
  const byClass = new Map();
  A.forEach((a, i) => { if (a.h) { const k = g.cls[i]; if (!byClass.has(k)) byClass.set(k, []); byClass.get(k).push(i); } });
  for (const [, idx] of byClass) {
    const a = A[idx[0]], dbl = a.nb.find(n => n.o === 2 && A[n.i].el === 'C' && !a.ar);
    if (a.h === 2 && dbl) {
      const subs = A[dbl.i].nb.filter(n => n.i !== idx[0]);
      const keys = subs.map(n => g.cls[n.i]);
      while (keys.length < 2) keys.push('H' + keys.length);
      if (keys[0] !== keys[1] && A[dbl.i].h < 2) {
        // Two environments: H cis to substituent 0, and H cis to substituent 1 (or to the H on that carbon).
        for (const side of [0, 1]) {
          const e = { atoms: idx, n: idx.length, kind: 'vinyl', cisTo: subs[side]?.i ?? null, cisToH: subs[side] == null };
          envs.push(e);
        }
        idx.forEach(i => envOf.set(i, envs.slice(-2)));
        continue;
      }
    }
    const e = { atoms: idx, n: idx.reduce((s, i) => s + A[i].h, 0) };
    envs.push(e); idx.forEach(i => envOf.set(i, [e]));
  }
  for (const e of envs) {
    const i = e.atoms[0], a = A[i];
    e.n = e.cisTo !== undefined ? e.atoms.length : e.atoms.reduce((s, k) => s + A[k].h, 0);
    if (a.el === 'O') {
      const acid = a.nb.some(n => isCarbonyl(g, n.i)), ph = a.nb.some(n => A[n.i].ar);
      Object.assign(e, { kind: acid ? 'COOH' : ph ? 'ArOH' : 'OH', shift: acid ? 11.5 : ph ? 5.0 : 2.2, br: true });
    } else if (a.el === 'N') {
      const amide = a.nb.some(n => isCarbonyl(g, n.i)), ar = a.nb.some(n => A[n.i].ar);
      Object.assign(e, { kind: amide ? 'NHamide' : 'NH', shift: amide ? (a.h === 2 ? 6.0 : 6.5) : ar ? 3.6 : 1.4, br: true });
    } else if (a.el === 'C' && isCarbonyl(g, i)) {
      const conj = a.nb.some(n => A[n.i].ar || subst(g, i, n.i) === 'C=C');
      const formate = a.nb.some(n => n.o === 1 && A[n.i].el === 'O');
      Object.assign(e, { kind: 'CHO', shift: formate ? 8.05 : conj ? 9.95 : 9.75 });
    } else if (a.ar) {
      Object.assign(e, { kind: 'ArH', shift: arShift(g, i) });
    } else if (a.nb.some(n => n.o === 3)) {
      Object.assign(e, { kind: 'CCH', shift: a.nb.some(n => n.o === 3 && A[n.i].nb.some(m => A[m.i].ar)) ? 3.05 : 1.95 });
    } else if (a.nb.some(n => n.o === 2)) {
      const j = a.nb.find(n => n.o === 2).i;
      // Is substituent s (on the far alkene carbon) cis or trans to this H? The H sits opposite its gem neighbor.
      const sideOf = s => {
        if (e.cisTo != null) return s === e.cisTo ? 'cis' : 'trans';
        if (e.cisToH) return 'trans';
        const gem = a.nb.find(n => n.i !== j), r = gem && g.rel.get(gem.i + ',' + s);
        return r === 'cis' ? 'trans' : r === 'trans' ? 'cis' : null;
      };
      Object.assign(e, { kind: 'vinyl', shift: vinylShift(g, i, sideOf) });
    } else {
      Object.assign(e, { kind: 'sp3', shift: sp3Shift(g, i) });
    }
  }
  // Splitting: neighbors three bonds away, grouped by how they couple.
  for (const e of envs) {
    const groups = new Map(); // key → count
    const add = (key, n) => groups.set(key, (groups.get(key) || 0) + n);
    if (e.br) { e.mult = 's'; e.parts = []; continue; }
    const i = e.atoms[0], a = A[i];
    for (const nb of a.nb) {
      const b = A[nb.i];
      if (!b.h || b.el === 'O' || b.el === 'N') continue;
      if (a.ar && !b.ar) continue;
      if (!a.ar && b.ar) continue;
      for (const f of envOf.get(nb.i)) {
        if (f === e) continue;
        const per = f.cisTo !== undefined ? 1 : b.h;
        // Count only the H on this neighbor atom that belong to f.
        let key;
        if (e.kind === 'CHO' || f.kind === 'CHO') key = 'small';
        else if (e.kind === 'vinyl' && f.kind === 'vinyl') {
          // On R–CH=CH₂ the two terminal H have different couplings to the internal H.
          const terminal = e.cisToH !== undefined ? e : f;
          const side = terminal.cisToH;
          key = (side === undefined ? 'v' : side ? 'cis' : 'trans') + envs.indexOf(f);
        }
        else key = 'vic';
        add(key, per);
      }
    }
    // Equivalent H don't split each other. Neighbors were counted for one atom of the environment.
    const parts = [...groups].map(([k, n]) => ({ k, n, J: k === 'small' ? 2.5 : k === 'vic' ? (e.kind === 'ArH' ? 8 : 7) : k.startsWith('cis') ? 10 : k.startsWith('trans') ? 17 : 12 }));
    e.parts = parts.sort((x, y) => y.J - x.J || y.n - x.n);
    if (!parts.length) e.mult = 's';
    else if (parts.length === 1) e.mult = multOf(parts[0].n);
    else if (parts.length === 2 && parts.every(p => p.n <= 3)) e.mult = parts.map(p => multOf(p.n)).join('');
    else e.mult = 'm';
  }
  // Benzene-ring H whose estimates fall within 0.15 ppm of each other merge into one multiplet.
  const ar = envs.filter(e => e.kind === 'ArH').sort((x, y) => x.shift - y.shift), merged = [];
  for (const e of ar) {
    const last = merged.at(-1);
    if (last && e.shift - last.at(-1).shift <= 0.15) last.push(e); else merged.push([e]);
  }
  let out = envs.filter(e => e.kind !== 'ArH');
  for (const grp of merged) {
    if (grp.length === 1) { out.push(grp[0]); continue; }
    const n = grp.reduce((s, e) => s + e.n, 0);
    out.push({ kind: 'ArH', atoms: grp.flatMap(e => e.atoms), n, shift: grp.reduce((s, e) => s + e.shift * e.n, 0) / n, mult: 'm', parts: [], merged: grp.length });
  }
  out = out.map(e => ({ ...e, shift: Math.round(e.shift * 100) / 100, J: jOf(e) }));
  out.sort((x, y) => y.shift - x.shift);
  out.forEach((e, k) => { e.label = String.fromCharCode(97 + k); e.why = whyH(g, e); });
  return out;
}
const jOf = e => (e.parts || []).map(p => p.J);
/** 'dq' → 'doublet of quartets'. */
export function multName(m) {
  if (MULT_NAME[m]) return MULT_NAME[m];
  const parts = m.match(/quint|sext|sept|[dtq]/g) || [];
  return parts.length === 2 ? `${MULT_NAME[parts[0]]} of ${MULT_NAME[parts[1]]}s` : m;
}
const REGION = [
  [0, 1.8, 'H on carbon with only carbon and H around it (alkyl)'], [1.8, 3.0, 'H on carbon next to C=O, a ring, C=C, C≡N or N'],
  [3.0, 4.6, 'H on carbon bonded to O, N or a halogen'], [4.6, 7.0, 'alkene H'], [6.0, 8.8, 'benzene-ring H'], [9.4, 10.2, 'aldehyde H'], [10, 13, 'carboxylic acid O–H'],
];
function whyH(g, e) {
  const kinds = { COOH: 'Carboxylic acid O–H: far downfield (10–13 ppm) and broad; it doesn\'t split or get split.',
    OH: 'Alcohol O–H: anywhere from about 1 to 5 ppm, usually broad, and usually not split (the H exchanges quickly).',
    ArOH: 'Phenol O–H: about 4–7 ppm, broad, not split.', NH: 'N–H: broad and variable; it usually doesn\'t split its neighbors.',
    NHamide: 'Amide N–H: broad, about 5–8 ppm.', CHO: 'Aldehyde H: 9–10 ppm, a region nothing else common reaches.',
    ArH: 'Benzene-ring H: 6.5–8.5 ppm. Electron-donating groups (O, N) move ring H upfield; C=O and NO₂ move them downfield.',
    vinyl: 'Alkene H: about 4.5–7 ppm. A C=O conjugated with the alkene pulls the far H downfield.', CCH: 'Alkyne C–H: about 2–3 ppm.' };
  const parts = [kinds[e.kind] || 'H on an sp³ carbon: each electronegative atom or π group nearby moves it downfield.'];
  if (e.kind === 'sp3') {
    const a = g.atoms[e.atoms[0]], near = a.nb.map(n => subst(g, e.atoms[0], n.i)).filter(k => k !== 'alkyl');
    if (near.length) parts.push('Next to: ' + near.map(k => SUBST_NAME[k] || k).join(', ') + '.');
  }
  if (e.mult !== 's' && e.mult !== 'm' && e.parts?.length) parts.push(`Split by ${e.parts.map(p => `${p.n} neighboring H`).join(' and ')} → ${e.parts.map(p => `${p.n}+1 = ${p.n + 1}`).join(', ')} lines (${multName(e.mult)}).`);
  else if (e.mult === 's' && !e.br) parts.push('No H on the neighboring atoms (or only equivalent ones), so it is a singlet.');
  if (e.merged) parts.push('Ring H with nearly the same shift overlap into one multiplet.');
  return parts.join(' ');
}
const SUBST_NAME = { OH: 'an O–H oxygen', OR: 'an ether O', OAr: 'an O on a benzene ring', OCO: 'the O of an ester', N: 'an amine N', Namide: 'an amide N',
  NAr: 'an N on a ring', NO2: 'a nitro group', F: 'F', Cl: 'Cl', Br: 'Br', I: 'I', S: 'S', Ar: 'a benzene ring', 'C=C': 'a C=C', COR: 'a ketone C=O',
  CHO: 'an aldehyde C=O', COOR: 'an ester C=O', COOH: 'an acid C=O', CON: 'an amide C=O', COCl: 'an acid chloride C=O', CN: 'a C≡N', CC3: 'a C≡C' };
export const shiftRegion = d => REGION.filter(r => d >= r[0] && d <= r[1]).map(r => r[2]);

/* ---------- ¹³C ---------- */
const C_ALPHA = { alkyl: [14, 23, 30, 32], OH: [50, 62, 68, 72], OR: [58, 68, 73, 75], OAr: [55, 64, 70, 76], OCO: [52, 61, 68, 80],
  N: [36, 45, 50, 55], Namide: [26, 35, 42, 50], NAr: [30, 38, 45, 52], NO2: [61, 75, 79, 85], Cl: [27, 45, 58, 67], Br: [12, 34, 45, 62],
  I: [-20, 7, 21, 43], F: [72, 84, 88, 93], Ar: [21, 30, 34, 35], 'C=C': [18, 33, 36, 38], COR: [30, 38, 42, 45], CHO: [31, 44, 42, 45],
  COOR: [21, 28, 34, 40], COOH: [21, 28, 34, 40], CON: [22, 29, 35, 40], COCl: [34, 47, 50, 52], CN: [2, 17, 25, 30], CC3: [4, 19, 26, 30], S: [16, 26, 36, 42] };
const C_AR = { alkyl: [9.3, 0.7, -0.1, -2.9], OH: [26.9, -12.7, 1.4, -7.3], OR: [31.4, -14.4, 1.0, -7.7], OAr: [27.6, -11.2, -0.3, -6.9],
  N: [18.2, -13.4, 0.8, -10.0], NAr: [22.4, -15.7, 0.8, -11.8], NO2: [19.6, -5.3, 0.9, 6.0], Cl: [6.2, 0.4, 1.3, -1.9], Br: [-5.5, 3.4, 1.7, -1.6],
  I: [-34.1, 8.9, 1.6, -1.1], F: [34.8, -13.0, 1.6, -4.4], CHO: [8.2, 1.2, 0.5, 5.8], COR: [9.1, 0.1, 0.0, 4.2], COOR: [2.0, 1.2, -0.1, 4.8],
  COOH: [2.1, 1.6, -0.1, 5.2], CON: [5.0, -1.2, 0.1, 3.4], COCl: [4.7, 2.7, 0.3, 6.6], CN: [-15.4, 3.6, 0.6, 3.9], 'C=C': [8.9, -2.3, -0.1, -0.8],
  Ar: [13.0, -1.1, 0.5, -1.0], OCO: [22.4, -7.1, 0.4, -3.2], Namide: [9.7, -8.1, 0.2, -4.4], CC3: [-6.1, 3.8, 0.4, -0.2], S: [10.2, -1.9, 0.4, -3.6] };
function carbonShift(g, i) {
  const A = g.atoms, a = A[i];
  if (isCarbonyl(g, i)) {
    const k = carbonylKind(g, i), conj = a.nb.some(n => n.o === 1 && (A[n.i].ar || subst(g, i, n.i) === 'C=C'));
    if (a.h) return conj ? 192 : 201;
    return { COOH: conj ? 172 : 179, COOR: conj ? 166 : 172, CON: conj ? 168 : 173, COCl: 172, COR: conj ? 197 : 208 }[k] ?? (has(g, 'anhydride') ? 167 : 208);
  }
  if (a.nb.some(n => n.o === 3)) return a.nb.some(n => n.o === 3 && A[n.i].el === 'N') ? 119 : a.h ? 69 : 83;
  if (a.ar) {
    let d = 128.5;
    for (const n of a.nb) if (!A[n.i].ar) d += (C_AR[arKey(subst(g, i, n.i))] || C_AR.alkyl)[0];
    const seen = new Map([[i, 0]]), q = [i];
    while (q.length) { const x = q.shift(); for (const n of A[x].nb) if (A[n.i].ar && !seen.has(n.i)) { seen.set(n.i, seen.get(x) + 1); q.push(n.i); } }
    for (const [c, dist] of seen) if (c !== i && dist <= 3) for (const n of A[c].nb) if (!A[n.i].ar) d += (C_AR[arKey(subst(g, c, n.i))] || C_AR.alkyl)[dist];
    return d;
  }
  if (a.nb.some(n => n.o === 2)) {
    const j = a.nb.find(n => n.o === 2).i, partnerCO = A[j].nb.some(n => n.i !== i && isCarbonyl(g, n.i)), selfCO = a.nb.some(n => n.o === 1 && isCarbonyl(g, n.i));
    if (selfCO) return 129;
    if (partnerCO) return 146;
    if (a.nb.some(n => n.o === 1 && A[n.i].el === 'O')) return 152;
    return a.h === 2 ? 115 : a.h === 1 ? 134 : 142;
  }
  const vals = a.nb.map(n => (C_ALPHA[subst(g, i, n.i)] || C_ALPHA.alkyl)[Math.max(0, Math.min(3, 3 - a.h))]);
  const base = C_ALPHA.alkyl[Math.max(0, Math.min(3, 3 - a.h))];
  const sorted = vals.sort((x, y) => (y - base) - (x - base));
  let d = sorted.length ? Math.max(base, sorted[0]) : base;
  for (const v of sorted.slice(1)) d += 0.5 * (v - base);
  for (const n of a.nb) for (const m of A[n.i].nb) if (m.i !== i && A[m.i].el !== 'C') d += 3;
  return d;
}
/** The teaching ¹³C spectrum (proton-decoupled): one line per carbon environment. */
export function carbonNMR(g) {
  const seen = new Map();
  g.atoms.forEach((a, i) => { if (a.el === 'C') { const k = g.cls[i]; if (!seen.has(k)) seen.set(k, []); seen.get(k).push(i); } });
  return [...seen.values()].map(idx => ({ atoms: idx, n: idx.length, shift: Math.round(carbonShift(g, idx[0])), kind: cKind(g, idx[0]) })).sort((x, y) => y.shift - x.shift);
}
function cKind(g, i) {
  const a = g.atoms[i];
  if (isCarbonyl(g, i)) return 'C=O';
  if (a.ar || a.nb.some(n => n.o === 2)) return 'sp2';
  if (a.nb.some(n => n.o === 3)) return 'sp';
  if (a.nb.some(n => ['O', 'N', 'Cl', 'Br', 'F'].includes(g.atoms[n.i].el))) return 'C–X';
  return 'alkyl';
}
export const C_REGIONS = [['alkyl', 'alkyl C (0–50)'], ['C–X', 'C bonded to O, N or a halogen (30–90)'], ['sp', 'alkyne or nitrile C (65–125)'], ['sp2', 'alkene or aromatic C (100–160)'], ['C=O', 'carbonyl C (160–220)']];

/* ---------- signal counts ---------- */
/** How many ¹H and ¹³C signals, by topological symmetry, with a note when diastereotopic H could split a count. */
export function signalCount(g) {
  const h = protonNMR(g), c = carbonNMR(g);
  const H = h.reduce((s, e) => s + (e.merged || 1), 0);
  return { H, C: c.length, note: diastereotopicNote(g) };
}
const sharesRing = (g, a, b) => a.ring && b.ring; // good enough for the single rings used here
function diastereotopicNote(g) {
  const A = g.atoms;
  const stereo = A.some((a, i) => a.el === 'C' && !a.ar && a.nb.length + a.h === 4 && a.h <= 1 && new Set([...a.nb.map(n => g.cls[n.i]), ...(a.h ? ['H'] : [])]).size === 4);
  // A ring CH₂ is diastereotopic when the ring has an sp³ atom whose two outside groups differ (so the faces differ).
  const out = a => a.nb.filter(n => !(A[n.i].ring && a.ring && sharesRing(g, a, A[n.i])));
  const faces = A.some(a => a.ring && !a.ar && a.nb.every(n => n.o === 1) && (a.h === 1 && out(a).length === 1 || a.h === 0 && out(a).length === 2 && g.cls[out(a)[0].i] !== g.cls[out(a)[1].i]));
  const ringCH2 = faces && A.some(a => a.ring && !a.ar && a.h === 2);
  const ch2 = A.some(a => a.el === 'C' && a.h === 2 && !a.nb.some(n => n.o > 1));
  if ((stereo && ch2) || ringCH2) return 'This model groups the two H on each CH₂ by connectivity. A stereocenter or a substituted ring can make them diastereotopic, so some pairs may have different shifts.';
  return '';
}

/* ---------- IR ---------- */
const IR_BANDS = {
  acid: [[3000, 420, 0.55, 'O–H (acid), very broad 2500–3300', 'acid OH'], [1710, 25, 0.9, 'C=O (carboxylic acid)', 'C=O acid']],
  anhydride: [[1820, 18, 0.8, 'C=O (anhydride, two bands)', 'C=O anhydride'], [1760, 18, 0.85, 'C=O (anhydride, two bands)', 'C=O anhydride']],
  acylcl: [[1800, 18, 0.9, 'C=O (acid chloride)', 'C=O acid chloride']],
  ester: [[1740, 18, 0.9, 'C=O (ester)', 'C=O ester'], [1200, 30, 0.75, 'C–O (ester)', 'C–O']],
  amide: [[1660, 22, 0.85, 'C=O (amide)', 'C=O amide']],
  aldehyde: [[1725, 18, 0.85, 'C=O (aldehyde)', 'C=O aldehyde'], [2820, 12, 0.3, 'C–H (aldehyde), first of a pair', 'aldehyde CH'], [2720, 12, 0.3, 'C–H (aldehyde), second of a pair', 'aldehyde CH']],
  ketone: [[1715, 18, 0.9, 'C=O (ketone)', 'C=O ketone']],
  nitrile: [[2250, 12, 0.5, 'C≡N (nitrile)', 'nitrile']],
  nitro: [[1530, 18, 0.85, 'N–O (nitro), asymmetric', 'nitro'], [1350, 18, 0.75, 'N–O (nitro), symmetric', 'nitro']],
  phenol: [[3350, 140, 0.6, 'O–H (phenol), broad', 'alcohol OH'], [1230, 25, 0.6, 'C–O (phenol)', 'C–O']],
  alcohol: [[3350, 140, 0.65, 'O–H (alcohol), broad', 'alcohol OH'], [1050, 28, 0.7, 'C–O (alcohol)', 'C–O']],
  amine1: [[3380, 22, 0.35, 'N–H (primary amine): two bands', 'amine NH'], [3300, 22, 0.35, 'N–H (primary amine): two bands', 'amine NH']],
  amine2: [[3310, 25, 0.25, 'N–H (secondary amine): one weak band', 'amine NH']],
  ether: [[1110, 30, 0.75, 'C–O (ether)', 'C–O']],
  alkyne: [[2120, 10, 0.2, 'C≡C (alkyne), weak', 'alkyne']],
  alkene: [[1645, 14, 0.35, 'C=C (alkene)', 'alkene'], [3080, 14, 0.25, '=C–H (alkene), above 3000', 'sp2 CH']],
  arene: [[1600, 10, 0.35, 'C=C (benzene ring)', 'ring'], [1495, 10, 0.4, 'C=C (benzene ring)', 'ring'], [3040, 14, 0.2, '=C–H (aromatic), above 3000', 'sp2 CH']],
};
/** IR bands [{ at, w, depth, label, tag, group }], the diagnostic ones marked. */
export function irBands(g) {
  const out = [], A = g.atoms;
  for (const grp of g.groups) {
    let bands = IR_BANDS[grp.id] || [];
    if (!bands.length && grp.id !== 'halide') continue;
    const conj = grp.atoms.some(i => isCarbonyl(g, i) && A[i].nb.some(n => n.o === 1 && (A[n.i].ar || subst(g, i, n.i) === 'C=C')));
    bands = bands.map(b => {
      let at = b[0];
      if (conj && /^C=O/.test(b[3])) at -= 25; // conjugation lowers a C=O stretch
      if (conj && grp.id === 'nitrile') at -= 20;
      if (grp.id === 'ether' && grp.atoms.some(i => A[i].ar)) at = 1245;
      return { at, w: b[1], depth: b[2], label: b[3], tag: b[4], group: grp.id, diag: true };
    });
    if (grp.id === 'amide') { const n = A[grp.atoms[2]]; if (n.h === 2) bands.push(...IR_BANDS.amine1.map(b => ({ at: b[0] - 30, w: 30, depth: 0.45, label: 'N–H (amide NH₂): two bands', tag: 'amide NH', group: 'amide', diag: true }))); else if (n.h === 1) bands.push({ at: 3300, w: 30, depth: 0.45, label: 'N–H (amide): one band', tag: 'amide NH', group: 'amide', diag: true }); }
    if (grp.id === 'alkyne' && grp.atoms.some(i => A[i].h)) bands.push({ at: 3300, w: 10, depth: 0.75, label: '≡C–H (terminal alkyne), sharp', tag: 'alkyne CH', group: 'alkyne', diag: true });
    if (grp.id === 'halide') { const el = A[grp.atoms[1]].el; bands = [{ at: { F: 1100, Cl: 740, Br: 610, I: 520 }[el], w: 22, depth: 0.6, label: `C–${el} stretch (fingerprint region)`, tag: 'C–X', group: 'halide', diag: true }]; }
    if (grp.id === 'alkyne' && !grp.atoms.some(i => A[i].h)) bands.forEach(b => { b.depth = 0.06; b.label = 'C≡C (internal alkyne), very weak or missing'; });
    out.push(...bands);
  }
  if (A.some(a => a.el === 'C' && !a.ar && a.h && a.nb.every(n => n.o === 1))) out.push({ at: 2960, w: 16, depth: 0.6, label: 'C–H (sp³), just below 3000', tag: 'sp3 CH', group: 'alkane', diag: false }, { at: 2875, w: 14, depth: 0.45, label: 'C–H (sp³), just below 3000', tag: 'sp3 CH', group: 'alkane', diag: false });
  if (A.some(a => a.el === 'C' && !a.ar && a.h >= 2 && a.nb.every(n => n.o === 1))) out.push({ at: 1460, w: 14, depth: 0.35, label: 'C–H bend (fingerprint region)', tag: 'bend', group: 'alkane', diag: false });
  // Dedupe near-identical bands (two ring groups, two ethers).
  const uniq = [];
  for (const b of out.sort((x, y) => y.at - x.at)) if (!uniq.some(u => Math.abs(u.at - b.at) < 6 && u.tag === b.tag)) uniq.push(b);
  return uniq;
}
/** Transmittance (%) at wavenumber x for a list of bands. */
export function irCurve(bands, x) {
  let a = 0;
  for (const b of bands) { const d = (x - b.at) / b.w; a += b.depth * (b.w > 100 ? Math.exp(-d * d) : 1 / (1 + d * d)); }
  // Fingerprint-region clutter from the structure itself, small and fixed, so every spectrum looks lived-in.
  if (x < 1400) a += 0.08 * (1 + Math.sin(x / 23) * Math.sin(x / 61));
  return Math.max(2, 100 * (1 - Math.min(0.97, a)));
}
export const IR_TAGS = {
  'C=O ketone': 'ketone C=O (≈1715)', 'C=O aldehyde': 'aldehyde C=O (≈1725)', 'C=O ester': 'ester C=O (≈1740)', 'C=O acid': 'carboxylic acid C=O (≈1710)',
  'C=O amide': 'amide C=O (≈1650)', 'C=O acid chloride': 'acid chloride C=O (≈1800)', 'C=O anhydride': 'anhydride C=O (two, ≈1820 and 1760)',
  'acid OH': 'carboxylic acid O–H (very broad, 2500–3300)', 'alcohol OH': 'alcohol or phenol O–H (broad, ≈3350)', 'amine NH': 'amine N–H (≈3300–3400, sharp)',
  'amide NH': 'amide N–H (≈3200–3350)', nitrile: 'nitrile C≡N (≈2250)', alkyne: 'alkyne C≡C (≈2100–2260, weak)', 'alkyne CH': 'terminal alkyne ≡C–H (≈3300, sharp)',
  'aldehyde CH': 'aldehyde C–H (≈2720 and 2820)', alkene: 'alkene C=C (≈1650)', ring: 'benzene ring C=C (≈1600 and 1500)', 'sp2 CH': 'sp² C–H (just above 3000)',
  'sp3 CH': 'sp³ C–H (just below 3000)', 'C–X': 'C–Cl or C–Br stretch (500–800, fingerprint)', nitro: 'nitro N–O (≈1530 and 1350)', 'C–O': 'C–O stretch (1000–1300)', bend: 'C–H bend (fingerprint)',
};

/* ---------- mass spectrometry ---------- */
// Molecular-ion clusters for chlorine and bromine: relative heights of M, M+2, M+4.
export const HALO_PATTERNS = {
  none: [100], Cl: [100, 32], Br: [100, 97], Cl2: [100, 64, 10], Br2: [51, 100, 49], ClBr: [77, 100, 24],
};
export const HALO_NAMES = { none: 'no Cl or Br', Cl: 'one Cl', Br: 'one Br', Cl2: 'two Cl', Br2: 'two Br', ClBr: 'one Cl and one Br' };
export const LOSSES = [
  [15, 'CH₃ (methyl radical)'], [17, 'OH'], [18, 'H₂O (water)'], [28, 'CO or C₂H₄'], [29, 'CHO or C₂H₅ (ethyl)'], [31, 'OCH₃ (methoxy)'],
  [43, 'C₃H₇ or CH₃CO (acetyl)'], [45, 'OCH₂CH₃ (ethoxy) or COOH'], [77, 'C₆H₅ (phenyl)'],
];
export const nominalMass = c => Object.entries(c).reduce((s, [k, v]) => s + (MASS[k] || 0) * v, 0);
export function haloKey(c) {
  const cl = c.Cl || 0, br = c.Br || 0;
  if (!cl && !br) return 'none';
  if (cl === 1 && !br) return 'Cl'; if (br === 1 && !cl) return 'Br';
  if (cl === 2 && !br) return 'Cl2'; if (br === 2 && !cl) return 'Br2'; if (cl === 1 && br === 1) return 'ClBr';
  return null;
}
/** A small seeded random formula with a sensible degree of unsaturation. */
export function randomFormula(rnd) {
  const C = 3 + Math.floor(rnd() * 8), N = rnd() < 0.3 ? 1 : 0, O = Math.floor(rnd() * 3), X = rnd() < 0.25 ? 1 : 0;
  const u = Math.floor(rnd() * Math.min(6, C));
  const H = 2 * C + 2 + N - X - 2 * u;
  const c = { C, H }; if (N) c.N = N; if (O) c.O = O; if (X) c[rnd() < 0.5 ? 'Cl' : 'Br'] = 1;
  return c;
}
export const formulaText = c => ['C', 'H', ...Object.keys(c).filter(k => k !== 'C' && k !== 'H').sort()].filter(k => c[k]).map(k => k + (c[k] > 1 ? c[k] : '')).join('');

/* ---------- checking a drawn answer ---------- */
/** A structure key that ignores stereochemistry: the standard InChI without its stereo layers. */
export function flatKey(RD, smiles) {
  const m = RD.get_mol(smiles);
  if (!m) return null;
  try { if (!m.is_valid()) return null; const s = m.get_inchi(); return s ? s.replace(/\/[btms][^/]*/g, '') : null; } finally { m.delete(); }
}
export function inchiKey(RD, smiles) {
  const m = RD.get_mol(smiles);
  if (!m) return null;
  try { return m.is_valid() ? RD.get_inchikey_for_inchi(m.get_inchi()) : null; } finally { m.delete(); }
}

/* ---------- hints for structure-ID puzzles ---------- */
/** Pieces a learner should spot in the ¹H spectrum. */
export function nmrPieces(sig) {
  const out = [], used = new Set();
  const find = f => sig.find(s => !used.has(s) && f(s));
  for (;;) { // ethyl groups: a 2H quartet with a 3H triplet
    const q = find(s => s.mult === 'q' && s.n % 2 === 0 && s.kind === 'sp3'), t = q && find(s => s.mult === 't' && s.n === q.n / 2 * 3);
    if (!q || !t) break; used.add(q); used.add(t); out.push(`an ethyl group (${q.shift.toFixed(1)} q ${q.n}H with ${t.shift.toFixed(1)} t ${t.n}H)${q.shift > 3.3 ? ' on an O' : q.shift > 2.2 ? ' next to C=O, N or a ring' : ''}`);
  }
  const sept = find(s => s.mult === 'sept'), d6 = sept && find(s => s.mult === 'd' && s.n === 6);
  if (sept && d6) { used.add(sept); used.add(d6); out.push(`an isopropyl group (${sept.shift.toFixed(1)} septet 1H with ${d6.shift.toFixed(1)} d 6H)`); }
  const tb = find(s => s.mult === 's' && s.n === 9 && s.shift < 1.6);
  if (tb) { used.add(tb); out.push('a tert-butyl group (9H singlet near 1 ppm)'); }
  for (const s of sig) if (!used.has(s) && s.mult === 's' && s.n === 3 && s.kind === 'sp3') { used.add(s); out.push(s.shift > 3.4 ? `an OCH₃ (3H singlet at ${s.shift.toFixed(1)})` : s.shift > 2.0 ? `a CH₃ on C=O or a ring (3H singlet at ${s.shift.toFixed(1)})` : `a CH₃ with no H neighbors (3H singlet at ${s.shift.toFixed(1)})`); }
  const ar = sig.filter(s => s.kind === 'ArH'), arH = ar.reduce((n, s) => n + s.n, 0);
  if (arH === 5) out.push('a monosubstituted benzene ring (5 ring H)');
  else if (arH === 4 && ar.length === 2 && ar.every(s => s.n === 2 && s.mult === 'd')) out.push('a para-disubstituted benzene ring (two 2H doublets)');
  else if (arH) out.push(`a benzene ring with ${arH} ring H`);
  if (sig.some(s => s.kind === 'CHO')) out.push('an aldehyde H (9–10 ppm)');
  if (sig.some(s => s.kind === 'COOH')) out.push('a carboxylic acid O–H (above 10 ppm)');
  if (sig.some(s => s.kind === 'OH')) out.push('an alcohol O–H (broad singlet)');
  if (sig.some(s => s.kind === 'vinyl')) out.push('alkene H (5–7 ppm)');
  return out;
}
