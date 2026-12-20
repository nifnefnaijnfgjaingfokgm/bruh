import assert from 'node:assert/strict';
import {rankCardId} from '../js/course-cards.js';

export async function revisionChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  const p=await ctx.newPage(),errors=[];
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const visit=async(page,selector)=>{await p.goto(base+'#/'+page);await p.waitForSelector(selector);};
  const choose=async order=>{for(const k of order) await p.click('[data-rk="'+k+'"]'); await p.click('#rcheck');};
  const score=()=>p.evaluate(async()=>{
    const {S}=await import('./js/store.js'),log=await import('./js/log.js');
    return {cards:S.cards,hist:S.hist,rank:S.rank,practice:S.practiceHist,log:log.all()};
  });
  const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
  try {
    await visit('corrections','.erratum');
    assert.equal(await p.locator('.erratum').count(),13);
    await p.click('a[href="#/corrections/grading"]');
    await p.waitForFunction(()=>document.querySelectorAll('.erratum').length===5);
    await p.click('a[href="#/corrections/mine"]');
    await p.waitForSelector('.revision-filter');await p.waitForSelector('.erratum',{state:'detached'});
    const id=rankCardId('leavingg3');
    await p.evaluate(async id=>{
      const {S,save}=await import('./js/store.js');
      S.rank={leavingg3:false,acidity1:true};
      S.practiceHist=[{attemptId:'pre-revision',label:'Old set',n:1,right:0,secs:11,
        report:{ids:[id],answers:{[id]:{result:'miss',given:'prior attempt'}},exam:true}}];
      save();
    },id);
    await visit('','.revision-notice a');
    await p.click('.revision-notice a');await p.waitForSelector('.erratum');
    assert.equal(await p.locator('.erratum').count(),1);
    await visit('results/pre-revision','.exam-results');
    await p.locator('.exam-results summary').first().click();
    assert.match(await p.innerText('.exam-results'),/no saved key version/);
    assert.match(await p.innerText('.exam-results'),/0 of 1 correct/);
    await p.click('a[href="#/corrections/leavingg3"]');
    await p.waitForSelector('.erratum');
    const before=await score();
    await p.click('.erratum .pri');await p.waitForSelector('#rcheck');
    assert.equal(await p.locator('.key-record,.tie-note').count(),0);
    await choose([0,1,3,2]);
    assert.match(await p.innerText('#rfb'),/Order right/);
    await p.click('[data-why="conj"]');await p.waitForSelector('#rreturn');
    assert.equal(await p.locator('.position-label:text("Equivalent position")').count(),2);
    assert.match(await p.innerText('.tie-note'),/Either order/);
    await p.click('.key-record summary');
    assert.match(await p.innerText('.key-record'),/Independent chemistry review pending/);
    await fits();
    await p.click('#rreturn');await p.click('.erratum .pri');
    await p.waitForSelector('[data-rk="0"]');
    assert.equal(await p.locator('[data-rb]').count(),0);
    await choose([0,2,3,1]);
    await p.waitForSelector('#rank-repair');
    assert.equal(await p.locator('[data-rb="2"].rank-pair').count(),0);
    await p.click('#rank-unsure');await p.click('[data-why="conj"]');
    await p.waitForSelector('#rreturn');
    assert.deepEqual(await score(),before);
    for(const [name,order,why] of [['acidity10',[0,1,2,3,4],'acidscale'],['sn1sn2e17',[0,2,1],'basepath']]){
      await visit('rank/retry/'+name,'#rcheck');
      await choose(order);
      await p.click('[data-why="'+why+'"]');await p.waitForSelector('#rreturn');
      assert.match(await p.innerText('#rfb'),/Correct reason/);
      await fits();
    }
    assert.deepEqual(await score(),before);
    console.log('ok    legacy key, personal corrections, equivalent orders, fresh retries and untouched history');
    await visit('review/item/'+id,'#rcheck');
    await choose([0,1,3,2]);
    await p.waitForSelector('#ans:not([hidden])');assert.match(await p.innerText('#rfb'),/Correct order/);
    await visit('mix/skeleton','[data-choice]');
    assert.equal(await p.locator('.key-record').count(),0);
    await p.locator('[data-choice]').first().click();
    await p.click('#pnext .key-record summary');
    assert.match(await p.innerText('#pnext .key-record'),/Shared rule/);
    await fits();
    await visit('corrections/nucleoph2','.erratum');
    await p.click('.key-record summary');
    assert.match(await p.innerText('.key-record'),/Open question/);
    await p.setViewportSize({width:320,height:810});
    await p.evaluate(()=>document.documentElement.style.fontSize='135%');
    await fits();
    await visit('rank/retry/no-such-item','#app h1');
    assert.equal(await p.locator('#rcheck').count(),0);
    assert.deepEqual(errors,[]);
    console.log('ok    review grade, post-answer sources, mixed rule, open questions and enlarged text');
  } finally {await ctx.close();}
}


export async function diagramChecks(browser,base) {
  for (const theme of ['notebook','fumehood']) {
    const ctx=await browser.newContext({viewport:{width:360,height:812}});
    try {
      await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
      await ctx.addInitScript(theme=>localStorage.setItem('hydride-seek-theme',theme),theme);
      const p=await ctx.newPage(), errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(9000);
      const visit=async(route,selector)=>{
        await p.goto(base+'#/'+route);
        await p.waitForSelector(selector);
      };
      const fits=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),p.url());
      await visit('mech/sn2','#mech');
      await p.evaluate(()=>document.documentElement.style.filter='grayscale(1)');
      assert.equal(await p.getAttribute('html','data-theme'),theme);
      await p.click('.diagram-key summary');
      assert.match(await p.innerText('.diagram-key'),/dashed arrow/);
      await fits();
      await visit('spec/nmr/ethanol','[data-signal]');
      await p.click('.diagram-key summary');
      await p.click('[data-signal="0"]');await p.waitForSelector('[data-nmr="0"].sel');
      assert.match(await p.innerText('[data-signal="0"]'),/Selected/);
      assert.equal(await p.getAttribute('[data-nmr="0"]','aria-pressed'),'true');
      await p.click('[data-nl="0"]');await p.waitForSelector('[data-nmr="0"].done');
      assert.notEqual(await p.locator('.hit.done').evaluate(n=>getComputedStyle(n).strokeDasharray),'none');
      assert.match(await p.getAttribute('[data-nmr="0"]','aria-label'),/assigned to/);
      assert.match(await p.innerText('[data-signal="0"]'),/✓/);
      await fits();
      await visit('play/seek','#sgo');
      await p.click('#sgo');await p.click('#scheck');
      assert.ok(await p.locator('.checks label.missed').count()>0);
      assert.equal(await p.locator('.checks input:enabled').count(),0);
      assert.match(await p.innerText('.checks'),/Missed/);await fits();
      await visit('play/pka','#pgo');
      await p.click('#pgo');await p.click('[data-d="0"]');
      assert.match(await p.innerText('.duel .right'),/Stronger acid/);
      assert.match(await p.innerText('.duel .wrong'),/Weaker acid/);await fits();
      await visit('play/match','#mgo');
      await p.click('#mgo');await p.click('[data-l="0"]');
      assert.equal(await p.getAttribute('[data-l="0"]','aria-pressed'),'true');
      await p.click('[data-r="0"]');
      assert.match(await p.innerText('#match-status'),/Matched|different reaction/);
      assert.equal(await p.locator('.matchgrid [aria-pressed=true]').count(),0);
      assert.deepEqual(errors,[]);
    } finally { await ctx.close(); }
  }
  console.log('ok    diagram keys, signal outlines and labeled games at 360px in light and dark grayscale');
}

export async function landingChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  const seen=[],errors=[];
  let broken=false;
  try {
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.setDefaultTimeout(9000);
    await ctx.route('**/*',route=>{
      const url=route.request().url();
      if (!url.startsWith(base)) return route.abort();
      const path=url.slice(base.length);
      seen.push(path);
      if (broken && path==='data/today.json') return route.fulfill({json:{format:1,data:{}}});
      if (broken && path.startsWith('data/structures/figure-')) return route.abort();
      return route.continue();
    });
    await p.goto(base+'#/');
    await p.waitForSelector('.motd img');
    await p.evaluate(async()=>{
      const {S,save}=await import('./js/store.js');
      const {cardId}=await import('./js/card-id.js');
      const {newAttempt,EXAM_KEY}=await import('./js/attempt.js');
      const id=cardId('rank:leavingg3'), front='A personal question';
      S.cardsOnToday=true; S.read={7:true}; S.own=[{front,back:'Example',ch:7}];
      for(const k of [id,cardId(front),'unknown']) S.cards[k]={reps:2,due:1};
      localStorage.setItem(EXAM_KEY,JSON.stringify(newAttempt([id],{label:'Timed ranking',mins:10})));
      save();
    });
    await p.reload();await p.waitForSelector('#resumeExam');
    assert.equal(await p.textContent('#due'),'2');
    assert.match(await p.innerText('.today'),/Review 2 due/);
    await p.goto(base+'#/learn');await p.waitForSelector('.ch .bar');
    const totals=()=>p.locator('.ch .bar').evaluateAll(els=>els.map(e=>e.title));
    const summary=await totals();
    assert.equal(summary.length,27);
    assert(seen.includes('data/today.json'));
    assert(!seen.some(url=>/RDKit|3Dmol|mechanisms.json|reactions.json|notes.json|trends.json|rankings.json|flashcards.tsv|guide\/index.json/.test(url)));
    await p.goto(base+'#/mech/sn2');await p.waitForSelector('#mech svg');
    assert(seen.includes('data/mechanisms.json'));
    assert(!seen.some(url=>/reactions.json|trends.json|rankings.json|flashcards.tsv|guide\/index.json/.test(url)));
    await p.goto(base+'#/rank');await p.waitForSelector('a[href="#/review/deck/rank"]');
    assert.equal(seen.filter(x=>x==='data/notes.json').length,1);
    assert(!seen.some(url=>/reactions.json|trends.json|flashcards.tsv|guide\/index.json/.test(url)));
    await p.goto(base+'#/');await p.waitForSelector('#resumeExam');
    const menu=await p.innerText('.today');
    assert.match(menu,/Continue: Push arrows/);
    await p.click('#resumeExam');
    await p.waitForSelector('#rcheck');
    assert.equal(await p.locator('[data-rk]').count(),4);
    await p.goto(base+'#/learn');await p.waitForSelector('.ch .bar');
    assert.deepEqual(await totals(),summary);
    await p.goto(base+'#/');await p.waitForSelector('#resumeExam');
    assert.equal(await p.innerText('.today'),menu);
    assert.equal(await p.textContent('#due'),'2');
    assert.equal(seen.filter(x=>x==='data/rankings.json').length,1);
    broken=true;
    await p.reload();await p.waitForSelector('#resumeExam');
    await p.waitForFunction(()=>document.querySelector('.motd mol-figure') && !document.querySelector('.motd img'));
    assert.equal(await p.textContent('#due'),'2');
    assert.equal(seen.filter(x=>x==='data/rankings.json').length,2);
    assert(!seen.some(url=>/RDKit|3Dmol/.test(url)));
    assert.deepEqual(errors,[]);
    console.log('ok    compact Today, 27 identical topic totals, saved due cards, exam resume and damaged index fallback');
  } finally {await ctx.close();}
}
