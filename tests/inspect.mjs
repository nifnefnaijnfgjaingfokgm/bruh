import assert from 'node:assert/strict';

// Exercise the real diagram at enlarged text, with the smallest charge style.
// Keep focus checks separate from the existing all-accepted-arrows traversal.
export async function inspectChecks(browser,base) {
  const ctx=await browser.newContext({viewport:{width:320,height:860},reducedMotion:'reduce'});
  await ctx.route(u=>!u.href.startsWith(base),r=>r.abort());
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(8000);
  const goto=async id=>{
    await p.goto(base+'#/mech/'+id);
    await p.waitForSelector('#mech .arrow-shortcut',{state:'attached'});
  };
  const from='#mech [data-from]',to='#mech [data-to]',action='#mech [data-add]';
  const focusOn=async s=>assert(await p.evaluate(s=>document.activeElement.matches(s),s),s+' should have focus');
  const input=async(f,t)=>{
    await p.selectOption(from,f);await p.selectOption(to,t);
    await p.press(action,'Enter');
  };
  try {
    await goto('sn2');
    // Simulated assistive activation has no preceding pointer event.
    for (const k of ['lp:O','C']) await p.dispatchEvent(`#mech [data-k="${k}"]`,'click',{detail:0});
    assert.equal(await p.locator('#mech .arrow.user').count(),1);
    await p.press('#mech .arrow-shortcut','Enter');
    await focusOn(from);
    await input('b:Br-C','C');
    await p.click('#mcheck');
    const bad='#mfb [data-edit-arrow="1"]';
    await p.press(bad,'Enter');
    await focusOn(from);
    assert.equal(await p.inputValue(from),'b:Br-C');
    assert.equal(await p.inputValue(to),'C');
    await p.selectOption(to,'Br');
    await p.click('#mcheck');
    assert.match(await p.innerText('.electron-state'),/Keep original/);
    await p.keyboard.press('Escape');
    await focusOn(from);
    assert.equal(await p.locator('.arrow.bad').count(),1);
    assert.equal(await p.locator('.arrow.good').count(),1);
    await p.click(bad);
    await input('lp:O','C');
    assert.match(await p.innerText('.electron-state'),/already drawn/);
    await p.click('#mech [data-back]');
    await p.click(bad);
    await p.selectOption(to,'Br');
    await p.press(action,'Enter');
    assert.match(await p.innerText('.electron-state'),/Updated arrow 2/);
    assert.equal(await p.innerText('#mfb'),'');
    assert.equal(await p.locator('#mech .arrow.user').count(),2);
    await p.click('#mcheck');
    await p.waitForSelector('#mnext');
    const logs=await p.evaluate(async()=> (await import('./js/log.js')).all().filter(e=>e[2]==='mech'));
    assert.equal(logs.length,1);
    assert.equal(logs[0][7].result,'miss');
    await p.click('#mnext');
    await p.waitForSelector('#magain');
    await focusOn('.mechcard .mnote');
    await goto('robinson');
    await p.evaluate(()=>{
      document.documentElement.style.fontSize='135%';
      document.documentElement.classList.add('chg-ring');
    });
    await p.click('[data-viewer=inspect]');
    await p.selectOption('.mv-jump select','10');
    assert.match(await p.innerText('.mv-info'),/Atom 11 · O · negative charge.*3 lone pairs/);
    await p.click('[data-neighbor="9"]');
    await focusOn('.mv-jump select');
    assert.match(await p.innerText('.mv-info'),/Atom 10/);
    await p.press('[data-viewer=next]','Enter');
    await p.setViewportSize({width:780,height:430});
    await p.setViewportSize({width:320,height:860});
    await p.waitForFunction(()=>document.querySelector('.mv-ring') && document.querySelector('svg.mech').clientWidth<=320);
    assert.equal(await p.inputValue('.mv-jump select'),'10');
    assert.equal(await p.locator('#mech .arrow').count(),0);
    await p.click('#mhint');
    assert.match(await p.innerText('#mfb'),/lone pair on O, negative charge, atom 11/);
    assert.equal(await p.locator('#mech [data-hint-mark]').count(),1);
    await p.click('#mhint');
    assert.equal(await p.locator('#mech [data-hint-mark]').count(),1);
    assert(await p.isHidden('.mv-inspect'));
    await p.click('[data-viewer=fit]');
    await p.press('[data-k="lp:Ok"]','Enter');
    await p.keyboard.press('Escape');
    await focusOn('[data-k="lp:Ok"]');
    // Tab navigation scrolls the page as well as the zoomed drawing.
    // Recheck after browser scrolling, including the fixed phone navigation.
    await p.setViewportSize({width:375,height:812});
    for (let n=0;n<4;n++)await p.click('[data-viewer=in]');
    await p.focus('.arrow-shortcut');
    async function traverse(){
      // A scrollable SVG group may itself receive Tab before its children.
      if(await p.evaluate(()=>document.activeElement.matches('svg.mech')))await p.keyboard.press('Tab');
      const expected=await p.locator('svg.mech [data-k]').count();
      let count=0;
      while(await p.evaluate(()=>document.activeElement.hasAttribute('data-k'))){
        const y=await p.evaluate(()=>{
          const b=document.activeElement.getBoundingClientRect();
          return b.top+b.height/2;
        });
        assert(y>=68 && y<=746,'Focus behind navigation at '+y);
        await p.keyboard.press('Tab');count++;
        assert(count<60);
      }
      assert(expected>5);assert.equal(count,expected);
    }
    await p.keyboard.press('Tab');
    await traverse();
    await p.press('[data-k="lp:Ok"]','Enter');
    await traverse();
    await p.setViewportSize({width:320,height:860});
    const stats=await p.evaluate(geometry);
    assert.deepEqual(stats.overflow,[]);
    assert.deepEqual(stats.offscreen,[]);
    assert.deepEqual(stats.clipped,[]);
    assert(stats.minAtom>=21.5 && stats.minCharge>=18.3);
    assert(stats.steps>=192 && stats.inputs>3000);
    assert.deepEqual(errors,[]);
    console.log('ok    named arrow repair and scoring, virtual click, zoom focus, inspect and fit · '+JSON.stringify(stats));
  } finally {await ctx.close();}
}


async function geometry(){
 const ms=await (await fetch('data/mechanisms.json')).json();
 const {createMech}=await import('./js/mech.js');
 const host=document.querySelector('#mech');
 const get=s=>host.querySelector(s);
 const stats={steps:0,atoms:0,inputs:0,badges:0,small:0,minAtom:100,minCharge:100,clipped:[],overflow:[],offscreen:[]};
 const minSize=sel=>parseFloat(getComputedStyle(get(sel)).fontSize)*get('svg').getScreenCTM().a;
 const inView=(r,v)=>r.x>=v.x-1&&r.right<=v.right+1&&r.y>=v.y-1&&r.bottom<=v.bottom+1;
 for(const m of ms)for(const [i,step] of m.steps.entries()) {
   const id=m.id+'-'+i;
   createMech(host,step);stats.steps++;
   const svg=get('svg'),q=s=>[...svg.querySelectorAll(s)];
   if(get('.chg')&&minSize('.chg')<12)stats.small++;
   get('[data-viewer=inspect]').click();
   if(get('.atom'))stats.minAtom=Math.min(stats.minAtom,minSize('.atom'));
   if(get('.chg'))stats.minCharge=Math.min(stats.minCharge,minSize('.chg'));
   const charges=q('.chg'),ats=q('.atom');
   for(const [j,a] of step.atoms.entries()){
     if(j)get('[data-viewer=next]').click();
     const v=svg.getBoundingClientRect();
     const drawn=[get('.mv-ring')];
     if(a.t)drawn.push(ats.shift());
     if(a.c){drawn.push(charges.shift());stats.badges++;}
     stats.atoms++;
     const mark=drawn[0].getBoundingClientRect();
     if(!drawn.slice(1).every(x=>inView(x.getBoundingClientRect(),mark)))stats.clipped.push([id,j+1,'outside outline']);
     if(!drawn.every(x=>x&&inView(x.getBoundingClientRect(),v)))stats.clipped.push([id,j+1,a.t,drawn.filter(x=>!x||!inView(x.getBoundingClientRect(),v)).map(x=>x?.getAttribute('class'))]);
     if(document.documentElement.scrollWidth>innerWidth)stats.overflow.push([id,j]);
   }
   get('[data-viewer=fit]').click();
   if(!step.arrows.length)continue;
   for(let k=0;k<6;k++)get('[data-viewer=in]').click();
   const check=()=>{
     const sides=q('[data-k]');
     for (const el of sides){
       el.focus({preventScroll:true});stats.inputs++;
       const r=el.getBoundingClientRect(),v=svg.getBoundingClientRect();
       if(document.activeElement!==el || r.x+r.width/2<v.left || r.x+r.width/2>v.right || r.y+r.height/2<v.top || r.y+r.height/2>v.bottom)
         stats.offscreen.push([id,el.dataset.k]);
     }
   };
   check();get('[data-k]').dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'Enter'}));check();
 }
 return stats;
}
