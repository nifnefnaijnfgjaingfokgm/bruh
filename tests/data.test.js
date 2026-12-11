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
      if (kind === 'rds') { const es = ts.map(t => t[1]).sort((x, y) => y - x); ok(es.length < 2 || es[0] - es[1] >= 5, pr.id + ': the highest peak stands out'); }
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
