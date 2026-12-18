import assert from 'node:assert/strict';

export async function tabChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:375,height:812}});
  const errors=[],outbound=[];
  await ctx.route(u=>!u.href.startsWith(base),r=>{outbound.push(r.request().url());return r.abort();});
  const tab=async()=>{
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(String(e)));p.setDefaultTimeout(6000);
    await p.goto(base+'#/stats');await p.waitForSelector('.cardstats');return p;
  };
  const a=await tab(), b=await tab();
  const answer=(p,id,g,t)=>p.evaluate(async({id,g,t})=>{
    const st=await import('./js/store.js'), log=await import('./js/log.js');
    st.grade(id,g,t); log.add({id,kind:'r',score:g,t});log.flush();
  },{id,g,t});
  const profile=p=>p.evaluate(async()=> (await import('./js/backup.js')).currentProfile());
  const time=Date.now()-3000;
  await answer(a,'one',4,time);
  await answer(b,'two',3,time+1);
  await a.evaluate(async()=> (await import('./js/store.js')).undo());
  let saved=await b.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-1')));
  assert.deepEqual(Object.keys(saved.cards),['two']);assert.equal(saved.hist.length,1);
  await Promise.all([a.reload(),b.reload()]);
  await Promise.all([a,b].map(p=>p.waitForSelector('.cardstats')));
  await Promise.all([answer(a,'three',4,time+2),answer(b,'four',1,time+3)]);
  await a.waitForFunction(()=>Object.keys(JSON.parse(localStorage.getItem('hydride-seek-1')).cards).length===3);
  await Promise.all([a.reload(),b.reload()]);
  await Promise.all([a,b].map(p=>p.waitForSelector('.cardstats')));
  const left=await profile(a),right=await profile(b);
  assert.deepEqual(left,right);assert.ok(left.cards.three.due>left.cards.four.due);
  assert.equal(left.hist.length,3);assert.equal(left.log.e.length,4);
  assert.equal(Object.values(left.newLog).reduce((x,y)=>x+y,0),3);
  await answer(a,'two',4,time+4);
  let conflicts=[];
  b.on('dialog',async d=>{conflicts.push(d.message());await d.dismiss();});
  await answer(b,'two',1,time+5);
  assert.match(conflicts[0],/schedule/);
  assert.equal((await profile(b)).cards.two.last,time+4);
  await a.goto(base+'#/notebook');await a.click('#nbnew');await a.fill('#nbtarget','Test notebook');
  await b.goto(a.url());await b.waitForSelector('#nbdisc');
  await a.fill('#nbdisc','Entry from the first tab');
  await b.fill('#nbdisc','Stale edit');
  await b.waitForFunction(()=>document.querySelector('#nbdisc')?.value==='Entry from the first tab');
  assert.match(conflicts[1],/notebook/);
  await b.fill('#nbstrat','Continue after resolving');
  await a.reload();await a.waitForSelector('#nbstrat');
  assert.equal(await a.inputValue('#nbstrat'),'Continue after resolving');
  await b.close();
  console.log('ok    Two tabs preserve disjoint grades, undo, log, conflicts and notebook edits');
  await a.goto(base+'#/stats');await a.click('.cardstats summary');
  for(const [i,n] of [[0,30],[1,14]]) {
    const d=a.locator('.daily-counts').nth(i);await d.locator('summary').click();
    assert.equal(await d.locator('tbody tr').count(),n);
  }
  await a.evaluate(async()=>{
    const {S,save}=await import('./js/store.js');
    S.flags=[{where:'Energy sn1',note:'Check A2',given:'SENSITIVE',want:'Test',at:'Dec 18'}];save();
  });
  await a.goto(base+'#/about');await a.click('[data-report="0"]');
  const url=async()=>new URL(await a.getAttribute('#github-draft','href'));
  assert.equal((await url()).searchParams.get('body'),'Energy sn1\nCheck A2');
  assert.ok(!(await url()).href.includes('SENSITIVE'));
  await a.click('#include-answer');assert.match((await url()).searchParams.get('body'),/SENSITIVE/);
  await a.fill('#report-body','Correction only & ΔG');
  assert.equal((await url()).searchParams.get('body'),'Correction only & ΔG');
  await a.click('#close-report');
  assert.equal(await a.getAttribute('#github-draft','href'),null);
  assert.ok(!outbound.some(x=>x.includes('issues/new')));
  await a.evaluate(()=>{
    localStorage.setItem('hydride-seek-mol','{"lookup":"test"}');
    localStorage.setItem('unrelated','keep');
    localStorage.setItem('hydride-seek-prefs',JSON.stringify({css:'body{display:none!important}',size:900,nav:{v:2,order:'bad',hidden:2},accent:'bad'}));
  });
  await a.reload();await a.waitForSelector('#usercss',{state:'attached'});
  a.on('dialog',d=>d.accept());
  await a.evaluate(()=>location.hash='#/reset-appearance');
  await a.waitForSelector('#export');
  assert.equal(await a.evaluate(()=>localStorage.getItem('hydride-seek-prefs')),null);
  assert.equal((await profile(a)).hist.length,5);
  const erase=async category=>{
    await a.click('.erase-panel summary');
    if (category) await a.check('.erase-panel input[value='+category+']');
    await Promise.all([a.waitForEvent('load'),a.click(category?'#erase-selected':'#wipe')]);
    await a.waitForSelector('#export');
  };
  await erase('appearance');
  assert.equal((await profile(a)).hist.length,5);
  assert.ok(await a.evaluate(()=>!!localStorage.getItem('hydride-seek-mol')));
  await erase();
  const clean=await profile(a);
  assert.deepEqual([clean.hist,clean.flags,clean.log.e,clean.notebook.entries],[[],[],[],[]]);
  assert.equal(await a.evaluate(()=>localStorage.getItem('hydride-seek-mol')),null);
  assert.equal(await a.evaluate(()=>localStorage.getItem('unrelated')),'keep');
  for(const [theme,size,compact,reduced,forced] of [
    ['notebook',135,true,true,false],['contrast',100,true,false,true],
    ['fumehood',135,false,false,true],['blueprint',100,false,true,false],
    ['litmus',135,true,true,true],['periodic',100,false,false,false]
  ]) {
    await a.emulateMedia({forcedColors:forced?'active':'none',reducedMotion:reduced?'reduce':'no-preference'});
    await a.evaluate(({theme,size,compact})=>{
      localStorage.setItem('hydride-seek-theme',theme);
      localStorage.setItem('hydride-seek-prefs',JSON.stringify({size,density:compact?'compact':'normal',accent:'#247362'}));
    },{theme,size,compact});
    await a.reload();await a.waitForSelector('#app h1');
    await a.goto(base+'#/energy');await a.waitForSelector("#rise");await a.focus('#rise');await a.keyboard.press('Tab');
    assert.ok(await a.evaluate(()=>{
      const style=getComputedStyle(document.activeElement);
      return style.outlineStyle!=='none' && parseFloat(style.outlineWidth)>=2 && document.documentElement.scrollWidth<=innerWidth;
    }),theme);
  }
  await a.setViewportSize({width:320,height:710});
  await a.evaluate(()=>localStorage.setItem('hydride-seek-prefs',JSON.stringify({size:135,density:'compact',motion:'reduce'})));
  await a.goto(base+'#/stats');await a.reload();await a.click('.cardstats summary');
  await a.locator('.daily-counts summary').first().click();
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'progress table at 135% on a small phone');
  assert.deepEqual(errors,[]);await ctx.close();
  console.log('ok    Daily tables, redacted reports, selective reset, CSS recovery and six appearance combinations');
}
