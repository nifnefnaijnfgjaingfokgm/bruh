import {bounds,mz,percent} from './measured.js';
import {esc} from './md.js';

// Both rows share a linear mass axis. Scale labels with the site's text setting,
// even when the plot is narrower than a spectrum on paper.
const labels={model:'Model',measured:'Measured'};
const snap=(list,target)=>list.reduce((p,q)=>Math.abs(q.mass-target)<Math.abs(p.mass-target)?q:p);
function layout(d,view,zoom,width,unit) {
  const [lo,hi]=bounds(d,zoom), left=unit*2.55, right=width-unit*1.15;
  const rows=view==='compare'?['model','measured']:[view];
  const size=unit*(rows.length===1?12:8.25);
  const x=m=>left+(m-lo)*(right-left)/(hi-lo);
  const visible=p=>p.mass>=lo && p.mass<=hi;
  const lists=rows.map(key=>d[key].filter(visible));
  const height=size*rows.length+unit*2.15;
  return {lo,hi,left,right,rows,size,x,lists,height,width,unit};
}

function plot(g,selected) {
  const {rows,unit:u,x,lists,lo,hi,left,right,size,width,height}=g;
  const span=hi-lo, aim=span/Math.max(2,Math.floor((right-left)/(u*2.7)));
  const step=[1,2,5,10,20,25,50,100].find(n=>n>=aim)||100;
  const ticks=[];
  for(let t=Math.ceil(lo/step)*step;t<=hi;t+=step)ticks.push(t);
  const last=size*rows.length;
  const grid=ticks.map(t=>`<text x="${x(t)}" y="${last+u*1.12}" text-anchor="middle">${t}</text>`).join('');
  const lanes=rows.map((row,i)=>{
    const y0=size*(i+1), y1=y0-size+u*2.1, y=p=>y0-(y0-y1)*p.height/100;
    const lines=[0,50,100].map(n=>{
      const yy=y({height:n});
      return `<path class="mp-grid ${n===0?'mp-axis':''}" d="M${left} ${yy}H${right}"/>
        <text class="mp-scale" x="${left-u*.4}" y="${yy+u*.25}" text-anchor="end">${n}</text>`;
    }).join('');
    const bars=lists[i].map(p=>{
      const at=x(p.mass),top=y(p);
      const active=p===selected;
      return `<path class="mp-stick mp-${row}" d="M${at} ${y0}V${top}"/>
        ${active?`<circle class="mp-ring" cx="${at}" cy="${top}" r="${u*.35}"/>`:''}`;
    }).join('');
    const label=width>u*15 && selected && lists[i].includes(selected) ? (row==='model'?selected.tag+' · '+selected.mass:mz(selected.mass)):'';
    return `<g><text x="${left}" y="${y1-u}" class="mp-name">${labels[row]}</text>
      <text x="${right}" y="${y1-u}" text-anchor="end" class="mp-name">${label}</text>
      ${lines}${bars}</g>`;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" style="font-size:${u*.82}px" role="img"
    aria-label="${rows.map(k=>labels[k]).join(' and ')} mass spectrum. Horizontal axis m/z ${lo.toFixed(1)} to ${hi.toFixed(1)}. Relative intensity up to 100 percent. Peak values follow.">
    ${lanes}${grid}<text x="${(left+right)/2}" y="${last+u*2.02}" text-anchor="middle">m/z</text></svg>`;
}

export function chartHTML(d) {
  return `<section class="card mp-chart" aria-label="Spectrum viewer">
    <div class="mp-tools"><div class="mp-modes" role="group" aria-label="Spectrum view">
    ${['compare','model','measured'].map(k=>`<button data-mode="${k}" aria-pressed="${k==='compare'}">${labels[k]||'Compare'}</button>`).join('')}
    </div><button id="mp-zoom" aria-pressed="false">Zoom to M</button></div>
    <p class="mp-caption">Relative intensity (%) · The tallest peak in each full spectrum is 100%.</p>
    <div id="mp-svg"></div>
    <div class="mp-inspector"><button id="mp-prev" aria-label="Previous peak">←</button>
      <div role="status" aria-atomic="true" id="mp-readout"></div><button id="mp-next" aria-label="Next peak">→</button></div>
    <p class="mp-caption">Tap a peak or use the arrows to move the ring. In Compare, the arrows move through measured peaks. Zoom keeps the intensity scale.</p>
    <button class="mp-jump" id="mp-to-study">Go to ${d.practice?'questions or results':'explanation'} ↓</button>
    <details class="mp-table"><summary>Peak values · ${d.measured.length} measured</summary>
      <p class="note">Choose a row to locate it in the plot. Heights below 0.05% display as &lt;0.1%. The source intensities are preserved here.</p>
      <div id="mp-rows"></div>
    </details>
  </section>`;
}

export function bindChart(host,d) {
  const get=s=>host.querySelector(s);
  const panel=get('#mp-svg'), readout=get('#mp-readout');
  let view='compare', zoom=false, selected=d.cluster[0],g;
  function draw() {
    const width=panel.clientWidth;
    if (!width) return;
    const unit=parseFloat(getComputedStyle(host).fontSize);
    g=layout(d,view,zoom,width,unit);
    const points=g.lists.at(-1);
    const i=points.indexOf(snap(points,selected.mass));
    panel.innerHTML=plot(g,selected);
    const row=d.model.includes(selected)?'model':'measured';
    const mass=row==='model'?selected.mass:mz(selected.mass);
    readout.innerHTML=`<b>${labels[row]} · m/z ${mass}</b><br>${esc(percent(selected.height))} relative intensity`;
    get('#mp-prev').setAttribute('aria-disabled',i===0?'true':'false');
    get('#mp-next').setAttribute('aria-disabled',i===points.length-1?'true':'false');
    get('#mp-zoom').textContent=zoom?'Full range':'Zoom to M';
    get('#mp-zoom').setAttribute('aria-pressed',zoom);
    for(const b of host.querySelectorAll('[data-mode]')) b.setAttribute('aria-pressed',b.dataset.mode===view);
    for(const b of host.querySelectorAll('[data-row]')) b.setAttribute('aria-pressed',d[b.dataset.row][+b.dataset.peak]===selected);
  }
  const change=delta=>{
    const ps=g.lists.at(-1), i=ps.indexOf(snap(ps,selected.mass));
    if(ps[i+delta]){selected=ps[i+delta];draw();}
  };
  get('#mp-prev').onclick=()=>change(-1);
  get('#mp-next').onclick=()=>change(1);
  for(const b of host.querySelectorAll('[data-mode]')) b.onclick=()=>{
    view=b.dataset.mode;
    selected=snap(view==='model'?d.model:d.measured,selected.mass);
    draw();
  };
  get('#mp-zoom').onclick=()=>{
    zoom=!zoom;
    const [l,h]=bounds(d,zoom);
    if(selected.mass<l || selected.mass>h)selected=view==='model'?d.model[0]:d.cluster[0];
    draw();
  };
  panel.onclick=e=>{
    if (!g) return;
    const r=panel.querySelector('svg').getBoundingClientRect();
    const y=(e.clientY-r.top)*g.height/r.height;
    const i=Math.min(g.rows.length-1,Math.floor(y/g.size));
    const mass=g.lo+((e.clientX-r.left)*g.width/r.width-g.left)*(g.hi-g.lo)/(g.right-g.left);
    if (g.lists[i]) {selected=snap(g.lists[i],mass);draw();}
  };
  const table=row=>`<table><caption>${labels[row]}</caption><thead><tr><th scope="col">m/z</th><th scope="col">Relative</th>
    <th scope="col">${row==='model'?'Ion':'Intensity'}</th></tr></thead><tbody>
    ${d[row].map((p,i)=>`<tr><th scope="row"><button data-row="${row}" data-peak="${i}">${row==='model'?p.mass:mz(p.mass)}</button></th>
      <td>${esc(percent(p.height))}</td><td>${p.tag || p.intensity}</td></tr>`).join('')}</tbody></table>`;
  get('#mp-rows').innerHTML=table('model')+table('measured');
  for(const b of host.querySelectorAll('[data-row]')) b.onclick=()=>{
    const k=b.dataset.row;
    if (view!=='compare') view=k;
    selected=d[k][+b.dataset.peak];
    const [lo,hi]=bounds(d,zoom);
    if(selected.mass<lo || selected.mass>hi) zoom=false;
    draw();
    get('.mp-table').open=false;
    get('.mp-table summary').focus({preventScroll:true});
    get('.mp-chart').scrollIntoView({block:'nearest'});
  };
  draw();
  const observer=new ResizeObserver(()=>{
    if (!host.isConnected) {observer.disconnect();return;}
    if(!g || g.width!==panel.clientWidth || g.unit!==parseFloat(getComputedStyle(host).fontSize))draw();
  });
  observer.observe(host);
}
