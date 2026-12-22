import assert from 'node:assert/strict';

export async function simulationChecks(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(10000);
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  p.on('pageerror', err => errors.push(err.message));
  p.on('dialog', d => d.accept());
  const read = () => p.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-exam-v1')));
  try {
    await p.goto(base + '#/mock');
    await p.selectOption('#mkmode', 'simulation');
    await p.click('#mkf button.pri');
    await p.waitForSelector('#simSubmit:enabled');
    const initial = await read();
    assert.equal(initial.ids.length, 23);
    for (const [index, item] of initial.mock.items.entries()) {
      await p.waitForSelector('#simSubmit:enabled');
      const section = item.sec;
      assert.equal(await p.locator('.key-record,.tie-note').count(),0);
      assert.equal((await read()).index, index);
      assert.equal(await p.locator('#mhint,#mshow,#rshow,#reveal,#pkhint,#pkshow,#syhint,#ans,[data-g]').count(), 0);
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), section + ' overflows');
      let skip = false;
      if (section === 'mech') {
        if (index) skip = true;
        else {
          // Populate a genuine saved arrow draft, then use the regular submission UI.
          await p.evaluate(async () => {
            const { cardId } = await import('./js/store.js');
            const k = 'hydride-seek-exam-v1', a = JSON.parse(localStorage.getItem(k));
            for (const m of await fetch('data/mechanisms.json').then(r => r.json())) m.steps.forEach((s,i) => {
              if (cardId('mech:' + m.id + ':' + i) === a.ids[0]) a.draft.arrows = s.arrows;
            });
            localStorage.setItem(k, JSON.stringify(a));
          });
          await p.reload();
          await p.waitForSelector('#simSubmit:enabled');
          assert.equal((await read()).deadline, initial.deadline);
          const before=(await read()).draft;
          await p.click('#mech details summary');
          await p.click('#mech [aria-label="Edit arrow 1"]');
          await p.click('#simSubmit');
          assert.match(await p.innerText('.electron-state'),/Keep original/);
          assert.deepEqual((await read()).draft,before);
          assert.equal((await read()).index,0);
          await p.click('#mech [data-back]');
          assert.equal(await p.locator('#mech .good,#mech .bad').count(),0);
        }
      } else if (section === 'spectra') {
        for (const group of await p.locator('#ev-fields fieldset').all()) await group.locator('input').first().check();
        const snapshot=(await read()).draft;
        await p.reload();await p.waitForSelector('#simSubmit:enabled');
        assert.deepEqual((await read()).draft,snapshot);
        assert.equal(await p.locator('#ev-fields input:checked').count(),4);
      } else if (section === 'prod') {
        await p.click('#pksk svg');
        await p.click('[data-t=nitro]');
        await p.locator('#pksk svg text:text-is("C")').click();
        const draft = (await read()).draft;
        assert.equal(draft.graph.atoms.filter(a => a.charge).length,2);
        await p.reload(); await p.waitForSelector('#simSubmit:enabled');
        assert.deepEqual((await read()).draft, draft);
        assert.equal(await p.locator('#pksk .sk-charge').count(), 2);
        if (await p.locator('[name=geometry]').count()) await p.locator('[name=geometry]').first().check();
      } else if (section === 'rank') {
        const n = await p.locator('[data-rk]').count();
        for (let i = 0; i < n; i++) await p.click(`[data-rk="${i}"]`);
      } else if (section === 'synth') {
        await p.locator('[data-route]').evaluateAll(els => els.forEach(el => {
          el.selectedIndex = 1; el.dispatchEvent(new Event('change'));
        }));
        const draft = (await read()).draft;
        await p.reload(); await p.waitForSelector('#simSubmit:enabled');
        assert.deepEqual((await read()).draft, draft);
      } else {
        await p.fill('#simText', 'Example written response ' + index);
        if (index === 15) {
          await p.reload(); await p.waitForSelector('#simText');
          assert.equal(await p.inputValue('#simText'), 'Example written response 15');
        }
      }
      await p.click(skip ? '#simSkip' : '#simSubmit');
      await p.waitForFunction(i => {
        const a = JSON.parse(localStorage.getItem('hydride-seek-exam-v1'));
        return !a || a.index > i;
      }, index);
    }
    await p.waitForSelector('#markWritten');
    const history = () => p.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-1')).practiceHist.at(-1));
    const first = await history();
    const fullKey = p.locator('.exam-results details').filter({has: p.locator('summary', {hasText: 'Full key'})});
    assert.deepEqual(await fullKey.locator('.key-record').evaluateAll(nodes => nodes.map(n => n.dataset.key)), initial.ids);
    assert.deepEqual(first.report.keyVersions,initial.keyVersions);
    assert.equal(first.report.answers[initial.ids[0]].result, 'right');
    assert.equal(first.mock.max, 76); assert.equal(first.mock.selfMax, 24);
    assert.equal(first.mock.selfScore, 0);
    assert.match(await p.innerText('.exam-results'), /3 omitted/);
    await p.click('[data-mark="1"]');
    await p.goto(base + '#/mock');
    await p.click('[href^="#/results/"]'); await p.waitForSelector('#markWritten');
    for (let i = 1; i < 8; i++) await p.click(i === 1 ? '[data-mark="0"]' : '[data-mark="1"]');
    await p.waitForSelector('#markWritten', { state: 'detached' });
    const last = await history();
    assert.equal(last.mock.selfScore, 22); assert.equal(last.mock.score, first.mock.score);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-1')).hist.length), 0);
    assert.equal(await read(), null);
    assert.deepEqual(errors, []);
    console.log('ok    23-question simulation, all sections in scope, saved drafts, no live hints, independent and written points kept separate');
  } finally { await ctx.close(); }
}
