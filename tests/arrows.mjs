import assert from 'node:assert/strict';
export async function arrowChecks(browser, base) {
  const ctx = await browser.newContext({viewport:{width:375,height:812}, hasTouch:true});
  const p = await ctx.newPage(), errors = [];
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  p.setDefaultTimeout(8000);
  p.on('pageerror',e=>errors.push(e.message));
  try {
    const open = async id => {
      await p.goto(base+'#/mech/'+id);
      await p.waitForSelector('#mech svg[role=group]');
      await p.locator('#mech svg').evaluate(e=>e.scrollIntoView({block:'center'}));
    };
    // Horizontal and vertical SVG lines have zero height or width in the DOM.
    // Tap geometric centers with the regular browser touch input.
    const center = async (k, attr="data-k") => p.locator(`#mech [${attr}="${k}"]`).evaluate(e => {
      const r = e.getBoundingClientRect();
      return [(r.left+r.right)/2,(r.top+r.bottom)/2];
    });
    const tap = async k => p.touchscreen.tap(...await center(k));
    const count = () => p.locator('#mech .arrow.user').count();
    await open('sn2');
    await tap('lp:O');
    assert(await p.isVisible('.ksel'));
    await p.tap('.electron-state [data-cancel]');
    assert.equal(await p.locator('.ksel').count(),0);
    await p.locator('svg.mech').evaluate(e=>e.scrollIntoView({block:'center'}));
    const [x,y] = await center('lp:O');
    await p.touchscreen.tap(x,y);
    await p.press('#mech [data-k="C"]','Escape');
    assert.equal(await p.locator('.ksel').count(),0);
    // Canceling a gesture or scrolling from a source must not draw or delete.
    const touch = await ctx.newCDPSession(p);
    const send = (type,points) => touch.send('Input.dispatchTouchEvent',{type,touchPoints:points});
    await send('touchStart',[{x,y}]); await send('touchCancel',[]);
    await send('touchStart',[{x,y}]); await send('touchMove',[{x,y:y-55}]); await p.waitForTimeout(160); await send('touchEnd',[]);
    assert.equal(await count(),0);
    assert.equal(await p.locator('.ksel').count(),0);
    await p.locator('svg.mech').evaluate(e=>e.scrollIntoView({block:'center'}));
    // Existing mouse drag and removal on tap remain available.
    await p.mouse.move(...await center('lp:O')); await p.mouse.down();
    await p.mouse.move(...await center('C',"data-tgt"),{steps:5}); await p.mouse.up();
    assert.equal(await count(),1);
    const mid = await p.locator('.arrow.user path').first().evaluate(el=>{
      const a = el.getPointAtLength(el.getTotalLength()/2).matrixTransform(el.getScreenCTM());
      return [a.x,a.y];
    });
    await p.touchscreen.tap(...mid);
    assert.equal(await count(),0);
    for (const k of ['lp:O','C','b:Br-C','Br']) await tap(k);
    assert.equal(await count(),2);
    await p.tap('#mcheck'); await p.waitForSelector('#mfb .ok');
    assert(!await p.isVisible('#mctl'));
    await open('robinson');
    await p.waitForSelector('[data-src="lp:Ok"]');
    await p.locator('svg.mech').evaluate(e=>e.scrollIntoView({block:'center'}));
    for (const k of ['lp:Ok','b:Ck-Ok','b:Ck-Cm','C1','b:C1-O1','O1']) await tap(k);
    assert.equal(await count(),3);
    await p.tap('#mcheck'); await p.waitForSelector('#mfb .ok');
    const view = () => p.getAttribute('#mech svg','viewBox');
    const before = await view();
    await p.tap('[data-viewer=in]'); const zoom = await view();
    assert.notEqual(zoom,before);
    await p.tap('[data-viewer=left]'); assert.notEqual(await view(),zoom);
    await p.tap('[data-viewer=fit]'); assert(await p.isDisabled('[data-viewer=out]'));
    console.log('ok    SN2 and Robinson by tap, drag, cancel, scroll, removal, zoom, pan and fit');

    const stats = await p.evaluate(async () => {
      const {createMech} = await import('./js/mech.js');
      const mechanisms = await fetch('data/mechanisms.json').then(r=>r.json());
      const host = document.createElement('div');
      document.getElementById('app').append(host);
      const normalize = k => k.startsWith('b:') ? 'b:'+k.slice(2).split('-').sort().join('-') : k;
      let steps=0, paths=0, arrows=0;
      for (const m of mechanisms) for (const [i,step] of m.steps.entries()) {
        if (!step.arrows.length) continue;
        steps++;
        for (const set of [step.arrows,...(step.alts || [])]) {
          const sim = createMech(host,step);
          const select = (attr,k) => {
            const el = host.querySelector('['+attr+']');
            el.value = normalize(k);
            if (!el.value || el.disabled) throw Error(m.id+' '+i+' cannot select '+k);
            el.dispatchEvent(new Event('change'));
          };
          host.querySelector('summary').click();
          for (const [f,t] of set) {
            select('data-from',f); select('data-to',t);
            host.querySelector('[data-add]').click();
            arrows++;
          }
          const checked = sim.check();
          if (checked.missing || checked.wrong) throw Error(m.id+' '+i+' incomplete '+JSON.stringify(set));
          paths++;
        }
      }
      host.remove();
      return {steps,paths,arrows};
    });
    assert(stats.arrows>100);
    assert.deepEqual(errors,[]);
    console.log('ok    mechanisms via named controls · '+JSON.stringify(stats));
  } finally { await ctx.close(); }
}
