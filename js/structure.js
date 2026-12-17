// Supported Lewis structures in this editor. These valences describe the
// introductory closed-shell drawing model, not every compound in chemistry.
export const capabilities = {
  valences: {
    C: { 0: [4], 1: [3], '-1': [3] }, N: { 0: [3], 1: [4], '-1': [2] },
    O: { 0: [2], 1: [3], '-1': [1] }, F: { 0: [1], '-1': [0] },
    Cl: { 0: [1], '-1': [0] }, Br: { 0: [1], '-1': [0] }, I: { 0: [1], '-1': [0] },
    S: { 0: [2,4,6], '-1': [1], 1: [3] }
  },
  bondOrders: [1,2,3], rings: true, maxAtoms: 100, maxClosures: 99,
  stereobonds: false, separateGeometry: ['E','Z'], fragmentsPerAnswer: 1
};
export const elements = Object.keys(capabilities.valences);
export const chargeLabel = charge => charge === 1 ? '⁺' : charge === -1 ? '⁻' : '';
const valences = a => capabilities.valences[a.el]?.[a.charge || 0];
export function validDraft(g) {
  if (!Array.isArray(g?.atoms) || !Array.isArray(g.bonds) || g.atoms.length > capabilities.maxAtoms) return false;
  const pairs = new Set();
  return g.atoms.every(a => a && elements.includes(a.el) && Number.isFinite(a.x) && Number.isFinite(a.y) &&
    [0,-1,1].includes(a.charge ?? 0) && valences(a)) &&
    g.bonds.every(b => {
      if (!b || ![b.a,b.b].every(i => Number.isInteger(i) && g.atoms[i]) ||
          b.a === b.b || !capabilities.bondOrders.includes(b.order)) return false;
      const key = [b.a,b.b].sort().join(',');
      if (pairs.has(key)) return false;
      pairs.add(key); return true;
    });
}

function hydrogens(g, i) {
  const used = g.bonds.reduce((s,b) => s + (b.a === i || b.b === i ? b.order : 0), 0);
  const val = valences(g.atoms[i])?.find(v => v >= used);
  return val == null ? -1 : val - used;
}
function atomText(g, i) {
  const { el, charge } = g.atoms[i];
  if (!charge) return el;
  const h = hydrogens(g, i);
  return '[' + el + (h > 0 ? 'H' + (h > 1 ? h : '') : '') + (charge > 0 ? '+' : '-') + ']';
}

export function inspectGraph(g) {
  if (!validDraft(g)) return { status: 'unsupported', message: 'This drawing contains an unsupported element, charge or bond. Undo the last change.' };
  if (!g.atoms.length) return { status: 'empty', message: 'Draw a structure first.' };
  const counts = {}, net = g.atoms.reduce((sum,a) => sum + (a.charge || 0), 0);
  for (let i = 0; i < g.atoms.length; i++) {
    const a = g.atoms[i], h = hydrogens(g,i);
    if (h < 0) return { status: 'invalid', message: `Atom ${i+1} (${a.el}${chargeLabel(a.charge)}) has too many bonds. Check the bond order or formal charge.${a.el === 'N' ? ' For a nitro group use N⁺, one N=O and one N–O⁻.' : ''}` };
    counts[a.el] = (counts[a.el] || 0) + 1;
    counts.H = (counts.H || 0) + h;
  }
  if (g.bonds.length - g.atoms.length + 1 > capabilities.maxClosures)
    return { status: 'unsupported', message: 'Too many ring closures for this editor.' };
  const smiles = writeSmiles(g);
  if (smiles.includes('.')) return { status: 'disconnected', message: 'Connect the fragments or erase the extra atoms. Submit one structure at a time.' };
  const order = ['C','H',...Object.keys(counts).filter(k => k !== 'C' && k !== 'H').sort()];
  const formula = order.filter(k => counts[k]).map(k => k + (counts[k] > 1 ? counts[k] : '')).join('');
  return { status: 'valid', smiles, formula, net, counts };
}

// Traverse the graph once to identify closures and once to serialize branches.
export function writeSmiles(g) {
  const { atoms, bonds } = g;
  if (!atoms.length) return '';
  const adj = atoms.map(() => []);
  bonds.forEach((b, i) => { adj[b.a].push([b.b, i]); adj[b.b].push([b.a, i]); });
  const seen = new Set(), tree = new Set(), ring = new Set();
  const walk = (u, parent) => {
    seen.add(u);
    for (const [v, bi] of adj[u]) {
      if (bi === parent) continue;
      if (seen.has(v)) { if (!tree.has(bi)) ring.add(bi); continue; }
      tree.add(bi); walk(v, bi);
    }
  };
  const sym = o => o === 2 ? '=' : o === 3 ? '#' : '';
  const open = new Map(), free = [];
  let next = 1;
  const num = n => n < 10 ? String(n) : '%' + n;
  const write = (u, parent) => {
    let s = atomText(g, u);
    for (const [, bi] of adj[u]) if (ring.has(bi)) {
      if (open.has(bi)) { s += sym(bonds[bi].order) + num(open.get(bi)); free.push(open.get(bi)); open.delete(bi); }
      else { const n = free.length ? free.pop() : next++; open.set(bi, n); s += num(n); }
    }
    const kids = adj[u].filter(([, bi]) => tree.has(bi) && bi !== parent);
    kids.forEach(([v, bi], k) => { const sub = sym(bonds[bi].order) + write(v, bi); s += k < kids.length - 1 ? '(' + sub + ')' : sub; });
    return s;
  };
  const parts = [];
  atoms.forEach((_, i) => { if (!seen.has(i)) { walk(i, -1); parts.push(write(i, -1)); } });
  return parts.join('.');
}

// RDKit supplies the Kekulé bond orders and 2D coordinates. Never silently
// discard stereochemical annotations, isotopes or unpaired electrons on import.
export function parseStructure(rd, text, { connectivityOnly = false } = {}) {
  const unsupported = { status: 'unsupported', message: 'Use one ordinary structure with the palette elements and supported charges. Specify E/Z separately when requested.' };
  if (typeof text !== 'string' || !text || text.length > 600 || /[\s.*:|]/.test(text) ||
    (!connectivityOnly && /[@/\\]/.test(text))) return unsupported;
  const invalid = { status: 'invalid', message: 'Could not read that SMILES. Check the parentheses, ring numbers and valences. Your drawing is unchanged.' };
  let m;
  try {
    m = rd.get_mol(text);
    if (!m?.is_valid()) return invalid;
    const json = JSON.parse(m.get_json()), raw = json.molecules[0];
    if (raw.atoms.length > capabilities.maxAtoms) return unsupported;
    const rows = m.get_molblock().split('\n').slice(4,4 + raw.atoms.length);
    const atoms = raw.atoms.map((a,i) => {
      const [x,y,,el] = rows[i].trim().split(/\s+/);
      return { x: +x * 28, y: -y * 28, el, charge: a.chg || 0 };
    });
    const bonds = (raw.bonds || []).map(b => ({ a: b.atoms[0], b: b.atoms[1], order: b.bo ?? json.defaults?.bond?.bo ?? 1 }));
    const graph = { atoms, bonds };
    if (!validDraft(graph) || raw.atoms.some((a,i) => a.nRad || a.isotope || hydrogens(graph,i) !== (a.impHs || 0))) return unsupported;
    const info = inspectGraph(graph);
    if (info.status !== 'valid') return info;
    for (const [k,mid] of [['x',200],['y',140]]) {
      const values = atoms.map(a => a[k]);
      const offset = mid - (Math.min(...values) + Math.max(...values)) / 2;
      atoms.forEach(a => a[k] += offset);
    }
    return { ...info, graph };
  } catch { return invalid; } finally { m?.delete(); }
}
