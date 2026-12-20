// Online fallback, only after a separate request from the learner.
// 1. PubChem name lookup (common, trade and many systematic names).
// 2. If PubChem doesn't know the name, OPSIN parses it as an IUPAC name into SMILES,
//    and PubChem is asked for that exact structure.
// Only the typed name (or the SMILES OPSIN returns) is sent; nothing about the learner.
import { esc } from './md.js';

const PC = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug';
const OPSIN = 'https://www.ebi.ac.uk/opsin/ws/';
const NCI = 'https://cactus.nci.nih.gov/chemical/structure/';
const CACHE ='hydride-seek-mol';

// Molecules looked up are kept on this device (the 60 most recent), so they open offline later.
const cache = (() => { try { return JSON.parse(localStorage.getItem(CACHE)) || {}; } catch { return {}; } })();
const keep = () => {
  const keys = Object.keys(cache);
  if (keys.length > 60) keys.sort((a, b) => (cache[a].at || 0) - (cache[b].at || 0)).slice(0, keys.length - 60).forEach(k => delete cache[k]);
  try { localStorage.setItem(CACHE, JSON.stringify(cache)); } catch {}
};

async function json(url, opt) {
  const r = await fetch(url, opt);
  if (!r.ok) { const e = new Error('http ' + r.status); e.status = r.status; throw e; }
  return r.json();
}

async function cidByName(name) {
  try {
    const d = await json(`${PC}/compound/name/${encodeURIComponent(name)}/cids/JSON`);
    return d.IdentifierList?.CID?.[0] || null;
  } catch (e) { if (e.status === 404 || e.status === 400) return null; throw e; }
}

async function cidBySmiles(smiles) {
  try {
    const d = await json(`${PC}/compound/smiles/cids/JSON`, {
      method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'smiles=' + encodeURIComponent(smiles)
    });
    const cid = d.IdentifierList?.CID?.[0];
    return cid && cid > 0 ? cid : null;
  } catch (e) { if (e.status === 404 || e.status === 400) return null; throw e; }
}

async function opsin(name) {
  try {
    const d = await json(OPSIN + encodeURIComponent(name) + '.json');
    return d.status === 'SUCCESS' || d.status === 'WARNING' ? d.smiles : null;
  } catch { return null; }
}

async function sdf(cid) {
  for (const type of ['3d', '2d']) {
    const r = await fetch(`${PC}/compound/cid/${cid}/SDF?record_type=${type}`);
    if (r.ok) return { sdf: await r.text(), dim: type };
  }
  throw new Error('no structure file');
}

function cacheKey(name) {
  return name.startsWith('smiles:') ? 'structure:'+name.slice(7) : 'name:'+name.toLowerCase();
}
export function savedLookup(name) {
  const k=cacheKey(name);
  if (Object.hasOwn(cache,k)) return cache[k];
  // Retain old entries only when the molecule identifier matches exactly.
  const old=cache[name.toLowerCase()];
  return old?.name===name ? old : null;
}
export async function lookup(name) {
  name = name.trim();
  const key = cacheKey(name);
  if (savedLookup(name)) return savedLookup(name);
  let how = 'PubChem name match', smiles = null, cid = null;
  // "smiles:..." comes from the structure sketcher.
  const drawn = name.startsWith('smiles:');
  if (drawn) { smiles = name.slice(7); how = 'your drawing, matched in PubChem'; cid = await cidBySmiles(smiles); }
  else cid = await cidByName(name);
  if (!cid) {
    if (!drawn) {
      smiles = await opsin(name);
      if (!smiles) return null;
      how = 'read as an IUPAC name by OPSIN, then matched in PubChem';
      cid = await cidBySmiles(smiles);
    }
    if (!cid) {
      // A structure PubChem has never seen: build its 3D model with the NCI/CADD resolver.
      const enc = encodeURIComponent(smiles);
      const r = await fetch(`${NCI}${enc}/file?format=sdf&get3d=true`);
      const text = r.ok ? await r.text() : '';
      const res = { name, smiles, title: drawn ? 'Your drawing' : name, how: drawn ? 'your drawing; PubChem has no record of it, so the NCI/CADD resolver built the 3D model' : 'read as an IUPAC name by OPSIN; 3D model built by the NCI/CADD resolver (PubChem has no record of it)',
        img: `${NCI}${enc}/image`, ...(/M {2}END/.test(text) ? { sdf: text, dim: '3d' } : {}) };
      res.at = Date.now(); cache[key] = res; keep();
      return res;
    }
  }
  const [p, s] = await Promise.all([
    json(`${PC}/compound/cid/${cid}/property/Title,IUPACName,MolecularFormula,MolecularWeight,SMILES/JSON`).then(d => d.PropertyTable.Properties[0]),
    sdf(cid)
  ]);
  const res = { name, cid, how, img: `${PC}/compound/cid/${cid}/PNG?image_size=300x300`, title: p.Title, iupac: p.IUPACName, formula: p.MolecularFormula, mw: p.MolecularWeight, smiles: p.SMILES || smiles, ...s };
  res.at = Date.now(); cache[key] = res; keep();
  return res;
}

// The standard InChIKey of whatever structure a name describes: null if OPSIN can't read the name.
// Throws when OPSIN can't be reached.
export async function opsinKey(name) {
  const r = await fetch(OPSIN + encodeURIComponent(name.trim()) + '.json');
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  return d.status === 'SUCCESS' || d.status === 'WARNING' ? d.stdinchikey : null;
}

// Formula with subscripts: C4H10O → C₄H₁₀O
export const formula = f => esc(f || '').replace(/\d+/g, d => [...d].map(c => '₀₁₂₃₄₅₆₇₈₉'[c]).join(''));

let libP;
export const load3D = () => libP ??= new Promise((ok, no) => {
  if (window.$3Dmol) return ok(window.$3Dmol);
  const s = document.createElement('script');
  s.src = 'vendor/3Dmol-min.js';
  s.onload = () => ok(window.$3Dmol); s.onerror = () => { libP = null; no(new Error('viewer failed to load')); };
  document.head.append(s);
});

export const STYLES = {
  stick: { stick: { radius: 0.16 } },
  ball: { stick: { radius: 0.14 }, sphere: { scale: 0.28 } },
  fill: { sphere: { scale: 1 } }
};

// Standard InChIKey for a SMILES string: PubChem first, then the NCI/CADD resolver for structures PubChem lacks.
// Returns null when neither can read it; throws when neither can be reached.
export async function smilesKey(smiles) {
  let reached = false;
  try {
    const r = await fetch(`${PC}/compound/smiles/property/InChIKey/JSON?smiles=${encodeURIComponent(smiles)}`);
    reached = true;
    if (r.ok) { const k = (await r.json()).PropertyTable?.Properties?.[0]?.InChIKey; if (k) return k; }
  } catch {}
  try {
    const r = await fetch(`${NCI}${encodeURIComponent(smiles)}/stdinchikey`);
    reached = true;
    if (r.ok) { const m = (await r.text()).match(/[A-Z]{14}-[A-Z]{10}-[A-Z]/); if (m) return m[0]; }
  } catch {}
  if (!reached) throw new Error('offline');
  return null;
}
