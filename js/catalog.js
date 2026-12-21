// Only the lesson index is essential. Each other file can fail and be retried independently.
const list = value => Array.isArray(value) && value.length > 0;
const fields = (...keys) => value => keys.every(key => list(value?.[key]));
const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
export const catalog = {
  guide: ['Topic index', 'guide/index.json', null, fields('chapters', 'modules')],
  cards: ['Flashcards', 'guide/flashcards.tsv', '', text => text.trim().split('\n').every(row => row.includes('\t'))],
  practice: ['Extra questions', 'data/practice.json', [], value => list(value) && value.every(Array.isArray)],
  reagents: ['Reagents', 'data/reagents.json', [], list],
  names: ['Naming and drawing', 'data/names.json', [], list],
  fun: ['Games and daily challenges', 'data/fun.json', {
    motd: [['Ethanol', 'An alcohol with two carbon atoms.']], tips: ['Try a practice question before opening its answer.']
  }, fields('tips','motd','pka','groups','seek','isomers','memory')],
  mechanisms: ['Mechanisms', 'data/mechanisms.json', [], value => list(value) && value.every(m => list(m?.steps))],
  rankings: ['Rankings', 'data/rankings.json', [], value => list(value) && value.every(r => list(r?.items))],
  reactions: ['Reaction questions', 'data/reactions.json', { predict: [], synth: [] }, fields('predict', 'synth')],
  aliases: ['Card history links', 'data/aliases.json', {}, record],
  notes: ['Extra explanations and diagrams', 'data/notes.json', { mech: {}, predict: {} },
    value => record(value?.mech) && record(value?.predict) && fields('aromatic', 'energy')(value)],
  spectra: ['Spectra', 'data/spectra.json', [], list],
  paths: ['Guided paths', 'data/paths.json', { mols: {}, paths: [], pairs: [], picks: [] },
    value => record(value?.mols) && fields('paths', 'pairs', 'picks')(value)],
  trends: ['Mixed practice', 'data/trends.json', [], value => list(value) && value.every(t => list(t?.items))]
};

export async function requestFile(url, text = false, retry = false) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(url, { signal: controller.signal, cache: retry ? 'reload' : 'default' });
    if (!response.ok) throw new Error('Unavailable: ' + url);
    return await (text ? response.text() : response.json());
  } finally { clearTimeout(timer); }
}

export const missing = new Set();
const loaded = {};
const inFlight = new Map();
async function loadEntry(key) {
  const [, path, fallback, valid] = catalog[key];
  try {
    const value = await requestFile(path, key === 'cards', missing.has(key));
    if (!valid(value)) throw new Error('Incomplete data');
    loaded[key] = value;
    missing.delete(key);
  } catch {
    loaded[key] = fallback;
    missing.add(key);
  }
}
export async function loadCatalog(keys = Object.keys(catalog), reuse=false) {
  await Promise.all(keys.map(key=>{
    if (inFlight.has(key)) return inFlight.get(key);
    if (reuse && Object.hasOwn(loaded,key)) return;
    const pending=loadEntry(key).finally(()=>inFlight.delete(key));
    inFlight.set(key,pending);
    return pending;
  }));
  return loaded;
}

const sources = {
  guide: ['cards','practice'], reagent: ['reagents'], rxn: ['reactions'], synth: ['reactions'],
  rank: ['rankings'], mech: ['mechanisms'], pair: ['paths'], sid: ['spectra'], own: []
};
export const missingDecks = kinds => missingSources(kinds).filter(k => missing.has(k));
const review = Object.keys(sources);
const dependencies = {
  reagents: ['reagents'], name: ['names'], draw: ['names'], play: ['fun','names','reagents','cards','practice'],
  mech: ['mechanisms'], rank: ['rankings'], rxn: ['reactions'], spec: ['spectra'], energy: ['notes'], aromatic: ['notes'],
  roles: ['reagents'], studio: ['reactions','mechanisms'], retro: ['reactions','mechanisms'],
  path: ['paths','mechanisms'], mix: ['trends','paths','mechanisms','rankings','reactions'],
  mock: missingSources(['guide','reagent','mech','rank','rxn','synth'])
};
function missingSources(kinds) { return [...new Set(kinds.flatMap(k => sources[k] || []))]; }
export function requiredMissing(name, args) {
  if (missing.has('guide')) return ['guide'];
  if (name === 'spec' && args[0] === 'measured') return []; // Separate peak lists, independent of the structure bank.
  if (name === 'play' && ['study','rush','match'].includes(args[0])) return dependencies.reagents.filter(key => missing.has(key));
  if (name === 'review') return missingDecks(args[0] === 'deck' ? [args[1]] : review);
  return (dependencies[name] || []).filter(key => missing.has(key));
}
