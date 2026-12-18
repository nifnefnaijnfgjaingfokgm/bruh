import { test, ok, eq } from './t.js';
import { parseBackup, replaceProfile } from '../js/backup.js';

const sample = { cards: {}, flags: [], own: [], read: {}, hist: [], log: { v: 1, e: [] } };
const rejected = fn => { try { fn(); } catch { return true; } return false; };

test('backup: a previous unversioned file is recognized, invalid versions and broken sections are rejected', () => {
  const valid = parseBackup(JSON.stringify(sample));
  eq(valid.version, 1);
  eq(valid.notebook.entries, []);
  eq(parseBackup(JSON.stringify(valid)), valid);
  for (const bad of [{ version: 2 }, { format: 'unrelated' }, { cards: [] }, { cards: { a: null } },
    { log: { v: 1, e: [['bad']] } }, { notebook: {} }, { hist: [{}] }, { flags: [null] }, { own: [{}] }]) {
    ok(rejected(() => parseBackup(JSON.stringify({ ...valid, ...bad }))));
  }
});

test('backup: a failed write at any stage restores every original value, including the previous snapshot', () => {
  const old = parseBackup(JSON.stringify(sample));
  const next = { ...old, read: { 7: true } };
  for (const failAt of [1,2,3,4]) {
    const mem = new Map([['hydride-seek-1','old'], ['hydride-seek-before-import-v1','previous']]);
    let writes = 0;
    const storage = { getItem: k => mem.get(k) ?? null, removeItem: k => mem.delete(k),
      setItem: (k,v) => { if (++writes === failAt) throw new Error('Full'); mem.set(k,v); } };
    const before = [...mem.entries()];
    ok(rejected(() => replaceProfile(storage, old, next, JSON.stringify(['old',null,null]))));
    eq([...mem.entries()], before);
    ok(rejected(() => replaceProfile(storage, old, next, JSON.stringify(['stale',null,null]))));
    eq([...mem.entries()], before);
  }
});
test('backup: retain a planned scope but reject a damaged selection or budget',()=>{
  const scope = {chapters:[7,15],mechs:['sn2'],cats:[],label:'My midterm'};
  const plan = {scope,minutes:30,weekend:0,blocked:['2027-01-02'],mockDates:{B:'2027-01-04'}};
  const file = {...sample,plan,mockOpts:{scope,form:'B',timed:30}};
  eq(parseBackup(JSON.stringify(file)).plan,plan);
  for (const patch of [{weekend:-1},{scope:{...scope,mechs:{}}},{blocked:42},{revision:'bad'}]) {
    ok(rejected(()=>parseBackup(JSON.stringify({...file,plan:{...plan,...patch}}))));
  }
});
