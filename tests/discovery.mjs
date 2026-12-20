import assert from 'node:assert/strict';

export async function discoveryChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812},serviceWorkers:'block'});
  const p=await ctx.newPage(),errors=[],external=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  const site='https://example.invalid/course/';
  // Route a simulated deployed origin to the local fixtures. The counter is
  // a test double that captures arguments, never a live third-party script.
  await ctx.route('**/*',async r=>{
    const url=r.request().url();
    if (url.startsWith(base)) return r.continue();
    if (url.startsWith(site)) {
      const response=await ctx.request.get(base+url.slice(site.length));
      await r.fulfill({response});
      return response.dispose();
    }
    external.push(url);
    if (url==='https://gc.zgo.at/count.js') return r.fulfill({contentType:'application/javascript',
      body:`const g=window.goatcounter;
        window.visits=[{path:g.path(),title:g.title,referrer:g.referrer('private-referrer')}];
        g.count=e=>visits.push(e);`});
    return r.abort();
  });
  try {
    const data=await (await ctx.request.get(base+'guide/index.json')).json();
    for (const ch of data.chapters) {
      await p.goto(base+'p/topic/'+ch.slug+'.html');
      assert.equal(await p.locator('#example').count(),1);
      await p.click('a.cta');
      await p.waitForFunction(n=>location.hash==='#/review/practice' &&
        document.querySelector('#app .tag')?.textContent.includes('Practice: topic '+n+' ·'),ch.number);
      if (ch.number===1) {
        await p.goBack();
        await p.waitForSelector('[data-chquiz="1"]');
        assert.equal(new URL(p.url()).hash,'#/ch/1');
      }
    }
    await p.goto(site+'#/spec/evidence');
    await p.click('#app a.tile');
    await p.waitForSelector('#ev-check');
    for (const input of await p.locator('#ev-fields fieldset label:first-of-type input').all()) await input.check();
    await p.click('#ev-check');
    await p.click('[data-g="4"]');
    await p.goto(site+'#/stats'); await p.waitForSelector('.first-outcomes');
    await p.goto(site+'#/about');await p.waitForSelector('#share-sections');
    assert.deepEqual(external,[]);
    await Promise.all([p.waitForNavigation(),p.check('#share-sections')]);
    await p.waitForFunction(()=>window.visits?.length);
    await p.goto(site+'#/spec/sid/butanal');
    await p.waitForSelector('#sidcheck');
    await p.click('#sidhint');
    await p.goto(site+'#/search/private-query');await p.waitForSelector('#app h1');
    await p.waitForFunction(()=>window.visits?.length===3);
    const counts=await p.evaluate(()=>window.visits);
    assert.deepEqual(counts,['/progress','/practice','/learn'].map(path=>({path,title:'Isomentor',referrer:''})));
    await p.goto(site+'#/about');
    await Promise.all([p.waitForNavigation(),p.uncheck('#share-sections')]);
    await p.waitForSelector('#share-sections');
    assert.equal(await p.evaluate(()=>window.goatcounter),undefined);
    assert.deepEqual(external,['https://gc.zgo.at/count.js']);
    assert.deepEqual(errors,[]);
    console.log('ok    27 public quiz links, Back navigation, silent study by default and opt-in section categories');
  } finally { await ctx.close(); }
}
