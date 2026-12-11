// Build a molecule (#/build): pick a parent chain or ring, then add groups at numbered positions. The structure and
// its name update as you go. It's a curated set (data/build.json, every name read by OPSIN), not a name generator:
// only combinations in the set are offered, so what you see is always a checked name.
import { parseSmiles, formulaOf, formulaText, findGroups, structAlt, GROUP_INFO } from './groups.js';

const $ = (s, el = document) => el.querySelector(s);
let st = { parent: 'butane', groups: [] };
const keyOf = g => g.map(([l, x]) => l + ':' + x).sort().join(' ');
// Molecules on this parent that still contain every chosen group.
const candidates = (D, s) => D.mols.filter(m => m.parent === s.parent && s.groups.every(g => m.groups.filter(h => h[0] === g[0] && h[1] === g[1]).length >= s.groups.filter(h => h[0] === g[0] && h[1] === g[1]).length));
const exact = (D, s) => D.mols.find(m => m.parent === s.parent && keyOf(m.groups) === keyOf(s.groups));
function nextChoices(D, s) {
  const out = new Map();
  for (const m of candidates(D, s)) {
    const left = [...m.groups];
    for (const g of s.groups) { const i = left.findIndex(h => h[0] === g[0] && h[1] === g[1]); if (i >= 0) left.splice(i, 1); }
    for (const g of left) out.set(g[0] + ':' + g[1], g);
  }
  return [...out.values()].sort((a, b) => a[0] - b[0] || a[1].localeCompare(b[1]));
}

export function render(D, c) {
  return `<h1>Build a molecule</h1>
    <p>Pick a parent chain or ring, then add groups at numbered positions. The structure and its IUPAC name update as you build. Only combinations in this curated set of ${D.mols.length} molecules are offered, and every name was read by OPSIN to check it matches its structure.</p>
    <div class="card settings buildf">
      <label>Parent <select id="bparent">${D.parents.map(p => `<option${p === st.parent ? ' selected' : ''}>${p}</option>`).join('')}</select></label>
      <div id="bgroups"></div>
    </div>
    <div id="bout" aria-live="polite"></div>
    <p class="note">Positions are numbered the way the name numbers them. Double-bond and ring isomers that need cis, trans, E or Z are shown without it. Structure pictures come from PubChem.</p>`;
}
export function after(D, c) {
  const paint = () => {
    const ch = nextChoices(D, st), m = exact(D, st);
    $('#bgroups').innerHTML = `${st.groups.length ? `<p>Groups: ${st.groups.map(([l, g], i) => `<span class="chip">${l}: ${c.esc(D.groups[g])} <button class="link" data-rm="${i}" aria-label="Remove ${c.esc(D.groups[g])} at position ${l}">✕</button></span>`).join(' ')}</p>` : ''}
      ${ch.length ? `<label>Add a group <select id="badd"><option value="">Choose…</option>${ch.map(([l, g]) => `<option value="${l}:${g}">position ${l}: ${c.esc(D.groups[g])}</option>`).join('')}</select></label>` : '<p class="muted ins-small">No more groups in this set for this structure.</p>'}
      ${st.groups.length ? '<button id="bclear">Start over</button>' : ''}`;
    if (m) {
      let mol = null; try { mol = parseSmiles(m.smiles); } catch {}
      const groups = mol ? findGroups(mol) : [];
      $('#bout').innerHTML = `<div class="card buildout"><figure><img class="molimg" src="https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/smiles/PNG?smiles=${encodeURIComponent(m.smiles)}&image_size=300x300" alt="${c.esc(structAlt(m.smiles, m.name))}" width="200" height="200"></figure>
        <div><h2>${c.esc(m.name)}</h2><dl class="props"><dt>Formula</dt><dd>${mol ? c.esc(formulaText(formulaOf(mol))) : ''}</dd><dt>SMILES</dt><dd>${c.esc(m.smiles)}</dd><dt>Topic</dt><dd><a href="#/ch/${m.ch}">Topic ${m.ch}</a></dd></dl>
        ${groups.length ? `<p>Functional groups: ${groups.map(g => `<a href="#/ch/${GROUP_INFO[g][0]}">${c.esc(g.toLowerCase())}</a>`).join(', ')}</p>` : ''}
        <div class="row"><a class="btn" href="#/mol/${encodeURIComponent(m.name)}">Turn it in 3D</a><a class="btn" href="#/name">Naming drill</a></div></div></div>`;
    } else $('#bout').innerHTML = `<p class="muted">Keep going: ${candidates(D, st).length} molecules in the set start this way.</p>`;
    const add = $('#badd'); if (add) add.onchange = e => { const [l, g] = e.target.value.split(':'); if (!g) return; st.groups.push([Number(l), g]); paint(); $('#badd')?.focus(); };
    c.app.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { st.groups.splice(Number(b.dataset.rm), 1); paint(); $('#badd')?.focus(); });
    const cl = $('#bclear'); if (cl) cl.onclick = () => { st.groups = []; paint(); $('#badd')?.focus(); };
  };
  $('#bparent').onchange = e => { st = { parent: e.target.value, groups: [] }; paint(); };
  paint();
}
export { candidates, exact, nextChoices };
