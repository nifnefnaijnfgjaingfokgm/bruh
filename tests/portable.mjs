import assert from 'node:assert/strict';
import {arrowPracticeHTML} from '../tools/build_arrow_practice.mjs';

export async function portableChecks(browser){
  const ctx=await browser.newContext({offline:true,viewport:{width:320,height:850}});
  const p=await ctx.newPage(),errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url());});
  p.setDefaultTimeout(5000);
  try {
    await p.setContent(await arrowPracticeHTML());
    assert.deepEqual(errors,[]);
    assert.equal(await p.locator('#pc-case option').count(),47);
    await p.click('#pc-large');
    await p.click('#pc-dark');
    await p.click('#mech details summary');
    await p.selectOption('#mech [data-from]','lp:O');
    await p.selectOption('#mech [data-to]','H1');
    await p.click('#mech [data-add]');
    await p.click('#pc-check');
    await p.click('#pc-feedback button');
    await p.selectOption('#mech [data-to]','C');
    await p.click('#mech [data-add]');
    await p.selectOption('#pc-case','robinson');
    await p.selectOption('#pc-case','sn2');
    assert.equal(await p.locator('.arrow.user').count(),1);
    await p.click('#pc-clear');
    const stats=await p.evaluate(()=>{
      const el=s=>document.querySelector(s);
      const choose=(s,v)=>{
        const field=el(s);field.value=v;
        if(field.value!==String(v))throw Error(s+' is missing '+v);
        field.dispatchEvent(new Event('change'));
      };
      let solved=0,products=0;
      for(const m of deck.all){
        choose('#pc-case',m.id);
        for(const [i,step] of m.steps.entries()){
          choose('#pc-step',i);
          if(step.arrows.length){
            el('#mech details').open=true;
            for(const [a,b] of step.arrows){
              choose('#mech [data-from]',normalizePlace(a));
              choose('#mech [data-to]',normalizePlace(b));
              el('#mech [data-add]').click();
            }
            el('#pc-check').click();
            if(!el('#pc-feedback').textContent.includes('Step solved'))throw Error(m.id+' '+i);
            solved++;
          }else{
            if(!el('#pc-feedback').textContent.includes(m.summary))throw Error('Missing product for '+m.id);
            products++;
          }
          if(document.documentElement.scrollWidth>innerWidth)throw Error('Page overflow '+m.id+' '+i);
        }
      }
      return {solved,products};
    });
    assert.deepEqual(stats,{solved:145,products:47});
    assert.match(await p.innerText('#pc-count'),/145 \/ 145/);
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,[]);
    console.log('ok    portable practice offline, 145 solved steps, 47 products, edit and switch with a draft');
  }finally{await ctx.close();}
}
