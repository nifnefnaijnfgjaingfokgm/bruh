// What tests/browser.mjs checks on this site: the pages to open, and a simulated answer log for Insights.
export const SITE_CHECKS = {
  pages: ['#/review', '#/ch/7', '#/reagents', '#/mech', '#/mech/sn2', '#/mech/sn2/watch', '#/about/checks', '#/rank', '#/rank/Acidity', '#/rxn', '#/rxn/predict/hbr', '#/practice', '#/aromatic', '#/mo', '#/energy', '#/ch/16', '#/ch/18', '#/mech/snar/watch', '#/roles', '#/ch/19', '#/ch/20', '#/mech/acetal/watch', '#/rxn/predict/nitrgrig', '#/sugars', '#/amino', '#/ch/21', '#/ch/22', '#/ch/24', '#/ch/25', '#/mech/robinson/watch', '#/mech/glycoside', '#/rxn/predict/robinson1', '#/name', '#/draw', '#/mol', '#/play', '#/play/daily', '#/play/rush', '#/play/pka', '#/ref', '#/glossary', '#/stats', '#/about'],
  insightsText: ['Rankings put the wrong way round'],
  weakness: /acidity/i,
  weakOn: ['#/', '#todayweak p'],
  // 900 answers over 8 days on the rankings and some reagents; the acidity rankings are missed far more often.
  seed: async () => {
    const { cardId } = await import(new URL('js/store.js', location.href).href); // from the page, wherever this runs
    const ranks = await fetch('data/rankings.json').then(r => r.json()), rg = await fetch('data/reagents.json').then(r => r.json());
    const items = [...ranks.map(x => ({ id: cardId('rank:' + x.id), kind: 'rank', acid: x.cat === 'Acidity', n: x.items.length })), ...rg.slice(0, 40).map(x => ({ id: cardId('What does this reagent do? ' + x.r), kind: 'g', r: x.r }))];
    // A fixed random seed. Adding content changes the draws; seed 11 gave an unusually weak sample once sprint 5's
    // rankings were added (z 1.7, against about 5 to 6 for other seeds), so the seed is 13.
    let s = 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const hard = items.map(() => (r() - 0.5) * 1.2), e = [], t0 = Date.now() - 9 * 864e5;
    for (let k = 0; k < 900; k++) {
      const i = Math.floor(r() * items.length), it = items[i], p = 1 / (1 + Math.exp(-(Math.log(0.15 / 0.85) + hard[i] + (it.acid ? 1.7 : 0)))), miss = r() < p;
      const t = t0 + Math.floor(k / 112) * 864e5 + (k % 112) * 20e3;
      if (it.kind === 'rank') { const order = [...Array(it.n).keys()]; if (miss) [order[0], order[1]] = [order[1], order[0]]; e.push([t, it.id, 'rank', miss ? 0 : 1, 9000, order.join(','), [...Array(it.n).keys()].join(',')]); }
      else e.push([t, it.id, 'g', miss ? 1 : 3, 4000, null, null, { st: 2 }]);
    }
    localStorage.setItem('hydride-seek-log', JSON.stringify({ v: 1, e }));
  },
};
