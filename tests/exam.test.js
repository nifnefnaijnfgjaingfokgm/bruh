import { test, eq, ok, load } from './t.js';
import { sectionPreview } from '../js/course.js';
import { arrowResult } from '../js/simulation.js';
import { rankingNote, keepReport } from '../js/answer-key.js';

test('mock: alternative arrow sets pass, incomplete sets or duplicated sources of credit do not', () => {
  const step = { arrows: [['lp:a','b:a-b'],['b:c-d','d']], alts: [[['lp:e','f']]] };
  ok(arrowResult(step, [['b:d-c','d'],['lp:a','b:b-a']]));
  ok(arrowResult(step, [['lp:e','f']]));
  ok(!arrowResult(step, [step.arrows[0], step.arrows[0]]));
  ok(!arrowResult(step, [step.arrows[0]]));
});

test('mock: actual point weights, short sections and unequal formats are distinguished', () => {
  const bp = [{ id: 'rank', n: 1, pts: 4 }, { id: 'prod', n: 1, pts: 6 }];
  const a = [{ sec: 'rank', id: 'a' }, { sec: 'prod', id: 'x' }];
  const b = [{ sec: 'rank', id: 'b' }];
  const cards = new Map([['a', { deck: 'rank', set: { cat: 'Acidity', items: [1,2] } }],
    ['b', { deck: 'rank', set: { cat: 'Acidity', items: [1,2] } }],
    ['x', { deck: 'rxn', x: { geometry: 'Z' } }], ['y', { deck: 'rxn', x: {} }]]);
  const [r, p] = sectionPreview({ A: a, B: b }, cards, bp);
  ok(r.matched && p.b.short && !p.matched);
  eq([r.a.points,r.a.share,r.b.share,p.b.points], [4,40,100,0]);
  b.push({ sec:'prod', id:'y' });
  ok(!sectionPreview({ A:a, B:b }, cards, bp)[1].matched);
});

test('answer key: limit saved first answers to three reports and explain the first wrong position', () => {
  const h = [];
  const answer = { result: 'miss', given: 'B > A' };
  for (let i = 0; i < 5; i++) {
    h.push({ n: 1 }); keepReport(h, { answers: { x: answer }, ids:['x'] });
  }
  answer.result = 'right';
  eq(h.map(x => x.report?.answers.x.result || ''), ['', '', 'miss', 'miss', 'miss']);
  const set = { items: [['A'],['B'],['C']] };
  ok(rankingNote(set,[0,2,1]).includes('position 2'));
  eq(rankingNote(set,[0,1,2]), '');
});

test('bromonium formation needs the second carbon–bromine bond in either complete drawing', async () => {
  const step = (await load('../data/mechanisms.json')).find(m => m.id === 'br2').steps[0];
  ok(!arrowResult(step, [['b:C1-C2','B1'],['b:B1-B2','B2']]));
  for (const t of ['C1','C2']) ok(arrowResult(step, [['b:C1-C2','B1'],['lp:B1',t],['b:B1-B2','B2']]));
});
