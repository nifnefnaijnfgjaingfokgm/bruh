// What tests/browser.mjs checks on this site: the pages to open, and a simulated answer log for Insights.
export const SITE_CHECKS = {
  // Addresses the 18-item menu used, and the pages it led to. They must keep working, each under one of the five menu items.
  oldLinks: ['', 'review', 'practice', 'plan', 'mech', 'rxn', 'studio', 'rank', 'spec', 'name', 'draw', 'play', 'mol', 'reagents', 'ref', 'glossary', 'stats', 'about',
    'course', 'mock', 'insights', 'build', 'aromatic', 'mo', 'energy', 'roles', 'sugars', 'drawsugar', 'amino', 'retro', 'notebook', 'ch/7', 'search/acetal'],
  pages: ['#/spec/measured', '#/spec/measured/1-1-dichloroethene', '#/corrections', '#/rank/retry/leavingg3', '#/chains', '#/play/study', '#/changes', '#/butane', '#/chairs', '#/mix', '#/mix/base', '#/spec', '#/spec/nmr', '#/spec/count', '#/spec/count/draw', '#/spec/ir', '#/spec/ms', '#/spec/sid', '#/spec/sid/butanal', '#/ch/14', '#/ch/15', '#/review', '#/ch/7', '#/reagents', '#/mech', '#/mech/sn2', '#/mech/sn2/watch', '#/about/checks', '#/path/7', '#/path/7/compare', '#/path/7/check', '#/path/7/back', '#/ch/12', '#/rank', '#/rank/Acidity', '#/rxn', '#/rxn/predict/hbr', '#/practice', '#/aromatic', '#/mo', '#/energy', '#/ch/16', '#/ch/18', '#/mech/snar/watch', '#/roles', '#/ch/19', '#/ch/20', '#/mech/acetal/watch', '#/rxn/predict/nitrgrig', '#/sugars', '#/amino', '#/ch/21', '#/ch/22', '#/ch/24', '#/ch/25', '#/mech/robinson/watch', '#/mech/glycoside', '#/rxn/predict/robinson1', '#/name', '#/draw', '#/mol', '#/play', '#/play/daily', '#/play/rush', '#/play/pka', '#/ref', '#/glossary', '#/stats', '#/about', '#/feedback', '#/course', '#/plan', '#/mock', '#/build', '#/about/checks', '#/studio', '#/studio/s_pbracet', '#/studio/s_pbracet/back', '#/studio/s_protect/why', '#/rxn/synth/s_dibromo', '#/retro', '#/retro/ro_hexanone3', '#/notebook', '#/notebook/all/print'],
  // Checked at a phone width (375 px) for sideways scrolling, and in every theme for errors.
  narrow: ['#/spec/measured', '#/spec/measured/1-1-dichloroethene', '#/corrections/grading', '#/rank/retry/acidity10', '#/chains/5', '#/play/study', '#/changes', '#/workshop/stereo', '#/workshop/sheet', '#/studio/s_cishex/back', '#/spec/count/compare', '#/butane', '#/chairs', '#/mix', '#/drawsugar', '#/learn', '#/exams', '#/practice/set', '#/path/7', '#/path/7/compare', '#/path/7/back', '#/spec', '#/spec/nmr', '#/spec/count', '#/spec/ir', '#/spec/ms', '#/spec/sid/propiophenone', '#/', '#/review', '#/practice', '#/course', '#/plan', '#/mock', '#/build', '#/mech/sn2', '#/mech/sn2/watch', '#/rxn/predict/hbr', '#/rank/Acidity', '#/aromatic', '#/roles', '#/sugars', '#/amino', '#/mo', '#/energy', '#/mol', '#/stats', '#/about', '#/feedback', '#/ch/21', '#/studio', '#/studio/s_protect/fwd', '#/studio/s_protect/why', '#/retro/ro_butanone', '#/notebook'],
  themes: { key: 'hydride-seek-theme', names: ['notebook', 'fumehood', 'litmus', 'chalkboard', 'blueprint', 'periodic', 'contrast'], pages: ['#/', '#/spec/measured', '#/butane', '#/chairs', '#/mix', '#/path/7/compare', '#/course', '#/plan', '#/mock', '#/build', '#/mech/sn2', '#/about', '#/feedback'] },
  // Clicks through the synthesis studio, the notebook and open retrosynthesis; returns what went wrong.
  interact: async page => {
    const bad = [], go = async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(500); };
    for (const l of SITE_CHECKS.oldLinks) {
      await go('#/' + l);
      const [h1, on] = await page.evaluate(() => [document.querySelector('#app h1')?.textContent, document.querySelectorAll('.top nav a.on').length]);
      if (h1 === 'Not found' || on !== 1) bad.push(`#/${l}: “${h1}”, ${on} menu items marked`);
    }
    const text = sel => page.evaluate(s => document.querySelector(s)?.textContent || '', sel);
    const click = (attr, val) => page.evaluate(([a, v]) => { const b = [...document.querySelectorAll(`[${a}]`)].find(x => x.getAttribute(a) === v); if (b) b.click(); return !!b; }, [attr, val]);
    const [D, rx] = await page.evaluate(() => Promise.all(['data/synth.json', 'data/reactions.json'].map(u => fetch(u).then(r => r.json()))));
    // Forward: reagent, family and stereochemistry at every step.
    const x = rx.synth.find(s => s.id === 's_dibromo');
    await go('#/studio/s_dibromo/fwd'); await page.waitForTimeout(300);
    for (const [k, st] of x.steps.entries()) for (const v of [st.r, D.steps[x.id][k].f, D.steps[x.id][k].s]) { if (!await click('data-sy', v)) bad.push(`studio forward: no choice “${v}” at step ${k + 1}`); await page.waitForTimeout(60); }
    if (!/Every reagent, family and stereochemistry right/.test(await text('#synfb'))) bad.push('studio forward: no clean finish: ' + (await text('#synfb')).slice(0, 120));
    // Backward from the target.
    await go('#/studio/s_dibromo/back');
    for (let k = x.steps.length - 1; k >= 0; k--) { const want = k ? x.steps[k - 1].mname : x.sname; if (!await click('data-bk', want)) bad.push(`studio backward: no choice “${want}”`); await page.waitForTimeout(60); }
    if (!/Back at the starting material/.test(await text('#bkfb'))) bad.push('studio backward: no finish');
    // Why: reasons show after trying; the self-check logs a self-graded answer.
    await go('#/studio/s_dibromo/why');
    if (!/Why it works/.test(await text('#whysteps'))) bad.push('studio why: reasons hidden after trying the route');
    await page.click('#selfcheck'); await page.$$eval('[data-pt]', bs => bs.forEach(b => { b.checked = true; })); await page.click('#selfgrade');
    if (!/covered 5 of 5/.test(await text('#selfout'))) bad.push('studio why: self-check: ' + (await text('#selfout')).slice(0, 80));
    // Notebook: save the route, make a review card, find it in the list and the progress file.
    await page.click('#tonb'); await page.waitForTimeout(600);
    if (!/^#\/notebook\/n/.test(await page.evaluate(() => location.hash))) bad.push('notebook: saving did not open the entry');
    if (await page.inputValue('#nbtarget').catch(() => '') !== '1,3-dibromobenzene') bad.push('notebook: the target was not filled in');
    await page.click('#nbcard'); if (!/Added to your cards/.test(await text('#nbsaved'))) bad.push('notebook: no review card');
    const nb = await page.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-notebook'))?.entries?.length);
    if (nb !== 1) bad.push('notebook: stored entries ' + nb);
    await go('#/notebook'); if (!/1,3-dibromobenzene/.test(await text('#app'))) bad.push('notebook: the list does not show the entry');
    // Open retrosynthesis: choose a start, then show the key (submissions are exercised in editor.mjs).
    await go('#/retro/ro_hexanone3');
    if (!await click('data-start', 'C#CCC')) bad.push('retro: no start button'); await page.waitForTimeout(400);
    if (!await page.$('#rtcard')) bad.push('retro: no card list after choosing a start');
    await page.click('#rtkey'); await page.waitForTimeout(400); if (!/Route 3/.test(await text('#app'))) bad.push('retro: the key does not list three routes');
    // A phone-width screen: nothing wider than the window.
    await page.setViewportSize({ width: 375, height: 800 });
    for (const h of ['#/studio', '#/studio/s_protect/fwd', '#/studio/s_protect/why', '#/retro/ro_butanone', '#/notebook']) {
      await go(h); const w = await page.evaluate(() => document.documentElement.scrollWidth);
      if (w > 380) bad.push(`${h} is ${w}px wide at 375px`);
    }
    await page.setViewportSize({ width: 1280, height: 720 });
    return bad;
  },
  insightsText: ['Rankings put the wrong way round'],
  // Things to do on the new pages, with a real browser: make a study plan, start a mock exam, import a course map, build a molecule.
  flows: async (page, check) => {
    const go = async h => { await page.evaluate(x => { location.hash = x; }, h); await page.waitForTimeout(500); };
    // Feedback: a flag fills in the message, Firebase is asked for only on Send, and a failure keeps the text.
    {
      const asked = [], note = r => { if (!r.url().startsWith(new URL(page.url()).origin)) asked.push(r.url()); };
      await go('#/ch/7');
      page.on('request', note);
      await page.locator('[data-flag]').first().click();
      await page.fill('.flagwrap input', 'Feedback check'); await page.press('.flagwrap input', 'Enter');
      await page.click('.flagwrap [data-sendflag]'); await page.waitForSelector('#fbx');
      check(/: Feedback check$/.test(await page.inputValue('#fbx')) && (await page.textContent('.fbform')).includes('isomentor #/ch/7'), 'feedback: the flag and its page are filled in');
      check(!asked.length, 'feedback: nothing is loaded from other sites before Send');
      const size = page.viewportSize();
      for (const [width, height] of [[375, 760], [1280, 800]]) {
        await page.setViewportSize({ width, height });
        check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `feedback: fits a ${width} px screen`);
      }
      await page.setViewportSize(size);
      await page.click('#fbf [type=submit]');
      await page.waitForFunction(() => /couldn’t be sent/.test(document.querySelector('#fbm').textContent));
      check(asked.length > 0 && asked.every(u => u.startsWith('https://www.gstatic.com/firebasejs/')), 'feedback: Send loads Firebase');
      check(/: Feedback check$/.test(await page.inputValue('#fbx')), 'feedback: a failed send keeps the text');
      page.off('request', note);
      await page.click('.foot a[href="#/feedback"]'); await go('#/about');
      check(await page.locator('#app [data-sendflag="0"]').count() === 1, 'feedback: the flag stays in the list under About');
      await page.click('#clearflags');
      await page.click('.foot a[href="#/feedback"]'); await page.waitForSelector('#fbx');
      check(await page.inputValue('#fbx') === '', 'feedback: the footer link opens an empty form');
    }
    // Every topic must open its own quiz, including topics with fewer than ten items.
    for (let n = 1; n <= 27; n++) {
      await page.evaluate(n => { location.hash = '#/ch/' + n; }, n);
      await page.click('[data-chquiz="' + n + '"]', { timeout: 5000 });
      const opened = await page.waitForFunction(n => location.hash === '#/review/practice' &&
        document.querySelector('#app .tag')?.textContent.includes('Practice: topic ' + n + ' ·'), n,
        { timeout: 3000 }).then(() => true, () => false);
      check(opened, 'Topic ' + n + ' opens its own quiz');
      if (!opened) break;
      if (n === 4) check((await page.textContent('#app .tag')).includes('4 left'), 'short topic reports the four available items');
    }
    await go('#/rxn/predict/diazoi');
    await page.waitForFunction(() => document.querySelector('mol-figure img')?.naturalWidth > 0);
    check(await page.locator('mol-figure img').first().evaluate(img => img.src.startsWith('data:image/svg+xml') && img.naturalWidth > 0), 'reaction structure renders with remote requests blocked');
    check(await page.isVisible('#pksk [data-t="I"]'), 'Iodine is available for iodobenzene');
    // Spectra: RDKit.js loads on these pages only, never on the home page.
    {
      const p2 = await page.context().newPage(), asked = [];
      p2.on('request', r => asked.push(r.url()));
      await p2.goto(page.url().replace(/#.*/, '')); await p2.waitForTimeout(1500);
      check(!asked.some(u => /RDKit/i.test(u)), 'home page does not load RDKit.js');
      await p2.evaluate(() => { location.hash = '#/spec/count'; });
      await p2.waitForSelector('[data-ch]', { timeout: 30000 }).catch(() => {});
      check(asked.some(u => /RDKit_minimal\.wasm/.test(u)), 'spectra pages load RDKit.js');
      await p2.close();
    }
    await go('#/spec/count'); await page.waitForSelector('[data-ch]', { timeout: 30000 }).catch(() => {});
    await page.click('[data-ch="2"]'); await page.click('[data-cc="2"]'); await page.waitForTimeout(200);
    const result=await page.textContent('#app');
    check(/\d+ ¹H environment/.test(result) && /\d+ ¹³C environment/.test(result) && /predicted environments/.test(result),
      'signal count: answering shows both predicted counts and the assumptions');
    await go('#/spec/nmr/ethanol'); await page.waitForSelector('[data-nmr]', { timeout: 30000 }).catch(() => {});
    await page.click('[data-nmr="0"]'); await page.waitForTimeout(150); await page.click('[data-nl="0"]'); await page.waitForTimeout(150);
    check(!!(await page.$('#app .ok')), 'NMR assignment: the right letter for a peak is accepted');
    // Two different vinyl H on one carbon must keep their labels in the RDKit drawing.
    await go('#/spec/nmr/styrene');
    check(await page.locator('.sp-mol .note').count() > 0, 'Styrene assignment labels are rendered');
    await go('#/spec/nmr/ethanol');
    const nmrLog = () => page.evaluate(async () => {
      const log = await import(new URL('js/log.js', location.href).href);
      return log.all().filter(e => e[1].startsWith('spec:nmr:ethanol:')).map(e => e[3]);
    });
    const before = (await nmrLog()).length;
    await page.click('[data-nmr="0"]');
    await page.click('[data-nl="1"]');
    await page.click('[data-nl="0"]');
    await page.waitForSelector('#app .ok');
    const scores = (await nmrLog()).slice(before);
    check(scores.length === 1 && scores[0] === 0, 'One miss followed by a correction logs one first attempt');
    await go('#/spec/ms'); await page.waitForSelector('[data-ms]', { timeout: 30000 }).catch(() => {});
    await page.click('[data-ms]'); await page.waitForTimeout(150);
    check(!!(await page.$('#msnext')), 'mass spec: an answer shows the explanation');
    await go('#/spec/sid/butanal'); await page.waitForSelector('#sidhint', { timeout: 30000 }).catch(() => {});
    for (let k = 0; k < 4; k++) { await page.click('#sidhint'); await page.waitForTimeout(100); }
    check(/butanal/.test(await page.textContent('#sidfb')), 'structure ID: the hint ladder ends with the answer');
    await go('#/plan');
    const date = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 10); return d.toLocaleDateString('en-CA'); });
    await page.fill('#pldate', date); await page.click('#plf button.pri');
    await page.waitForSelector('.planday', { timeout: 10000 }).catch(() => {});
    check((await page.$$('.planday')).length === 10, 'study plan: 10 days before an exam 10 days away');
    check(/BEGIN:VCALENDAR/.test(await page.evaluate(async () => { const m = await import(new URL('js/course.js', location.href).href); return m.toICS([{ date: '2027-01-01', blocks: [{ label: 'x', mins: 1 }], mins: 1 }], '20270101T000000Z'); })), 'study plan: calendar file');
    // Check the exact center of each formerly ambiguous target at phone width.
    const oldSize = page.viewportSize();
    await page.setViewportSize({ width: 375, height: 812 });
    for (const name of ['propylamine', '4-methylpentan-2-one']) {
      await go('#/spec/nmr/' + name);
      const target = page.locator('[data-nmr="1"]');
      await target.scrollIntoViewIfNeeded();
      const rect = await target.boundingBox();
      await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
      await page.waitForSelector('#nall');
      check(await page.locator('[data-signal]:visible').count() >= 2, name + ' offers each overlapping peak');
      await page.locator('[data-signal="1"]').press('Enter');
      await page.waitForSelector('[data-nl]:focus');
      await page.locator('[data-nl="1"]').press('Enter');
      await page.waitForSelector('#nstatus .ok');
      check(await page.locator('[data-signal]:focus').count() === 1, name + ' restores signal focus after assignment');
    }
    await page.setViewportSize(oldSize);
    await go('#/ch/15');
    check(await page.locator('.lesson-notes summary').count() >= 6, 'Topic 15 includes the extended NMR lessons');
    await go('#/mech/sn2/watch');
    if (await page.isVisible('#wanyway')) await page.click('#wanyway');
    await page.click('#wgroup');
    check((await page.locator('#mech .arrow.shown').count()) === 2 && (await page.textContent('#wchange')).includes('no intermediate'), 'SN2 shows both arrows in one step');
    await page.click('#wresult');
    check((await page.textContent('#wchange')).includes('After'), 'SN2 after state');
    // Use the same actions as the original false-perfect-score reproduction.
    await go('#/practice/set');
    await page.locator('[name=pk]').evaluateAll(els => els.forEach(e => e.checked = e.value === 'rank'));
    await page.selectOption('#pn', '10'); await page.selectOption('#pmins', '15');
    await page.click('#pform .pri');
    await page.click('[data-rk]:first-child');
    const getAttempt = () => page.evaluate(() => JSON.parse(localStorage.getItem('hydride-seek-exam-v1')));
    const firstAttempt = await getAttempt();
    await page.reload(); await page.waitForSelector('[data-rb]');
    const next = await getAttempt();
    check(firstAttempt.attemptId === next.attemptId && firstAttempt.deadline === next.deadline &&
      JSON.stringify(firstAttempt.draft.order) === JSON.stringify(next.draft.order), 'draft order and clock survive reload');
    for (let k = 0; k < 10; k++) {
      await page.click('#rshow');
      if (!k) {
        await page.reload(); await page.waitForSelector('#ans [data-g]');
        check(!await page.isVisible('#rshow'), 'submitted answer stays locked after reload');
      }
      await page.click('[data-g="4"]');
    }
    await page.waitForSelector('.exam-results');
    check((await page.textContent('.exam-results')).includes('0 of 10 correct without help'), 'ten reveals followed by Easy earn zero');
    check(!await getAttempt(), 'completed attempt clears the resume slot');
    await go('#/mock'); await page.click('#mkf button.pri'); await page.waitForTimeout(800);
    check((await page.evaluate(() => location.hash)) === '#/review/practice' && /Mock exam, form A/.test(await page.textContent('#app')), 'mock exam: form A starts in the review screen');
    const mock = await getAttempt();
    await page.click('#mshow'); await page.click('[data-g="4"]');
    await go('#/learn'); await go('#/');
    await page.click('#resumeExam'); await page.waitForSelector('#mshow');
    await page.keyboard.press('u');
    const resumed = await getAttempt();
    check(resumed.index === 1 && resumed.ids.join() === mock.ids.join() &&
      resumed.answers[mock.ids[0]].result === 'revealed', 'mock resume and keyboard undo preserve submitted answers');
    await page.evaluate(() => {
      const key = 'hydride-seek-exam-v1', p = JSON.parse(localStorage.getItem(key));
      p.start -= p.limit; p.deadline = p.start + p.limit; localStorage.setItem(key, JSON.stringify(p));
    });
    await page.reload(); await page.waitForSelector('.exam-results');
    const attempts = () => page.evaluate(id => JSON.parse(localStorage.getItem('hydride-seek-1')).practiceHist.filter(h => h.attemptId === id), mock.attemptId);
    const history = await attempts();
    check(history.length === 1 && history[0].timedOut && history[0].mock.score === 0, 'expired mock finalizes without reveal credit');
    await page.reload(); await page.waitForSelector('#app h1');
    check((await attempts()).length === 1, 'a reload cannot duplicate a completed exam');
    await go('#/course');
    await page.setInputFiles('#cimp', { name: 'my-course.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ title: 'Test course', lessons: [{ id: 'a', title: 'Dienes', chapters: [16], mechanisms: ['diels'] }, { id: 'b', title: 'Enolates', chapters: [21, 99] }], exams: [{ title: 'Exam 1', lessons: ['a', 'b'] }] })) });
    await page.waitForTimeout(800);
    const ct = await page.textContent('#app');
    check(/Imported “Test course”/.test(ct) && (await page.$$('.lesson')).length === 2 && /isn’t on this site/.test(ct), 'course map: import, with a note about topic 99');
    await go('#/build'); await page.selectOption('#bparent', 'benzene'); await page.waitForTimeout(200); await page.selectOption('#badd', '1:OH'); await page.waitForTimeout(300);
    check(/phenol/.test(await page.textContent('#bout')), 'build a molecule: benzene + OH is phenol');
    await go('#/mech/sn2');
    const kb = await page.evaluate(() => { const el = document.querySelector('svg.mech [data-k]'); return !!el && el.getAttribute('tabindex') === '0' && !!el.getAttribute('aria-label'); });
    check(kb, 'arrow pushing: sources can be reached from the keyboard');
  },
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
