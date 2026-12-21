import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

export async function offlineChecks(browser,base) {
  const ctx = await browser.newContext({viewport:{width:375,height:812}});
  await ctx.route(url=>!url.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(16000);
  const file = path => readFile(new URL('../'+path,import.meta.url));
  const sha = data=>createHash('sha256').update(data).digest('hex');
  const old = JSON.parse(await file('offline-v2.json'));
  const next = structuredClone(old);
  const css = Buffer.concat([await file('style.css'),Buffer.from('\n:root{--update-marker:verified}')]);
  Object.assign(next.assets.find(x=>x.path==='style.css'),{bytes:css.length,sha256:sha(css)});
  next.version = sha(JSON.stringify(next.assets));
  const saved = () => p.innerText('#offline-state');
  const status = match=>p.waitForFunction(match=>new RegExp(match).test(document.querySelector('#offline-message')?.textContent),match);
  const marker = page=>page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--update-marker'));
  const about = async () => {
    await p.goto(base+'#/about'); await p.waitForSelector('#offline:enabled');
  };
  try {
    await about();
    await p.evaluate(async()=>{
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      const study = JSON.parse(localStorage.getItem('hydride-seek-1') || '{}');
      study.read = {7:true}; study.cards = {test:{due:1700000000000,reps:3}};
      localStorage.setItem('hydride-seek-1',JSON.stringify(study));
      localStorage.setItem('test-preserve','ok');
      await caches.open('unrelated-site');
    });
    await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
    await p.click('#offline'); await status('^Saved');
    assert.ok((await saved()).includes(old.version.slice(0,12)));
    await p.reload(); await p.waitForSelector('#offline:enabled');
    const profile = await p.evaluate(()=>localStorage.getItem('hydride-seek-1'));
    let mode='cancel', count=0;
    await p.route('**/offline-v2.json',r=>r.fulfill({json:next}));
    await p.route('**/*?study-download=*',async r=>{
      const path=new URL(r.request().url()).pathname;
      count++;
      if (mode==='cancel' && count>4) {
        await new Promise(resolve=>setTimeout(resolve,250));
        await r.abort().catch(()=>{});
      } else if (mode==='corrupt' && path.endsWith('/js/course.js')) {
        await r.fulfill({body:'incomplete'});
      } else if (path.endsWith('/style.css')) {
        await r.fulfill({body:css,contentType:'text/css'});
      } else await r.continue();
    });
    await p.click('#offline');
    await status('Verified');
    await p.click('#cancel-offline'); await status('cancelled');
    assert.match(await p.innerText('#offline'),/Retry/);
    mode='corrupt'; count=0;
    await p.click('#offline'); await status('Saving failed');
    assert.ok(count>=old.assets.length/2);
    assert.match(await p.innerText('#offline-message'),/course.js/);
    assert.ok((await saved()).includes(old.version.slice(0,12)));
    await ctx.setOffline(true);
    await p.reload(); await p.waitForSelector('#offline:enabled');
    assert.equal(await marker(p),'');
    assert.ok((await saved()).includes(old.version.slice(0,12)));
    await p.goto(base+'#/course'); await p.waitForSelector('#cnew');
    await ctx.setOffline(false);
    mode='valid';
    await about();
    await p.click('#offline'); await status('^Saved');
    assert.ok((await saved()).includes(next.version.slice(0,12)));
    assert.equal(await marker(p),'');
    assert.equal(await p.evaluate(async()=> (await (await fetch('style.css')).text()).includes('--update-marker')),false);
    await ctx.setOffline(true);
    await p.reload(); await p.waitForSelector('#remove-offline');
    assert.equal(await marker(p),'verified');
    assert.equal(await p.evaluate(()=>localStorage.getItem('hydride-seek-1')),profile);
    assert.equal(JSON.parse(profile).cards.test.reps,3);
    // Visiting this lesson updates lastVisit. Verify profile preservation first.
    await p.goto(base+'#/spec/measured/dichloromethane');
    await p.waitForSelector('#mp-svg svg');
    assert.equal(await p.locator('.mp-measured').count(),23);
    await p.click('#mp-zoom');
    assert.equal(await p.locator('.mp-model').count(),3);
    await about();
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-1')).cards.test.reps),3);
    await p.evaluate(()=>localStorage.setItem('hydride-seek-mol','{"private":"test"}'));
    p.once('dialog',d=>d.accept());
    await p.click('.erase-panel summary');
    await Promise.all([p.waitForEvent('load'),p.click('#wipe')]);
    await p.waitForSelector('#remove-offline');
    for (const offline of [true,false]) {
      await ctx.setOffline(offline);
      await p.reload(); await p.waitForSelector('#remove-offline');
      assert.equal(await p.evaluate(()=>localStorage.getItem('hydride-seek-mol')),null);
      assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-1')).cards),{});
    }
    // Removing the lesson download must also leave newly created study work alone.
    await p.evaluate(()=>localStorage.setItem('hydride-seek-1',JSON.stringify({read:{6:true}})));
    await p.click('#remove-offline'); await p.click('#remove-offline'); await status('removed');
    assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-1')).read),{6:true});
    assert.equal(await p.evaluate(()=>localStorage.getItem('test-preserve')),'ok');
    assert.deepEqual(await p.evaluate(()=>caches.keys()),['unrelated-site']);
    assert.deepEqual(errors,[]);
    console.log('ok    offline cancel, damaged update, old release offline, verified switch, pinned tab and removal');
  } finally {await ctx.close();}
}
