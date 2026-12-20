// Read-only verification. Do not turn a changed answer into an approval.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { keyFixture } from '../tests/key-fixture.js';
import { corrections } from '../js/corrections.js';
import { rankCardId } from '../js/course-cards.js';
import { decisions, issues } from '../js/review-ledger.js';
import { BLUEPRINT, spectralBlueprint } from '../js/course.js';

const {cards,guide,trends,register}=await keyFixture();
const decks=new Set([...BLUEPRINT,...spectralBlueprint].map(s=>s.deck));
const topics=new Set(guide.chapters.map(c=>c.number));
const ledger=new Map(), files=new Map();
const faults=[];
function source([path,label]){
  assert(label && path && !path.includes('..'));
  if (!files.has(path)) files.set(path,readFileSync(new URL('../'+path,import.meta.url),'utf8'));
  const text=files.get(path);
  assert(text.trim(),path);
  if (path.endsWith('.tsv')) assert(text.split('\n')[Number(label.split(' ')[1])-1]?.includes('\t'),label);
  if (path.endsWith('.json') && path!=='data/practice.json') assert(text.includes(label.split(' · ')[0]),path+' '+label);
}
function inspect(rec) {
  assert(rec && rec.id && rec.version && rec.scope?.trim() && rec.rationale?.trim(),rec?.id);
  assert(topics.has(rec.ch),'Missing teaching topic '+rec.id);
  source(rec.source);
  if (rec.linked) source(rec.linked.source);
  if (rec.rule) ledger.set(rec.rule.id,rec.rule.version);
  assert(!ledger.has(rec.id),'Duplicate item '+rec.id);
  ledger.set(rec.id,rec.version);
}
const mock=cards.filter(c=>decks.has(c.deck));
for (const card of mock) inspect(register.get(card.id));
const mixed=trends.flatMap(t=>t.items);
for (const item of mixed) inspect(register.mixed(item));
for (const correction of corrections) assert(ledger.has(rankCardId(correction.id)),correction.id);
for (const id of Object.keys(issues)) assert(ledger.has(id),'Unknown open question '+id);
for (const [id,event] of Object.entries(decisions)) {
  if (!ledger.has(id)) faults.push('Removed '+id);
  else if (event.version!==ledger.get(id)) faults.push('Changed '+id+' · previous '+event.version+' · current '+ledger.get(id));
}
for (const id of ledger.keys()) if (!Object.hasOwn(decisions,id)) faults.push('Unrecorded '+id+' · '+ledger.get(id));
if (process.argv.includes('--list')) console.log(JSON.stringify(Object.fromEntries(ledger),null,2));
else {
  console.log(mock.length,'mock items,',mixed.length,'mixed entries,',trends.length,'shared rules,',files.size,'source files');
  if (faults.length) { console.error(faults.join('\n')); process.exitCode=1; }
}
