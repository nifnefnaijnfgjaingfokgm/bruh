import assert from 'node:assert/strict';

export async function learningChecks(browser,base) {
  const ctx = await browser.newContext({ viewport:{width:375,height:812} });
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  const visit = async (route,selector) => {
    await p.goto(base+'#/'+route); await p.waitForSelector(selector);
  };
  await visit('','[data-goal=topic]');
  await p.click('[data-goal=topic]');
  await p.click('.ch[href="#/ch/7"]');
  const review = p.locator('#app a[href="#/review/ch/7"]');
  const count = Number((await review.innerText()).match(/\d+/)[0]);
  assert.ok(count>0);
  assert.match(await p.innerText('.review-count'),new RegExp('0 due · '+count+' new'));
  await p.click('.review-unlock summary');
  const example = await p.locator('.review-unlock a').first().getAttribute('href');
  assert.match(example,/^#\/review\/item\//);
  await review.click();
  await p.waitForFunction(()=>document.querySelector('#app .tag')?.textContent.includes('Reviewing topic 7'));
  assert.match(await p.innerText('#app'),new RegExp('topic 7:.*'+count+' left'));
  await visit('rxn/predict/hbr','#app .crumbs a[href="#/rxn/predict/hbr"]');
  assert.match(await p.title(),/1-methylcyclohexene \+ HBr/);
  await visit('','.today a[href="#/rxn/predict/hbr"]');
  assert.equal(await p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-1')).studyGoal),'topic');
  assert.match(await p.innerText('.today'),/1-methylcyclohexene/);
  for (const id of ['ethanol','propylamine']) {
    await visit('spec/nmr/'+id,'[data-nmr-id="'+id+'"]');
    assert.ok((await p.title()).includes(id === 'propylamine' ? 'propan-1-amine' : id));
  }
  await visit('practice','#tools-query');
  await p.fill('#tools-query','chair');
  assert.equal(await p.locator('#tool-groups a[href="#/chairs"]:visible').count(),1);
  await p.click('.decide > summary');
  await p.locator('.decide details summary').first().click();
  assert.match(await p.innerText('.decide'),/Worked example/);
  await p.click('#findbtn');
  await p.fill('#fq','grignrad');
  await p.waitForSelector('#fres a');
  assert.match(await p.innerText('#fres'),/grignard/i);
  await p.click('#find-close');
  assert.equal(await p.locator('dialog.finder[open]').count(),0);
  for (const [q,destination] of [['inversion','#/mech/sn2'],['chair flip','#/chairs'],['signal count','#/spec/count']]) {
    await p.click('#findbtn'); await p.fill('#fq',q);
    await p.waitForSelector('#fres a[href="'+destination+'"]');
    await p.click('#find-all');
    await p.waitForSelector('.search-results a[href="'+destination+'"]');
  }
  await p.fill('#search-input','zzzznonsense');
  await p.press('#search-input','Enter');
  await p.waitForSelector('#app .decide');
  assert.match(await p.innerText('#app'),/No results/);
  await p.evaluate(id=>{
    const entries=Array.from({length:5},(_,k)=>[Date.now()+k,id,'mech',k===0?0:1]);
    localStorage.setItem('hydride-seek-log',JSON.stringify({v:1,e:entries}));
  },example.split('/').pop());
  await visit('insights','.recent-errors a');
  assert.match(await p.innerText('#app'),/1 missed or assisted out of your last 5/);
  assert.match(await p.innerText('#app'),/Not enough answers/);
  await p.click('.recent-errors a');
  await p.waitForURL('**/'+example);
  await p.waitForFunction(()=>document.getElementById('app').innerText.includes('one question'));
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('pass  topic queue, remembered goal, resume, NMR titles, practice shortcuts, search and recent repair');
}
