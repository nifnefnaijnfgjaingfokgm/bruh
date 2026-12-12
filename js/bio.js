// Sugars and Amino acids drills (lazy-loaded by app.js). Data: data/bio.json, built by tools/build_bio.py.
// The question logic is pure so tests can run it in Node; rendering takes helpers from app.js (ctx).

// ---------- amino acids: charge and isoelectric point ----------
const groups = aa => [
  { pka: aa.pka1, basic: false }, { pka: aa.pka2, basic: true },
  ...(aa.pkaR != null ? [{ pka: aa.pkaR, basic: aa.basicR }] : [])];
/** Average net charge at a pH (Henderson–Hasselbalch for each group). */
export function netCharge(aa, pH) {
  return groups(aa).reduce((q, g) => q + (g.basic ? 1 / (1 + 10 ** (pH - g.pka)) : -1 / (1 + 10 ** (g.pka - pH))), 0);
}
/** Isoelectric point: the average of the two pKa values on either side of the neutral form. */
export function pI(aa) {
  const gs = groups(aa), pk = gs.map(g => g.pka).sort((a, b) => a - b), nb = gs.filter(g => g.basic).length;
  // Fully protonated, the charge is +nb; each deprotonation (lowest pKa first) takes away one.
  return Math.round((pk[nb - 1] + pk[nb]) / 2 * 100) / 100;
}
/** A pI answer counts if it is within 0.1 of the calculated value. */
export const pIRight = (aa, x) => Number.isFinite(x) && Math.abs(x - pI(aa)) <= 0.1 + 1e-9;
/** pH values where every group is at least 1.5 units from its pKa, so the charge is clearly a whole number. */
export const clearPHs = aa => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].filter(pH => groups(aa).every(g => Math.abs(g.pka - pH) >= 1.5));
const sgn = q => (q > 0 ? '+' : q < 0 ? '−' : '') + Math.abs(q);

// Trypsin cuts after K or R, chymotrypsin after F, Y or W; neither cuts before P.
export function digest(seq, enzyme) {
  const after = enzyme === 'trypsin' ? 'KR' : 'FYW', out = []; let cur = '';
  for (let i = 0; i < seq.length; i++) { cur += seq[i]; if (after.includes(seq[i]) && i < seq.length - 1 && seq[i + 1] !== 'P') { out.push(cur); cur = ''; } }
  if (cur) out.push(cur);
  return out;
}

// ---------- sugars ----------
/** Carbon numbers of the stereocenters, top first. */
export const centers = s => s.sides.split('').map((_, i) => i + (s.kind === 'aldose' ? 2 : 3));
export const isD = s => s.sides.at(-1) === 'R';
export const typeName = s => (s.kind === 'aldose' ? 'aldo' : 'keto') + ['', '', '', 'tri', 'tetr', 'pent', 'hex'][s.n] + 'ose';
/** Fischer to Haworth: a group on the right points down, on the left up. */
export const haworthSide = side => side === 'R' ? 'down' : 'up';

const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];
const mix = (arr, rnd) => arr.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const choicesWith = (right, pool, k, rnd) => mix([right, ...mix([...new Set(pool)].filter(x => x !== right), rnd).slice(0, k - 1)], rnd);

/** One sugar question: { id, q, pic, choices, answer, why }. kind is optional. */
export function sugarQuestion(B, rnd = Math.random, kind) {
  const S = B.sugars, Dhex = S.filter(s => s.kind === 'aldose' && s.n === 6 && isD(s));
  kind ||= pick(['dl', 'dl', 'type', 'name', 'epimer', 'haworth', 'anomer', 'reducing', 'link'], rnd);
  if (kind === 'dl') { const s = pick(S, rnd), c = centers(s).at(-1);
    return { id: 'dl:' + s.id, q: 'Is this sugar D or L?', pic: { fischer: s }, choices: ['D', 'L'], answer: isD(s) ? 'D' : 'L',
      why: `Look at the stereocenter farthest from the carbonyl (C${c}). Its OH is on the ${isD(s) ? 'right, so it is D' : 'left, so it is L'}: ${s.name}. D and L say nothing about the sign of optical rotation.` }; }
  if (kind === 'type') { const s = pick(S, rnd), all = [...new Set(S.map(typeName))];
    return { id: 'type:' + s.id, q: 'Classify this sugar.', pic: { fischer: s }, choices: choicesWith(typeName(s), all, 4, rnd), answer: typeName(s),
      why: `${s.kind === 'aldose' ? 'An aldehyde at C1 makes it an aldose' : 'A ketone at C2 makes it a ketose'}, and it has ${s.n} carbons: ${typeName(s)} (${s.name}).` }; }
  if (kind === 'name') { const pool = pick([Dhex, S.filter(s => s.kind === 'aldose' && s.n === 5 && isD(s)), S.filter(s => s.kind === 'ketose' && s.n === 6 && isD(s))], rnd), s = pick(pool, rnd);
    return { id: 'name:' + s.id, q: 'Which sugar is this?', pic: { fischer: s }, choices: choicesWith(s.name, pool.map(x => x.name), 4, rnd), answer: s.name,
      why: `${s.name}: reading down, the OH groups on C${centers(s)[0]}–C${centers(s).at(-1)} are ${s.sides.split('').map(x => x === 'R' ? 'right' : 'left').join(', ')}.` }; }
  if (kind === 'epimer') { const pairs = [];
    for (const a of Dhex) for (const b of Dhex) { const d = [...a.sides].map((x, i) => x !== b.sides[i] ? i : -1).filter(i => i >= 0); if (a !== b && d.length === 1) pairs.push([a, b, d[0] + 2]); }
    const [a, b, c] = pick(pairs, rnd);
    return { id: `epi:${a.id}:${b.id}`, q: `${a.name} and ${b.name} are epimers. At which carbon do they differ?`, pic: { fischer2: [a, b] }, choices: ['C2', 'C3', 'C4', 'C5'], answer: 'C' + c,
      why: `Epimers differ at exactly one stereocenter. Here only the OH on C${c} switches sides.` }; }
  if (kind === 'haworth') { const s = pick(Dhex, rnd), k = Math.floor(rnd() * 3), c = k + 2, side = s.sides[k];
    return { id: `hw:${s.id}:${c}`, q: `In the Haworth projection of ${s.name} (pyranose), does the OH on C${c} point up or down?`, pic: { fischer: s }, choices: ['Up', 'Down'], answer: haworthSide(side) === 'up' ? 'Up' : 'Down',
      why: `In the Fischer projection that OH is on the ${side === 'R' ? 'right' : 'left'}. Right goes down and left goes up in a Haworth projection.` }; }
  if (kind === 'anomer') { const s = pick(Dhex, rnd), beta = rnd() < 0.5;
    return { id: `ano:${s.id}:${beta ? 'b' : 'a'}`, q: `Is this ${s.name.replace(/ose$/, 'opyranose')} α or β?`, pic: { haworth: s, beta }, choices: ['α', 'β'], answer: beta ? 'β' : 'α',
      why: `For a D sugar the CH₂OH on C5 points up. The anomeric OH on C1 points ${beta ? 'up too, the same side: β' : 'down, the opposite side: α'}.` }; }
  const d = pick(B.di, rnd);
  if (kind === 'reducing') return { id: 'red:' + d.id, q: `Is ${d.name} (${d.parts}, ${d.link}) a reducing sugar?`, choices: ['Reducing', 'Not reducing'], answer: d.reducing ? 'Reducing' : 'Not reducing', why: d.why };
  return { id: 'link:' + d.id, q: `${d.name[0].toUpperCase() + d.name.slice(1)} is ${d.parts}. Which glycosidic link joins them?`, choices: choicesWith(d.link, B.links, 4, rnd), answer: d.link, why: d.why };
}

const PEP = 'GAVLIMPFWSTCYNQDEKRH';
/** One amino acid or peptide question: { id, q, choices?, number?, answer, why }. */
export function aminoQuestion(B, rnd = Math.random, kind) {
  const A = B.amino, a = pick(A, rnd), cap = s => s[0].toUpperCase() + s.slice(1);
  kind ||= pick(['one', 'three', 'fromone', 'cls', 'charge', 'charge', 'pi', 'pi', 'nterm', 'cterm', 'trypsin', 'chymo', 'edman'], rnd);
  if (kind === 'one') return { id: 'one:' + a.one, q: `One-letter code for ${a.name}?`, choices: choicesWith(a.one, A.map(x => x.one), 4, rnd), answer: a.one, why: `${cap(a.name)} is ${a.three}, ${a.one}.` };
  if (kind === 'three') return { id: 'three:' + a.one, q: `Three-letter code for ${a.name}?`, choices: choicesWith(a.three, A.map(x => x.three), 4, rnd), answer: a.three, why: `${cap(a.name)} is ${a.three}, ${a.one}.` };
  if (kind === 'fromone') return { id: 'from:' + a.one, q: `Which amino acid is ${a.one}?`, choices: choicesWith(a.name, A.map(x => x.name), 4, rnd), answer: a.name, why: `${a.one} is ${a.name} (${a.three}).` };
  if (kind === 'cls') return { id: 'cls:' + a.one, q: `What kind of side chain does ${a.name} have?`, choices: Object.values(B.classes), answer: B.classes[a.cls],
    why: `${cap(a.name)}: ${B.classes[a.cls]}.${'FWY'.includes(a.one) ? ' Its side chain is also aromatic.' : ''}${a.one === 'H' ? ' Histidine’s side chain (pKa about 6.5) is only partly protonated at pH 7.' : ''}` };
  if (kind === 'charge') { const pH = pick(clearPHs(a), rnd), q = Math.round(netCharge(a, pH));
    return { id: `chg:${a.one}:${pH}`, q: `Net charge of ${a.name} at pH ${pH}?`, choices: ['+2', '+1', '0', '−1', '−2'], answer: sgn(q),
      why: `Each group is protonated when the pH is below its pKa. Here: α-COOH ${a.pka1} (${pH < a.pka1 ? 'COOH, 0' : 'COO⁻, −1'}), α-NH₃⁺ ${a.pka2} (${pH < a.pka2 ? 'NH₃⁺, +1' : 'NH₂, 0'})${a.pkaR != null ? `, side chain ${a.pkaR} (${pH < a.pkaR ? (a.basicR ? '+1' : '0') : (a.basicR ? '0' : '−1')})` : ''}. Total ${sgn(q)}.` }; }
  if (kind === 'pi') { const p = pI(a);
    return { id: 'pi:' + a.one, q: `Calculate the pI of ${a.name}. pKa values: α-COOH ${a.pka1}, α-NH₃⁺ ${a.pka2}${a.pkaR != null ? `, side chain ${a.pkaR}` : ''}.`, number: true, answer: p,
      why: `pI = ${p.toFixed(2)}: the average of the two pKa values on either side of the neutral form (${a.pkaR == null ? 'the α-COOH and α-NH₃⁺' : a.basicR ? 'the two highest, both nitrogen groups' : a.cls === 'acidic' ? 'the two acid groups' : 'the α-COOH and the next lowest'}). Answers within 0.1 count.` }; }
  const len = 3 + Math.floor(rnd() * 3), seq = Array.from({ length: len }, () => pick(A, rnd));
  const named = seq.map(x => x.three).join('-');
  if (kind === 'nterm') return { id: 'nterm', q: `In ${named}, which residue has the free amino group (the N terminus)?`, choices: [...new Set(seq.map(x => x.name))].length > 1 ? choicesWith(seq[0].name, seq.map(x => x.name), 4, rnd) : [seq[0].name, 'none of them'], answer: seq[0].name,
    why: 'Peptides are written from the N terminus (left) to the C terminus (right), so the first residue named has the free NH₃⁺.' };
  if (kind === 'cterm') { const one = seq.map(x => x.one).join('');
    return { id: 'cterm', q: `The peptide ${one} (one-letter codes): which residue has the free carboxyl group (the C terminus)?`, choices: [...new Set(seq.map(x => x.name))].length > 1 ? choicesWith(seq.at(-1).name, seq.map(x => x.name), 4, rnd) : [seq.at(-1).name, 'none of them'], answer: seq.at(-1).name,
      why: `Read from N to C, left to right: the last letter, ${seq.at(-1).one}, is ${seq.at(-1).name}, the C terminus.` }; }
  if (kind === 'edman') return { id: 'edman', q: `One cycle of Edman degradation on ${named} releases the PTH derivative of which amino acid?`, choices: [...new Set(seq.map(x => x.name))].length > 1 ? choicesWith(seq[0].name, seq.map(x => x.name), 4, rnd) : [seq[0].name, 'none of them'], answer: seq[0].name,
    why: 'Phenyl isothiocyanate reacts with the free N-terminal amino group, and acid cuts off only that first residue.' };
  // Digestion: a longer chain with at least one cutting site.
  const enz = kind === 'chymo' ? 'chymotrypsin' : 'trypsin', cut = enz === 'trypsin' ? 'KR' : 'FYW';
  let s = '';
  do { s = Array.from({ length: 8 }, () => pick(PEP.split(''), rnd)).join(''); } while (![...s.slice(0, -1)].some(c => cut.includes(c)));
  const parts = digest(s, enz), n = parts.length;
  return { id: enz, q: `How many pieces does ${enz} cut ${s} into?`, choices: Array.from({ length: 5 }, (_, i) => String(Math.max(1, n - 2) + i)), answer: String(n),
    why: `${enz === 'trypsin' ? 'Trypsin cuts after K and R' : 'Chymotrypsin cuts after F, Y and W'}, but not before P: ${parts.join(' + ')}.` };
}

// ---------- pictures ----------
const T = (x, y, s, cls = '', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${cls}">${s}</text>`;
export function fischerSvg(s, label = '') {
  const cs = centers(s), top = s.kind === 'aldose' ? 'CHO' : 'CH₂OH', rows = [], h = 34;
  let y = 30;
  rows.push(T(100, y, top));
  if (s.kind === 'ketose') { y += h; rows.push(`<line x1="100" y1="${y - h + 6}" x2="100" y2="${y - 12}"/>`, T(100, y, 'C=O')); }
  for (let i = 0; i < cs.length; i++) {
    y += h; const L = s.sides[i] === 'L';
    rows.push(`<line x1="100" y1="${y - h + 6}" x2="100" y2="${y + 14}"/><line x1="58" y1="${y - 4}" x2="142" y2="${y - 4}"/>`,
      T(L ? 52 : 148, y, 'OH', '', L ? 'end' : 'start'), T(L ? 148 : 52, y, 'H', '', L ? 'start' : 'end'), T(176, y, 'C' + cs[i], 'fnum', 'start'));
  }
  y += h; rows.push(T(100, y, 'CH₂OH'));
  return `<svg class="biosvg" viewBox="0 0 200 ${y + 14}" width="200" role="img" aria-label="Fischer projection${label ? ' of ' + label : ''}: ${s.kind === 'ketose' ? 'C=O at C2; ' : ''}${cs.map((c, i) => `C${c} OH on the ${s.sides[i] === 'R' ? 'right' : 'left'}`).join(', ')}">${rows.join('')}</svg>`;
}
/** Haworth projection of a D-aldohexopyranose; beta puts the anomeric OH up. */
export function haworthSvg(s, beta) {
  // Ring corners: O (back right), C1 (right), C2 (front right), C3 (front left), C4 (left), C5 (back left).
  const P = { O: [175, 70], C1: [215, 105], C2: [158, 135], C3: [105, 135], C4: [45, 105], C5: [74, 70] };
  const ring = ['O', 'C1', 'C2', 'C3', 'C4', 'C5', 'O'].map(k => P[k].join(',')).join(' ');
  const sub = (k, up, down) => { const [x, y] = P[k]; return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - 32}"/>${T(x, y - 37, up)}<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 32}"/>${T(x, y + 47, down)}`; };
  const at = (k, side) => haworthSide(side) === 'up' ? sub(k, 'OH', 'H') : sub(k, 'H', 'OH');
  const desc = `Haworth projection: CH₂OH on C5 up; OH on C1 ${beta ? 'up' : 'down'}; ${[2, 3, 4].map(c => `C${c} OH ${haworthSide(s.sides[c - 2])}`).join(', ')}`;
  return `<svg class="biosvg" viewBox="0 0 260 200" width="260" role="img" aria-label="${desc}"><polygon points="${ring}" class="hwring"/><polyline points="${P.C3.join(',')} ${P.C2.join(',')}" class="hwfront"/>
    ${T(P.O[0] + 2, P.O[1] - 6, 'O')}${sub('C5', 'CH₂OH', 'H')}${beta ? sub('C1', 'OH', 'H') : sub('C1', 'H', 'OH')}${at('C2', s.sides[0])}${at('C3', s.sides[1])}${at('C4', s.sides[2])}
    ${T(P.C1[0] + 14, P.C1[1] + 4, '1', 'fnum', 'start')}${T(P.C5[0] - 12, P.C5[1] + 4, '5', 'fnum', 'end')}</svg>`;
}
const picture = p => !p ? '' : p.fischer ? fischerSvg(p.fischer) : p.fischer2 ? `<div class="row">${p.fischer2.map(s => `<figure>${fischerSvg(s, s.name)}<figcaption>${s.name}</figcaption></figure>`).join('')}</div>` : haworthSvg(p.haworth, p.beta);

// ---------- drawing sugars on paper ----------
const bond = (a, b, cls = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"${cls ? ` class="${cls}"` : ''}/>`;
const poly = (pts, cls) => `<polyline points="${pts.map(p => p.join(',')).join(' ')}" class="${cls}"/>`;
const svg = (w, h, desc, body, y0 = 0) => `<svg class="biosvg" viewBox="0 ${y0} ${w} ${h}" width="${w}" role="img" aria-label="${desc}">${body}</svg>`;
// The ⁴C₁ chair: C4 is the tip that points up, C1 the tip that points down.
const CHAIR = { C4: [70, 80], C5: [132, 94], O: [204, 74], C1: [240, 118], C2: [178, 104], C3: [106, 124] };
const EQ = { C1: [33, -9], C2: [26, 30], C3: [-30, -5], C4: [-33, 9], C5: [-24, -30] }; // the equatorial direction at each carbon
const TIPUP = { C1: false, C2: true, C3: false, C4: true, C5: false }; // where the axial bond points
/** Axial or equatorial in the ⁴C₁ chair: an up group is axial only on a carbon whose axial bond points up. */
export const chairSpot = (c, up) => up === TIPUP['C' + c] ? 'axial' : 'equatorial';
/** Which way each group points on a D-aldohexopyranose: { 1, 2, 3, 4 } → true for up. */
export const pyranoseUps = (s, beta) => ({ 1: beta, 2: s.sides[0] === 'L', 3: s.sides[1] === 'L', 4: s.sides[2] === 'L' });
export function chairSvg(s, beta) {
  const ups = pyranoseUps(s, beta), P = CHAIR;
  const group = (c, up, t) => { const [x, y] = P['C' + c];
    if (chairSpot(c, up) === 'axial') { const d = up ? -1 : 1; return bond([x, y], [x, y + d * 34]) + T(x, y + (up ? -40 : 50), t); }
    const [dx, dy] = EQ['C' + c], right = dx > 0; return bond([x, y], [x + dx, y + dy]) + T(x + dx + (right ? 3 : -3), y + dy + (dy > 20 ? 12 : dy < -20 ? -3 : 5), t, '', right ? 'start' : 'end'); };
  return svg(330, 190, `Chair: CH₂OH equatorial; ${[1, 2, 3, 4].map(c => `C${c} OH ${chairSpot(c, ups[c])}, ${ups[c] ? 'up' : 'down'}`).join('; ')}`,
    poly(['C4', 'C5', 'O', 'C1', 'C2', 'C3', 'C4'].map(k => P[k]), '') + poly([P.C3, P.C2], 'hwfront') + `<circle cx="${P.O[0]}" cy="${P.O[1]}" r="10" class="biogap"/>` + T(P.O[0], P.O[1] + 5, 'O')
    + [1, 2, 3, 4].map(c => group(c, ups[c], 'OH')).join('') + bond(P.C5, [P.C5[0] - 24, P.C5[1] - 30]) + T(P.C5[0] - 20, P.C5[1] - 35, 'CH₂OH'));
}
const vert = (x, y, up, down) => bond([x, y], [x, y - 32]) + T(x, y - 37, up) + bond([x, y], [x, y + 32]) + T(x, y + 47, down);
/** Haworth projection of a D-furanose. Aldopentoses close C4–O to C1; D-ketohexoses close C5–O to C2. */
export function furanoseSvg(s, beta) {
  const P = [[130, 52], [200, 92], [154, 140], [106, 140], [60, 92]], keto = s.kind === 'ketose', a = keto ? 2 : 1, chain = keto ? 'CH₂OH' : 'H';
  const oh = side => haworthSide(side) === 'up' ? ['OH', 'H'] : ['H', 'OH'];
  return svg(270, 205, `Furanose: CH₂OH on C${a + 3} up; OH on C${a} ${beta ? 'up' : 'down'}; ${[0, 1].map(i => `C${a + 1 + i} OH ${haworthSide(s.sides[i])}`).join(', ')}`,
    poly([...P, P[0]], '') + poly([P[3], P[2]], 'hwfront') + `<circle cx="130" cy="52" r="10" class="biogap"/>` + T(130, 57, 'O')
    + vert(...P[1], ...(beta ? ['OH', chain] : [chain, 'OH'])) + vert(...P[2], ...oh(s.sides[0])) + vert(...P[3], ...oh(s.sides[1])) + vert(...P[4], 'CH₂OH', 'H')
    + T(P[1][0] + 12, P[1][1] + 5, String(a), 'fnum', 'start'));
}
/** Two D-aldohexopyranoses joined 1→4 as Haworth projections; b is the reducing end. */
export function disaccharideSvg(a, b, linkBeta, endBeta) {
  const ring = (s, dx, left) => {
    const P = { O: [175, 80], C1: [215, 115], C2: [158, 145], C3: [105, 145], C4: [45, 115], C5: [74, 80] }; for (const k in P) P[k] = [P[k][0] + dx, P[k][1]];
    const ups = pyranoseUps(s, left ? linkBeta : endBeta), oh = c => vert(...P['C' + c], ...(ups[c] ? ['OH', 'H'] : ['H', 'OH']));
    const tied = (c, up) => { const [x, y] = P['C' + c], d = up ? 1 : -1; return bond([x, y], [x, y + d * 32]) + T(x, y + (up ? 47 : -37), 'H'); }; // the link takes the other side
    return { P, ups, body: poly(['O', 'C1', 'C2', 'C3', 'C4', 'C5', 'O'].map(k => P[k]), '') + poly([P.C3, P.C2], 'hwfront') + `<circle cx="${P.O[0]}" cy="${P.O[1]}" r="10" class="biogap"/>` + T(P.O[0], P.O[1] + 5, 'O')
      + vert(...P.C5, 'CH₂OH', 'H') + oh(2) + oh(3) + (left ? oh(4) + tied(1, linkBeta) : oh(1) + tied(4, ups[4])) };
  };
  const L = ring(a, 0, true), R = ring(b, 250, false), [x1, y1] = L.P.C1, [x2, y2] = R.P.C4, u1 = linkBeta ? -36 : 36, u2 = R.ups[4] ? -36 : 36, ox = (x1 + x2) / 2, oy = y1 + (u1 + u2) / 2;
  return svg(510, 190, `${a.name} linked ${linkBeta ? 'β' : 'α'}(1→4) to ${b.name}, whose free anomeric OH points ${endBeta ? 'up (β)' : 'down (α)'}`,
    L.body + R.body + poly([[x1, y1], [x1, y1 + u1], [ox, oy], [x2, y2 + u2], [x2, y2]], 'biolink') + `<circle cx="${ox}" cy="${oy}" r="10" class="biogap"/>` + T(ox, oy + 5, 'O'), 20);
}
const ringName = (s, beta, kind) => `${beta ? 'β' : 'α'}-${s.name.replace(/ose$/, 'o' + kind)}`;
/** One thing to draw: { id, q, given (sugars shown as Fischer projections), svg, checks }. */
export function drawQuestion(B, rnd = Math.random, kind) {
  const find = id => B.sugars.find(s => s.id === id), beta = rnd() < 0.5, hex = B.sugars.filter(s => s.kind === 'aldose' && s.n === 6 && isD(s));
  const g = beta ? 'b' : 'a', dir = up => up ? 'up' : 'down';
  kind ||= pick(['chair', 'chair', 'di', 'di', 'furanose'], rnd);
  if (kind === 'chair') { const s = pick(hex, rnd), ups = pyranoseUps(s, beta);
    return { id: `draw:chair:${s.id}:${g}`, q: `Draw ${ringName(s, beta, 'pyranose')} as a chair, with CH₂OH equatorial.`, given: [s], svg: chairSvg(s, beta),
      checks: [`C1 OH: ${dir(beta)} (${beta ? 'β' : 'α'}), so ${chairSpot(1, beta)}.`, ...[2, 3, 4].map(c => `C${c} OH: ${ups[c] ? 'left' : 'right'} in the Fischer projection, so ${dir(ups[c])} and ${chairSpot(c, ups[c])}.`), 'The ring oxygen sits between C1 and C5.'] }; }
  if (kind === 'di') { const some = ['glucose', 'galactose', 'mannose'].map(find), a = pick(some, rnd), b = pick(some, rnd), end = rnd() < 0.5;
    return { id: `draw:di:${a.id}:${b.id}:${g}${end ? 'b' : 'a'}`, q: `Draw the ${end ? 'β' : 'α'} anomer of a disaccharide: ${a.name} joined ${beta ? 'β' : 'α'}(1→4) to ${b.name}. The first sugar is the nonreducing end.`, given: [...new Set([a, b])],
      svg: disaccharideSvg(a, b, beta, end), checks: [`The link uses C1 of ${a.name} and C4 of ${b.name}.`, `At C1 of ${a.name} the oxygen bond points ${dir(beta)} (${beta ? 'β' : 'α'}).`, `At C4 of ${b.name} it points ${dir(b.sides[2] === 'L')}, the same way its OH did.`, `The free OH on C1 of ${b.name} points ${dir(end)} (${end ? 'β' : 'α'}). That end is the reducing end.`] }; }
  const s = find(pick(['ribose', 'arabinose', 'xylose', 'fructose', 'fructose'], rnd)), c = s.kind === 'ketose' ? 2 : 1;
  return { id: `draw:fur:${s.id}:${g}`, q: `Draw ${ringName(s, beta, 'furanose')} as a Haworth projection.`, given: [s], svg: furanoseSvg(s, beta),
    checks: [`Five-membered ring: the oxygen joins C${c} and C${c + 3}.`, `C${c} OH: ${dir(beta)} (${beta ? 'β' : 'α'}).${c === 2 ? ' C1 (CH₂OH) is on the other side of C2.' : ''}`, ...[0, 1].map(i => `C${c + 1 + i} OH: ${s.sides[i] === 'R' ? 'right, so down' : 'left, so up'}.`), `CH₂OH on C${c + 3}: up, because it is a D sugar.`] };
}
let dr = null;
export function renderDraw(B, ctx) {
  const { esc, hySays, flagButton } = ctx; dr ||= { i: 0, score: 0, q: null, shown: false };
  if (dr.i >= 5) return `<h1>✏️ Draw sugars</h1>${hySays(`${dr.score} of 5 drawn right.`, dr.score === 5 ? 'wow' : 'happy', 64)}<div class="row"><button class="pri" id="dragain">Five more</button><a class="btn" href="#/sugars">Sugars drill</a></div>`;
  dr.q ||= drawQuestion(B); const q = dr.q;
  return `<p class="crumbs"><a href="#/ch/24">Topic 24</a> · Draw sugars · ${dr.i + 1} of 5</p>
    <div class="card"><p class="q">${esc(q.q)}</p><div class="biofig">${q.given.map(s => `<figure>${fischerSvg(s, s.name)}<figcaption>${s.name}</figcaption></figure>`).join('')}</div>
    ${dr.shown ? `<h2 id="dranswer" tabindex="-1">Compare with yours</h2><div class="biowide">${q.svg}</div><ul>${q.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ul>
      <p>Did every group match?</p><div class="row"><button class="pri" data-dr="1">Yes, all of it</button><button data-dr="0">No, I missed something</button>${flagButton('Draw sugars ' + q.id)}</div>`
    : `<p class="muted">Draw it on paper first.</p><div class="row"><button class="pri" id="drshow">Show the drawing</button></div>`}</div>`;
}
export function afterDraw(B, ctx) {
  const { app, show, Log } = ctx, on = (sel, f) => { const b = app.querySelector(sel); if (b) b.onclick = f; return b; };
  on('#dragain', () => { dr = null; show(); });
  on('#drshow', async () => { dr.shown = true; await show(); app.querySelector('#dranswer')?.focus(); });
  app.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => { const ok = b.dataset.dr === '1';
    Log.add({ id: 'sug:' + dr.q.id, kind: 'sugar', score: ok, given: ok ? 'right' : 'missed something', want: 'right' });
    if (ok) dr.score++; dr.i++; dr.q = null; dr.shown = false; show(); });
}

// ---------- pages ----------
const DRILLS = {
  sugars: { title: '🍬 Sugars', ch: 24, make: sugarQuestion, intro: 'Fischer and Haworth projections, D and L, α and β, epimers, reducing sugars and glycosidic links.', check: 'Sugars' },
  amino: { title: '🧬 Amino acids and peptides', ch: 25, make: aminoQuestion, intro: 'Codes, side-chain classes, charge at a given pH, isoelectric points, reading peptides, enzyme cuts and Edman degradation.', check: 'Amino' },
};
const state = {};
const LEN = 10;
export function render(which, B, ctx) {
  const d = DRILLS[which], st = state[which] ||= { i: 0, score: 0, q: null, given: null };
  const { esc, hySays, flagButton } = ctx;
  if (st.i >= LEN) return `<h1>${d.title}</h1>${hySays(`${st.score} of ${LEN} right.`, st.score === LEN ? 'wow' : 'happy', 64)}
    <div class="row"><button class="pri" id="bioagain">Ten more</button><a class="btn" href="#/ch/${d.ch}">Topic ${d.ch}</a></div>`;
  st.q ||= d.make(B);
  const q = st.q, done = st.given != null;
  const right = done && (q.number ? q.ok : st.given === q.answer);
  const body = q.number
    ? `<form id="bionum" class="row"><input id="bioval" type="number" step="0.01" inputmode="decimal" aria-label="pI" style="width:7rem"${done ? ' disabled' : ''}><button class="pri"${done ? ' disabled' : ''}>Check</button></form>`
    : `<div class="choices">${q.choices.map(c => `<button data-bio="${esc(c)}"${done ? ' disabled' : ''} class="${done && c === q.answer ? 'right' : done && c === st.given ? 'wrong' : ''}">${esc(c)}</button>`).join('')}</div>`;
  return `<p class="crumbs"><a href="#/ch/${d.ch}">Topic ${d.ch}</a> · ${d.title.slice(2)} · ${st.i + 1} of ${LEN}</p>
    ${st.i === 0 && !done ? `<p class="muted ins-small">${d.intro}${which === 'sugars' ? ' <a href="#/drawsugar">Draw sugars on paper</a>' : ''}</p>` : ''}
    <div class="card">${q.pic ? `<figure class="biofig">${picture(q.pic)}</figure>` : ''}<p class="q">${esc(q.q)}</p>${body}
      ${done ? `<p id="biores" class="${right ? 'ok' : 'no'}">${right ? '✓ Right.' : `✗ ${q.number ? `It's ${q.answer.toFixed(2)}.` : `It's ${esc(String(q.answer))}.`}`} ${esc(q.why)}</p>
        <div class="row"><button class="pri" id="bionext" aria-describedby="biores">Next →</button>${flagButton(`${d.check} ${q.id}`)}</div>` : ''}</div>
    ${which === 'amino' ? `<p class="note">${esc(B.cite)}</p>` : ''}`;
}
export function after(which, B, ctx) {
  const st = state[which], { app, show, Log } = ctx;
  const again = app.querySelector('#bioagain'); if (again) { again.onclick = () => { state[which] = null; show(); }; return; }
  const q = st?.q; if (!q) return;
  const log = (given, ok) => Log.add({ id: (which === 'sugars' ? 'sug:' : 'aa:') + q.id, kind: which === 'sugars' ? 'sugar' : 'amino', score: ok, given: String(given), want: String(q.answer) });
  app.querySelectorAll('[data-bio]').forEach(b => b.onclick = () => {
    if (st.given != null) return;
    st.given = b.dataset.bio; const ok = st.given === q.answer; if (ok) st.score++; log(st.given, ok); show();
  });
  const f = app.querySelector('#bionum');
  if (f && st.given == null) { const inp = app.querySelector('#bioval'); inp.focus();
    f.onsubmit = e => { e.preventDefault(); const x = parseFloat(inp.value); if (!Number.isFinite(x)) return;
      st.given = x; q.ok = Math.abs(x - q.answer) <= 0.1 + 1e-9; if (q.ok) st.score++; log(x, q.ok); show(); }; }
  const n = app.querySelector('#bionext'); if (n) { n.onclick = () => { st.i++; st.q = null; st.given = null; show(); }; n.focus(); }
}
