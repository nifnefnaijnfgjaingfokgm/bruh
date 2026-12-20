import assert from 'node:assert/strict';

export async function teachingChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage(), errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  const visit=async(route,selector)=>{await p.goto(base+'#/'+route);await p.waitForSelector(selector);};
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  await visit('energy','#rise');
  for(const n of [50,25]) {
    await p.fill('#rise',String(n));await p.press('#rise','Enter');
    assert.match(await p.innerText('.energy-quiz'),/Correct/);
    await p.click('#next-energy');
  }
  for(const sel of ['[data-level=a3]','[data-answer=No]']) {
    await p.click(sel); assert.match(await p.innerText('.energy-quiz'),/Correct/);
    await p.click('#next-energy');
  }
  await p.click('[data-level=a2]');await p.click('#check-points');
  assert.match(await p.innerText('.energy-quiz'),/All correct/);
  assert.equal(await p.locator('.enpt.pick rect').count(),1);
  assert.equal(await p.locator('.enpt.pick circle:not(.enring)').count(),0);
  await p.selectOption('#diagram-select','sn1');await p.fill('#rise','100');
  await p.click('[data-level=a2]');await p.waitForSelector('#step-structure svg');
  assert.match(await p.innerText('.level-info'),/carbocation/);
  await p.click('[data-level=a1]');assert.equal(await p.inputValue('#rise'),'100');
  assert.match(await p.innerText('.level-info'),/C–Br bond is breaking/);
  await p.click('.level-info a');await p.waitForSelector('#wplay');
  await p.click('#wresult');assert.match(await p.innerText('#wchange'),/C becomes positive/);
  await p.click('#wstart');assert.equal(await p.inputValue('#wjump'),'0');await fits();
  await visit('mech/intro','#both-transfer');await fits();
  await p.click('#after-transfer');assert.match(await p.innerText('#transfer-response'),/H₂O/);
  await p.click('nav a[href="#/mech/intro/try"]');await p.click('#check-transfer');
  assert.match(await p.innerText('#transfer-response'),/H–Cl/);
  await p.click('#transfer details summary');
  const add=async(f,t)=>{
    await p.selectOption('#transfer [data-from]',f);
    await p.selectOption('#transfer [data-to]',t);
    await p.click('#transfer [data-add]');await p.click('#check-transfer');
  };
  await add('b:Cl-H','H'); assert.match(await p.innerText('#transfer-response'),/Arrow 2.*change the destination/);
  assert.equal(await p.textContent('#transfer .arrow.bad text'),'2');
  const badDash=await p.locator('#transfer .arrow.bad path:first-child').evaluate(n=>
    getComputedStyle(n).strokeDasharray.split(',').map(v=>parseFloat(v)/n.pathLength.baseVal));
  assert.ok(badDash.length===2 && badDash[0]>0 && badDash[1]>0 && badDash[0]+badDash[1]<.5);
  assert.equal(await p.locator('#transfer .arrow.good path:first-child').first().evaluate(n=>getComputedStyle(n).strokeDasharray),'none');
  await p.click('#transfer ol li:last-child button');
  await add('b:Cl-H','Cl'); await p.click('[data-charge="0"]');assert.ok(await p.isHidden('#transfer-next'));
  await p.click('[data-charge="1"]');await p.click('#transfer-next a'); await p.waitForSelector('#mech [data-from]',{state:'attached'});
  assert.equal(await p.locator('#mech ol li').count(),0);
  await p.click('#mech details summary');
  await p.selectOption('#mech [data-from]','lp:O');await p.selectOption('#mech [data-to]','C');
  await p.click('#mech [data-add]');
  const term=p.locator('[data-term="nucleophile"]').first();
  await term.click();
  assert.match(await p.innerText('dialog.term-dialog'),/Counterexample/);
  await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.activeElement.dataset.term==='nucleophile');
  assert.equal(await p.locator('#mech ol li').count(),1);
  await visit('mech/intro/compare','#compare-case');
  for(const c of ['SN2 favored','E2 favored','E2 blocked']){
    await p.click('[data-case="'+c+'"]');assert.match(await p.innerText('#compare-case [role=status]'),/^Correct/);
    if(c!=='E2 blocked') await p.click('#case-next button');
  }
  assert.match(await p.innerText('#compare-case'),/no hydrogen/);
  await visit('energy','#rise');
  for(const width of [375,768,1366]){
    await p.setViewportSize({width,height:800});await fits();
    if(width===1366) assert.ok((await p.locator('#app').boundingBox()).width>1000);
  }
  const {chapters}=await p.evaluate(async()=> (await fetch('guide/index.json')).json());
  for (const c of chapters) {
    const md=await p.evaluate(async f=>(await fetch('guide/'+f)).text(),c.markdown);
    const headings=[...md.matchAll(/^## (.+)$/gm)].map(m=>m[1].trim()).filter(x=>!['Practice','What to learn'].includes(x));
    await visit('ch/'+c.number,'[data-chquiz="'+c.number+'"]');
    // Markdown uses Unicode isotopes. Reconstruct them only from actual
    // superscript digits, so a missing or baseline mass number still fails.
    const rendered=await p.locator('.lesson-notes summary').evaluateAll(nodes=>nodes.map(node=>{
      const copy=node.cloneNode(true);
      for (const sup of copy.querySelectorAll('.chem-unit sup')) {
        sup.textContent=sup.textContent.replace(/[0-9]/g,n=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[n]);
      }
      return copy.textContent;
    }));
    assert.deepEqual(rendered,headings,c.markdown);
    const key=({5:'meso',21:'enolate'})[c.number];
    if (key) {
      const word=p.locator('[data-term="'+key+'"]').first();
      await word.evaluate(el=>{const d=el.closest('details');if(d)d.open=true;});
      await word.click();await p.click('dialog.term-dialog button');
      await p.waitForFunction(key=>document.activeElement.dataset.term===key,key);
    }
  }
  const staticPath=base+'p/topic/'+chapters[15].slug+'.html';
  await p.goto(staticPath);
  assert.equal(await p.locator('a[href$="#/energy"]').evaluate(e=>e.href),base+'#/energy');
  await p.emulateMedia({media:'print'});
  await p.evaluate(()=>window.dispatchEvent(new Event('beforeprint')));
  assert.ok(await p.locator('details p').first().isVisible());
  await p.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
  assert.equal(await p.locator('details[open]').count(),0);
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('ok    Local barriers, linked structures, arrow repairs and competing pathways');
}
