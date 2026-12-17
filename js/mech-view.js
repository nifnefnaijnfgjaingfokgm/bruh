// Each mechanism step has its own view. Keep it stable between arrow frames.
const views = new WeakMap();
export function mechanismView(host, svg, step) {
  const area = document.createElement('div');
  area.className = 'mech-view';
  area.setAttribute('role','group');
  area.setAttribute('aria-label','Diagram view');
  const btn = (k,label,text) => `<button type="button" data-viewer="${k}" aria-label="${label}">${text}</button>`;
  area.innerHTML = btn('out','Zoom out','−')+btn('fit','Fit diagram','Fit')+btn('in','Zoom in','+')+
    `<span hidden>${btn('left','Pan left','←')}${btn('up','Pan up','↑')}${btn('down','Pan down','↓')}${btn('right','Pan right','→')}</span>`;
  svg.after(area);
  const panning = area.querySelector('span');
  const cached = views.get(host);
  const view = cached?.step === step ? cached : { step, scale:1, x:0, y:0 };
  views.set(host,view);
  let frame;
  function render() {
    const w = frame.w/view.scale, h = frame.h/view.scale;
    const clamp = (v,m) => Math.max(-m,Math.min(v,m));
    view.x = clamp(view.x,(frame.w-w)/2);
    view.y = clamp(view.y,(frame.h-h)/2);
    svg.setAttribute('viewBox',[frame.cx+view.x-w/2,frame.cy+view.y-h/2,w,h].join(' '));
    panning.hidden = view.scale <= 1;
    area.querySelector('[data-viewer=out]').disabled = view.scale <= 1;
    area.querySelector('[data-viewer=in]').disabled = view.scale >= 4;
  }
  // Include labels, charges and the actual curves. A redraw can grow the
  // frame but never recenter on each pointer movement.
  function fit(reset=false) {
    const b = svg.getBBox();
    const left = Math.min(b.x-24,reset ? Infinity : view.left ?? Infinity);
    const top = Math.min(b.y-30,reset ? Infinity : view.top ?? Infinity);
    const right = Math.max(b.x+b.width+24,reset ? -Infinity : view.right ?? -Infinity);
    const bottom = Math.max(b.y+b.height+30,reset ? -Infinity : view.bottom ?? -Infinity);
    Object.assign(view,{left,right,top,bottom});
    const w = Math.max(right-left,190), h = Math.max(bottom-top,w*.48);
    frame = {cx:(left+right)/2,cy:(top+bottom)/2,w,h};
    render();
  }
  area.onclick = e => {
    const key = e.target.closest('button')?.dataset.viewer;
    if (!key) return;
    if (key==='fit') { Object.assign(view,{scale:1,x:0,y:0}); fit(true); return; }
    if (key==='in' || key==='out') view.scale = Math.min(4,Math.max(1,view.scale*(key==='in'?1.4:1/1.4)));
    else {
      view.x += (key==='left'?-1:key==='right'?1:0)*frame.w/(4*view.scale);
      view.y += (key==='up'?-1:key==='down'?1:0)*frame.h/(4*view.scale);
    }
    render();
  };
  return { fit };
}
