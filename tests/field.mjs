import assert from 'node:assert/strict';

export async function fieldChecks(browser,base) {
  const p=await browser.newPage({viewport:{width:320,height:860}});
  const calls=[];
  p.on('request',r=>calls.push(r.url()));
  p.setDefaultTimeout(5000);
  try {
    await p.goto(base+'tools/field-checks.html');
    await p.locator('#fc-pilot summary').click();
    const results=()=>p.innerText('#fc-report');
    const calculate=async values=>{
      for (let i=0;i<values.length;i++) await p.locator('input').nth(i).fill(String(values[i]));
      await p.click('[type=submit]');
    };
    assert.equal(await results(),'');
    await calculate([12,10,5,8,6,12,10,8,10,8]);
    assert.match(await results(),/5\/10 · 50.0% \(95% interval 23.7% to 76.3%\)/);
    assert.match(await results(),/Missing-data range · 50.0% to 83.3%/);
    assert.match(await results(),/5\.0 percentage points/);
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    await calculate([12,10,5,8,9]);
    assert.equal(await results(),'');
    assert.match(await p.innerText('#fc-issue'),/cannot exceed/);
    await calculate([30,10,5,8,6]);
    assert.match(await p.innerText('#fc-issue'),/exceeds 40/);
    await calculate([0,0,0,0,0,10,10,0,10,10]);
    assert.match(await results(),/No observations/);
    assert.match(await results(),/Unavailable/);
    assert.doesNotMatch(await results(),/NaN|Infinity|-0\.0%/);
    await p.click('[type=reset]');
    assert.equal(await results(),'');
    assert.equal(await p.evaluate(()=>localStorage.length),0);
    assert.deepEqual(calls,[base+'tools/field-checks.html']);
    console.log('ok    pilot calculator, missing visits, zero counts, bounds, invalid totals and local-only inputs');
  } finally {await p.close();}
}
