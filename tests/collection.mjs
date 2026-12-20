import assert from 'node:assert/strict';

export async function collectionChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  const external=[],errors=[],asked=[];
  await ctx.route(u=>!u.href.startsWith(base),r=>{external.push(r.request().url());return r.abort();});
  const p=await ctx.newPage();
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>asked.push(r.url()));
  p.setDefaultTimeout(10000);
  const visit=async(route,selector)=>{await p.goto(base+'#/'+route);await p.waitForSelector(selector);};
  const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  try {
    await visit('','.motd img');
    assert(!asked.some(url=>/RDKit|3Dmol|structures\/model-/.test(url)));
    await visit('name/ch/4','#nf');
    await p.waitForSelector('mol-figure img');
    assert(!asked.some(url=>/RDKit/.test(url)));
    const target=await p.evaluate(async()=>{
      const xs=await fetch('data/names.json').then(r=>r.json());
      return xs.find(x=>x.smiles===document.querySelector('mol-figure').dataset.smiles).name;
    });
    await p.fill('#nin','unrecognized name');
    await p.click('#nf .pri');await p.waitForSelector('#nfb button');
    assert.match(await p.innerText('#nfb'),/No attempt counted/);
    assert.deepEqual(external,[]);
    await p.fill('#nin',target);await p.click('#nf .pri');
    await p.waitForSelector('#nnext');
    assert.match(await p.innerText('#nfb'),/Correct/);

    await visit('mol/2-methylpentane','#atom-select');
    assert.equal(await p.locator('[data-atom]').count(),6);
    await p.click('[data-atom="1"]');
    assert.match(await p.innerText('#atom-detail'),/C2.*C1, C3, C4, 1 hydrogen/);
    await p.click('.model-more summary');
    for (const sel of ['[data-rotate="30"]','[data-zoom="1.2"]','[data-st=fill]','#hyd','#lbl',
      '[data-axis=x]','[data-axis=y]','[data-axis=z]','#spin','#reset']) {
      await p.click(sel);
      assert.equal(await p.getAttribute('[data-atom="1"]','aria-pressed'),'true');
    }
    assert.equal(await p.getAttribute('#spin','aria-pressed'),'false');
    await p.selectOption('#atom-select','3');
    assert.match(await p.getAttribute('#viewer','aria-label'),/atom 4/);await fits();
    // With hydrogen hidden, the central oxygen is the one target in water.
    await visit('mol/water','#atom-select');
    await p.click('.model-more summary');await p.click('#hyd');await p.click('.model-more summary');
    await p.locator('#viewer canvas').first().click();
    assert.equal(await p.getAttribute('[data-atom="0"]','aria-pressed'),'true');
    assert.match(await p.innerText('#atom-detail'),/Oxygen.*2 hydrogens/);
    await visit('mol/outside-the-collection','#lookup-online');
    assert.deepEqual(external,[]);
    await p.click('#lookup-online');
    await p.waitForFunction(()=>document.querySelector('#lookup-state').textContent.includes('did not respond'));
    assert.equal(external.length,1);assert.match(external[0],/pubchem/);
    await p.evaluate(async()=>{
      const {S,save}=await import('./js/store.js');
      S.display={no3d:'1'};save();
    });
    await visit('mol/ethanol','#show3d');
    assert.equal(await p.locator('#viewer').count(),0);
    await p.click('#show3d');await p.waitForSelector('#atom-select');
    assert.equal(await p.locator('[data-atom]').count(),3);
    await p.evaluate(()=>{
      localStorage.setItem('hydride-seek-mol',JSON.stringify({'name:flat':{name:'flat',title:'Flat record',
        dim:'2d',sdf:'',smiles:'CCC',how:'Local test record'}}));
    });
    await p.reload();await p.waitForSelector('#show3d');
    await visit('mol/flat','.mol-static h2');
    assert.match(await p.innerText('.mol-static'),/2D drawing/);
    assert.equal(await p.locator('#viewer,#show3d').count(),0);
    console.log('ok    course names offline, separate network action, linked atoms, keyboard controls and 2D fallback');

    await visit('chains/3','#chain-guess');
    assert.equal(await p.locator('#chain-key').innerText(),'');
    await p.fill('#chain-length','6');await p.fill('#chain-positions','2,4,5');
    await p.fill('#chain-name','2,4,5-trimethylhexane');await p.click('#chain-guess .pri');
    await p.waitForSelector('#chain-key h2');
    assert.equal(await p.innerText('#chain-key h2'),'2,3,5-trimethylhexane');
    assert.deepEqual(await p.locator('.first-loc').allTextContents(),['3','4']);
    await p.click('[data-chain=reverse]');assert.match(await p.innerText('#chain-reading'),/2, 4, 5/);
    await p.click('[data-chain=plain]');assert.equal(await p.locator('#chain-sketch circle').count(),0);
    await p.click('#chain-retry');assert.equal(await p.inputValue('#chain-name'),'');
    await visit('chains/5','#chain-guess');
    await p.click('#chain-show');await p.click('[data-chain=alternate]');await fits();
    assert.match(await p.innerText('#chain-reading'),/only 1 branch/);
    console.log('ok    alkane prediction, first difference, alternate chain, reset and unmarked view');

    await visit('rxn/predict/hbr','#pk-reference');
    await p.click('#pksk .sk-text summary');
    await p.fill('#pksk [data-sk=smiles]','CCO');
    await p.click('#pksk [data-a=apply]');
    await p.waitForSelector('#pksk [data-a=apply]:enabled');
    const bonds=()=>p.locator('#pksk svg.sk').innerHTML();
    const before=await bonds();
    await p.evaluate(()=>{document.querySelector('#pk-reference').focus({preventScroll:true});scrollTo(0,70);});
    const y=await p.evaluate(()=>scrollY);
    await p.press('#pk-reference','Enter');await p.waitForSelector('#trail-back');
    assert.match(await p.innerText('#app .card'),/HBr/);
    await p.goBack();await p.waitForSelector('#pk-reference');
    await p.waitForFunction(y=>Math.abs(scrollY-y)<3,y);
    assert.equal(await p.evaluate(()=>document.activeElement.id),'pk-reference');
    assert.equal(await bonds(),before);
    await p.click('#pk-reference');await p.click('#trail-back');await p.waitForSelector('#pk-reference');
    assert.equal(await bonds(),before);
    assert.equal(await p.inputValue('#pksk [data-sk=smiles]'),'CCO');
    const shared=await ctx.newPage();
    await shared.goto(p.url());await shared.waitForSelector('#pksk svg.sk');
    assert.notEqual(await shared.locator('#pksk svg.sk').innerHTML(),before);
    assert.equal(await shared.inputValue('#pksk [data-sk=smiles]'),'');
    await shared.close();
    console.log('ok    reagent detour, Back restores sketch, scroll and focus, shared URL starts clean');

    await visit('about','.notation-sample');
    await p.click('.notation-sample summary');
    assert.equal(await p.locator('.notation-sample .chem-unit[aria-label="carbon thirteen"] sup').count(),1);
    assert.equal(await p.locator('.notation-sample .chem-unit[aria-label="S N 2"] sub').count(),2);
    for (const theme of ['notebook','fumehood','litmus','chalkboard','blueprint','periodic','contrast']) {
      await p.evaluate(t=>{document.documentElement.dataset.theme=t;document.documentElement.style.fontSize='135%';},theme);
      assert.ok(await p.evaluate(()=>Array.from(document.querySelectorAll('.notation-sample .chem-unit'))
        .every(el=>el.getClientRects().length===1 && el.getBoundingClientRect().right<=innerWidth)));
      await fits();
    }
    await p.evaluate(()=>document.documentElement.style.fontSize='');
    await visit('rank/Carbocations','#rcheck');
    for (let i=await p.locator('[data-rk]').count()-1;i>=0;i--) await p.click('[data-rk="'+i+'"]');
    await p.click('#rcheck');await p.click('[data-quiet]');
    assert.equal(await p.locator('.study-cue').count(),0);
    assert.ok(await p.isVisible('#rank-thought'));
    await p.reload();await p.waitForSelector('#rcheck');
    assert.ok(await p.evaluate(()=>document.documentElement.classList.contains('quiet-coach')));
    await visit('about','[data-disp=coach]');
    await p.selectOption('[data-disp=coach]','');
    assert.ok(!await p.evaluate(()=>document.documentElement.classList.contains('quiet-coach')));
    assert.deepEqual(errors,[]);
    console.log('ok    formula markup at 135% in seven themes and persistent coach choice');
    await visit('play/rush','#rgo');
    await p.click('a[href="#/play/study"]');
    await p.waitForSelector('#rs-topic');
    assert.match(await p.innerText('#rs-topic'),/Sample: Organic chemistry I/);
    const setTopic = async n => {
      const value = await p.locator('#rs-topic option').evaluateAll((opts,n)=>opts.find(o=>o.textContent.startsWith('Topic '+n+' ·')).value,n);
      await p.selectOption('#rs-topic',value);await p.click('#rs-form .pri');
    };
    await setTopic(7);
    assert.equal(await p.locator('.timer').count(),0);
    assert.equal(await p.locator('[data-rs]').count(),2);
    const choose = async (reverse,correct) => {
      const prompt = await p.innerText('.rs-prompt');
      const want = reverse ? (prompt.includes('t-BuOK')?'Hofmann':'Zaitsev') : (prompt.includes('Hofmann')?'t-BuOK':'NaOEt');
      const buttons = p.locator('[data-rs]');
      const index = (await buttons.allTextContents()).findIndex(x=>x.includes(want));
      assert.ok(index>=0);
      await p.fill('#rs-why','Check the size of the base');
      await buttons.nth(correct ? index : 1-index).click();
      assert.equal(await p.inputValue('#rs-why'),'Check the size of the base');
      assert.match(await p.innerText('#rs-feedback'),/Conditions/);
      assert.match(await p.innerText('.choices .right'),/Correct/);
      if (!correct) assert.match(await p.innerText('.choices .wrong'),/Your choice/);
      await fits();await p.click('#rs-next');
    };
    await choose(false,false); await choose(false,true);
    assert.match(await p.innerText('#reagent-study h2'),/What change/);
    await choose(true,true);
    assert.match(await p.innerText('#reagent-study'),/First try 1 \/ 2 · Reverse questions 1 \/ 1/);
    await p.click('#rs-again'); await p.waitForSelector('#rs-topic');
    await setTopic(16);
    for (let i=0;i<2;i++) {
      await p.click('#reagent-study .choices button'); await p.click('#rs-no');await p.click('#rs-next');
    }
    assert.match(await p.innerText('#reagent-study'),/Review these changes/);
    await fits();assert.deepEqual(errors,[]);
    console.log('ok    untimed topic choices, explanations, reverse repair, preserved first score and single-card recall');
  } finally {await ctx.close();}
}
