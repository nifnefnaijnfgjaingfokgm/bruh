// A small SMILES reader for the organic subset: the formula, a spoken formula for text alternatives, and the
// functional groups in a structure ("What can I do with this?" on the Molecules page). No chemistry library is
// needed. Aromatic rings written in Kekulé form (C1=CC=CC=C1, as PubChem gives them) are recognized as aromatic.
// tests/data.test.js checks the groups and formulas against hand-written answers.

const VAL = { B: [3], C: [4], N: [3, 5], O: [2], P: [3, 5], S: [2, 4, 6], F: [1], Cl: [1], Br: [1], I: [1] };
const ORGANIC = /^(Cl|Br|[BCNOPSFI]|[bcnops])/;

/** Parses SMILES into { atoms: [{ el, ar, ch, h, iso, chiral, nb: [[j, order]] }] }. order 1.5 = aromatic. Throws on bad input. */
export function parseSmiles(smi) {
  const atoms = [], stack = [], rings = {};
  let prev = null, bond = null, i = 0;
  const addBond = (a, b, o) => { atoms[a].nb.push([b, o]); atoms[b].nb.push([a, o]); };
  const order = (b, a, c) => b === '=' ? 2 : b === '#' ? 3 : b === '$' ? 4 : b === ':' ? 1.5 : b === '-' || b === '/' || b === '\\' ? 1 : (atoms[a].ar && atoms[c].ar ? 1.5 : 1);
  const place = at => { atoms.push(at); const k = atoms.length - 1; if (prev != null) addBond(prev, k, order(bond, prev, k)); prev = k; bond = null; };
  while (i < smi.length) {
    const c = smi[i];
    if (c === '(') { if (prev == null) throw new Error('branch before an atom'); stack.push(prev); i++; continue; }
    if (c === ')') { if (!stack.length) throw new Error('unmatched )'); prev = stack.pop(); i++; continue; }
    if ('-=#$:/\\'.includes(c)) { bond = c; i++; continue; }
    if (c === '.') { prev = null; bond = null; i++; continue; }
    if (/[0-9%]/.test(c)) {
      let n; if (c === '%') { n = smi.slice(i + 1, i + 3); i += 3; } else { n = c; i++; }
      if (prev == null) throw new Error('ring bond before an atom');
      if (rings[n]) { const [a, b] = rings[n]; addBond(a, prev, order(bond || b, a, prev)); delete rings[n]; bond = null; }
      else { rings[n] = [prev, bond]; bond = null; }
      continue;
    }
    if (c === '[') {
      const j = smi.indexOf(']', i); if (j < 0) throw new Error('unclosed [');
      const m = smi.slice(i + 1, j).match(/^(\d*)(Cl|Br|[A-Z][a-z]?|[bcnops]|se|as)(@*)(?:H(\d*))?([+-]*)(\d*)(?::\d+)?$/);
      if (!m) throw new Error('bad atom [' + smi.slice(i + 1, j) + ']');
      const ar = /^[a-z]/.test(m[2]), el = ar ? m[2][0].toUpperCase() + m[2].slice(1) : m[2];
      const sign = m[5] ? (m[5][0] === '+' ? 1 : -1) : 0, ch = sign * (m[6] ? Number(m[6]) : m[5].length || 0);
      place({ el, ar, ch, h: m[4] === undefined ? 0 : m[4] === '' ? 1 : Number(m[4]), iso: m[1], chiral: !!m[3], bracket: true, nb: [] });
      i = j + 1; continue;
    }
    const m = smi.slice(i).match(ORGANIC);
    if (!m) throw new Error(`unexpected “${c}”`);
    const ar = /^[a-z]/.test(m[1]);
    place({ el: ar ? m[1].toUpperCase() : m[1], ar, ch: 0, h: null, bracket: false, nb: [] });
    i += m[1].length;
  }
  if (Object.keys(rings).length) throw new Error('unclosed ring');
  if (stack.length) throw new Error('unclosed branch');
  // Implicit hydrogens for atoms written without brackets.
  for (const a of atoms) {
    if (a.h != null) continue;
    const used = a.nb.reduce((s, [, o]) => s + (o === 1.5 ? 1 : o), 0) + (a.ar ? 1 : 0);
    const v = a.ar ? (VAL[a.el] || [used])[0] : (VAL[a.el] || [0]).find(x => x >= used) ?? used;
    a.h = Math.max(0, v - used);
  }
  perceiveAromatic(atoms);
  return { atoms };
}

// Five- and six-membered rings written with alternating double bonds are aromatic, as long as every ring atom
// is sp2 (or, in a five-membered ring, one atom is O, S or NH with a lone pair to give).
function perceiveAromatic(atoms) {
  const rings = [], seen = new Set();
  const walk = (start, path) => {
    const last = path[path.length - 1];
    for (const [n] of atoms[last].nb) {
      if (n === start && path.length >= 5) { const key = [...path].sort((a, b) => a - b).join(','); if (!seen.has(key)) { seen.add(key); rings.push([...path]); } }
      else if (!path.includes(n) && n > start && path.length < 6) walk(start, [...path, n]);
    }
  };
  for (let s = 0; s < atoms.length; s++) walk(s, [s]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of rings) {
      if (r.every(k => atoms[k].ar)) continue;
      const inRing = new Set(r), dbl = k => atoms[k].nb.some(([n, o]) => inRing.has(n) && (o === 2 || o === 1.5)) || atoms[k].ar;
      const ok6 = r.length === 6 && r.every(k => ['C', 'N'].includes(atoms[k].el) && dbl(k));
      const donors = r.filter(k => !dbl(k));
      const ok5 = r.length === 5 && donors.length === 1 && (['O', 'S'].includes(atoms[donors[0]].el) || (atoms[donors[0]].el === 'N' && atoms[donors[0]].h >= 0)) && r.every(k => ['C', 'N', 'O', 'S'].includes(atoms[k].el));
      if (ok6 || ok5) {
        for (const k of r) atoms[k].ar = true;
        for (const k of r) for (const pair of atoms[k].nb) if (inRing.has(pair[0])) pair[1] = 1.5;
        changed = true;
      }
    }
  }
}

/** Hill-order formula: { C: 6, H: 6 }, plus charge. */
export function formulaOf(mol) {
  const f = {}; let charge = 0;
  for (const a of mol.atoms) { f[a.el] = (f[a.el] || 0) + 1; if (a.h) f.H = (f.H || 0) + a.h; charge += a.ch; }
  const keys = Object.keys(f).sort((a, b) => f.C ? (a === 'C' ? -1 : b === 'C' ? 1 : a === 'H' ? -1 : b === 'H' ? 1 : a.localeCompare(b)) : a.localeCompare(b));
  return { counts: Object.fromEntries(keys.map(k => [k, f[k]])), charge };
}
export const formulaText = ({ counts, charge }) => Object.entries(counts).map(([k, n]) => k + (n > 1 ? n : '')).join('') + (charge ? (Math.abs(charge) > 1 ? Math.abs(charge) : '') + (charge > 0 ? '+' : '−') : '');
const NAMES = { C: 'carbon', H: 'hydrogen', N: 'nitrogen', O: 'oxygen', S: 'sulfur', P: 'phosphorus', F: 'fluorine', Cl: 'chlorine', Br: 'bromine', I: 'iodine', B: 'boron', Na: 'sodium', K: 'potassium', Li: 'lithium', Mg: 'magnesium' };
/** "6 carbons, 12 hydrogens and 1 oxygen", for screen readers (which read "Br" badly). */
export function spokenFormula({ counts, charge }) {
  const parts = Object.entries(counts).map(([k, n]) => `${n} ${NAMES[k] || k}${n > 1 && NAMES[k] ? 's' : ''}`);
  const s = parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0] || '';
  return s + (charge ? `, charge ${charge > 0 ? '+' : '−'}${Math.abs(charge)}` : '');
}
/** Text alternative for a drawn structure: name (if given), spoken formula and SMILES. */
export function structAlt(smiles, name = '') {
  let f = ''; try { f = spokenFormula(formulaOf(parseSmiles(smiles))); } catch {}
  return `${name ? 'Structure of ' + name : 'Structure'}${f ? ': ' + f : ''}. SMILES ${smiles}`;
}

// ---- functional groups ----
// Each: [name, topic, related links]. The links are pages on this site.
export const GROUP_INFO = {
  'Alkene': [8, [['#/mech/hbr', 'HBr addition'], ['#/mech/hydroboration', 'Hydroboration']]],
  'Alkyne': [9, [['#/mech/tautomer', 'Tautomerization']]],
  'Aromatic ring': [17, [['#/aromatic', 'Aromatic or not?'], ['#/mech/eas', 'Bromination of benzene']]],
  'Alkyl halide': [7, [['#/mech/sn2', 'SN2'], ['#/mech/e2', 'E2']]],
  'Aryl or vinyl halide': [18, [['#/mech/snar', 'SNAr']]],
  'Alcohol': [12, [['#/mech/e1', 'E1 of an alcohol']]],
  'Phenol': [12, [['#/rank/Acidity', 'Rank: acidity']]],
  'Ether': [13, []],
  'Epoxide': [13, [['#/mech/epoxide', 'Epoxide opening']]],
  'Thiol': [13, []],
  'Sulfide': [13, []],
  'Aldehyde': [19, [['#/mech/nabh4', 'NaBH₄ reduction'], ['#/mech/acetal', 'Acetal formation']]],
  'Ketone': [19, [['#/mech/imine', 'Imine formation'], ['#/mech/aldol', 'Aldol']]],
  'Carboxylic acid': [20, [['#/mech/fischer', 'Fischer esterification']]],
  'Carboxylate': [20, []],
  'Ester': [20, [['#/mech/saponification', 'Saponification'], ['#/mech/claisen', 'Claisen']]],
  'Amide': [20, [['#/mech/amidebase', 'Amide hydrolysis']]],
  'Acid halide': [20, [['#/mech/acylsub', 'Acyl substitution']]],
  'Anhydride': [20, [['#/mech/acylsub', 'Acyl substitution']]],
  'Nitrile': [20, [['#/mech/nitrile', 'Nitrile hydrolysis'], ['#/mech/grignitrile', 'Grignard plus nitrile']]],
  'Imine': [19, [['#/mech/imine', 'Imine formation']]],
  'Primary amine': [22, [['#/mech/redamin', 'Reductive amination'], ['#/rank/Amine%20basicity', 'Rank: amine basicity']]],
  'Secondary amine': [22, [['#/mech/enamine', 'Enamine formation']]],
  'Tertiary amine': [22, [['#/mech/hofelim', 'Hofmann elimination']]],
  'Aromatic amine': [22, [['#/rank/Amine%20basicity', 'Rank: amine basicity']]],
  'Nitro group': [18, [['#/mech/nitration', 'Nitration']]],
  'Acetal': [19, [['#/mech/acetal', 'Acetal formation'], ['#/mech/glycoside', 'Glycoside formation']]],
  'Hemiacetal': [24, [['#/mech/mutarot', 'Mutarotation'], ['#/sugars', 'Sugars drill']]],
};

/** The functional groups in a structure, as a sorted list of names from GROUP_INFO. */
export function findGroups(mol) {
  const A = mol.atoms, out = new Set();
  const nbs = k => A[k].nb.map(([j, o]) => ({ j, o, a: A[j] }));
  const isCarbonyl = k => A[k].el === 'C' && nbs(k).some(n => n.a.el === 'O' && n.o === 2);
  const hal = el => ['F', 'Cl', 'Br', 'I'].includes(el);
  A.forEach((a, k) => {
    const N = nbs(k);
    if (a.el === 'C' && !a.ar) {
      for (const n of N) if (n.a.el === 'C' && !n.a.ar && n.j > k) { if (n.o === 2) out.add('Alkene'); if (n.o === 3) out.add('Alkyne'); }
      if (N.some(n => n.a.el === 'N' && n.o === 3)) out.add('Nitrile');
      if (N.some(n => n.a.el === 'N' && n.o === 2 && !n.a.ar)) out.add('Imine');
      if (isCarbonyl(k)) {
        const single = N.filter(n => n.o === 1);
        const oS = single.filter(n => n.a.el === 'O'), nS = single.filter(n => n.a.el === 'N'), xS = single.filter(n => hal(n.a.el));
        if (xS.length) out.add('Acid halide');
        else if (nS.length) out.add('Amide');
        else if (oS.length) {
          const o = oS[0];
          if (o.a.ch === -1) out.add('Carboxylate');
          else if (o.a.h) out.add('Carboxylic acid');
          else if (nbs(o.j).some(m => m.j !== k && isCarbonyl(m.j))) out.add('Anhydride');
          else out.add('Ester');
        } else {
          const carbons = single.filter(n => n.a.el === 'C').length;
          out.add(carbons >= 2 ? 'Ketone' : 'Aldehyde');
        }
      }
      // sp3 carbon with two single-bonded oxygens: acetal or hemiacetal.
      const oSingles = N.filter(n => n.a.el === 'O' && n.o === 1);
      const withH = oSingles.filter(n => n.a.h).length; // two OH groups is a hydrate, not an acetal
      if (!isCarbonyl(k) && N.every(n => n.o === 1) && oSingles.length === 2 && withH < 2) out.add(withH ? 'Hemiacetal' : 'Acetal');
    }
    if (hal(a.el) && N.length === 1 && N[0].a.el === 'C') {
      const c = N[0];
      if (isCarbonyl(c.j)) {} // acid halide, counted above
      else if (c.a.ar || nbs(c.j).some(m => m.o === 2 && m.a.el === 'C')) out.add('Aryl or vinyl halide');
      else out.add('Alkyl halide');
    }
    if (a.el === 'O' && !a.ar && a.ch === 0) {
      const cs = N.filter(n => n.a.el === 'C' && n.o === 1);
      const acetalC = n => { const nn = nbs(n.j), os = nn.filter(m => m.a.el === 'O' && m.o === 1); return n.a.el === 'C' && os.length === 2 && os.filter(m => m.a.h).length < 2 && nn.every(m => m.o === 1); };
      if (N.length === 1 && cs.length === 1 && a.h === 1) {
        const c = cs[0];
        if (isCarbonyl(c.j) || acetalC(c)) {} // acid or hemiacetal
        else if (c.a.ar) out.add('Phenol');
        else if (!nbs(c.j).some(m => m.o === 2)) out.add('Alcohol');
      }
      if (cs.length === 2 && !cs.some(n => isCarbonyl(n.j))) {
        const [p, q] = cs, ring3 = nbs(p.j).some(m => m.j === q.j);
        if (ring3) out.add('Epoxide'); else if (!cs.some(acetalC)) out.add('Ether');
      }
    }
    if (a.el === 'S' && !a.ar && N.every(n => n.o === 1)) { if (a.h && N.length === 1) out.add('Thiol'); else if (N.length === 2 && N.every(n => n.a.el === 'C')) out.add('Sulfide'); }
    if (a.el === 'N' && !a.ar) {
      const os = N.filter(n => n.a.el === 'O');
      if (os.length === 2) { out.add('Nitro group'); return; }
      if (N.some(n => n.o > 1) || N.some(n => isCarbonyl(n.j)) || a.ch > 0 && !a.h) return;
      const cs = N.filter(n => n.a.el === 'C');
      if (!cs.length || cs.length !== N.length) return;
      if (cs.some(n => n.a.ar)) out.add('Aromatic amine');
      else out.add(['Primary amine', 'Secondary amine', 'Tertiary amine'][Math.min(3, cs.length) - 1]);
    }
  });
  if (A.some(a => a.ar)) out.add('Aromatic ring');
  return [...out].sort((a, b) => Object.keys(GROUP_INFO).indexOf(a) - Object.keys(GROUP_INFO).indexOf(b));
}
/** Stereocenters written into the SMILES with @ or @@. */
export const statedStereocenters = mol => mol.atoms.filter(a => a.chiral).length;
