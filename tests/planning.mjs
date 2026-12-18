import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function planningChecks(browser, base) {
  const ctx = await browser.newContext({ viewport:{ width:375, height:812 }, timezoneId:'America/New_York' });
  await ctx.route(u=>!u.href.startsWith(base), r=>r.abort());
  const p = await ctx.newPage(), errors = [];
  p.setDefaultTimeout(9000);
  p.on('pageerror',e=>errors.push(e.message));
  const click = s=>p.locator(s).click(), field = s=>p.inputValue(s);
  const day = n=>p.evaluate(n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('en-CA');},n);
  const download = async s => {
    const ready = p.waitForEvent('download');
    await click(s);
    return readFile(await (await ready).path(), 'utf8');
  };
  await p.goto(base+'#/course');
  await click('#cnew');
  await p.fill('#ce-name','Orgo & lab');
  await click('#ce-next');
  assert.match(await p.innerText('#ce-error'),/Choose at least/);
  for (let i=0; i<4; i++) {
    if (i) await click('#ce-add');
    await p.fill('#ce-label','Week '+(i+1));
    await p.fill('#ce-date', await day(i));
    await click(`[data-option="${[6,7,15,18][i]}"]`);
  }
  await click('#ce-up');
  await click('#ce-add');
  await click('#ce-remove');
  await click('#ce-next');
  for (let i=0; i<2; i++) {
    await click('#ce-add');
    await p.fill('#ce-label','Test '+(i+1));
    await p.fill('#ce-date',await day(14+i*7));
    await click(`[data-option="${i}"]`);
    await click(`[data-option="${i+2}"]`);
  }
  await click('#ce-next');
  assert.match(await p.innerText('.ce-body'),/Week 1 · Week 4/);
  await click('#ce-next');
  await p.waitForSelector('.exams');
  const saved = JSON.parse(await download('#cexp'));
  assert.deepEqual(saved.exams.map(x=>x.lessons),[['L1','L4'],['L2','L3']]);
  assert.deepEqual(saved.lessons.map(l=>l.chapters[0]),[7,8,19,16]);
  await click('#cedit');
  await p.fill('#ce-name','Discard this');
  await p.keyboard.press('Escape');
  assert.equal((await p.innerText('#cmap option:checked')),'Orgo & lab');
  await click('a[href="#/plan/0"]');
  await p.waitForSelector('#pldate');
  assert.equal(await field('#pldate'),await day(14));
  await p.fill('#plmin','30'); await p.fill('#plweekend','0');
  await p.fill('#plblock',await day(2)); await click('#pladd');
  await click('#plf button.pri');
  await p.waitForSelector('[data-mock]');
  assert.equal(await p.locator('.planday').count(),14);
  assert.equal(await p.locator(`[data-date="${await day(2)}"] li`).count(),0);
  assert.equal(await p.locator('.planday').evaluateAll(ds=>ds.every(d=>![0,6].includes(new Date(d.dataset.date+'T12:00:00').getDay()) || !d.querySelector('li'))),true);
  const ics = (await download('#plics')).replace(/\r\n /g,'');
  const links = [...ics.matchAll(/^URL:(.+)$/gm)].map(m=>m[1]);
  assert.ok(links.length>2);
  await p.goto(links.at(-1));
  await p.waitForSelector('.planday.linked');
  assert.equal(await p.locator('.linked').getAttribute('data-date'),links.at(-1).slice(-10));
  await p.goto(base+'#/course');
  await p.selectOption('#cmap',{index:0});
  await p.goto(base+'#/plan');
  await p.getByRole('button',{name:'Open Form B'}).click();
  await p.waitForSelector('#mkTotals');
  const verify = async () => {
    assert.equal(await field('[name=mkform]:checked'),'B');
    assert.equal(await field('#mktime'),'30');
    assert.match(await p.innerText('#mkTotals'), /Short form.*Form B · 9 items/);
    assert.match(await p.innerText('#mkbp'), /Test 1 · Orgo & lab/);
  };
  await verify();
  await p.reload(); await p.waitForSelector('#mkTotals'); await verify();
  await click('#mkf button.pri');
  await p.waitForURL('**/#/review/practice');
  const active = await p.evaluate(()=>JSON.parse(localStorage.getItem('hydride-seek-exam-v1')));
  assert.deepEqual([active.mock.form,active.limit,active.ids.length],['B',1800000,9]);
  assert.equal(active.mock.range,'Test 1 · Orgo & lab');
  assert.deepEqual(errors,[]);
  await ctx.close();
  console.log('pass  course draft, two scopes, export, day link, saved selection after map change, 30-minute Form B');
}
