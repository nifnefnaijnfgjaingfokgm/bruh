import { test, eq, ok, load, loadText } from './t.js';
import { newAttempt, commitAnswer, independent, expired, restoreAttempt } from '../js/attempt.js';
import { mockScore } from '../js/course.js';
import { wrong } from '../js/log.js';
import { checkProduct } from '../js/product.js';
import { matcher, searchKey } from '../js/search.js';
import * as SP from '../js/spec.js';

test('attempt: a rating cannot convert a reveal, hint or miss into independent credit', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const p = newAttempt(ids, { label: 'test', exam: true });
  for (const [i, code] of ['revealed','assisted','miss','right'].entries()) {
    ok(commitAnswer(p, ids[i], code, 'first'));
    ok(!commitAnswer(p, ids[i], 'right', 'retry'));
    eq(p.answers[ids[i]].given, 'first');
    for (const g of [1,2,3,4]) eq(wrong([0, ids[i], 'k', g, 0, null, null, { result: code }]), i !== 3);
  }
  const sc = mockScore(ids.map(id => ({ id, sec: 'rank' })), new Map(Object.entries(p.answers)), a => !independent(a));
  eq([sc.score, sc.max, sc.rows[0].skipped], [4, 20, 1]);
  eq(wrong([0, 'old', 'k', 4]), false);
});

test('attempt: resume preserves the roster, first observations, drafts and deadline', () => {
  const p = newAttempt(['b', 'a'], { mins: 1, label: 'exam' }, 2000);
  commitAnswer(p, 'b', 'miss', 'answer', 2100);
  p.index = 1; p.draft = { text: 'carbonyl', order: [1, 0] };
  const raw = JSON.stringify(p), cards = [{ id: 'a' }, { id: 'b' }];
  const r = restoreAttempt(raw, cards);
  eq(r.practice, p); eq(r.queue, [cards[0]]);
  ok(!expired(r.practice, 61999)); ok(expired(r.practice, 62000));
  ok(!commitAnswer(p, 'a', 'right', 'late', 62000));
  ok(!restoreAttempt(raw, [cards[0]])); ok(!restoreAttempt('{', cards));
  ok(!restoreAttempt(JSON.stringify({ ...p, version: 9 }), cards));
  ok(!expired(newAttempt(['a'], { exam: true }, 0), 999999));
});

test('products: 3-hexyne requires E or Z as well as connectivity', async () => {
  const rx = await load('../data/reactions.json');
  for (const [id, answer] of [['lindlar', 'Z'], ['nanh3', 'E']]) {
    const x = rx.predict.find(v => v.id === id);
    eq(x.geometry, answer); ok(!/not checked/.test(x.stereo));
    for (const g of ['E','Z',null]) eq(checkProduct(x, x.keys[0], g).correct, g === answer);
    ok(!checkProduct(x, x.startKey, answer).correct);
  }
});

test('products: local RDKit agrees with the connectivity key for every product and alternative', async () => {
  const rx = await load('../data/reactions.json'), rd = await SP.loadRDKit();
  for (const x of rx.predict) {
    const keys = [x.product, ...x.alts].map(s => SP.inchiKey(rd, s)?.slice(0, 14));
    eq(keys, x.keys.map(k => k.slice(0, 14)), x.id);
  }
  const d = rx.predict.find(x => x.id === 'dibal');
  ok(!checkProduct(d, SP.inchiKey(rd, 'CO')).correct);
  ok(checkProduct(d, SP.inchiKey(rd, 'CCCCCC=O')).correct);
  const i = rx.predict.find(x => x.id === 'diazoi');
  ok(checkProduct(i, SP.inchiKey(rd, 'IC1=CC=CC=C1')).correct);
});

test('spectra: styrene terminal hydrogens couple differently to the internal vinyl H', async () => {
  const rd = await SP.loadRDKit(), sig = SP.protonNMR(SP.readMol(rd,'C=Cc1ccccc1'));
  const cis = sig.find(s => s.cisToH === true), trans = sig.find(s => s.cisToH === false);
  ok(cis.J[0] < trans.J[0]);
  eq(sig.find(s => s.kind === 'vinyl' && s.n === 1 && s.cisToH === undefined).J, [trans.J[0], cis.J[0]]);
});

test('search: notation variants agree and charges and locants remain distinct', () => {
  for (const [a,b] of [['NaBH₄','NaBH4'],['SN₂','SN2'],['pKₐ','pKa'],['Diels–Alder','Diels-Alder'],['β','beta']]) {
    eq(searchKey(a), searchKey(b)); eq(matcher(b).highlight(a), '<mark>' + a + '</mark>');
  }
  ok(!matcher('Fe²⁺').test('Fe³⁺')); ok(!matcher('2-butanol').test('1-butanol'));
  eq(matcher('CO').highlight('<CO>'), '&lt;<mark>CO</mark>&gt;');
});

test('publishing: the static site includes all detailed guide sections without duplicating practice', async () => {
  const guide = await load('../guide/index.json');
  let total = 0;
  for (const c of guide.chapters) {
    const md = await loadText('../guide/' + c.markdown), page = await loadText('../p/topic/' + c.slug + '.html');
    const headings = [...md.matchAll(/^## (.+)$/gm)].map(m => m[1].trim()).filter(t => !['What to learn', 'Practice'].includes(t));
    for (const h of headings) ok(page.includes('>' + h + '</h2>'), c.title + ' ' + h);
    total += headings.length;
  }
  ok(total >= 42);
});

test('curriculum: the sugar rule covers glucose and fructose and is in the generator', async () => {
  const t = (await load('../data/trends.json')).find(t => t.id === 'sugarend');
  ok(/glucose.*C1.*aldehyde.*fructose.*C2.*ketone/i.test(t.rule));
  ok((await loadText('../tools/build_trends.py')).includes(t.rule));
});
