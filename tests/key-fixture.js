import {load,loadText} from './t.js';
import {makeCards} from '../js/course-cards.js';
import {createRegister} from '../js/key-records.js';

export async function keyFixture(){
  const [guide,tsv,practice,reagents,MECHS,RXN,PATHS,RANKS,SPEC,notes,trends,maps] = await Promise.all([
    load('../guide/index.json'),loadText('../guide/flashcards.tsv'),...['practice','reagents','mechanisms','reactions','paths','rankings','spectra','notes','trends','course-maps'].map(k=>load('../data/'+k+'.json'))
  ]);
  guide.tsv=tsv.replace(/\r/g,'').split('\n').filter(Boolean);
  guide.practice=practice;
  const cards=makeCards({guide,reagents,MECHS,RXN,PATHS,RANKS,SPEC});
  return {cards,guide,mechanisms:MECHS,reagents,trends,notes,paths:PATHS,register:createRegister(cards,trends,notes,PATHS),maps};
}
