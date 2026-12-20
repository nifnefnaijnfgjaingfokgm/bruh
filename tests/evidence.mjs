import assert from 'node:assert/strict';

export async function evidenceChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(7000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  const visit=async(route,sel)=>{await p.goto(base+'#/'+route);await p.waitForSelector(sel);};
  const read=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-exam-v1')));
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  const answer=async(fs,miss)=>{
    for (const f of fs) {
      const v=miss===f.key?f.options.find(v=>v!==f.answer):f.answer;
      const group=p.locator('[data-pin='+f.key+'] input');
      const i=await group.evaluateAll((a,v)=>a.findIndex(x=>x.value===v),v);
      assert.ok(i>=0);
      await group.nth(i).check();
    }
  };
  const log=()=>p.evaluate(async()=>(await import('./js/log.js')).all());
  try {
    await visit('mock','#mkex');
    await p.selectOption('#mkex','topics');
    if (!await p.locator('#mkpick [data-all=""]').isVisible()) await p.click('#mkpick summary');
    await p.click('#mkpick [data-all=""]');
    await p.check('#mkpick [value="15"]');
    await p.selectOption('#mkmode','simulation');
    await p.click('#mkf button.pri');
    await p.waitForSelector('#simSubmit:enabled');
    const ex=await read(),id=ex.ids[0];
    assert.equal(ex.mock.items[0].sec,'spectra');
    const fields=await p.evaluate(async id=>{
      const E=await import('./js/evidence.js'),{cardId}=await import('./js/store.js');
      return E.fields(E.cardsFor(cardId).find(c=>c.id===id).x);
    },id);
    await p.waitForSelector('[data-model] img');
    assert.equal(await p.locator('[data-model] img').count(),2);
    await fits();
    await p.click('#simSubmit');
    assert.equal((await read()).index,0);
    await answer(fields,'exclude');
    const draft=(await read()).draft;
    await p.reload();
    await p.waitForSelector('#simSubmit:enabled');
    assert.deepEqual((await read()).draft,draft);
    assert.equal((await read()).deadline,ex.deadline);
    assert.equal(await p.locator('#ev-fields :checked').count(),4);
    assert.equal(await p.innerText('#ev-feedback'),'');
    assert.equal(await p.locator('#ev-check,#ans,#ev-fields .right').count(),0);
    for (const [index] of ex.ids.entries()) {
      await p.waitForSelector('#simSubmit:enabled');
      await p.click(index?'#simSkip':'#simSubmit');
      await p.waitForFunction(i=>{
        const a=JSON.parse(localStorage.getItem('hydride-seek-exam-v1'));
        return !a || a.index>i;
      },index);
    }
    await p.waitForSelector('.exam-results');
    const history=await p.evaluate(async()=>{
      const b=await import('./js/backup.js');
      return b.parseBackup(JSON.stringify(b.currentProfile())).practiceHist.at(-1);
    });
    assert.equal(history.mock.max,4);assert.equal(history.mock.score,0);
    assert.equal(history.report.answers[id].result,'miss');
    assert.match(history.report.answers[id].note,/Structure correct. Evidence 2 of 3/);
    assert.equal((await log()).length,0);

    await visit('review/item/'+id,'#ev-check');
    await answer(fields);
    await p.click('#ev-check');
    assert.match(await p.innerText('#ev-feedback'),/Structure correct. Evidence 3 of 3/);
    await p.click('[data-g="1"]');
    assert.equal((await log()).at(-1)[7].result,'right');
    const mid=await p.evaluate(async()=>(await import('./js/store.js')).cardId('mech:sn2:0'));
    await visit('review/item/'+mid,'#mhint');
    await p.click('#mhint');await p.click('#mshow');
    assert.match(await p.innerText('#ans'),/Used a hint/);
    await p.click('[data-g="4"]');
    const last=(await log()).at(-1);
    assert.equal(last[7].result,'assisted');assert.equal(last[3],4);

    await visit('spec/sid/butanal','#sidcheck');
    await p.click('#sidcheck');
    await p.waitForSelector('#sid-missing:not(:empty)');
    const clues=await p.evaluate(async()=>{
      const SP=await import('./js/spec.js'),P=await import('./js/specpage.js');
      return P.puzzleClues(SP.readMol(await SP.loadRDKit(),'CCCC=O'));
    });
    await answer(clues,'protons');
    await p.click('#sidsk .sk-text summary');
    await p.fill('#sidsk [data-sk=smiles]','CCCC=O');
    await p.click('#sidsk [data-a=apply]');
    await p.waitForSelector('#sidsk [data-a=apply]:enabled');
    await p.click('#sidcheck');
    assert.match(await p.innerText('#sidfb'),/Structure correct. Evidence 2 of 3/);
    await p.click('#sidfb button');
    assert.equal(await p.locator('[data-pin=protons] :focus').count(),1);
    await answer([clues[2]]);
    await p.click('#sidcheck');
    await p.waitForSelector('#sidafter');
    assert.match(await p.innerText('#sidfb'),/Structure correct. Evidence 3 of 3/);
    const tries=(await log()).filter(e=>e[1]==='spec:sid:butanal');
    assert.equal(tries.length,1);assert.equal(tries[0][7].result,'miss');
    await visit('stats','.first-outcomes');
    const stats=await p.innerText('.first-outcomes');
    assert.match(stats,/1 of 3 correct without help/);assert.match(stats,/1 used a hint/);
    assert.match(stats,new RegExp((ex.ids.length-1)+' of '+ex.ids.length+' questions unanswered'));
    await fits();
    await visit('changes','#contributors');
    const hybrid=await p.locator('.acetate').first().evaluate(el=>el.outerHTML);
    await p.click('[data-form=B]');
    assert.equal(await p.locator('.acetate').first().evaluate(el=>el.outerHTML),hybrid);
    assert.match(await p.innerText('#pair-reading'),/lone pair on the lower oxygen/);
    assert.equal(await p.locator('.book-arrow').count(),2);
    await p.uncheck('#show-pairs');
    assert.equal(await p.locator('.book-arrow').count(),0);
    await p.click('[data-view="1"]');
    await p.click('[data-turn="60"]');
    await p.press('#turn-angle','ArrowRight');
    assert.match(await p.innerText('#rear-label'),/65°/);
    await p.click('[data-view="2"]');
    await fits();
    await p.click('[data-view="3"]');
    for (const [mode,reason] of [[2,1],[0,1],[1,2]]) {
      await p.check('[name=kind][value="'+mode+'"]');
      await p.check('[name=reason][value="'+reason+'"]');
      await p.click('#change-form button');
      if (mode===2) assert.match(await p.innerText('#change-note'),/Relationship correct · Review the reason/);
      await fits();
      await p.click('#change-next');
    }
    assert.match(await p.innerText('#change-panel'),/2 of 3 fully supported/);
    await p.click('#change-reset');
    assert.equal(await p.locator('#change-form :checked').count(),0);
    await visit('rank/Carbocations','#rcheck');
    const n=await p.locator('[data-rk]').count();
    const reverse=async()=>{
      for (let k=n-1;k>=0;k--) await p.click('[data-rk="'+k+'"]');
      await p.click('#rcheck');
      await p.waitForSelector('#rank-repair');
      assert.equal(await p.locator('.rank-pair').count(),2);
      assert.equal(await p.locator('.rorder small,.rorder .right,.rorder .wrong,.rcorrect').count(),0);
    };
    await reverse();
    const note='<b>delocalization</b>';
    await p.fill('#rank-thought',note);
    await p.click('#rank-repair .pri');
    assert.ok((await p.innerText('.pair-repair')).includes(note));
    await p.locator('[data-why]').first().click();
    await p.waitForSelector('#rretry');
    assert.equal(await p.locator('.rcorrect li').count(),n);
    await fits();
    await p.click('#rretry');await reverse();
    await p.click('#rank-unsure');
    await p.waitForSelector('#rnext');
    assert.match(await p.innerText('.pair-repair'),/missing|conditions/);
    assert.equal((await log()).filter(e=>e[2]==='rank').length,1);
    assert.ok(!JSON.stringify(await log()).includes(note));
    await p.click('#rnext');
    assert.equal(await p.locator('.pair-repair').count(),0);
    console.log('ok    ranking pair repair, uncertain pairs, local reflection and retry');
    assert.deepEqual(errors,[]);
    console.log('ok    stationary resonance hybrid, electron assignments, bond angle control and classification');
    console.log('ok    spectral simulation and saved responses, independent scoring, clue repair and scheduling');
  } finally {await ctx.close();}
}
