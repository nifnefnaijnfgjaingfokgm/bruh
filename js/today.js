// Compact routing and scheduling metadata. Never feed a summary card to a grader.
import {cardId} from './card-id.js';

export function makeSummary({guide,cards,mechanisms,paths,trends,reagents}) {
  const topics={};
  for (const c of cards) (topics[c.ch || 0] ||= []).push(c.id);
  const data={
    topics,
    guide:{modules:guide.modules,chapters:guide.chapters.map(({number,module,title,objective})=>({number,module,title,objective}))},
    reagents:reagents.length,
    mechanisms:mechanisms.map(({id,title,steps})=>({id,title,count:steps.length})),
    paths:paths.paths.map(({ch,title})=>({ch,title})),
    trends:trends.map(({ch,items})=>({ch,items}))
  };
  return {format:1,revision:cardId(JSON.stringify(data)),data};
}

export function readSummary(file,own=[]) {
  const d=file?.data;
  if (file?.format!==1 || !d?.guide?.chapters?.length || !d.topics ||
      !d.trends?.length || !d.mechanisms?.length || !d.paths?.length ||
      file.revision!==cardId(JSON.stringify(d))) throw Error('Incomplete study summary');
  const cards=Object.entries(d.topics).flatMap(([ch,ids])=>ids.map(id=>({id,ch:Number(ch)})));
  const seen=new Set(cards.map(c=>c.id));
  for (const personal of own) {
    const id=cardId(personal.front);
    if (!seen.has(id)) cards.push({id,ch:personal.ch || 0});
    seen.add(id);
  }
  // Concept questions live in the mixed bank and have no review card.
  const concepts=new Set(d.trends.flatMap(t=>t.items.filter(id=>id.startsWith('concept:'))));
  return {...d,cards,hasQuestion:id=>concepts.has(id) || seen.has(cardId(id))};
}
