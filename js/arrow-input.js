// One pending electron source shared by taps, keyboard controls and a pair
// of native selectors. Nothing enters the answer until the second endpoint.
export function arrowInput(svg, { atoms, bonds, lpPos, describe, select, connect, remove, redraw, selection, locked }) {
  const pane = document.createElement('div');
  pane.className = 'electron-controls';
  pane.innerHTML = `<div class="electron-state">
    <span role="status" aria-live="polite" aria-atomic="true"></span><button type="button" data-cancel hidden>Cancel</button>
    </div>
    <details><summary>Choose by name · <span data-count></span></summary>
      <p class="note">Start at a lone pair or bond. End at an atom or bond. Numbers follow the atom list for this step.</p>
      <div class="electron-fields"><label>Electron source<select data-from></select></label>
        <label>Destination<select data-to></select></label></div>
      <button type="button" data-add>Add arrow</button>
      <ol aria-label="Your arrows"></ol>
    </details>
    <label class="electron-drag"><input type="checkbox"> Drag arrows by touch</label>`;
  svg.after(pane);
  const find = s => pane.querySelector(s), say = find('[role=status]'), cancel = find('[data-cancel]');
  const from = find('[data-from]'), to = find('[data-to]'), add = find('[data-add]');
  const list = find('ol'), dragTouch = find('input');
  const help = 'Tap a lone pair or bond, then its destination.';
  const announce = s => { say.textContent = s; };
  const reset = () => { select(null); redraw(); announce('Arrow canceled. '+help); };
  dragTouch.onchange = () => { svg.classList.toggle('touch-drag',dragTouch.checked); };
  from.add(new Option('Choose a source',''));
  to.add(new Option('Choose a destination',''));
  const lonePairs = [], targets = [], edges = [];
  for (const a of atoms) {
    const key = 'lp:'+a.id;
    if (a.lp) {
      from.add(new Option(describe(key),key));
      for (const p of [a,...lpPos[a.id]]) lonePairs.push({point:p,key});
    }
    to.add(new Option(describe(a.id),a.id));
    targets.push({point:a,key:a.id});
  }
  const byId = Object.fromEntries(atoms.map(a=>[a.id,a]));
  for (const b of bonds) {
    const a = byId[b.a], c = byId[b.b];
    edges.push({ point:{x:(a.x+c.x)/2,y:(a.y+c.y)/2}, key:b.k });
    for (const field of [from,to]) field.add(new Option(describe(b.k),b.k));
  }
  let previous = '', gesture = null;
  function sync(drawn,marks) {
    const src = selection();
    const solved = locked();
    from.value = src || '';
    cancel.hidden = solved || !src;
    if (previous !== src) {
      to.value = ''; previous = src;
      announce(src ? `Selected ${describe(src)}. Choose an atom or bond.` : help);
    }
    add.disabled = solved || !src || !to.value;
    from.disabled = solved;
    to.disabled = solved || !src;
    dragTouch.parentElement.hidden = solved;
    find('[data-count]').textContent = `${drawn.length} arrow${drawn.length===1?'':'s'}`;
    list.replaceChildren();
    drawn.forEach(([f,t],i) => {
      const li = document.createElement('li');
      const mark = marks ? (marks[i] ? ' · correct' : ' · check this arrow') : '';
      li.textContent = `${describe(f)} → ${describe(t)}${mark} `;
      if (!solved) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.textContent = 'Remove';
        btn.setAttribute('aria-label',`Remove arrow ${i+1}`);
        btn.onclick = () => { remove(i); announce(`Arrow ${i+1} removed.`); from.focus(); };
        li.append(btn);
      }
      list.append(li);
    });
    if (solved) announce('Finished. The arrow list shows the connections.');
  }
  const choose = f => { select(f || null); redraw(); };
  const finish = (f,t,keyboard=false) => {
    if (!t || t===f || f==='lp:'+t) {
      if (!selection()) choose(f);
      announce('Choose a different destination, or cancel the arrow.');
      return;
    }
    const msg = connect(f,t,keyboard);
    announce(msg);
  };
  from.onchange = () => choose(from.value);
  to.onchange = () => { add.disabled = !from.value || !to.value; };
  add.onclick = () => { finish(from.value,to.value); if (!selection()) from.focus(); };
  cancel.onclick = () => { const f = selection(); reset(); svg.querySelector(`[data-k="${f}"]`)?.focus({preventScroll:true}); };
  pane.onkeydown = e => {
    if (e.key==='Escape' && selection()) { e.preventDefault(); e.stopPropagation(); cancel.click(); }
  };
  svg.addEventListener('keydown', e => {
    if (locked()) return;
    if (e.key==='Escape' && selection()) { e.preventDefault(); e.stopPropagation(); cancel.click(); return; }
    const k = e.target.closest?.('[data-k]')?.dataset.k;
    if (!k || !['Enter',' '].includes(e.key)) return;
    e.preventDefault(); e.stopPropagation();
    if (selection()) finish(selection(),k,true);
    else { choose(k); svg.querySelector('[data-k]')?.focus(); }
  });
  // SVG letterboxing can leave a margin inside the viewport. Use the actual
  // transform, then compare candidates in screen pixels to keep taps forgiving.
  const point = e => new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  function nearest(p, destination) {
    const scale = svg.getScreenCTM().a;
    let distance = Math.max(15, 12*scale), nearest = null;
    for (const group of [destination ? targets : lonePairs, edges]) for (const item of group) {
      const d = Math.hypot(item.point.x-p.x,item.point.y-p.y)*scale;
      if (d < distance) { distance = d; nearest = item.key; }
    }
    return nearest;
  }
  svg.addEventListener('pointerdown', e => {
    if (locked() || gesture || !e.isPrimary || e.button!==0) return;
    const src = selection(), path = e.target.closest?.('.arrow.user,.arrow.bad,.arrow.good');
    const at = point(e);
    const index = !src && path ? [...svg.querySelectorAll('.arrow')].indexOf(path) : -1;
    const start = src || nearest(at,false) || e.target.closest?.('[data-src]')?.dataset.src;
    if (!start && index<0) return;
    e.preventDefault();
    svg.setPointerCapture(e.pointerId);
    gesture = { id:e.pointerId, x:e.clientX,y:e.clientY, start, index, selected:!!src,
      canDrag:e.pointerType!=='touch' || dragTouch.checked, moved:false };
  });
  const moved = e => Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>7;
  svg.addEventListener('pointermove', e => {
    if (gesture?.id!==e.pointerId) return;
    if (moved(e)) gesture.moved = true;
    if (gesture.moved && gesture.canDrag && gesture.index<0) redraw({f:gesture.start,p:point(e)});
  });
  svg.addEventListener('pointerup', e => {
    if (gesture?.id!==e.pointerId) return;
    const g = gesture, travel = g.moved || moved(e);
    gesture = null;
    if (locked() || (travel && !g.canDrag)) return;
    if (g.index>=0) {
      if (!travel) { remove(g.index); announce(`Arrow ${g.index+1} removed.`); }
      return;
    }
    if (!travel && !g.selected) return choose(g.start);
    const target = nearest(point(e),true);
    if (travel && !target) { redraw(); announce('Released outside a target. No arrow added.'); return; }
    finish(g.start,target);
  });
  const abort = e => {
    if (gesture?.id!==e.pointerId) return;
    gesture = null; redraw(); announce(selection() ? 'Choose the destination or cancel.' : help);
  };
  svg.addEventListener('pointercancel',abort);
  svg.addEventListener('lostpointercapture',abort);
  return { sync, announce };
}
