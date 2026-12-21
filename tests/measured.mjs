import assert from 'node:assert/strict';

export async function measuredChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:1280,height:940}});
  const errors=[],requested=[];
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>requested.push(r.url()));
  p.setDefaultTimeout(9000);
  const sample=async id=>{
    await p.selectOption('#mp-sample',id);
    await p.waitForSelector(`#peak-lab[data-sample="${id}"] #mp-svg svg`);
  };
  const answer=async(page,low,position)=>{
    await page.selectOption('[name=low]',low);
    await page.check('[value=ion]');
    await page.selectOption('[name=position]',position);
    await page.check('[value=isotope]');
    await page.click('#mp-form button');
    await page.waitForSelector('#mp-retry');
  };
  const records=()=>p.evaluate(async()=>{
    const {currentProfile,parseBackup}=await import('./js/backup.js');
    const profile=parseBackup(JSON.stringify(currentProfile()));
    return {measured:profile.measured,log:profile.log.e.filter(e=>e[1].startsWith('spec:measured:'))};
  });
  try {
    await p.goto(base+'#/spec');
    await p.click('.tile[href="#/spec/measured"]');
    await p.waitForSelector('#mp-svg svg');
    assert.equal(await p.locator('#mp-sample option').count(),8);
    for(const [id,count] of [['chloromethane',12],['bromomethane',10],['dichloromethane',23],['dibromomethane',8]]) {
      await sample(id);
      assert.equal(await p.locator('.mp-measured').count(),count);
      assert.equal(await p.locator('[data-row="measured"]').count(),count);
      const credit=p.locator('.mp-source').first();
      assert.match(await credit.textContent(),/70 eV/);
      assert.match(await credit.textContent(),/CC BY/);
      assert.match(await credit.locator('a').first().getAttribute('href'),/2026\.11\/Empa_Air_Pollution\/MSBNK-.*txt$/);
    }
    assert(!requested.some(x=>/RDKit|3Dmol/.test(x)));
    await p.click('[data-mode=model]');
    assert.equal(await p.locator('.mp-measured').count(),0);
    await p.press('#mp-next','Enter');
    assert.match(await p.innerText('#mp-readout'),/Model · m\/z 174/);
    await p.click('[data-mode=measured]');
    assert.match(await p.innerText('#mp-readout'),/173\.84889/);
    assert.equal(await p.locator('.mp-model').count(),0);
    await p.click('[data-mode=compare]');
    await p.click('#mp-zoom');
    assert.equal(await p.locator('.mp-model').count(),3);
    assert((await p.locator('.mp-measured').count())<8);
    await p.press('.mp-table summary','Enter');
    await p.press('[data-row=measured][data-peak="0"]','Enter');
    assert.equal(await p.getAttribute('#mp-zoom','aria-pressed'),'false');
    assert.equal(await p.getAttribute('#mp-prev','aria-disabled'),'true');
    assert.equal(await p.evaluate(()=>document.activeElement.matches('.mp-table summary')),true);
    await p.setViewportSize({width:320,height:780});
    await p.evaluate(()=>document.documentElement.style.fontSize='135%');
    await p.click('#mp-to-study');
    assert.equal(await p.evaluate(()=>document.activeElement.matches('.mp-study h2')),true);
    await p.click('#mp-to-chart');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.mode),'compare');
    await p.click('.mp-table summary');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await sample('1-1-dichloroethene');
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await p.selectOption('[name=low]','60.98408');
    await p.check('[value=ion]');
    await p.click('#mp-form button');
    assert.equal((await records()).log.length,0);
    await p.reload();
    await p.waitForSelector('#mp-form');
    assert.equal(await p.inputValue('[name=low]'),'60.98408');
    assert(await p.isChecked('[value=ion]'));
    const stale=await ctx.newPage();
    await stale.goto(p.url());
    await stale.waitForSelector('#mp-form');
    await answer(p,'60.98408','98.00000');
    assert.match(await p.innerText('.mp-study h2'),/First attempt · 1 of 2/);
    assert.match(await p.innerText('.mp-pattern'),/63\.8%/);
    const original=await records();
    assert.equal(original.log[0][3],0);
    assert.equal(original.log[0][7].points,1);
    await answer(stale,'60.98408','97.95042');
    assert.match(await stale.innerText('.mp-study h2'),/Retry · 2 of 2/);
    await stale.close();
    await p.click('#mp-retry');
    await answer(p,'60.98408','97.95042');
    assert.match(await p.innerText('.mp-study h2'),/Retry · 2 of 2/);
    assert.deepEqual(await records(),original);
    await p.reload();
    await p.waitForSelector('#mp-retry');
    assert.match(await p.innerText('.mp-study h2'),/First attempt · 1 of 2/);
    for(const [id,low,position] of [['chloroethane','29.03909','66.00516'],['bromoethane','29.03896','109.95614'],['chlorobenzene','77.04314','114.00372']]) {
      await p.click('.mp-advance a');
      await p.waitForSelector(`#peak-lab[data-sample="${id}"] #mp-form`);
      await answer(p,low,position);
      assert.match(await p.innerText('.mp-study h2'),/First attempt · 2 of 2/);
    }
    assert.match(await p.innerText('#mp-progress'),/4 of 4/);
    assert.deepEqual((await records()).log.map(e=>e[3]),[0,1,1,1]);
    await p.route('**/data/measured.json',r=>r.fulfill({json:{}}));
    await p.reload();
    await p.waitForSelector('#app [data-retry=""]');
    await p.unroute('**/data/measured.json');
    await p.click('#app [data-retry=""]');
    await p.waitForSelector('#mp-svg svg');
    assert.match(await p.innerText('#mp-progress'),/4 of 4/);
    assert.deepEqual(errors,[]);
    console.log('ok    measured spectra, keyboard, narrow layout, drafts, stale tab, retries, scoring, backup and recovery');
  } finally {await ctx.close();}
}
