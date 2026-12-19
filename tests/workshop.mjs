import assert from 'node:assert/strict';

export async function workshopChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(6500);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.text().includes('Unable to render study page'))errors.push(m.text());});
  const visit=async(route,sel)=>{await p.goto(base+'#/'+route);await p.waitForSelector(sel);};
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  const choose=async answers=>{for(const [key,v] of Object.entries(answers)) await p.selectOption('[name="'+key+'"]',v);};
  const check=async answers=>{await choose(answers);await p.click('#skill-form button');};
  const study=()=>p.evaluate(async()=>(await import('./js/store.js')).S);
  const backup=()=>p.evaluate(async()=>{
    const b=await import('./js/backup.js');
    return b.parseBackup(JSON.stringify(b.currentProfile()));
  });
  await visit('workshop/stereo','#turn-model');
  const svg=()=>p.getAttribute('#case-visual svg','aria-label'), original=await svg();
  await p.click('#turn-model');assert.notEqual(await svg(),original);
  await p.click('#orient');assert.equal(await svg(),original);
  await p.click('#trace-model');assert.equal(await p.locator('.trace-arc').count(),2);
  await p.click('#turn-model');assert.match(await svg(),/Counterclockwise/);
  await p.click('.meso summary');await p.click('[data-meso=A]');
  assert.match(await p.innerText('#meso-response'),/Correct/);await fits();
  await p.click('#skill-next');
  await check({view:'Toward',turn:'Counterclockwise',hand:'R'});
  assert.match(await p.innerText('#skill-result'),/Correct reasoning/);
  await p.click('#skill-next');
  const ranks={rank0:'D',rank1:'A',rank2:'C',rank3:'B'},trace={view:'Away',turn:'Clockwise',hand:'R'};
  assert.ok(await p.isHidden('#trace-model'));
  await choose(ranks);await p.reload();await p.waitForSelector('[name=rank3]');
  assert.equal(await p.inputValue('[name=rank3]'),'B');
  await check({...trace,rank0:'A',rank1:'D'});
  assert.match(await p.innerText('#skill-result'),/Right letter/);
  assert.ok(await p.isVisible('#trace-model'));
  assert.equal(await p.locator('.needs-work').count(),1);
  assert.equal(await p.isDisabled('[data-stage=far]'),true);
  await p.click('#skill-retry');await check({...ranks,...trace});
  assert.equal((await backup()).workshop[5].near.ok,false);
  await visit('stats','.skill-progress');
  assert.match(await p.innerText('.skill-progress'),/0 of 1 correct/);
  // Simulate arrival on the scheduled date without waiting a real week.
  await p.evaluate(async()=>{
    const {S,save,today}=await import('./js/store.js');
    S.workshop[5].due=today();save();
  });
  await visit('workshop/stereo','#skill-form');
  assert.match(await p.innerText('#case-title'),/Lactic/);
  await check({rank0:'C',rank1:'B',rank2:'D',rank3:'A',view:'Toward',turn:'Clockwise',hand:'S'});
  assert.equal((await study()).workshop[5].far.ok,true);
  await visit('stats','.skill-progress');assert.match(await p.innerText('.skill-progress'),/1 of 1 correct/);
  for(const [id,comparison,near] of [
    ['charge',{lines:'3',charge:'0'},{pairs:'3',lines:'1',charge:'−1'}],
    ['acid',{donor:'CH₃CH₂OH',weaker:'CH₃CH₂OH',side:'Reactants'},{donor:'HCO₂H',weaker:'CH₃NH₃⁺',side:'Products'}],
    ['carbonyl',{groups:'0',side:'Right'},{site:'Carbonyl carbon',groups:'1',side:'Right'}]
  ]) {
    await visit('workshop/'+id,'#skill-next');await p.click('#skill-next');
    await check(comparison);await p.click('#skill-next');await check(near);
    assert.match(await p.innerText('#skill-result'),/Correct reasoning/);await fits();
  }
  await visit('workshop/sheet','#toggle-key');assert.ok(await p.isHidden('#sheet-key'));
  await p.click('#toggle-key');assert.equal(await p.locator('#sheet-key article').count(),4);await fits();
  console.log('ok    four guided lessons, first and delayed scores, retry, rotation, meso, drafts and worksheet');

  await visit('ch/26','#markread');await p.click('#markread');
  await visit('mix','[data-topic-quiz="26"]');assert.equal(await p.locator('.mixcard').count(),0);
  await p.click('[data-topic-quiz="26"]');await p.waitForURL('**/#/review/practice');
  await visit('ch/5','#markread');await p.click('#markread');
  await visit('mix','[data-choice]');assert.match(await p.innerText('#app'),/This set · topic 5/);
  await p.locator('[data-choice]').first().click();await p.waitForSelector('#pgo');
  assert.match(await p.innerText('#concept-feedback'),/Review|Correct/);
  const first=(await study()).mix.set;assert.equal(first.got.length,1);
  await visit('ch/2','#markread');await p.click('#markread');
  await visit('mix','[data-choice]');assert.match(await p.innerText('#app'),/Saved set in progress/);
  assert.deepEqual((await study()).mix.set,first);
  await p.click('.mixtopics summary');await p.click('#mix-auto');
  await p.waitForFunction(()=>document.querySelector('.ppos')?.innerText.includes('Question 1 of'));
  assert.deepEqual((await study()).mix.set.scope,[2,5]);await fits();
  await visit('spec/count/compare','#count-explain');
  for (const [total,why,valid] of [['5','simple',true],['6','distinct',true],['5','overlap',true],['6','split',false]]) {
    await choose({total,why});await p.click('#count-explain button');
    assert.equal((await p.innerText('#count-result')).includes('fits'),valid);
  }
  await fits();
  console.log('ok    topic fallback, concept grading, resume mixed set and alternative NMR counts');

  await visit('spec/count','[data-ch]');
  await p.click('[data-ch="1"]');await p.click('[data-cc="1"]');
  await p.waitForSelector('.count-note');await fits();

  await visit('ch/11','a[href="#/studio/s_cishex/back"]');
  await p.locator('a[href="#/studio/s_cishex/back"]').first().click();
  await p.click('[data-bk="3-hexyne"]');await p.waitForSelector('[data-bk="1-butyne"]');
  await p.click('#route-view summary');await p.click('[data-route-step="1"]');
  await p.waitForSelector('.route-pair svg');await fits();
  assert.match(await p.innerText('#route-detail'),/C3≡C4 → C3=C4/);
  await p.click('.tabs a[href$="/fwd"]');await p.waitForSelector('[data-sy]');
  await p.click('[data-sy^="NaNH₂"]');
  await p.waitForFunction(()=>document.querySelector('#synsteps')?.innerText.includes('What kind'));
  await p.reload();await p.waitForSelector('#route-detail svg');await p.waitForSelector('[data-sy]');
  assert.match(await p.innerText('#synsteps'),/What kind/);await backup();
  await p.click('.tabs a[href$="/back"]');await p.click('[data-bk="1-butyne"]');
  await p.click('#bkfb a[href$="/variant"]');
  await choose({precursor:'3-Heptyne',reduction:'Na, liquid NH₃',growth:'NaNH₂ then ethyl bromide'});
  await p.click('#route-variant button');await p.waitForSelector('#variant-feedback .ok');
  await visit('studio/s_cishex/why','#myreason');await p.fill('#myreason','Control geometry last.');
  await p.click('#tonb');await p.waitForSelector('#nbstrat');
  assert.equal(await p.inputValue('#nbstrat'),'Control geometry last.');
  await p.click('#nb-repair summary');await p.selectOption('#nb-step','2');
  await p.fill('#nb-mistake','Pd on carbon');await p.fill('#nb-fix','Use Lindlar');await p.fill('#nb-why','Stop after one addition');
  await p.click('#nbrepaircard');await p.click('#nb-card-status a');
  await p.waitForSelector('#reveal');assert.ok(!(await p.innerText('#app')).includes('Use Lindlar'));
  await p.click('#reveal');await p.click('#ans a[href$="/repair"]');
  await p.waitForSelector('.repair-row');assert.equal(await p.inputValue('#nb-fix'),'Use Lindlar');
  assert.equal((await backup()).notebook.entries[0].repair.step,2);await fits();

  await visit('retro/ro_hexanone3','[data-start="C#CCC"]');await p.click('[data-start="C#CCC"]');
  await p.selectOption('#rtcard',{index:1});await p.click('#rtsk .sk-list summary');
  await p.click('#rtsk .sk-list [data-a=add]');await p.click('#rtcheck');await p.waitForSelector('#rt-reason');
  await p.fill('#rt-reason','Check carbon balance.');await p.click('#rtkey');await p.waitForSelector('.route-proposal');
  await p.click('#rttonb');await p.waitForSelector('#nbdisc');await p.reload();
  await p.waitForSelector('#nbstrat');assert.equal(await p.inputValue('#nbstrat'),'Check carbon balance.');
  assert.match(await p.inputValue('#nbdisc'),/Ungraded proposal/);
  assert.ok(!(await backup()).log.e.some(e=>e[1]==='ro:ro_hexanone3'));await fits();
  // Exercise RDKit's annotated SVG renderer for every mapped transformation.
  const count=await p.evaluate(async()=>{
    const {routeStrip,bindStrip}=await import('./js/route-view.js');
    const {synth}=await fetch('data/reactions.json').then(r=>r.json());
    const fixture=document.createElement('div');document.body.append(fixture);
    let count=0;
    for (const x of synth) {
      fixture.innerHTML=routeStrip(x,{inspect:true});
      bindStrip(x,{},()=>{});
      for(const button of fixture.querySelectorAll('[data-route-step]')) {
        button.click();
        await new Promise(resolve=>setTimeout(resolve,0));
        if (fixture.querySelectorAll('svg').length!==2 || !fixture.querySelector('li'))
          throw Error('No route drawing for '+x.id+' step '+button.textContent);
        count++;
      }
    }
    fixture.remove();return count;
  });
  assert.equal(count,97);
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('ok    route maps, switching direction, trans variant, correction card, ungraded proposal and backup');
}
