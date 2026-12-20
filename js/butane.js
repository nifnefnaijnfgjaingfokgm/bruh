// Fixed C2 -> C3 Newman projection. Relative energies at 60° intervals
// follow OpenStax Organic Chemistry §3.7. The curve is a teaching aid.
export const stops = [
  [0, 'Methyl eclipse', 19], [60, 'Gauche', 3.8], [120, 'Eclipsed', 16],
  [180, 'Anti', 0], [240, 'Eclipsed', 16], [300, 'Gauche', 3.8]
];
export function energy(degrees) {
  const step = ((degrees % 360 + 360) % 360) / 60, i = Math.floor(step);
  const a = stops[i][2], b = stops[(i+1)%6][2];
  return a + (b-a)*(1-Math.cos((step-i)*Math.PI))/2;
}
function point(angle, r) {
  const t = angle*Math.PI/180;
  return [145 + r*Math.sin(t), 145 - r*Math.cos(t)];
}
const state = d => d%60 ? 'Between stops' : stops[(d%360)/60][1];
export function projection(d) {
  const group = back => [0,120,240].map((offset,i) => {
    const angle = offset+(back ? d : 0), [x,y] = point(angle, back ? 117 : 78);
    const [x1,y1] = point(angle,back ? 34 : 0);
    const label = i ? 'H' : back ? 'C4' : 'C1';
    return `<g color="${back ? 'var(--acc)' : 'var(--ink)'}">
      <line x1="${x1}" y1="${y1}" x2="${x}" y2="${y}" stroke="currentColor" stroke-width="3.2" ${back ? 'stroke-dasharray="7 3"' : ''}/>
      <circle cx="${x}" cy="${y}" r="${i ? 11 : 17}" fill="var(--card)" stroke="currentColor" stroke-width="${i ? 0 : 1.7}"/>
      <text x="${x}" y="${y}" font-size="${i ? 16 : 17}" fill="currentColor" font-weight="${i ? 500 : 700}" dominant-baseline="central" text-anchor="middle">${label}</text></g>`;
  }).join('');
  return `<svg role="img" viewBox="0 0 290 290" aria-label="Butane viewed from C2 toward C3. The front methyl C1 points up. The rear methyl C4 is ${d} degrees clockwise from C1. The other two groups on each carbon are hydrogen.">
    <circle cx="145" cy="145" r="34" stroke="var(--acc)" stroke-width="3" fill="none"/>
    ${group(true)}${group(false)}<circle cx="145" cy="145" r="6" fill="currentColor"/></svg>`;
}
const xPos = d => 33+d*.9, yPos = k => 147-6.4*k;
const graph = () => `<svg class="but-curve" viewBox="0 0 382 178" role="img" aria-label="Relative energy curve for rotation around C2 to C3. See the six positions below for values.">
  ${[0,10,20].map(v=>`<line x1="33" x2="357" y1="${yPos(v)}" y2="${yPos(v)}" stroke="var(--line)"/><text x="24" y="${yPos(v)+4}" text-anchor="end">${v}</text>`).join('')}
  <polyline fill="none" stroke="var(--acc)" stroke-width="3.4" stroke-linejoin="round" points="${Array.from({length:121},(_,i)=>xPos(i*3)+','+yPos(energy(i*3))).join(' ')}"/>
  ${[0,60,120,180,240,300,360].map(d=>`<text x="${xPos(d)}" y="170" text-anchor="middle">${d}°</text><circle cx="${xPos(d)}" cy="${yPos(energy(d))}" r="3.5" fill="var(--acc)"/>`).join('')}
  <line id="but-mark" y1="10" y2="147" stroke="currentColor" stroke-dasharray="3 3"/>
  <circle id="but-dot" r="7" stroke="var(--card)" stroke-width="2" fill="var(--acc2)"/></svg>`;

export const render = () => `<p class="crumbs"><a href="#/ch/4">Topic 4</a> · Alkanes and cycloalkanes</p>
  <h1>Rotate butane</h1>
  <p>Look from <b>C2 toward C3</b> along the middle bond of CH₃–CH₂–CH₂–CH₃. Keep C2 fixed. How does turning the rear carbon change the energy?</p>
  <section class="card butane">
    <div class="but-legend"><span><b>Front · C2</b> carries C1 and two H</span><span><b>Back · C3</b> carries C4 and two H</span></div>
    <p class="note">C1 and C4 are the methyl groups. Solid bonds start at the dot, dashed bonds at the circle. The outer labels sit farther out for clarity.</p>
    <div class="but-pair">${[60,180].map(d=>`<figure>${projection(d)}<figcaption><b>${d}°</b><span hidden> · ${state(d)} · ${energy(d)} kJ/mol</span></figcaption></figure>`).join('')}</div>
    <fieldset id="but-predict"><legend>Which arrangement is lower in energy?</legend>
      <div class="row">${['60°','180°','Equal energy'].map(v=>`<button data-predict="${v}">${v}</button>`).join('')}</div></fieldset>
    <p id="but-answer" role="status"></p>
  </section>
  <section class="card butane" id="but-explore" hidden>
    <h2>Follow the rear methyl group</h2>
    <div class="but-work">
      <div id="but-structure"></div>
      <div><h3>Energy relative to anti · kJ/mol</h3>${graph()}
        <label for="but-angle">C1–C2–C3–C4 dihedral angle</label>
        <input type="range" min="0" max="360" step="1" id="but-angle" value="60">
        <p id="but-reading"></p>
      </div>
    </div>
    <p class="note">Drag or use the arrow keys for 1° changes. Choose any of the six positions to jump directly to it.</p>
    <div class="but-stops" role="group" aria-label="Six reference positions">${stops.map(([d,n,k])=>`<button data-angle="${d}"><b>${d}° · ${n}</b><br>${k} kJ/mol</button>`).join('')}</div>
    <p id="but-reason" aria-live="polite"></p>
    <details><summary>What does the curve measure?</summary>
      <p>Anti is the reference level. A higher point means a less stable arrangement of the same molecule. No bond breaks. The peaks describe the cost of rotating past eclipsing groups.</p>
      <p>The six values are rounded estimates from <a href="https://openstax.org/books/organic-chemistry/pages/3-7-conformations-of-other-alkanes">OpenStax Organic Chemistry §3.7</a>. Between them, a smooth curve illustrates the trend. Intermediate heights are interpolated.</p>
    </details>
  </section>
  <section class="card butane" id="but-transfer" hidden>
    <h2>Change your viewpoint</h2>
    <p>Hold the 60° conformation still. Walk around to look from C3 toward C2. Which methyl is attached to the front carbon now, and what happens to the energy?</p>
    <div class="row">${['C1 · same energy','C4 · same energy','C4 · lower energy'].map((v,i)=>`<button data-view="${i}">${v}</button>`).join('')}</div>
    <p role="status" id="but-explain"></p>
    <h3>Try a different bond</h3>
    <p>Now look along C1 toward C2 in the same molecule. Which groups start at the front dot?</p>
    <div class="row">${['Three hydrogens','Two hydrogens and a methyl','Two hydrogens and an ethyl'].map((v,i)=>`<button data-axis="${i}">${v}</button>`).join('')}</div>
    <p role="status" id="but-axis"></p>
    <div class="row"><a href="#/ch/4">Return to Topic 4</a><a href="#/chairs">Try a chair flip</a></div>
  </section>`;

export function mount() {
  const get = id => document.getElementById('but-'+id);
  const slider = get('angle'), buttons = document.querySelectorAll('[data-angle]');
  function update() {
    const d = Number(slider.value), k = energy(d);
    const name = state(d), reading = `${d}° · ${name} · ${d%60 ? '≈ ' : ''}${Number(k.toFixed(1))} kJ/mol`;
    slider.setAttribute('aria-valuetext',reading);
    get('reading').textContent = reading;
    get('structure').innerHTML = projection(d);
    get('dot').setAttribute('cx',xPos(d)); get('dot').setAttribute('cy',yPos(k));
    for (const axis of ['x1','x2']) get('mark').setAttribute(axis,xPos(d));
    buttons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.angle) === d%360));
    get('reason').textContent = d%60 ? 'Follow C4. Only the rear groups turn. The relative energy rises as bonds approach alignment and falls as they stagger.'
      : k === 0 ? 'Anti is staggered. The methyl groups are opposite each other, minimizing crowding.'
      : k === 3.8 ? 'Gauche is staggered too. The two methyl groups are closer, so steric repulsion raises the energy.'
      : k === 19 ? 'The methyl groups line up. This is the most crowded eclipsed arrangement. A full turn returns to the same point.'
      : 'Each methyl eclipses a hydrogen. These eclipsing interactions cost energy, but less than a methyl–methyl eclipse.';
  }
  slider.oninput = update;
  buttons.forEach(b => b.onclick = () => { slider.value = b.dataset.angle; update(); });
  get('predict').querySelectorAll('button').forEach(b => b.onclick = () => {
    const correct = b.dataset.predict === '180°';
    get('answer').textContent = (correct ? 'Correct. ' : 'The lower point is 180°. ') +
      'Both are staggered. At 180° the methyl groups are farther apart. Gauche at 60° is about 3.8 kJ/mol higher than anti.';
    get('predict').hidden = true;
    document.querySelectorAll('.but-pair span').forEach(el => el.hidden = false);
    get('explore').hidden = get('transfer').hidden = false;
    update();
    get('answer').tabIndex = -1; get('answer').focus();
  });
  get('transfer').querySelectorAll('[data-axis]').forEach(b => b.onclick = () => {
    get('axis').textContent = [
      'Correct. C1 is a terminal CH₃. Its bond to C2 points along your line of sight, leaving three hydrogens at the front dot.',
      'That was the front group when you looked from C2 toward C3. Count the hydrogens on C1.',
      'Those are the groups on C2, the back carbon in this view. Follow the chain back to C1.'
    ][Number(b.dataset.axis)];
  });
  get('transfer').querySelectorAll('[data-view]').forEach(b => b.onclick = () => {
    get('explain').textContent = b.dataset.view === '1' ? 'Correct. C3 carries C4. Reversing the view exchanges front and back without rotating the bond or changing energy.'
      : b.dataset.view === '0' ? 'Trace the chain from the C3 end. Which terminal carbon is directly attached to C3?'
      : 'C4 is attached to the front carbon. Did you turn the bond or just move your eye?';
  });
}
