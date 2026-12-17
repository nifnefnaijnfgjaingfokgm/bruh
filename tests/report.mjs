import assert from 'node:assert/strict';
export async function reportChecks(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const p = await ctx.newPage(), errors = [];
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  p.on('pageerror', e => errors.push(e.message));
  p.setDefaultTimeout(7500);
  try {
    await p.goto(base + '#/practice/set');
    await p.waitForSelector('#pform');
    await p.locator('[name=pk]').evaluateAll(els => els.forEach(e => e.checked = e.value === 'rank'));
    await p.selectOption('#pn', '10');
    await p.selectOption('#pmins', '15');
    await p.click('#pform .pri');
    await p.waitForSelector('[data-rk]');
    const attempt = () => p.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-exam-v1')));
    const initial = await attempt();
    for (const good of [false, true]) {
      const n = await p.locator('[data-rk]').count();
      for (let i = 0; i < n; i++) await p.click(`[data-rk="${good ? i : n - 1 - i}"]`);
      await p.click('#rcheck');
      await p.click(good ? '[data-g="1"]' : '[data-g="4"]');
    }
    const committed = await attempt();
    assert.equal(committed.answers[initial.ids[0]].result, 'miss');
    assert.equal(committed.answers[initial.ids[1]].result, 'right');
    await p.evaluate(() => {
      const key = 'hydride-seek-exam-v1', a = JSON.parse(localStorage.getItem(key));
      a.start -= a.limit; a.deadline -= a.limit;
      localStorage.setItem(key, JSON.stringify(a));
    });
    await p.reload();
    await p.waitForSelector('.exam-results');
    assert.match(await p.innerText('.exam-results'), /1 of 10 correct without help/);
    await p.locator('.exam-results summary').first().click();
    assert.match(await p.innerText('.exam-results'), /First mismatch at position 1/);
    const skipped = p.locator('.exam-results details').first().locator('li').filter({hasText: 'Not reached'}).filter({has: p.locator('[data-variant]')}).first();
    const id = await skipped.locator('[data-retry-item]').getAttribute('data-retry-item');
    assert(initial.ids.slice(2).includes(id));
    const variant = await skipped.locator('[data-variant]').getAttribute('data-variant');
    assert.notEqual(variant, id);
    await skipped.locator('[data-retry-item]').click();
    await p.waitForSelector('[data-rk]');
    const question = (await p.locator('[data-rk]').allTextContents()).sort();
    const cat = await p.innerText('.crumbs');
    assert(p.url().includes('/item/' + id + '/'));
    await p.click('#rshow'); await p.click('[data-g="4"]');
    await p.click('a:text("Return to results")');
    await p.waitForSelector('.exam-results');
    await p.reload();
    await p.waitForSelector('.exam-results');
    assert.match(await p.innerText('.exam-results'), /1 of 10 correct without help/);
    await p.locator('.exam-results summary').first().click();
    await skipped.locator('[data-variant]').click();
    await p.waitForSelector('[data-rk]');
    assert(p.url().includes('/item/' + variant + '/'));
    assert.equal(await p.innerText('.crumbs'), cat);
    assert.notDeepEqual((await p.locator('[data-rk]').allTextContents()).sort(), question);
    await p.goto(base + '#/practice/set');
    await p.click('[href^="#/results/"]');
    await p.waitForSelector('.exam-results');
    await p.locator('.exam-results summary').first().click();
    assert.match(await p.innerText('.exam-results'), /8 not reached/);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log('ok    one independent answer despite Again, first mismatch, eight omissions, exact retry, counterpart, reload and unchanged score');
  } finally { await ctx.close(); }
}
