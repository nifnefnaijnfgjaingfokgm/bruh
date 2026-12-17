// Two static projections of the same numbered ring. The front edge is C2–C3.
// In an ideal chair the height change along a ring bond is R / sqrt(8).
const dz = 1/Math.sqrt(8), tilt = 15*Math.PI/180;
const project = ([x,y,z]) => [210+104*x, 126-104*(y*Math.sin(tilt)+z*Math.cos(tilt))];
export function chair(flipped, groups) {
  return Array.from({length:6}, (_,i) => {
    const carbon = i+1, t = -i*Math.PI/3, u = Math.cos(t), v = Math.sin(t);
    const sign = (flipped ? -1 : 1)*(i%2 ? -1 : 1);
    const position = [u,v,sign*dz/2], face = groups[carbon];
    if (!face) return { carbon,position };
    const axial = (face === 'up' ? 1 : -1) === sign;
    const direction = axial ? [0,0,sign] : [u,v,-sign*dz];
    const end = position.map((value,k) => value + .66*direction[k]);
    return { carbon,position,face,axial,end };
  });
}
const name = a => `C${a.carbon} · ${a.axial ? 'axial' : 'equatorial'} ${a.face}`;
const line = ([x1,y1],[x2,y2],width,color='currentColor') =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${width}" stroke="${color}" stroke-linecap="round"/>`;
export function diagram(flipped, groups) {
  const atoms = chair(flipped,groups), lookup = atoms.map(a => project(a.position));
  const description = atoms.filter(a => a.face).map(name).join(', ');
  const ring = lookup.map((p,i) => line(p, lookup[(i+1)%6], [4,7,4,3,3,3][i])).join('');
  const labels = atoms.map((a,i) => {
    const [x,y] = lookup[i];
    const [ex,ey] = a.end ? project(a.end) : [];
    const color = a.face ? 'var(--acc)' : 'currentColor';
    return `${a.end ? line([x,y],[ex,ey],4,color)+
      `<rect x="${ex-26}" y="${ey-15}" width="52" height="30" rx="7" fill="var(--acc)"/>
       <text x="${ex}" y="${ey}" font-size="19" fill="var(--on-acc)">CH₃</text>` : ''}
      <circle cx="${x}" cy="${y}" r="14.6" stroke="${color}" stroke-width="2" fill="var(--card)"/>
      <text x="${x}" y="${y}" font-size="18" fill="${color}">${a.carbon}</text>`;
  }).join('');
  return `<figure><svg role="img" aria-label="Chair ${flipped ? 'B' : 'A'}. ${description}." viewBox="0 0 420 252">
    <g font-weight="650" text-anchor="middle" dominant-baseline="central">${ring}${labels}</g></svg>
    <figcaption><b>Chair ${flipped ? 'B' : 'A'}</b>${description.split(', ').map(t=>`<span>${t}</span>`).join('')}</figcaption></figure>`;
}
const tasks = [
  {
    title:'Methylcyclohexane', groups:{1:'up'},
    ask:'After the ring flips, how does the C1 methyl point?',
    choices:['Axial down','Equatorial up','Equatorial down'], correct:1,
    why:'The C1 methyl stays up and becomes equatorial. In chair A it shares the upper face with the axial hydrogens at C3 and C5. Chair B relieves those close contacts.'
  },
  {
    title:'trans-1,4-Dimethylcyclohexane', groups:{1:'up',4:'down'},
    ask:'C1 carries an up methyl and C4 carries a down methyl. What will the two groups do in chair B?',
    choices:['Both equatorial','One axial, one equatorial','Both axial'], correct:0,
    why:'Both methyls become equatorial, so B is favored. C1 stays up and C4 stays down. These two groups remain trans.'
  },
  {
    title:'cis-1,4-Dimethylcyclohexane', groups:{1:'up',4:'up'},
    ask:'Now both methyls point up. In chair B, which methyl is axial?',
    choices:['C1 only','Neither methyl','C4 only'], correct:2,
    why:'C4 becomes axial up and C1 becomes equatorial up. The methyl groups stay cis. With identical groups, each chair has one axial methyl and the chairs have equal energy.'
  }
];

export function render() {
  return `<p class="crumbs"><a href="#/ch/4">Topic 4</a> · Alkanes and cycloalkanes</p>
    <h1>Follow a chair flip</h1>
    <p>Keep your eye on the numbered carbons. The bold bond between C2 and C3 stays nearest you. Each methyl group stays on its original carbon.</p>
    <div class="row" id="chair-tasks" role="group" aria-label="Choose a molecule">${['One methyl','trans-1,4','cis-1,4'].map((label,i)=>`<button data-chair="${i}">${label}</button>`).join('')}</div>
    <section class="card chair-lesson" aria-labelledby="chair-name" id="chair-lesson"></section>
    <details><summary>How to read the chair</summary>
      <p>Axial bonds run vertically, alternating up and down as you walk around the ring. An equatorial bond points outward and is on the opposite face from the axial bond at that carbon. A flip interchanges axial and equatorial positions while preserving up and down.</p>
      <p>Compare methyls on the same face (cis) with those on opposite faces (trans). Hydrogens are omitted for clarity. <a href="https://openstax.org/books/organic-chemistry/pages/4-8-conformations-of-disubstituted-cyclohexanes">Read more in OpenStax §4.8</a>.</p>
    </details>
    <div class="row"><a href="#/ch/4">Return to Topic 4</a><a href="#/butane">Rotate butane</a></div>`;
}
export function mount() {
  const host = document.getElementById('chair-lesson');
  const tabs = document.querySelectorAll('[data-chair]');
  const show = (index,focus) => {
    const task = tasks[index];
    tabs.forEach((b,i) => {
      b.classList.toggle('pri', i === index);
      b.setAttribute('aria-pressed',i === index);
    });
    host.innerHTML = `<h2 tabindex="-1" id="chair-name">${task.title}</h2>
      <div class="chairs">${diagram(false, task.groups)}</div>
      <fieldset><legend>${task.ask}</legend>
        <div class="row">${task.choices.map((s,i)=>`<button data-chair-choice="${i}">${s}</button>`).join('')}</div></fieldset>
      <div id="chair-result" role="status"></div>`;
    if (focus) host.querySelector('h2').focus();
    host.querySelectorAll('[data-chair-choice]').forEach(b => b.onclick = () => {
      const correct = Number(b.dataset.chairChoice) === task.correct;
      host.querySelector('.chairs').insertAdjacentHTML('beforeend',diagram(true,task.groups));
      host.querySelector('fieldset').hidden = true;
      const result = host.querySelector('#chair-result');
      result.innerHTML = `<p><b>${correct ? 'Correct.' : 'You chose “'+b.textContent+'”.'}</b> ${task.why}</p>
        <p class="note">Explain it in your own words. What switched positions, and which face did each methyl stay on?</p>
        <button class="pri" id="chair-next">${index < tasks.length-1 ? 'Try '+tasks[index+1].title : 'Practice again'}</button>`;
      result.querySelector('button').onclick = () => show((index+1)%tasks.length,true);
      host.querySelector('h2').focus();
    });
  };
  tabs.forEach((b,i) => b.onclick = () => show(i,true));
  show(0,false);
}
