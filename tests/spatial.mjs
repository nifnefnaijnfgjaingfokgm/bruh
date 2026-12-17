import assert from 'node:assert/strict';

export async function spatialChecks(browser, base) {
  const ctx = await browser.newContext({viewport:{width:375,height:812}, reducedMotion:'reduce'});
  const p = await ctx.newPage(), errors = [];
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  p.setDefaultTimeout(9000);
  p.on('pageerror', e => errors.push(e.message));
  const fits = async () => assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),p.url());
  try {
    await p.goto(base+'#/ch/4');
    await p.press('[href="#/butane"]','Enter');
    await p.waitForSelector('#but-predict');
    assert(!await p.isVisible('#but-explore'));
    assert.equal(await p.locator('.but-pair svg').count(),2);
    await p.press('[data-predict="60°"]','Space');
    assert.match(await p.innerText('#but-answer'), /lower point is 180/);
    assert.equal(await p.locator('.but-pair span:visible').count(),2);
    await p.press('#but-angle','ArrowRight');
    assert.match(await p.innerText('#but-reading'), /61°/);
    const values = [19,3.8,16,0,16,3.8];
    for (const [i,k] of values.entries()) {
      const d = i*60;
      await p.press('[data-angle="'+d+'"]','Enter');
      assert.equal(await p.inputValue('#but-angle'),String(d));
      assert.equal(await p.locator('[data-angle][aria-pressed=true]').count(),1);
      assert((await p.innerText('#but-reading')).endsWith(k+' kJ/mol'));
      assert((await p.getAttribute('#but-structure svg','aria-label')).includes(d+' degrees'));
      assert.equal(Number(await p.getAttribute('#but-dot','cx')),33+.9*d);
    }
    await p.press('[data-view="1"]','Enter');
    assert.match(await p.innerText('#but-explain'), /Correct/);
    await p.press('[data-axis="0"]','Enter');
    assert.match(await p.innerText('#but-axis'), /Correct/);
    await fits();
    await p.press('[href="#/chairs"]','Enter');
    for (const [index,choice] of [1,0,2].entries()) {
      await p.waitForSelector('[data-chair-choice]');
      assert.equal(await p.locator('.chairs svg').count(),1);
      await p.press('[data-chair-choice="'+choice+'"]','Enter');
      assert.match(await p.innerText('#chair-result'),/Correct/);
      assert.equal(await p.locator('.chairs svg').count(),2);
      assert.equal(await p.locator('.chairs svg:last-of-type text').count(),index===0?14:16);
      await fits();
      await p.press('#chair-next','Space');
    }
    await p.press('[data-chair="1"]','Space');
    await p.press('[data-chair-choice="2"]','Enter');
    assert.match(await p.innerText('#chair-result'), /You chose.*equatorial/);
    await p.setViewportSize({width:320,height:750});
    await p.evaluate(() => { document.documentElement.style.fontSize='22.95px'; document.documentElement.dataset.theme='blueprint'; });
    await fits();
    await p.click('[href="#/butane"]');
    await p.click('[data-predict="180°"]');
    await fits();
    console.log('ok    six butane stops, new axis, three numbered chair comparisons, keyboard and enlarged text');

    // Simulate visibility and advance the clock between consecutive arrow phases.
    await p.goto(base+'#/mech/sn1/watch');
    await p.waitForSelector('#wanyway,#wplay');
    if (await p.isVisible('#wanyway')) await p.click('#wanyway');
    await p.waitForSelector('#wplay');
    await p.clock.install();
    await p.selectOption('#wspeed','2');
    assert(await p.isChecked('#wstop'));
    await p.press('#wnext','Space');
    assert.equal(await p.locator('#mech .arrow.anim').count(),0);
    assert.match(await p.innerText('#wcap'),/Arrow 1/);
    assert.match(await p.innerText('#wplay'),/Play/);
    await p.click('#wstart');
    await p.click('#wplay');
    const hide = hidden => p.evaluate(v => {
      Object.defineProperty(document,'hidden',{configurable:true,value:v});
      document.dispatchEvent(new Event('visibilitychange'));
    },hidden);
    const first = await p.innerText('#wcap');
    await hide(true); await p.clock.runFor(10000);
    await hide(false); await p.clock.runFor(10000);
    assert.equal(await p.innerText('#wcap'),first);
    assert.match(await p.innerText('#wplay'),/Resume/);
    await p.click('#wplay'); await p.clock.runFor(7200);
    assert.match(await p.innerText('#wcap'), /What this step made/);
    assert.match(await p.innerText('#wplay'),/Continue/);
    await p.click('#wplay');
    assert.match(await p.innerText('#wcap'),/Step 2/);
    await p.uncheck('#wstop');
    await p.clock.runFor(20000);
    assert.match(await p.innerText('#wplay'),/Replay/);
    await p.selectOption('#wjump','1');
    await p.click('#wpredict');
    await p.selectOption('#wsource','lp:O');
    await p.click('#wtry');
    assert.match(await p.innerText('#wprompt'),/Correct/);
    await p.click('#wreplay');
    await p.clock.runFor(8000);
    assert.match(await p.innerText('#wcap'),/What this step made/);
    assert.equal(await p.inputValue('#wjump'),'1');
    await p.click('.mtrans summary');
    await p.click('#wtrans [data-step="2"][data-arrow="2"]');
    assert.match(await p.innerText('#wcap'),/Arrow 2/);
    assert.equal(await p.inputValue('#wjump'),'2');
    assert.equal(await p.locator('#mech .arrow.shown').count(),2);
    await fits();
    assert.deepEqual(errors, []);
    console.log('ok    static arrow advance, background pause, step pause, continuous playback, step replay, prediction and transcript jump');
  } finally { await ctx.close(); }
}
