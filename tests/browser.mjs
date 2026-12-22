import { portableChecks } from './portable.mjs';
import { fieldChecks } from './field.mjs';
import { landingChecks, diagramChecks, revisionChecks } from './revisions.mjs';
import { measuredChecks } from './measured.mjs';
import { collectionChecks } from './collection.mjs';
import { discoveryChecks } from './discovery.mjs';
import { evidenceChecks } from './evidence.mjs';
import { workshopChecks } from './workshop.mjs';
import { tabChecks } from './tab-safety.mjs';
import { teachingChecks } from './teaching.mjs';
// Checks in a real browser (Chromium, through Playwright), run on GitHub on each upload:
//   1. tests/index.html: every test, in a browser;
//   2. the main pages open without errors;
//   3. Insights, given a simulated answer log with a weakness, finds it and draws every section.
// Run: npm install --no-save playwright && npx playwright install chromium && node tests/browser.mjs
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { offlineChecks } from './offline.mjs';
import { learningChecks } from './learning.mjs';
import { planningChecks } from './planning.mjs';
import { inspectChecks } from './inspect.mjs';
import { arrowChecks } from './arrows.mjs';
import { spatialChecks } from './spatial.mjs';
import { editorChecks } from './editor.mjs';
import { simulationChecks } from './simulation.mjs';
import { reportChecks } from './report.mjs';
import { recoveryChecks } from './recovery.mjs';
import { SITE_CHECKS } from './site.mjs';

const SITE = fileURLToPath(new URL('..', import.meta.url)), PORT = 8398, BASE = `http://127.0.0.1:${PORT}/`;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.md': 'text/markdown; charset=utf-8', '.tsv': 'text/plain; charset=utf-8', '.wasm': 'application/wasm' };
const server = createServer(async (req, res) => {
  let path = decodeURIComponent(new URL(req.url, BASE).pathname);
  if (path.endsWith('/')) path += 'index.html';
  const file = normalize(join(SITE, path));
  if (!file.startsWith(normalize(SITE))) { res.writeHead(403); return res.end(); }
  try { const body = await readFile(file); res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); res.end(body); }
  catch { res.writeHead(404); res.end(); }
}).listen(PORT, '127.0.0.1');
let failed = 0;
const annotate = msg => { if (process.env.GITHUB_ACTIONS) console.log('::error::' + String(msg).replace(/\r?\n/g, '%0A').slice(0, 1500)); };
const fail = msg => { failed++; console.log('FAIL  ' + msg); annotate(msg); };
process.on('unhandledRejection', e => { annotate('browser check crashed: ' + (e?.stack || e)); process.exit(1); });
let chromium;
try { ({ chromium } = await import('playwright')); } catch (e) { annotate('could not load Playwright: ' + (e?.stack || e)); process.exit(1); }
try {
  const browser = await chromium.launch();
  await portableChecks(browser);
  await inspectChecks(browser, BASE);
  await fieldChecks(browser, BASE);
  await measuredChecks(browser, BASE);
  await landingChecks(browser, BASE);
  await revisionChecks(browser, BASE);
  await diagramChecks(browser, BASE);
  await collectionChecks(browser, BASE);
  await evidenceChecks(browser, BASE);
  await discoveryChecks(browser, BASE);
  await workshopChecks(browser, BASE);
  await teachingChecks(browser, BASE);
  await tabChecks(browser, BASE);
  await offlineChecks(browser, BASE);
  await learningChecks(browser, BASE);
  await planningChecks(browser, BASE);
  await arrowChecks(browser, BASE);
  await spatialChecks(browser, BASE);
  await editorChecks(browser, BASE);
  await simulationChecks(browser, BASE);
  await reportChecks(browser, BASE);
  await recoveryChecks(browser, BASE);
  // 1. The test page.
  {
    const page = await browser.newPage();
    await page.goto(BASE + 'tests/');
    await page.waitForSelector('#summary', { timeout: 60000 });
    const results = await page.evaluate(() => window.testResults);
    for (const r of results) console.log(`${r.pass ? 'pass' : 'FAIL'}  ${r.name}${r.error ? '\n      ' + r.error.split('\n')[0] : ''}`);
    for (const r of results.filter(r => !r.pass)) fail(`test page: ${r.name}: ${(r.error || '').split('\n')[0]}`);
    await page.close();
  }
  // 2 and 3. The site itself. Requests to other sites (voices, stroke data, structure pictures) are blocked: the
  // pages must work without them.
  {
    const context = await browser.newContext(), page = await context.newPage(), errors = [];
    await context.route(u => !u.href.startsWith(BASE), r => r.abort());
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE);
    await page.waitForFunction(() => { const a = document.getElementById('app'); return a && a.children.length && !/^Loading/.test(a.textContent.trim()); }, null, { timeout: 30000 });
    for (const h of SITE_CHECKS.pages) { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(400); }
    if (errors.length) errors.forEach(e => fail(e)); else console.log('ok    no errors on the main pages');
    // Insights before there is enough data, then with a simulated log.
    await page.evaluate(() => { location.hash = '#/insights'; }); await page.waitForTimeout(500);
    if (!/Not enough answers/.test(await page.textContent('#app'))) fail('Insights with no answers should say there are not enough');
    await page.evaluate(SITE_CHECKS.seed);
    await page.reload(); await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/stats'; }); await page.waitForTimeout(300);
    await page.evaluate(() => { location.hash = '#/insights'; });
    await page.waitForSelector('.ins-pat', { timeout: 10000 }).catch(() => {});
    const text = await page.textContent('#app');
    for (const want of ['Patterns in your mistakes', 'Time of day', 'Long sessions', 'Missed most', 'By exercise', ...SITE_CHECKS.insightsText])
      if (!text.includes(want)) fail(`Insights: no “${want}”`);
    const pats = await page.$$eval('.ins-pat b', bs => bs.map(b => b.textContent));
    if (!pats.some(p => SITE_CHECKS.weakness.test(p))) fail(`Insights didn't find the simulated weakness; patterns shown: ${pats.join(' | ') || 'none'}`);
    else console.log(`ok    Insights found the simulated weakness (${pats.join(' | ')})`);
    for (const p of ['/90', '/30']) { await page.evaluate(x => { location.hash = '#/insights' + x; }, p); await page.waitForTimeout(300); }
    // Optional: a page outside Insights that should show the same weakness (Hydride & Seek's Today panel).
    if (SITE_CHECKS.weakOn) {
      const [hash, sel] = SITE_CHECKS.weakOn;
      await page.evaluate(x => { location.hash = x; }, hash);
      const shown = await page.waitForSelector(sel, { timeout: 10000 }).then(el => el.textContent()).catch(() => '');
      if (!SITE_CHECKS.weakness.test(shown)) fail(`${hash} didn't show the weakness in ${sel}; it showed: ${shown || 'nothing'}`);
      else console.log(`ok    ${hash} shows the weakness (${shown.trim().slice(0, 80)})`);
    }
    if (errors.length) errors.forEach(e => fail(e)); else console.log('ok    no errors on Insights');
    // Optional: things to do on the site's own pages.
    if (SITE_CHECKS.flows) {
      errors.length = 0;
      await SITE_CHECKS.flows(page, (cond, what) => cond ? console.log('ok    ' + what) : fail(what));
      if (errors.length) errors.forEach(e => fail('flows: ' + e)); else console.log('ok    no errors in the flows');
    }
    // Optional: clicks through pages that need more than opening (the site lists them). Last, so its answers don't
    // change the Insights checks above.
    if (SITE_CHECKS.interact) {
      const n0 = errors.length, bad = await SITE_CHECKS.interact(page);
      if (bad.length) bad.forEach(b => fail(b)); else console.log('ok    interactions');
      errors.slice(n0).forEach(e => fail(e));
    }
    await context.close();
  }
  // 4. A phone-width screen: no page should scroll sideways.
  if (SITE_CHECKS.narrow) {
    const context = await browser.newContext({ viewport: { width: 375, height: 760 } }), page = await context.newPage(), errors = [];
    await context.route(u => !u.href.startsWith(BASE), r => r.abort());
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto(BASE); await page.waitForTimeout(800);
    const wide = [];
    for (const h of SITE_CHECKS.narrow) {
      await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(400);
      const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > 376) wide.push(`${h} (${w} px: ${await page.evaluate(() => [...document.querySelectorAll('#app *, header *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && ![...e.children].some(c => c.getBoundingClientRect().right > innerWidth + 1)).slice(0, 4).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '') + ' ' + Math.round(e.getBoundingClientRect().right)).join(', '))})`);
    }
    if (wide.length) fail('at 375 px these pages scroll sideways: ' + wide.join(', ')); else console.log(`ok    ${SITE_CHECKS.narrow.length} pages fit a 375 px screen`);
    errors.forEach(e => fail('375 px: ' + e));
    await context.close();
  }
  // 5. Every theme: the pages open without errors.
  if (SITE_CHECKS.themes) {
    const { key, names, pages } = SITE_CHECKS.themes;
    const context = await browser.newContext(), page = await context.newPage(), errors = [];
    await context.route(u => !u.href.startsWith(BASE), r => r.abort());
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.goto(BASE);
    for (const t of names) {
      await page.evaluate(([k, v]) => localStorage.setItem(k, v), [key, t]); await page.reload(); await page.waitForTimeout(500);
      const got = await page.evaluate(() => document.documentElement.dataset.theme);
      if (got !== t) fail(`theme ${t} did not apply (got ${got})`);
      for (const h of pages) { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(250); }
    }
    if (errors.length) errors.forEach(e => fail('themes: ' + e)); else console.log(`ok    ${names.length} themes, no errors`);
    await context.close();
  }
  await browser.close();
} catch (e) { fail(String(e?.stack || e)); }
finally { server.close(); }
console.log(failed ? `\n${failed} problem(s)` : '\nAll browser checks passed');
process.exit(failed ? 1 : 0);
