// Which menu item each page belongs to. Every page needs one (tests/site.mjs checks).
const SECTION = Object.fromEntries(Object.entries({ '#/': ' review', '#/learn': 'learn ch path mol reagents ref glossary build search',
  '#/practice': 'practice workshop mix mech rxn studio retro notebook rank corrections spec name draw play aromatic mo energy changes chains butane chairs roles sugars drawsugar amino',
  '#/exams': 'exams mock plan course results', '#/stats': 'stats insights about feedback' }).flatMap(([h, names]) => names.split(' ').map(n => [n, h])));

export function sectionFor(name,args=[],mock=false) {
  if (name==='review' && args[0]==='practice') return mock?'#/exams':'#/practice';
  return Object.hasOwn(SECTION,name)?SECTION[name]:null;
}
function moleculeTitle(value) {
  try {return decodeURIComponent(value).replace(/^smiles:.*/, 'Your drawing');}
  catch {return 'Molecules';}
}
export function titleFor(name,args,{skills,PATHS,chapter,MECHS}) {
  const titles = { '': '',
    workshop:args[0]==='sheet'?'Printable worksheet':skills.find(s=>s.id===args[0])?.title || 'Guided lessons',
    learn: 'Learn',
    exams: 'Exams',
    mix: 'Mixed practice',
    path: PATHS.paths.find(p => p.ch === Number(args[0]))?.title,
    rxn: 'Reactions',
    ch: chapter(Number(args[0]))?.title,
    review: 'Review',
    results: 'Answer key',
    mol: args[0] ? moleculeTitle(args[0]) : 'Molecules',
    name: 'Naming drill',
    draw: 'Drawing drill',
    play: 'Play',
    mech: args[0] === 'intro' ? 'First steps with curved arrows' : args[0] ? (MECHS?.find(m => m.id === args[0])?.title || 'Mechanism') : 'Arrow pushing',
    rank: 'Rank it', corrections: 'Answer key corrections',
    reagents: 'Reagents',
    stats: 'Progress',
    insights: 'Insights',
    search: 'Search',
    ref: 'Quick reference',
    glossary: 'Glossary',
    about: 'About',
    feedback: 'Feedback',
    practice: 'Practice',
    aromatic: 'Aromatic or not?',
    mo: 'π MO builder',
    energy: 'Energy diagrams',
    changes: 'What changed?',
    chains: 'Number the parent chain',
    butane: 'Rotate butane',
    chairs: 'Flip a chair',
    roles: 'Reagent roles',
    sugars: 'Sugars',
    drawsugar: 'Draw sugars',
    amino: 'Amino acids and peptides',
    course: 'Course map',
    plan: 'Study plan',
    mock: 'Mock exams',
    build: 'Build a molecule',
    studio: 'Synthesis studio',
    retro: 'Open retrosynthesis',
    notebook: 'Synthesis notebook',
    spec: 'Spectra' };
  return Object.hasOwn(titles,name)?titles[name]:'';
}
