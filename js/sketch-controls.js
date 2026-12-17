import { elements, chargeLabel, parseStructure } from './structure.js';
import { loadRDKit } from './spec.js';

const options = values => values.map(([value,label]) => `<option value="${value}">${label}</option>`).join('');
const bondTypes = [[1,'Single'],[2,'Double'],[3,'Triple']];
const button = (action,label,extra = '') => `<button type="button" data-a="${action}" ${extra}>${label}</button>`;
export const controls = `
  <div class="sk-tools" role="group" aria-label="Atom and group tools">
    ${elements.map(el => `<button type="button" data-t="${el}">${el}</button>`).join('')}
    <button type="button" data-t="ring6" aria-label="Cyclohexane ring">⬡ Ring</button>
    <button type="button" data-t="benz">Benzene</button><button type="button" data-t="nitro" aria-label="NO₂ · attach nitro group">NO₂</button>
    <button type="button" data-t="plus" aria-label="Toggle positive formal charge">+</button>
    <button type="button" data-t="minus" aria-label="Toggle negative formal charge">−</button>
    <button type="button" data-t="move">Move</button><button type="button" data-t="erase">Erase</button>
  </div>
  <div class="sk-canvas">
    <svg class="sk" viewBox="0 0 400 280" role="img" aria-label="Structure drawing area"></svg>
    <span class="sk-readout" aria-hidden="true"></span>
  </div>
  <div class="sk-tools sk-edit" role="group" aria-label="Drawing history and layout">
    ${button('undo','Undo')}${button('redo','Redo')}${button('clear','Clear')}${button('fit','Fit')}
    ${button('zoomout','−','aria-label="Zoom out"')}${button('zoomin','+','aria-label="Zoom in"')}
  </div>
  <div class="sk-tools sk-pan" role="group" aria-label="Pan view" hidden>
    ${[['left','←'],['up','↑'],['down','↓'],['right','→']].map(([k,v]) => button(k,v,`aria-label="Pan ${k}"`)).join('')}
  </div>
  <p class="sk-status" role="status"></p>
  <details class="sk-list">
    <summary>Atoms and bonds · keyboard editor</summary>
    <p class="note">Add an atom to the selected atom, or start with a separate atom. Choose two atoms to close a ring or change an existing bond.</p>
    <div class="sk-fields">
      <label>Selected atom<select data-sk="source"></select></label>
      <label>Element<select data-sk="element">${options(elements.map(el => [el,el]))}</select></label>
      <label>Formal charge<select data-sk="charge">${options([[0,'Neutral'],[1,'+1'],[-1,'−1']])}</select></label>
      <label>Bond order<select data-sk="order">${options(bondTypes)}</select></label>
    </div>
    <div class="sk-tools">${button('add','Add atom','class="pri"')}${button('change','Edit selected')}${button('delete','Delete atom')}${button('nitro','Attach NO₂')}</div>
    <label>Other end of bond<select data-sk="target"></select></label>
    <div class="sk-tools">${button('connect','Connect or change order')}${button('cut','Remove bond')}${button('layout','Arrange atoms')}</div>
    <div class="sk-tools">${button('undo','Undo')}${button('redo','Redo')}</div>
    <p class="sk-layout" role="status"></p><p class="sk-description"></p>
  </details>
  <details class="sk-text">
    <summary>Use SMILES notation</summary>
    <label>Structure <input type="text" data-sk="smiles" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="e.g. CC(=O)O"></label>
    <div class="sk-tools">${button('read','Read drawing')}${button('apply','Replace drawing')}</div>
    <p class="note">One structure. Charges use brackets, as in [N+](=O)[O-]. This editor draws connectivity. Use separate E/Z controls when available.</p>
    <p class="sk-import-message" role="status"></p>
  </details>
  <details class="sk-help"><summary>Drawing tips</summary>
    <p>Tap to add an atom. Tap an existing atom with a different element to change it, or drag out a new bond. Tap a bond to cycle its order. Use Move to reposition a branch atom.</p>
    <p>Choose NO₂ and tap the attachment atom. The nitro group has N⁺ and one O⁻ in this Lewis structure. The two oxygens share the negative charge by resonance. To change a charge, choose + or − and tap the atom. Tap again to remove it.</p>
    <p>Hydrogens are implied by the bond orders and formal charges. Open the keyboard editor for atom numbers, a bond list and controls that work without dragging.</p>
  </details>`;

export function listControls(host, { graph, redraw, edit }) {
  const $ = k => host.querySelector(`[data-sk="${k}"]`);
  const list = host.querySelector('.sk-list'), message = host.querySelector('.sk-import-message');
  const from = $('source'), to = $('target');
  const disable = (actions, off) => {
    for (const name of actions) host.querySelector(`[data-a="${name}"]`).disabled = off;
  };
  const selected = () => {
    const a = Number(from.value), b = Number(to.value);
    disable(['change','delete','nitro'], a < 0);
    disable(['connect','cut'], a < 0 || b < 0 || a === b);
  };
  const describe = i => {
    const a = graph().atoms[i];
    return `${i + 1} · ${a.el}${chargeLabel(a.charge)}`;
  };
  function sync(index) {
    const { atoms, bonds } = graph();
    const a = index ?? Number(from.value), b = Number(to.value);
    const items = options(atoms.map((_,i) => [i, describe(i)]));
    from.innerHTML = '<option value="-1">Separate atom</option>' + items;
    to.innerHTML = '<option value="-1">Select atom</option>' + items;
    from.value = atoms[a] ? a : -1; to.value = atoms[b] ? b : -1;
    selected();
    host.querySelector('.sk-description').textContent = [
      atoms.length ? 'Atoms · ' + atoms.map((_,i) => describe(i)).join(', ') : 'No atoms yet.',
      bonds.length ? 'Bonds · ' + bonds.map(b => `${b.a+1} to ${b.b+1} (${bondTypes[b.order-1][1].toLowerCase()})`).join(', ') : ''
    ].join('. ');
  }
  from.onchange = () => { selected(); redraw(); };
  to.onchange = selected;
  list.ontoggle = () => { sync(); redraw(); };
  host.querySelectorAll('.sk-list [data-a]').forEach(btn => {
    const action = btn.dataset.a;
    if (['undo','redo'].includes(action)) return;
    if (action === 'layout') {
      btn.onclick = async () => {
        const { revision, info } = graph();
        const status = host.querySelector('.sk-layout');
        if (!info.smiles) { status.textContent = info.message; return; }
        btn.disabled = true;
        try {
          const result = parseStructure(await loadRDKit(),info.smiles);
          if (revision !== graph().revision) { status.textContent = 'Drawing changed. Arrange again.'; return; }
          if (!result.graph) { status.textContent = result.message; return; }
          edit('replace',result.graph);
          status.textContent = 'Layout refreshed. Check the new atom numbers before editing.';
        } catch { status.textContent = 'Layout unavailable. You can still edit the atom list.'; }
        finally { btn.disabled = false; }
      };
      return;
    }
    btn.onclick = () => {
      const a = +from.value, b = +to.value, el = $('element').value;
      edit(action, { a,b,el,charge: +$('charge').value,order: +$('order').value });
    };
  });
  host.querySelector('[data-a=read]').onclick = () => {
    const info = graph().info;
    if (!info.smiles) { message.textContent = info.message; return; }
    $('smiles').value = info.smiles; $('smiles').select();
    message.textContent = 'Current connectivity copied into the field.';
  };
  const apply = host.querySelector('[data-a=apply]');
  apply.onclick = async () => {
    const value = $('smiles').value.trim(), initial = graph().revision;
    apply.disabled = true; message.textContent = 'Reading on this device…';
    try {
      const result = parseStructure(await loadRDKit(), value);
      if (initial !== graph().revision || value !== $('smiles').value.trim()) {
        message.textContent = 'The drawing or text changed. Try again.'; return;
      }
      if (!result.graph) { message.textContent = result.message; return; }
      edit('replace', result.graph);
      message.textContent = 'Drawing replaced. Undo restores the previous drawing.';
    } catch { message.textContent = 'The structure toolkit is unavailable. Retry when connected or use the atom list.'; }
    finally { apply.disabled = false; }
  };
  return { sync, numbered: () => list.open, selected: () => +from.value };
}
