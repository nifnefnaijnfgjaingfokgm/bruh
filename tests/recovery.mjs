import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { catalog } from '../js/catalog.js';

export async function recoveryChecks(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 375, height: 812 } });
  const p = await ctx.newPage(), errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'warning' && m.text().includes('Unable to render') && !m.text().includes('Unavailable: data/bio.json')) errors.push(m.text()); });
  p.setDefaultTimeout(8000);
  const target = { mechanisms: 'mech', rankings: 'rank', reactions: 'rxn', names: 'draw', reagents: 'reagents',
    fun: 'play', paths: 'path/7', trends: 'mix', notes: 'energy', spectra: 'spec', cards: 'review', practice: 'review' };
  let broken = '', requests;
  await ctx.route('**/*', route => {
    const url = route.request().url();
    if (!url.startsWith(base)) return route.abort();
    if (url === broken) return route.fulfill({ status: 503, body: '<h1>Unavailable</h1>' });
    if (requests) requests.add(url);
    return route.continue();
  });
  try {
    for (const [key, [, path]] of Object.entries(catalog)) {
      broken = base + path;
      await p.goto(base + '?test=' + key + '#/ch/1');
      const retry = p.locator(`[data-retry="${key}"]`);
      await retry.waitFor();
      if (key === 'guide') assert(await p.isVisible('a[href="p/index.html"]'));
      else {
        assert(await p.isVisible('[data-chquiz]'), 'Lesson lost with ' + key);
        await p.evaluate(() => location.hash = '#/');
        await p.waitForSelector('#sf');
        if (target[key]) {
          await p.evaluate(name => location.hash = '#/' + name, target[key]);
          await p.waitForSelector('#app h1:text("This activity is unavailable")');
          assert(!/All done/.test(await p.innerText('#app')));
        }
      }
      if (key === 'rankings') {
        await retry.click();
        await p.waitForSelector('[data-retry="rankings"]:enabled');
      }
      assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), key);
      broken = ''; requests = new Set();
      await retry.click();
      await retry.waitFor({ state: 'detached' });
      assert(requests.has(base + path), key);
      for (const [, other] of Object.values(catalog)) if (other !== path) assert(!requests.has(base + other), other);
      assert(!/This page could not open|is unavailable/.test(await p.innerText('#app')), key);
      requests = null;
    }
    console.log('ok    14 separate startup failures, working lesson fallback and targeted retries');
    broken = base + 'data/bio.json';
    await p.goto(base + '#/sugars');
    await p.waitForSelector('[data-retry=""]');
    broken = '';
    await p.click('[data-retry=""]');
    await p.locator('[data-retry=""]').waitFor({ state: 'detached' });
    assert.match(await p.innerText('#app'), /sugar/i);
    console.log('ok    optional page retries its own download');
    await p.goto(base + '?storage#/ch/1');
    await p.waitForSelector('#markread');
    await p.evaluate(async () => {
      const put = Storage.prototype.setItem;
      window.failedKeys = ['hydride-seek-1','hydride-seek-log','hydride-seek-notebook'];
      Storage.prototype.setItem = function(k, v) {
        if (window.failedKeys.includes(k)) throw new DOMException('Full', 'QuotaExceededError');
        return put.call(this, k, v);
      };
      const log = await import('./js/log.js');
      for (let i = 0; i < 32; i++) log.add({ id: 'check' + i, kind: 'rank', score: 0 });
      log.flush();
    });
    await p.click('#markread');
    await p.evaluate(() => location.hash = '#/notebook');
    await p.click('#nbnew');
    await p.fill('#nbtarget', 'Cyclohexane');
    await p.fill('#nbdisc', 'Keep this entry');
    assert.match(await p.innerText('#nbsaved'), /Only in this tab/);
    const warning = p.locator('#storageNotice');
    for (const label of ['answer history','notebook','study progress']) assert((await warning.innerText()).includes(label));
    const [file] = await Promise.all([p.waitForEvent('download'), p.click('#backupNow')]);
    const backup = JSON.parse(await readFile(await file.path(), 'utf8'));
    assert.equal(backup.notebook.entries[0].disc, 'Keep this entry');
    assert.equal(backup.log.e.length, 32);
    assert.equal(backup.read[1], true);
    await p.evaluate(() => window.failedKeys = ['hydride-seek-log']);
    await p.click('#saveRetry');
    assert.match(await warning.innerText(), /answer history/);
    assert.doesNotMatch(await warning.innerText(), /notebook|study progress/);
    await p.evaluate(() => window.failedKeys = []);
    await p.click('#saveRetry');
    assert(!(await warning.isVisible()));
    await p.reload(); await p.waitForSelector('#nbtarget');
    assert.equal(await p.inputValue('#nbdisc'), 'Keep this entry');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-log')).e.length), 32);
    assert.deepEqual(errors, []);
    console.log('ok    export kept 32 answers, notebook and progress after quota failures, then recovered across reload');
    await p.evaluate(() => location.hash = '#/about');
    await p.waitForSelector('#pickBackup');
    const upload = json => p.setInputFiles('#import', { name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(json)) });
    await upload({ ...backup, cards: null });
    await p.waitForSelector('#datamsg:text("unsupported")');
    assert(!(await p.isVisible('#confirmImport')));
    const old = await p.evaluate(() => localStorage.getItem('hydride-seek-1'));
    const changed = structuredClone(backup);
    changed.log.e = changed.log.e.slice(-6);
    changed.notebook.entries[0].target = 'Cyclohexene';
    changed.read = { 2: true };
    await upload(changed);
    await p.waitForSelector('#confirmImport');
    assert.match(await p.innerText('#previewImport'), /1 notebook entries/);
    assert.equal(await p.evaluate(() => localStorage.getItem('hydride-seek-1')), old);
    await p.click('#cancelImport');
    assert.equal(await p.evaluate(() => localStorage.getItem('hydride-seek-1')), old);
    await upload(changed);
    await Promise.all([p.waitForEvent('load'), p.click('#confirmImport')]);
    await p.waitForSelector('#undoImport');
    const counts = () => p.evaluate(() => [
      JSON.parse(localStorage.getItem('hydride-seek-1')).read,
      JSON.parse(localStorage.getItem('hydride-seek-log')).e.length,
      JSON.parse(localStorage.getItem('hydride-seek-notebook')).entries[0].target
    ]);
    assert.deepEqual(await counts(), [{ 2: true }, 6, 'Cyclohexene']);
    await upload(changed);
    await p.click('#confirmImport');
    await p.waitForSelector('#datamsg:text("Already up to date")');
    assert.deepEqual(await counts(), [{ 2: true }, 6, 'Cyclohexene']);
    await p.click('#undoImport');
    await Promise.all([p.waitForEvent('load'), p.click('#confirmImport')]);
    await p.waitForSelector('#undoImport');
    assert.deepEqual(await counts(), [{ 1: true }, 32, 'Cyclohexane']);
    assert.deepEqual(errors, []);
    console.log('ok    malformed backup, preview, cancellation, confirmed replace, repeated import and one-step undo');
  } finally { await ctx.close(); }
}
