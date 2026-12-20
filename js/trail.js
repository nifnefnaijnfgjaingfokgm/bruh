// Retain the live editor for a reference detour. Browser history carries a
// random handle only. No answers or drawings appear in URLs or storage.
// Eviction bounds the memory held by SVGs and the undo stack.
export function createTrail(host,context) {
  const entries=new Map();
  let pending,back;
  host.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#/"]');
    if (e.defaultPrevented || !a || a.target || e.button!==0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (!/^#\/(ch|reagents|mol|ref|glossary)(\/|$)/.test(a.hash)) return;
    if (!/^#\/(rxn\/predict|draw|spec\/sid\/[^/]+)(\/|$)/.test(location.hash) || host.querySelector('dialog[open]')) return;
    if (!host.querySelector('.sketcher') || host.querySelector('#pkctl[hidden],#sidcheck:disabled,#rxnext:not([hidden])')) return;
    const id=globalThis.crypto?.randomUUID?.() || Date.now()+'-'+Math.random();
    try {history.replaceState({...history.state,studyTrail:id},'');} catch {return;}
    pending={id,from:location.hash,to:a.hash,y:scrollY,control:a,title:document.title};
  });
  function change(event) {
    back=null;
    const prev=new URL(event.oldURL).hash,next=location.hash;
    if (pending && prev===pending.from && next===pending.to && pending.control.isConnected) {
      const item=pending;
      item.context=context.take();
      item.nodes=[...host.childNodes];
      item.reading=host.classList.contains('reading');
      entries.set(item.id,item);
      if (entries.size>3) entries.delete(entries.keys().next().value);
      back=item;
    }
    pending=null;
    const id=history.state?.studyTrail,entry=entries.get(id);
    if (!entry || entry.from!==next) return false;
    entries.delete(id);
    context.restore(entry.context);
    host.replaceChildren(...entry.nodes);
    host.classList.toggle('reading',entry.reading);
    document.title=entry.title;
    entry.control.focus({preventScroll:true});
    const position=()=>{if (entry.control.isConnected) scrollTo({top:entry.y,behavior:'instant'});};
    position();requestAnimationFrame(position);
    return true;
  }
  function banner() {
    if (!back || back.to!==location.hash || host.querySelector('#trail-back')) return;
    const note=document.createElement('div');
    note.className='row trail-note';
    note.innerHTML='<button id="trail-back">← Return to my drawing</button><small>Your draft stays in this tab while you look up the reference.</small>';
    note.firstElementChild.onclick=()=>history.back();
    host.prepend(note);
  }
  return {change,banner};
}
