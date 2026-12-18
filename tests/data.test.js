// The study data: shapes the pages rely on, so a bad edit is caught before it goes live.
import { test, eq, ok, load } from './t.js';

test('data: every mechanism arrow starts and ends on an atom, lone pair or bond of its step', async () => {
  const m = await load('../data/mechanisms.json'), bad = [], ids = new Set();
  for (const x of m) {
    ok(!ids.has(x.id), 'unique id ' + x.id); ids.add(x.id); ok(x.title && x.kind && x.steps.length, 'fields of ' + x.id);
    x.steps.forEach((s, i) => {
      const atoms = new Set(s.atoms.map(a => a.id)), bonds = new Set(s.bonds.map(b => [b[0], b[1]].sort().join('-')));
      for (const b of s.bonds) if (!atoms.has(b[0]) || !atoms.has(b[1])) bad.push(`${x.id} step ${i + 1}: bond ${b}`);
      for (const end of s.arrows.flat()) {
        const okEnd = end.startsWith('lp:') ? atoms.has(end.slice(3)) : end.startsWith('b:') ? bonds.has(end.slice(2).split('-').sort().join('-')) : atoms.has(end);
        if (!okEnd) bad.push(`${x.id} step ${i + 1}: arrow end ${end}`);
      }
    });
  }
  eq(bad, []);
});

test('data: rankings, reactions and syntheses are complete', async () => {
  const r = await load('../data/rankings.json'), rx = await load('../data/reactions.json');
  eq(r.length, new Set(r.map(x => x.id)).size, 'unique ranking ids');
  ok(r.every(x => x.cat && x.q && x.why && x.items.length >= 3), 'every ranking has a category, a question, a reason and 3+ items');
  ok(rx.predict.every(x => x.id && x.start && x.reagents && x.keys.length && x.why), 'every prediction has a start, reagents, answer keys and a reason');
  for (const x of rx.synth) ok(x.steps.every(s => s.r && s.wrong.length >= 2 && !s.wrong.includes(s.r) && (s.mid || s.mname)), 'synthesis steps of ' + x.id + ' (a reagent, 2+ wrong choices, and a picture or name of what it makes)');
  const ids = [...rx.predict, ...rx.synth].map(x => x.id); eq(ids.length, new Set(ids).size, 'unique reaction ids (they are card ids)');
});

test('data: names, reagents and topic questions', async () => {
  const n = await load('../data/names.json'), g = await load('../data/reagents.json'), p = await load('../data/practice.json'), guide = await load('../guide/index.json');
  eq(n.filter(x => !/^[A-Z]{14}-[A-Z]{10}-[A-Z]$/.test(x.key)).map(x => x.name), [], 'every name has an InChIKey to check answers against');
  eq(g.length, new Set(g.map(x => x.r)).size, 'unique reagents (they are card ids)');
  const topics = new Set(guide.chapters.map(c => c.number));
  ok(g.every(x => x.does && topics.has(x.ch)), 'every reagent says what it does and belongs to a topic');
  ok(p.every(x => x.length === 3 && topics.has(x[0]) && x[1] && x[2]), 'every practice question has a topic, a question and an answer');
  ok(n.every(x => x.skill && topics.has(x.ch)), 'every name has a skill and a topic');
});

// Steps whose next picture is deliberately redrawn (a different resonance form), so the bonds
// the arrows make don't match it line for line. Each entry says why.
const REDRAWN = { 'acylium 2': 'the product is drawn as its C≡O⁺ resonance form' };

test('data: in each mechanism, the arrows of a step make and break the bonds the next step shows', async () => {
  const m = await load('../data/mechanisms.json'), bad = [];
  const key = (a, b) => [a, b].sort().join('-');
  const bondsOf = s => { const d = {}; for (const [a, b, o = 1] of s.bonds) d[key(a, b)] = (d[key(a, b)] || 0) + o; return d; };
  for (const x of m) x.steps.forEach((s, i) => {
    const nxt = x.steps[i + 1];
    if (!nxt || !s.arrows.length || REDRAWN[`${x.id} ${i + 1}`]) return;
    // An arrow from a bond to an atom outside it, or from a lone pair into a bond the pair's atom isn't in,
    // makes a bond to one of two atoms. Try every reading; the step passes if any one matches.
    // Any accepted answer (the main one or an alternative) may be the one that matches the next picture.
    const bump = (d, k, by) => { const e = { ...d }; e[k] = (e[k] || 0) + by; return e; };
    const readings = arrows => { let options = [bondsOf(s)];
    for (const [f, t] of arrows) {
      const next = [];
      for (const d of options) {
        if (f.startsWith('lp:')) {
          const a = f.slice(3);
          if (!t.startsWith('b:')) next.push(bump(d, key(a, t), 1));
          else { const [p, q] = t.slice(2).split('-'); if (a === p || a === q) next.push(bump(d, key(p, q), 1)); else next.push(bump(d, key(a, p), 1), bump(d, key(a, q), 1)); }
        } else {
          const [p, q] = f.slice(2).split('-'), base = bump(d, key(p, q), -1);
          if (t.startsWith('b:')) { const [r, u] = t.slice(2).split('-'); next.push(bump(base, key(r, u), 1)); }
          else if (t === p || t === q) next.push(base);
          else next.push(bump(base, key(p, t), 1), bump(base, key(q, t), 1));
        }
      }
      options = next;
    }
    return options; };
    const options = [s.arrows, ...(s.alts || [])].flatMap(readings);
    const common = new Set(nxt.atoms.map(a => a.id).filter(id => s.atoms.some(b => b.id === id)));
    const within = d => Object.fromEntries(Object.entries(d).filter(([k, v]) => v > 0 && k.split('-').every(id => common.has(id))));
    const want = JSON.stringify(Object.entries(within(bondsOf(nxt))).sort());
    if (!options.some(d => JSON.stringify(Object.entries(within(d)).sort()) === want)) bad.push(`${x.id} step ${i + 1}`);
  });
  eq(bad, []);
});

test('data: where a ranking shows numbers, they run in the order of the answer', async () => {
  const r = await load('../data/rankings.json'), bad = [];
  // The first number in a value that stands on its own ("pKa ≈ 4.8", "C1: +3", "≈ 10⁻⁵ %"), not part of a name like SN2 or C1.
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const num = v => {
    const m = String(v).replace(/−/g, '-').match(/(?:^|[\s≈:(~])([+-]?\d+(?:\.\d+)?)([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)?/);
    if (!m) return null;
    if (!m[2]) return Number(m[1]);
    const e = Number([...m[2]].filter(c => SUP.includes(c)).map(c => SUP.indexOf(c)).join(''));
    return Number(m[1]) ** (m[2][0] === '⁻' ? -e : e);
  };
  // Sets where the numbers shown are context, not the order itself; the "why" explains the difference.
  const NOT_BY_VALUE = {
    leavingg2: 'tosylate leaves faster than chloride although HCl is the stronger acid',
    leavingg3: 'hydroxide and methoxide are about equally bad leaving groups',
  };
  for (const x of r) {
    if (NOT_BY_VALUE[x.id]) continue;
    const v = x.items.map(i => num(i[1]));
    if (v.some(n => n === null)) continue;
    const up = v.every((n, i) => !i || n > v[i - 1]), down = v.every((n, i) => !i || n < v[i - 1]);
    if (!up && !down) bad.push(`${x.id}: ${v.join(', ')} is not in order`);
    // "Most acidic first" with pKa values must go up: a lower pKa is a stronger acid.
    if (/^most acidic/i.test(x.q) && x.items.every(i => /pKa/.test(i[1])) && !up) bad.push(`${x.id}: pKa should rise down the list`);
  }
  eq(bad, []);
});

test('data: a synthesis ends at its target, and no product is its own starting material', async () => {
  const rx = await load('../data/reactions.json');
  eq(rx.synth.filter(x => x.steps.at(-1).mid !== x.target).map(x => x.id), [], 'syntheses whose last step is not the target');
  eq(rx.predict.filter(x => x.keys.some(k => k.slice(0, 14) === x.startKey.slice(0, 14))).map(x => x.id), [], 'products equal to their starting material');
});

test('data: every mechanism and problem has its notes, and every ranking reason is a known factor', async () => {
  const [notes, mechs, rxn, ranks] = await Promise.all([load('../data/notes.json'), load('../data/mechanisms.json'), load('../data/reactions.json'), load('../data/rankings.json')]);
  for (const m of mechs) ok(notes.mech[m.id]?.conditions && notes.mech[m.id]?.whynot, 'notes for mechanism ' + m.id);
  for (const x of rxn.predict) ok(notes.predict[x.id], 'why-not note for ' + x.id);
  const ids = new Set(ranks.map(r => r.id));
  for (const [id, fs] of Object.entries(notes.rankwhy)) {
    ok(ids.has(id), 'ranking ' + id + ' exists');
    ok(fs.length && fs.every(f => notes.factors[f]), 'factors of ' + id + ' are known');
  }
  ok(Object.keys(notes.factors).length >= 5, 'enough factors to make a five-way choice');
});

test('data: aromatic drill items are well formed, and aromatic notation is never marked otherwise', async () => {
  const notes = await load('../data/notes.json');
  const seen = new Set();
  for (const a of notes.aromatic) {
    ok(!seen.has(a.id), 'unique id ' + a.id); seen.add(a.id);
    ok(['aromatic', 'antiaromatic', 'nonaromatic'].includes(a.answer), a.id + ' has a valid answer');
    ok(a.why.length > 20, a.id + ' explains itself');
    // Lowercase atoms in SMILES (c, n, o, s) mean the ring is written as aromatic.
    if (/[cnos]/.test(a.smiles.replace(/\[[^\]]*\]/g, ''))) eq(a.answer, 'aromatic', a.id + ' is written in aromatic notation');
  }
  for (const k of ['aromatic', 'antiaromatic', 'nonaromatic']) ok(notes.aromatic.some(a => a.answer === k), 'some items are ' + k);
});

test('data: every energy diagram has one clear answer to each of its questions', async () => {
  const notes = await load('../data/notes.json');
  ok(notes.energy.length >= 10, 'at least 10 diagrams');
  for (const pr of notes.energy) {
    const main = pr.paths[0], ts = main.filter(p => p[0] === 'TS');
    ok(main[0][0] === 'R' && main.at(-1)[0] === 'P', pr.id + ' starts with reactants and ends with products');
    for (let k = 1; k < main.length - 1; k++) {
      const [a, b, c] = [main[k - 1], main[k], main[k + 1]];
      if (b[0] === 'TS') ok(b[1] > a[1] && b[1] > c[1], pr.id + ': a transition state is a peak');
      if (b[0] === 'I') ok(b[1] < a[1] && b[1] < c[1], pr.id + ': an intermediate is a valley');
    }
    for (const q of pr.qs) {
      const [kind, arg] = q.split(':');
      ok(kind !== 'rds', 'peak height does not establish rate control');
      if (kind === 'peak') { const es = ts.map(t => t[1]).sort((x, y) => y - x); ok(es.length < 2 || es[0] - es[1] >= 5, pr.id + ': the highest peak stands out'); }
      if (kind === 'hammond') { const k = main.indexOf(ts[Number(arg) - 1]); ok(k > 0, pr.id + ': transition state ' + arg + ' exists');
        ok(Math.abs(Math.abs(main[k][1] - main[k - 1][1]) - Math.abs(main[k][1] - main[k + 1][1])) >= 10, pr.id + ': early or late is clear'); }
      if (kind === 'sign') ok(main.at(-1)[1] !== main[0][1], pr.id + ': not thermoneutral');
      if (kind === 'kin' || kind === 'thermo') {
        ok(pr.paths.length === 2, pr.id + ' has two paths');
        const tails = pr.paths.map(p => ({ ts: Math.max(...p.slice(pr.shared).filter(x => x[0] === 'TS').map(x => x[1])), e: p.at(-1)[1] }));
        ok(tails[0].ts !== tails[1].ts && tails[0].e !== tails[1].e, pr.id + ': barriers and product energies differ');
        ok((tails[0].ts < tails[1].ts) !== (tails[0].e < tails[1].e), pr.id + ': the kinetic and thermodynamic products are different products');
        for (let j = 0; j < pr.shared; j++) eq(pr.paths[1][j][1], pr.paths[0][j][1], pr.id + ': shared points match');
      }
    }
  }
});

test('data: aromatic π counts agree with the answers', async () => {
  const notes = await load('../data/notes.json');
  for (const a of notes.aromatic) if (a.pi != null && a.answer !== 'nonaromatic') eq(a.pi % 4 === 2 ? 'aromatic' : 'antiaromatic', a.answer, a.id + ': 4n + 2 or 4n');
});

// Sprint 4: the carbonyl block (topics 19 and 20, nitriles) and the reagent roles drill.
test('data: the carbonyl block meets its coverage targets', async () => {
  const [m, rx] = await Promise.all([load('../data/mechanisms.json'), load('../data/reactions.json')]);
  const carb = x => x.ch === 19 || x.ch === 20;
  ok(m.filter(carb).length >= 15, `carbonyl mechanisms: ${m.filter(carb).length} of 15`);
  ok(rx.predict.filter(carb).length >= 39, `carbonyl predict-the-product problems: ${rx.predict.filter(carb).length} of 39`);
  ok(rx.synth.filter(carb).length >= 9, `carbonyl syntheses: ${rx.synth.filter(carb).length} of 9`);
});

test('data: carbonyl products are neutral and can be drawn with the sketcher (C N O F Cl Br S)', async () => {
  const rx = await load('../data/reactions.json'), bad = [];
  const drawable = s => !/[[\]+]/.test(s) && /^(?:Cl|Br|[CNOSFcnos0-9=#()/\\@-])+$/.test(s);
  for (const x of rx.predict.filter(x => x.ch === 19 || x.ch === 20)) for (const s of [x.product, ...x.alts]) if (!drawable(s)) bad.push(`${x.id}: ${s}`);
  for (const x of rx.synth.filter(x => x.ch === 19 || x.ch === 20)) for (const st of x.steps) if (st.mid && !drawable(st.mid)) bad.push(`${x.id}: ${st.mid}`);
  eq(bad, []);
});

test('data: "Step k of n" in a mechanism matches its steps', async () => {
  const m = await load('../data/mechanisms.json'), bad = [];
  for (const x of m) {
    const n = x.steps.filter(s => s.arrows.length).length;
    x.steps.forEach((s, i) => { const k = s.note.match(/^Step (\d+) of (\d+)/); if (k && (+k[1] !== i + 1 || +k[2] !== n)) bad.push(`${x.id} step ${i + 1}: "${k[0]}"`); });
  }
  eq(bad, []);
});

const ROLES = ['Hydride reducing agent', 'Other reducing agent', 'Oxidizing agent', 'Strong base', 'Carbon nucleophile', 'Heteroatom nucleophile', 'Electrophile',
  'Acid or acid catalyst', 'Activating agent (makes a leaving group)', 'Protecting group (on or off)', 'Radical reagent', 'Cycloaddition partner', 'Metal catalyst for coupling'];
test('data: every reagent has a known role and its usual conditions, for the reagent roles drill', async () => {
  const g = await load('../data/reagents.json');
  ok(g.length >= 100, `${g.length} reagents`);
  eq(g.filter(x => !ROLES.includes(x.role)).map(x => x.r), [], 'reagents without a known role');
  eq(g.filter(x => !(typeof x.conditions === 'string' && x.conditions.length >= 8)).map(x => x.r), [], 'reagents without conditions');
  const org2 = g.filter(x => x.ch >= 16 && x.ch <= 25);
  ok(org2.length >= 50 && new Set(org2.map(x => x.role)).size >= 6, 'enough Org II reagents and roles for four-way choices');
});

test('data: every carbonyl ranking has its reasons for rank-and-justify', async () => {
  const [r, notes] = await Promise.all([load('../data/rankings.json'), load('../data/notes.json')]);
  const k = r.filter(x => x.cat === 'Carbonyls');
  ok(k.length >= 9, `${k.length} carbonyl rankings`);
  eq(k.filter(x => !notes.rankwhy[x.id]).map(x => x.id), [], 'carbonyl rankings without reasons');
});


// ---- Sprint 5: enolates, amines and biomolecules ----
test('data: the Org II coverage targets for enolates, amines, sugars and peptides are met', async () => {
  const [m, rx, r] = await Promise.all([load('../data/mechanisms.json'), load('../data/reactions.json'), load('../data/rankings.json')]);
  const count = (list, ch) => list.filter(x => x.ch === ch).length;
  ok(count(m, 21) >= 9 && count(rx.predict, 21) >= 18 && count(rx.synth, 21) >= 6, 'enolates: 9 mechanisms, 18 predict, 6 syntheses');
  ok(count(m, 22) >= 2 && count(rx.predict, 22) >= 9 && count(rx.synth, 22) >= 6, 'amines: 2 mechanisms, 9 predict, 6 syntheses');
  ok(count(m, 24) >= 2 && count(rx.predict, 24) >= 4, 'carbohydrates: 2 mechanisms, 4 predict');
  ok(count(m, 25) >= 1 && count(rx.predict, 25) >= 2, 'amino acids and peptides: 1 mechanism, 2 predict');
  for (const id of ['claisen', 'dieckmann', 'michael', 'robinson', 'e1cb', 'haloform', 'hofelim', 'redamin', 'glycoside', 'mutarot', 'dcc']) ok(m.some(x => x.id === id), 'mechanism ' + id);
  ok(r.filter(x => x.cat === 'α-H acidity').length >= 3 && r.filter(x => x.cat === 'Amine basicity').length >= 3, 'α-H acidity and amine basicity rankings');
});

test('data: new products are neutral and drawable with the sketcher (C N O F Cl Br S)', async () => {
  const rx = await load('../data/reactions.json');
  const NEW = ['claisen1', 'claisen2', 'crossclaisen', 'dieckmann1', 'dieckmann2', 'cuprate14', 'michael1', 'robinson1', 'claisenschmidt', 'intraaldol', 'alphabr', 'hvz', 'stork',
    'hofelim', 'redam1', 'redam2', 'amidelah', 'acetanil', 'nitrilelah', 'glycoside1', 'glucitol', 'gluconic', 'glucaric', 'bocgly', 'dccglygly', 'bocoff'];
  for (const id of NEW) {
    const x = rx.predict.find(p => p.id === id); ok(x, 'problem ' + id);
    ok(!/[+\-]\]|\[[^\]]*[+-]/.test(x.product), id + ' has no charges');
    const atoms = x.product.replace(/\[[^\]]*\]/g, '').replace(/Cl|Br/g, '').match(/[A-Za-z]/g) || [];
    eq(atoms.filter(a => !'CNOFScnos'.includes(a)), [], id + ' uses only C N O F Cl Br S');
  }
  const SY = ['s_hexanoic', 's_methylcyclohexanone3', 's_octalone', 's_acetone', 's_methylcyclopentanone', 's_butene', 's_phenethylamine', 's_methylbenzylamine'];
  for (const id of SY) ok(rx.synth.some(s => s.id === id), 'synthesis ' + id);
});

test('data: sugars drill: Fischer projections agree with their names, sizes and the D/L rule', async () => {
  const B = await load('../data/bio.json');
  const { sugarQuestion, isD, centers, typeName, haworthSide } = await import('../js/bio.js');
  eq(B.sugars.length, new Set(B.sugars.map(s => s.id)).size, 'unique sugar ids');
  ok(B.sugars.length >= 20, 'about 20 sugars');
  for (const s of B.sugars) {
    eq(s.sides.length, s.n - (s.kind === 'aldose' ? 2 : 3), s.id + ': one OH side per stereocenter');
    eq(isD(s) ? 'D' : 'L', s.name[0], s.id + ': D/L from the lowest stereocenter matches the name');
    eq(centers(s).at(-1), s.n - 1, s.id + ': the last stereocenter is the next-to-last carbon');
    ok(/^(aldo|keto)(tri|tetr|pent|hex)ose$/.test(typeName(s)), s.id + ' has a type');
  }
  // Enantiomers are mirror images: every OH flips.
  const flip = x => [...x].map(c => c === 'R' ? 'L' : 'R').join('');
  for (const s of B.sugars.filter(s => s.name.startsWith('L-'))) {
    const d = B.sugars.find(t => t.name === 'D-' + s.name.slice(2)); ok(d, 'D partner of ' + s.id); eq(s.sides, flip(d.sides), s.id + ' mirrors ' + d.id);
  }
  eq([haworthSide('R'), haworthSide('L')], ['down', 'up'], 'Fischer right = Haworth down');
  for (const d of B.di) { ok(B.links.includes(d.link), d.id + ' link is a known choice'); eq(d.reducing, !d.link.includes('↔'), d.id + ': reducing unless both anomeric carbons are linked'); }
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) { const q = sugarQuestion(B, r); ok(q.choices.includes(q.answer) && new Set(q.choices).size === q.choices.length && q.why, 'question ' + q.id + ' has its answer among distinct choices'); }
});

test('data: draw sugars: chairs match known shapes and every answer has a drawing and checks', async () => {
  const B = await load('../data/bio.json');
  const { drawQuestion, chairSpot, pyranoseUps } = await import('../js/bio.js');
  const axial = (id, beta) => { const u = pyranoseUps(B.sugars.find(s => s.id === id), beta); return [1, 2, 3, 4].filter(c => chairSpot(c, u[c]) === 'axial'); };
  eq(axial('glucose', true), [], 'β-D-glucose is all equatorial'); eq(axial('glucose', false), [1]);
  eq(axial('mannose', true), [2]); eq(axial('galactose', true), [4]); eq(axial('allose', true), [3]); eq(axial('galactose', false), [1, 4]); eq(axial('idose', true), [2, 3, 4]);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 500; i++) { const q = drawQuestion(B, r); ok(q.svg.startsWith('<svg') && !/NaN|undefined/.test(q.svg + q.q + q.checks.join()) && q.checks.length >= 4 && q.given.length, q.id); }
});

test('data: amino acid drill: pKa values are cited, pI comes from them, and charge questions are unambiguous', async () => {
  const B = await load('../data/bio.json');
  const { pI, pIRight, netCharge, clearPHs, digest, aminoQuestion } = await import('../js/bio.js');
  eq(B.amino.length, 20, '20 amino acids'); eq(new Set(B.amino.map(a => a.one)).size, 20, 'unique one-letter codes');
  ok(/Wikipedia/.test(B.cite) && /CC BY-SA/.test(B.cite), 'pKa values name a commercially usable source');
  for (const a of B.amino) {
    ok(a.pka1 < a.pka2, a.three + ': α-COOH is more acidic than α-NH₃⁺');
    ok(Math.abs(netCharge(a, pI(a))) < 0.05, a.three + ': net charge at the pI is about zero');
    ok(pIRight(a, pI(a) + 0.1) && pIRight(a, pI(a) - 0.1) && !pIRight(a, pI(a) + 0.15), a.three + ': answers within ±0.1 count');
    ok(clearPHs(a).length >= 2, a.three + ' has pH values for clear charge questions');
    for (const pH of clearPHs(a)) { const q = netCharge(a, pH); ok(Math.abs(q - Math.round(q)) < 0.05, `${a.three} at pH ${pH}: charge is a whole number`); }
  }
  const by = o => B.amino.find(a => a.one === o);
  for (const [o, want] of [['G', 6.065], ['D', 2.83], ['K', 9.73], ['H', 7.935]]) ok(Math.abs(pI(by(o)) - want) < 0.006, `pI of ${o} is the average of the right two pKa values`);
  eq(digest('AGKPRFKA', 'trypsin'), ['AGKPR', 'FK', 'A'], 'trypsin cuts after K and R but not before P');
  eq(digest('GFAWPYL', 'chymotrypsin'), ['GF', 'AWPY', 'L'], 'chymotrypsin cuts after F, Y and W but not before P');
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2000; i++) { const q = aminoQuestion(B, r); ok(q.number ? Number.isFinite(q.answer) : q.choices.includes(q.answer), 'question ' + q.id + ' has its answer'); }
});

// ---- Sprint 8: course maps, study plan, mock exams, functional groups, Build a molecule, contrast ----
test('data: sample course maps cover the site in its own order and carry nothing private', async () => {
  const D = await load('../data/course-maps.json'), guide = await load('../guide/index.json'), mechs = await load('../data/mechanisms.json'), ranks = await load('../data/rankings.json');
  const { parseMap } = await import('../js/course.js');
  const known = { chapters: new Set(guide.chapters.map(c => c.number)), mechs: new Set(mechs.map(m => m.id)), cats: new Set(ranks.map(r => r.cat)) };
  eq(D.maps.length, 2, 'two samples');
  const topics = D.maps.flatMap(m => m.lessons.flatMap(l => l.chapters));
  eq(topics, guide.chapters.map(c => c.number), 'every topic once, in the site order');
  eq([...new Set(D.maps.flatMap(m => m.lessons.flatMap(l => l.mechanisms)))].sort(), mechs.map(m => m.id).sort(), 'every mechanism is in a lesson');
  eq(Object.keys(D.rankCh).sort(), [...known.cats].sort(), 'every ranking category has a topic');
  for (const m of D.maps) {
    const { problems } = parseMap(m, known); eq(problems, [], m.id + ' reads cleanly');
    ok(m.sample && m.exams.length && m.exams.every(e => e.lessons.length), m.id + ' has exams that cover lessons');
  }
  ok(!/C342|Indiana|\bIU\b|Bloomington|syllabus|instructor/i.test(JSON.stringify(D)), 'no course-specific names in the samples');
});

test('course: imported maps are checked, and bad entries are left out with a note', async () => {
  const { parseMap, examRange, topicRange } = await import('../js/course.js');
  const known = { chapters: new Set([16, 17, 18]), mechs: new Set(['diels', 'eas']), cats: new Set(['Diels–Alder']) };
  const { map, problems } = parseMap({ title: '  My   course ', lessons: [
    { id: 'a', title: 'Dienes', date: '2027-01-12', chapters: [16, 99], mechanisms: ['diels', 'nope'], rankings: ['Diels–Alder'] },
    { id: 'a', title: 'Benzene', date: '2027-02-30', chapters: ['17'] }, { title: '' }],
    exams: [{ title: 'Exam 1', date: '2027-03-01', lessons: ['a', 'L2', 'zz'] }] }, known);
  eq(map.title, 'My course');
  eq(map.lessons.map(l => [l.id, l.title, l.date, l.chapters, l.mechanisms, l.rankings]), [['a', 'Dienes', '2027-01-12', [16], ['diels'], ['Diels–Alder']], ['L2', 'Benzene', '', [17], [], []], ['L3', 'Lesson 3', '', [], [], []]]);
  eq(map.exams, [{ title: 'Exam 1', date: '2027-03-01', lessons: ['a', 'L2'] }]);
  eq(problems.length, 5, 'topic 99, mechanism nope, the repeated id, the bad date and lesson zz: ' + problems.join(' | '));
  let threw = 0; for (const bad of [null, [], {}, { lessons: [] }, 'x']) { try { parseMap(bad, known); } catch { threw++; } }
  eq(threw, 5, 'files that are not course maps are refused');
  const r = examRange(map, map.exams[0]); eq([[...r.chapters], [...r.mechs], [...r.cats]], [[16, 17], ['diels'], ['Diels–Alder']]);
  const t = topicRange([19, 20, 21], { Carbonyls: 20, Acidity: 3, 'α-H acidity': 21 }); eq([[...t.chapters], [...t.cats].sort()], [[19, 20, 21], ['Carbonyls', 'α-H acidity']]);
});

test('course: the study plan fits the minutes, keeps the last days for review, and respects drops and moves', async () => {
  const { makePlan, toICS, addDays } = await import('../js/course.js');
  const today = '2027-01-01', exam = '2027-01-11';
  const fresh = [...Array(40)].map((_, k) => ({ key: 'f' + k, kind: k % 5 === 0 ? 'mech' : 'rxn', ch: 19 + (k % 3), mins: k % 5 === 0 ? 6 : 2, ids: ['f' + k], label: 'item ' + k }));
  const reviews = [...Array(30)].map((_, k) => ({ id: 'r' + k, due: addDays('2026-12-30', k % 12) }));
  const p = makePlan({ today, exam, minutes: 30, reviews, fresh, weak: ['w1', 'w2'], secsPerReview: 12 });
  eq(p.span, 10); eq(p.days.length, 10); eq(p.days[0].date, today); eq(p.days[9].date, '2027-01-10');
  const placed = p.days.flatMap(d => d.blocks.flatMap(b => b.keys || [])).filter(k => k.startsWith('f'));
  eq(placed.length + p.unplaced.length, 40, 'each item once'); eq(new Set(placed).size, placed.length, 'no item twice');
  eq(p.unplaced.length, 0, 'everything fits in 30 min a day');
  ok(p.days.every(d => d.mins <= 30 + 6), 'no day goes far past the minutes: ' + p.days.map(d => d.mins));
  ok(p.days.slice(-2).every(d => !d.blocks.some(b => ['rxn', 'mech'].includes(b.kind))), 'the last two days have no new material');
  eq(p.days[0].blocks.find(b => b.kind === 'review').ids.length, 9, 'overdue reviews land on today');
  ok(p.days[0].blocks.some(b => b.kind === 'weak'), 'weak spots first');
  eq(p.days.flatMap(d => d.blocks).filter(b => b.kind === 'mock').map(b => b.form).sort(), ['A', 'B'], 'two mock exams');
  const q = makePlan({ today, exam, minutes: 30, reviews, fresh, dropped: { f0: 1, f1: 1, 'mock:A': 1 }, moved: { f2: '2027-01-08' } });
  ok(!q.days.some(d => d.blocks.some(b => b.keys?.includes('f0') || b.keys?.includes('f1'))), 'dropped items are gone');
  ok(q.days[7].blocks.some(b => b.keys?.includes('f2')), 'a moved item is on its new day');
  eq(q.days.flatMap(d => d.blocks).filter(b => b.kind === 'mock').length, 1, 'a dropped mock stays dropped');
  // A skipped day: the same work, worked out from the next day, still all fits or is reported.
  const s = makePlan({ today: '2027-01-02', exam, minutes: 30, reviews, fresh });
  eq(s.days.flatMap(d => d.blocks.flatMap(b => b.keys || [])).filter(k => k.startsWith('f')).length + s.unplaced.length, 40);
  const tight = makePlan({ today, exam, minutes: 10, fresh, mocks: false });
  ok(tight.unplaced.length > 0, 'too little time is reported, not hidden');
  eq(makePlan({ today, exam: today, minutes: 30, fresh }).days, [], 'no days when the exam is today');
  const ics = toICS(p.days, '20270101T120000Z');
  eq((ics.match(/BEGIN:VEVENT/g) || []).length, p.days.filter(d => d.blocks.length).length, 'one event a day');
  ok(ics.startsWith('BEGIN:VCALENDAR\r\n') && ics.endsWith('END:VCALENDAR\r\n'), 'calendar file framing');
  ok(ics.split('\r\n').every(l => new TextEncoder().encode(l).length <= 75 * 3), 'lines are folded');
  ok(ics.includes('DTSTART;VALUE=DATE:20270101') && ics.includes('DTEND;VALUE=DATE:20270102'), 'all-day events');
});

test('course: mock exam forms A and B share no item or mechanism, follow the blueprint and score by type', async () => {
  const { buildForms, BLUEPRINT, blueprintMax, mockScore } = await import('../js/course.js');
  eq(blueprintMax(), 100, 'a full form is out of 100 points');
  const mechs = await load('../data/mechanisms.json'), rx = await load('../data/reactions.json'), ranks = await load('../data/rankings.json');
  const inII = ch => ch >= 16 && ch <= 25;
  const pools = {
    mech: mechs.filter(m => inII(m.ch)).flatMap(m => m.steps.map((s, i) => ({ id: `${m.id}:${i}`, group: m.id, pri: m.steps.length >= 3 })).filter((_, i) => m.steps[i].arrows.length)),
    prod: rx.predict.filter(x => inII(x.ch)).map(x => ({ id: x.id, group: x.id, pri: !!x.stereo })),
    rank: ranks.filter(r => ['Aromatic rings', 'Carbonyls', 'α-H acidity', 'Amine basicity', 'Diels–Alder'].includes(r.cat)).map(r => ({ id: r.id, group: r.id })),
    synth: rx.synth.filter(x => inII(x.ch)).map(x => ({ id: x.id, group: x.id })),
    reag: [...Array(30)].map((_, k) => ({ id: 'g' + k, group: 'g' + k })), concept: [...Array(30)].map((_, k) => ({ id: 'q' + k, group: 'q' + k })),
  };
  const f = buildForms(pools, 'org2'), g = buildForms(pools, 'org2');
  eq(f, g, 'the same range always gives the same forms');
  const ids = x => x.map(i => i.id), groupOf = id => id.split(':')[0];
  eq(ids(f.A).filter(id => ids(f.B).includes(id)), [], 'no shared items');
  eq([...new Set(f.A.filter(x => x.sec === 'mech').map(x => groupOf(x.id)))].filter(m => f.B.some(x => x.sec === 'mech' && groupOf(x.id) === m)), [], 'no shared mechanism');
  for (const s of BLUEPRINT) for (const form of [f.A, f.B]) eq(form.filter(x => x.sec === s.id).length, s.n, `${s.id}: ${s.n} items in each form`);
  eq(new Set(f.A.filter(x => x.sec === 'mech').map(x => groupOf(x.id))).size, 4, 'four different mechanisms in form A');
  const first = new Map([[f.A[0].id, [0, f.A[0].id, 'm', 1]], [f.A[1].id, [0, f.A[1].id, 'm', 0]]]);
  const sc = mockScore(f.A, first, e => !e[3]);
  eq([sc.score, sc.max, sc.rows[0].right, sc.rows[0].missed, sc.rows[0].skipped], [6, 100, 1, 1, 2]);
});

const GROUP_CASES = [
  ['CCO', 'C2H6O', ['Alcohol']], ['CC(=O)O', 'C2H4O2', ['Carboxylic acid']], ['CC(=O)OC', 'C3H6O2', ['Ester']], ['CC=O', 'C2H4O', ['Aldehyde']],
  ['CC(C)=O', 'C3H6O', ['Ketone']], ['CC#N', 'C2H3N', ['Nitrile']], ['CCN', 'C2H7N', ['Primary amine']], ['CNC', 'C2H7N', ['Secondary amine']],
  ['CN(C)C', 'C3H9N', ['Tertiary amine']], ['Oc1ccccc1', 'C6H6O', ['Phenol', 'Aromatic ring']], ['C1=CC=CC=C1', 'C6H6', ['Aromatic ring']],
  ['C1=CC=C2C=CC=CC2=C1', 'C10H8', ['Aromatic ring']], ['CC(=O)Cl', 'C2H3ClO', ['Acid halide']], ['CC(=O)N', 'C2H5NO', ['Amide']],
  ['C1CO1', 'C2H4O', ['Epoxide']], ['CCOCC', 'C4H10O', ['Ether']], ['CC(=O)OC(C)=O', 'C4H6O3', ['Anhydride']],
  ['O=[N+]([O-])c1ccccc1', 'C6H5NO2', ['Aromatic ring', 'Nitro group']], ['c1ccncc1', 'C5H5N', ['Aromatic ring']], ['CC=CC', 'C4H8', ['Alkene']],
  ['CC#CC', 'C4H6', ['Alkyne']], ['CCBr', 'C2H5Br', ['Alkyl halide']], ['C=CBr', 'C2H3Br', ['Alkene', 'Aryl or vinyl halide']], ['C1=COC=C1', 'C4H4O', ['Aromatic ring']],
  ['c1ccsc1', 'C4H4S', ['Aromatic ring']], ['c1cc[nH]c1', 'C4H5N', ['Aromatic ring']], ['C1=CCC=C1', 'C5H6', ['Alkene']], ['O=C1C=CC(=O)C=C1', 'C6H4O2', ['Alkene', 'Ketone']],
  ['OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O', 'C6H12O6', ['Alcohol', 'Hemiacetal']], ['COC(C)OC', 'C4H10O2', ['Acetal']], ['CC(O)O', 'C2H6O2', ['Alcohol']],
  ['CC(=O)[O-]', 'C2H3O2−', ['Carboxylate']], ['[NH4+]', 'H4N+', []], ['Nc1ccccc1', 'C6H7N', ['Aromatic ring', 'Aromatic amine']], ['CCS', 'C2H6S', ['Thiol']],
  ['CSC', 'C2H6S', ['Sulfide']], ['CC=NC', 'C3H7N', ['Imine']], ['CCC', 'C3H8', []], ['ClC(Cl)Cl', 'CHCl3', ['Alkyl halide']],
];
test('groups: formulas and functional groups found from SMILES match hand-written answers', async () => {
  const { parseSmiles, formulaOf, formulaText, findGroups, spokenFormula, structAlt } = await import('../js/groups.js');
  const bad = [];
  for (const [smi, f, gs] of GROUP_CASES) {
    const m = parseSmiles(smi), got = [formulaText(formulaOf(m)), findGroups(m).sort()];
    if (JSON.stringify(got) !== JSON.stringify([f, [...gs].sort()])) bad.push(`${smi}: got ${JSON.stringify(got)}`);
  }
  eq(bad, []);
  eq(spokenFormula(formulaOf(parseSmiles('CCCCBr'))), '4 carbons, 9 hydrogens and 1 bromine');
  eq(structAlt('CCO', 'ethanol'), 'Structure of ethanol: 2 carbons, 6 hydrogens and 1 oxygen. SMILES CCO');
  for (const s of ['C1CC', 'C(C', 'CC)', '[Xx', 'C%1']) { let t = false; try { parseSmiles(s); } catch { t = true; } ok(t, 'bad SMILES ' + s + ' is refused'); }
});

test('groups: every structure on the site can be read, so every picture has a text alternative', async () => {
  const { parseSmiles, formulaOf } = await import('../js/groups.js');
  const rx = await load('../data/reactions.json'), names = await load('../data/names.json'), notes = await load('../data/notes.json'), build = await load('../data/build.json');
  const all = [...rx.predict.flatMap(x => [x.start, x.product]), ...rx.synth.flatMap(x => [x.start, x.target, ...x.steps.map(s => s.mid)]), ...names.map(n => n.smiles),
    ...(notes.aromatic || []).map(a => a.smiles), ...build.mols.map(m => m.smiles)].filter(Boolean);
  const bad = []; for (const s of all) { try { const f = formulaOf(parseSmiles(s)); if (!Object.keys(f.counts).length) bad.push(s); } catch (e) { bad.push(s + ': ' + e.message); } }
  eq(bad, []); ok(all.length > 400, `${all.length} structures read`);
});

test('data: Build a molecule: every molecule has a checked name, and its groups show up in its structure', async () => {
  const B = await load('../data/build.json'), guide = await load('../guide/index.json');
  const { parseSmiles, findGroups } = await import('../js/groups.js');
  const { candidates, exact, nextChoices } = await import('../js/build.js');
  const topics = new Set(guide.chapters.map(c => c.number));
  eq(B.mols.length, new Set(B.mols.map(m => m.name)).size, 'unique names'); eq(B.mols.length, new Set(B.mols.map(m => m.key)).size, 'one name per structure');
  ok(B.mols.length >= 100, 'about 100 molecules');
  const EXPECT = { OH: ['Alcohol', 'Phenol'], oxo: ['Ketone', 'Aldehyde'], CHO: ['Aldehyde'], acid: ['Carboxylic acid'], COOH: ['Carboxylic acid'], NH2: ['Primary amine', 'Aromatic amine'],
    Cl: ['Alkyl halide', 'Aryl or vinyl halide'], Br: ['Alkyl halide', 'Aryl or vinyl halide'], ene: ['Alkene'], yne: ['Alkyne'], NO2: ['Nitro group'], OMe: ['Ether'], CN: ['Nitrile'], acetyl: ['Ketone'], vinyl: ['Alkene'] };
  const bad = [];
  for (const m of B.mols) {
    if (!/^[A-Z]{14}-[A-Z]{10}-[A-Z]$/.test(m.key) || !topics.has(m.ch) || !B.parents.includes(m.parent)) bad.push(m.name + ': fields');
    const found = findGroups(parseSmiles(m.smiles));
    for (const [, g] of m.groups) { ok(B.groups[g], m.name + ' group ' + g); if (EXPECT[g] && !EXPECT[g].some(x => found.includes(x))) bad.push(`${m.name}: ${g} not found (${found})`); }
    if (m.parent === 'benzene' && !found.includes('Aromatic ring')) bad.push(m.name + ': no ring');
    ok(exact(B, { parent: m.parent, groups: m.groups }) === m, m.name + ' is reachable by its groups');
  }
  eq(bad, []);
  // Building step by step: every choice offered leads somewhere in the set.
  for (const p of B.parents) for (const g of nextChoices(B, { parent: p, groups: [] })) ok(candidates(B, { parent: p, groups: [g] }).length, `${p} + ${g}`);
});

test('accessibility: text, links, buttons and focus outlines meet WCAG AA contrast in every theme', async () => {
  const { loadText } = await import('./t.js');
  const css = await loadText('../style.css');
  const lum = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const themes = {};
  for (const m of css.matchAll(/(?:^|\n)(?::root,)?\[data-theme=(\w+)\]\{([^}]*)\}/g)) { const v = Object.fromEntries([...m[2].matchAll(/--([\w-]+):(#[0-9a-fA-F]{3,6})\b/g)].map(x => [x[1], x[2]])); if (v.ink) themes[m[1]] = v; }
  eq(Object.keys(themes).sort(), ['blueprint', 'chalkboard', 'contrast', 'fumehood', 'litmus', 'notebook', 'periodic'], 'seven themes');
  const PAIRS = [['ink', 'bg', 4.5], ['ink', 'card', 4.5], ['muted', 'card', 4.5], ['muted', 'bg', 4.5], ['acc', 'card', 4.5], ['acc', 'bg', 4.5], ['on-acc', 'acc', 4.5],
    ['bad', 'card', 4.5], ['good', 'card', 4.5], ['acc2', 'card', 3], ['acc2', 'bg', 3], ['ink', 'mark', 4.5], ['ink', 'hl', 4.5]];
  const bad = [];
  for (const [t, v] of Object.entries(themes)) for (const [a, b, min] of PAIRS) { const r = ratio(v[a], v[b]); if (r < min) bad.push(`${t}: ${a} on ${b} is ${r.toFixed(2)}, needs ${min}`); }
  // The color-blind-safe answer colors, on the lightest and darkest cards.
  for (const [c, bgs] of [['#0060a0', ['notebook', 'litmus', 'periodic', 'contrast']], ['#a84300', ['notebook', 'litmus', 'periodic', 'contrast']], ['#56b4e9', ['fumehood', 'chalkboard', 'blueprint']], ['#e69f00', ['fumehood', 'chalkboard', 'blueprint']]])
    for (const t of bgs) for (const k of ['card', 'bg']) if (ratio(c, themes[t][k]) < 4.5) bad.push(`color-blind ${c} on ${t} ${k}: ${ratio(c, themes[t][k]).toFixed(2)}`);
  eq(bad, []);
});

test('accessibility: arrows can be pushed from the keyboard', async () => {
  const { createMech } = await import('../js/mech.js');
  const m = (await load('../data/mechanisms.json')).find(x => x.id === 'sn2'), st = m.steps.find(s => s.arrows.length);
  const host = document.createElement('div'); document.body.append(host);
  let solved = false; const sim = createMech(host, st, { onSolved: () => { solved = true; } });
  const press = k => { const el = host.querySelector(`[data-k="${k}"]`); ok(el && el.getAttribute('tabindex') === '0' && el.getAttribute('aria-label'), 'focusable and named: ' + k); el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); };
  const norm = e => e.startsWith('b:') ? 'b:' + e.slice(2).split('-').sort().join('-') : e;
  for (const [f, t] of st.arrows) { press(norm(f)); ok(!host.querySelector('[data-k][aria-label^="Start"]'), 'only targets while an arrow is started'); press(norm(t)); }
  ok(/arrow/.test(host.querySelector('[aria-live]').textContent), 'the arrow is announced');
  const r = sim.check(); eq([r.right, r.wrong, r.missing], [st.arrows.length, 0, 0]); ok(solved, 'solved from the keyboard');
  host.remove();
}, { browser: true });
// ---- sprint 7: synthesis studio, open retrosynthesis, notebook ----
const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
test('data: every synthesis step has a family, stereochemistry, reasons, a failing alternative and a disconnection', async () => {
  const [D, rx, m] = await Promise.all([load('../data/synth.json'), load('../data/reactions.json'), load('../data/mechanisms.json')]);
  const { objChoices } = await import('../js/synth.js'), r = seeded(7), mechIds = new Set(m.map(x => x.id));
  for (const [k, f] of Object.entries(D.fams)) ok(f.label && (!f.mech || mechIds.has(f.mech)), `family ${k} has a label and a real mechanism link`);
  eq(Object.keys(D.steps).sort(), rx.synth.map(x => x.id).sort(), 'one entry per synthesis');
  for (const x of rx.synth) {
    const n = D.steps[x.id]; eq(n.length, x.steps.length, x.id + ': one note per step');
    n.forEach((st, i) => {
      const w = `${x.id} step ${i + 1}`;
      ok(st.f in D.fams && st.fd.length === 2 && new Set([st.f, ...st.fd]).size === 3 && st.fd.every(c => c in D.fams), w + ': family and two different wrong families');
      ok(st.s in D.stereo && st.sd.length === 2 && new Set([st.s, ...st.sd]).size === 3 && st.sd.every(c => c in D.stereo), w + ': stereochemistry and two different wrong outcomes');
      ok(/\.$/.test(st.why) && /\.$/.test(st.disc) && /\.$/.test(st.fail[1]), w + ': why, disconnection and failure reason are sentences');
      ok(x.steps[i].wrong.includes(st.fail[0]) && st.fail[0] !== x.steps[i].r, w + ': the failing alternative is one of the wrong choices');
      if (st.s === 'CIS' || st.s === 'TRANS') ok(/=/.test(x.steps[i].mid), w + ': an alkene geometry needs a C=C in the product');
      for (const which of ['f', 's']) { const c = objChoices(st, which, r); eq(c.length, 3, w); ok(c.includes(which === 'f' ? st.f : st.s), w + ' choices include the answer'); }
    });
  }
});

test('data: backward choices hold the real precursor and never another real precursor of that product', async () => {
  const rx = await load('../data/reactions.json'), { backChoices, precursorName } = await import('../js/synth.js'), r = seeded(9);
  for (const x of rx.synth) x.steps.forEach((st, k) => {
    const makers = new Set(); for (const s of rx.synth) s.steps.forEach((t, j) => { if (st.mid && t.mid === st.mid) makers.add(precursorName(s, j)); });
    for (let i = 0; i < 8; i++) {
      const c = backChoices(rx.synth, x, k, r), right = precursorName(x, k);
      ok(c.includes(right) && new Set(c).size === 3, `${x.id} step ${k + 1}: three different choices with the precursor`);
      eq(c.filter(n => n !== right && (makers.has(n) || n === st.mname)), [], `${x.id} step ${k + 1}: no decoy is a real precursor`);
    }
  });
});

test('data: open retrosynthesis routes end at their targets, use offered cards and meet their constraints', async () => {
  const [D, rg] = await Promise.all([load('../data/synth.json'), load('../data/reagents.json')]);
  const { carbons } = await import('../js/synth.js'), names = new Set(rg.map(x => x.r));
  ok(D.retro.length >= 8 && D.retro.some(p => p.routes.length >= 3), 'at least 8 problems, one with three accepted routes');
  eq(D.retro.length, new Set(D.retro.map(p => p.id)).size, 'unique ids');
  eq(carbons('ClCC(=O)c1ccccc1'), 8, 'carbon count skips Cl');
  for (const p of D.retro) {
    ok(p.tkey.length === 14 && p.constraint && p.why && p.starts.length, p.id + ': target key, constraint, reason and starts');
    ok(p.cards.every(c => names.has(c)), p.id + ': every card is a reagent in the catalog');
    for (const s of p.starts) { eq(s.c, carbons(s.smi), p.id + ': carbon count of ' + s.name); ok(s.key.length === 14, p.id + ': start key'); if (p.maxC) ok(s.c <= p.maxC, `${p.id}: ${s.name} meets the carbon limit`); }
    if (!p.maxC) eq(p.starts.length, 1, p.id + ': a fixed start');
    for (const r of p.routes) {
      ok(p.starts.some(s => s.smi === r.start), p.id + ': each route starts from an allowed start');
      eq(r.steps.at(-1).key, p.tkey, p.id + ': each route ends at the target');
      for (const st of r.steps) {
        ok(st.key.length === 14 && st.mname && st.cards.length && st.cards.every(c => p.cards.includes(c)), `${p.id}: ${st.mname} has a key and offered cards`);
        ok(!/[+-]\]/.test(st.mid), `${p.id}: ${st.mname} is neutral, so it can be drawn`);
        eq((st.mid.replace(/Cl|Br/g, '').match(/[A-Za-z]/g) || []).filter(a => !'CNOFScnos'.includes(a)), [], `${p.id}: ${st.mname} uses only sketcher elements`);
      }
      ok(r.steps.every((st, i) => i === 0 || st.key !== r.steps[i - 1].key), p.id + ': every step changes something');
    }
  }
});

test('studio: an open retrosynthesis step is judged against the key, and nothing outside it is wrong', async () => {
  const D = await load('../data/synth.json'), { judgeStep } = await import('../js/synth.js');
  const p = D.retro.find(x => x.id === 'ro_hexanone3'), [r1, r2] = p.routes, yne = r1.steps[0], ol = r2.steps[0];
  eq(judgeStep(p, r1.start, [], yne.cards[0], yne.key).v, 'key', 'the first step of route 1');
  eq(judgeStep(p, r1.start, [], 'PCC in CH₂Cl₂', yne.key).v, 'card', 'right intermediate, another card');
  eq(judgeStep(p, r1.start, [], yne.cards[0], p.tkey).v, 'skip', 'straight to the target from the start');
  eq(judgeStep(p, r1.start, [{ key: yne.key }], r1.steps[1].cards[0], p.tkey).v, 'key', 'the second step of route 1');
  eq(judgeStep(p, r1.start, [], yne.cards[0], 'AAAAAAAAAAAAAA').v, 'off', 'not in the key');
  eq(judgeStep(p, r1.start, [{ key: 'AAAAAAAAAAAAAA' }], r2.steps[1].cards[0], p.tkey).v, 'rejoin', 'back on a route after leaving it');
  eq(judgeStep(p, r2.start, [], ol.cards[0], ol.key).v, 'key', 'route 2 from its own start');
  for (const c of r2.steps[1].cards) eq(judgeStep(p, r2.start, [{ key: ol.key }], c, p.tkey).v, 'key', 'either oxidant is in the key: ' + c);
});

test('notebook: entries are cleaned up, and export as Markdown and as a review card', async () => {
  const { tidy, toMarkdown, toCard, reagentLinks, KEY } = await import('../js/notebook.js'), rg = await load('../data/reagents.json');
  ok(KEY.startsWith('hydride-seek-'), 'the storage key keeps the hydride-seek- prefix');
  const e = tidy({ target: 'acetophenone', smiles: 'CC(=O)c1ccccc1', disc: 'ring–C(=O) bond: acylation\n', strategy: 'Acylation stops after one.', steps: [{ p: 'benzene', note: 'starting material' }, { r: 'CH₃COCl, AlCl₃', p: 'acetophenone', fam: 'EAS', mech: 'acylium', x: 'dropped' }] });
  ok(e.id && e.t && e.u, 'an id and times'); eq(Object.keys(e.steps[1]).sort(), ['fam', 'mech', 'note', 'p', 'r'], 'only known step fields');
  eq(tidy({ target: 'x'.repeat(500), steps: Array(40).fill({}) }).target.length, 200, 'long text is clipped'); eq(tidy({ target: 'x', steps: Array(40).fill({}) }).steps.length, 30, 'at most 30 steps');
  const md = toMarkdown(e, { fam: { EAS: 'Electrophilic aromatic substitution' }, mech: { acylium: 'Making an acylium ion' } });
  for (const want of ['## acetophenone', '### Disconnections', '- ring–C(=O) bond: acylation', '### Route', '2. CH₃COCl, AlCl₃ → acetophenone (Electrophilic aromatic substitution; Making an acylium ion)', '### Strategy', 'not checked by a chemist']) ok(md.includes(want), 'Markdown has ' + want);
  const c = toCard(e); eq(c.front, 'Plan a synthesis of acetophenone from benzene.'); ok(c.back.includes('CH₃COCl, AlCl₃ → acetophenone') && c.back.includes('Strategy'), 'the back has the route and the strategy');
  ok(reagentLinks('NaBH₄, CH₃OH', rg).some(r => r.r.startsWith('NaBH₄')), 'a reagent in the text links to the catalog');
});
