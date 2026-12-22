// Zoom, pan and atom inspection are presentation state. They never submit an
// answer or change a source. Watch mode can replace the SVG between frames.
const views = new WeakMap();
const orders = ['','single','double','triple'];
const label = a => a.t || 'C';
const charge = a => a.c==='-'?'negative charge':a.c==='+'?'positive charge':'';
const atomName = (a,i) => 'Atom '+(i+1)+' · '+label(a)+(a.c?' · '+charge(a):'');

export function mechanismView(host,svg,step) {
  const {atoms,bonds}=step;
  const index = new Map(atoms.map((a,i)=>[a.id,i]));
  const area=document.createElement('div');
  area.className='mech-view';
  area.setAttribute('role','group');
  area.setAttribute('aria-label','Diagram view');
  const btn=(k,name,text)=>`<button type="button" data-viewer="${k}" aria-label="${name}">${text}</button>`;
  area.innerHTML=`<div class="mv-actions">${btn('out','Zoom out','−')}${btn('fit','Fit diagram','Fit')}${btn('in','Zoom in','+')}
      <button type="button" data-viewer="inspect" aria-expanded="false">Inspect atoms</button></div>
    <div class="mv-pan" hidden>${btn('left','Pan left','←')}${btn('up','Pan up','↑')}
      <output aria-label="Diagram zoom"></output>${btn('down','Pan down','↓')}${btn('right','Pan right','→')}</div>
    <section class="mv-inspect" hidden aria-label="Atom details">
      <div class="mv-jump">${btn('prev','Previous atom','←')}<select aria-label="Inspect atom"></select>${btn('next','Next atom','→')}</div>
      <div class="mv-info" role="status" aria-atomic="true"></div>
      <div class="mv-neighbors"></div>
    </section>`;
  svg.after(area);
  const get=k=>area.querySelector(k), control=k=>get(`[data-viewer="${k}"]`);
  const panel=get('.mv-inspect'), pick=get('select'), info=get('.mv-info'), neighbors=get('.mv-neighbors');
  atoms.forEach((a,i)=>pick.add(new Option((i+1)+' · '+label(a)+(a.c==='-'?'⁻':a.c==='+'?'⁺':''),i)));
  const cached=views.get(host);
  cached?.disconnect?.();
  const view=cached?.step===step?cached:{step,scale:1,x:0,y:0,atom:null};
  views.set(host,view);
  let frame;
  const clamp=(v,m)=>Math.max(-m,Math.min(v,m));
  function render(){
    const w=frame.w/view.scale,h=frame.h/view.scale;
    view.x=clamp(view.x,(frame.w-w)/2);
    view.y=clamp(view.y,(frame.h-h)/2);
    svg.setAttribute('viewBox',[frame.cx+view.x-w/2,frame.cy+view.y-h/2,w,h].join(' '));
    get('.mv-pan').hidden=view.scale<=1;
    const percent=Math.round(100*view.scale)+'%';
    const output=get('output');
    if(output.textContent!==percent)output.textContent=percent;
    control('out').disabled=view.scale<=1;
    control('in').disabled=view.scale>=6;
  }
  function center(x,y){
    view.x=x-frame.cx;view.y=y-frame.cy;
    render();
  }
  function closeInspector(){
    view.atom=null;
    svg.querySelector('.mv-ring')?.remove();
    panel.hidden=true;
    control('inspect').setAttribute('aria-expanded','false');
    observer.disconnect();
  }
  function inspect(i,moveFocus=false){
    view.atom=i;
    const a=atoms[i],connected=[];
    for(const [p,q,order=1,style] of bonds) {
      if (a.id!==p && a.id!==q) continue;
      const j=index.get(a.id===p?q:p);
      connected.push({j,type:style==='dash'?'dashed':orders[order]});
    }
    control('inspect').setAttribute('aria-expanded','true');
    panel.hidden=false;
    pick.value=String(i);
    const count=a.lp||0;
    const parts=[atomName(a,i),!a.t?'Unlabeled carbon vertex':'',
      count?count+' lone '+(count===1?'pair':'pairs')+(svg.closest('.lp-off')?' hidden':' shown'):'No separate lone pairs marked',
      connected.length?connected.length+' drawn bond'+(connected.length===1?'':'s'):'No separate bonds drawn'];
    info.textContent=parts.filter(Boolean).join('. ')+'.';
    neighbors.replaceChildren();
    for(const {j,type} of connected){
      const b=document.createElement('button');
      b.type='button';b.dataset.neighbor=j;
      b.textContent=type+' bond to '+(j+1)+' · '+label(atoms[j]);
      b.setAttribute('aria-label','Follow '+b.textContent+(atoms[j].c?', '+charge(atoms[j]):''));
      neighbors.append(b);
    }
    svg.querySelector('.mv-ring')?.remove();
    // Envelope the rendered label, lone pairs and optional charge circle.
    // A fixed radius can bisect the sign on a charged or condensed group.
    const bounds=svg.querySelectorAll('.mv-label')[i].getBBox();
    const outlined=bounds.width>0;
    const x=outlined?Math.min(a.x-15,bounds.x-6):a.x-13;
    const y=outlined?Math.min(a.y-15,bounds.y-6):a.y-13;
    const width=outlined?Math.max(a.x+15,bounds.x+bounds.width+6)-x:26;
    const height=outlined?Math.max(a.y+15,bounds.y+bounds.height+6)-y:26;
    const ring=document.createElementNS(svg.namespaceURI,'rect');
    for(const [k,v] of Object.entries({x,y,width,height,rx:outlined?10:13,class:'mv-ring','aria-hidden':true}))ring.setAttribute(k,v);
    svg.prepend(ring);
    ensureSize();
    observer.observe(svg);
    if(moveFocus)pick.focus();
  }
  // Keep the text large enough to inspect, including circled charges.
  // The SVG's effective scale includes letterboxing from max-height.
  function ensureSize(){
    if(view.atom==null || !frame)return;
    const unit=parseFloat(getComputedStyle(document.documentElement).fontSize);
    const scale=svg.getScreenCTM()?.a;
    if(!scale)return;
    const min=Math.max(16,unit), mark=svg.querySelector('.chg');
    const target=Math.max(min/19,mark?Math.max(14,unit*.85)/parseFloat(getComputedStyle(mark).fontSize):0);
    view.scale=Math.min(6,Math.max(1,target*view.scale/scale));
    const ring=svg.querySelector('.mv-ring');
    if (ring) {
      const b=ring.getBBox();
      center(b.x+b.width/2,b.y+b.height/2);
    }
  }
  const observer=new ResizeObserver(()=>{
    if(!svg.isConnected)observer.disconnect();
    else ensureSize();
  });
  view.disconnect=()=>observer.disconnect();
  function fit(reset=false){
    svg.querySelector('.mv-ring')?.remove();
    const b=svg.getBBox();
    const left=Math.min(b.x-24,reset?Infinity:view.left??Infinity);
    const top=Math.min(b.y-30,reset?Infinity:view.top??Infinity);
    const right=Math.max(b.x+b.width+24,reset?-Infinity:view.right??-Infinity);
    const bottom=Math.max(b.y+b.height+30,reset?-Infinity:view.bottom??-Infinity);
    Object.assign(view,{left,right,top,bottom});
    const w=Math.max(right-left,190),h=Math.max(bottom-top,w*.48);
    frame={cx:(left+right)/2,cy:(top+bottom)/2,w,h};
    render();
    if(view.atom!=null)inspect(view.atom);
  }
  // Only move when the actual keyboard target or requested cue would be clipped.
  function reveal(el){
    if(!frame || !el)return;
    if(view.atom!=null)closeInspector();
    if(view.scale<=1)return;
    const b=el.getBBox(),v=svg.viewBox.baseVal;
    const x=b.x+b.width/2, y=b.y+b.height/2;
    if(b.x<v.x+8 || b.y<v.y+8 || b.x+b.width>v.x+v.width-8 || b.y+b.height>v.y+v.height-8)center(x,y);
  }
  svg.addEventListener('focusin',e=>{
    const target=e.target.closest('[data-k]');
    if(!target)return;
    reveal(target);
    // The browser may scroll to the old coordinates before viewBox changes.
    // Check the final screen position against the sticky navigation as well.
    const rect=target.getBoundingClientRect(),cy=rect.top+rect.height/2;
    const margin=Math.min(innerHeight*.35,5*parseFloat(getComputedStyle(document.documentElement).fontSize));
    if(cy<margin || cy>innerHeight-margin)
      target.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  });
  pick.onchange=()=>inspect(+pick.value);
  area.onclick=e=>{
    const button=e.target.closest('button'),key=button?.dataset.viewer;
    if(button?.hasAttribute('data-neighbor')){inspect(+button.dataset.neighbor,true);return;}
    if(!key || !frame)return;
    if(key==='prev'||key==='next'){
      inspect((view.atom+(key==='prev'?-1:1)+atoms.length)%atoms.length);return;
    }
    if(key==='inspect' && view.atom==null){inspect(0);return;}
    closeInspector();
    if(key==='fit'||key==='inspect'){
      Object.assign(view,{scale:1,x:0,y:0});fit(true);return;
    }
    if(key==='in'||key==='out')view.scale=Math.min(6,Math.max(1,view.scale*(key==='in'?1.4:1/1.4)));
    else {
      view.x+=(key==='left'?-1:key==='right'?1:0)*frame.w/(4*view.scale);
      view.y+=(key==='up'?-1:key==='down'?1:0)*frame.h/(4*view.scale);
    }
    render();
    if(button.disabled)control('fit').focus({preventScroll:true});
  };
  return {fit,reveal};
}
