// These checks exercise the real atom-list controls and each real submission
// handler with external requests blocked. Never assign the editor's graph.
import assert from 'node:assert/strict';

export async function editorChecks(browser, base) {
  const ctx = await browser.newContext({ viewport: {width: 375, height: 812}, hasTouch: true });
  const p = await ctx.newPage(), errors = [];
  await ctx.route(u => !u.href.startsWith(base), r => r.abort());
  p.setDefaultTimeout(9000);
  p.on('pageerror', e => errors.push(e.message));
  try {
    await p.goto(base + '#/rxn/predict/nitrbz');
    await p.waitForSelector('#pksk .sk');
    await p.waitForFunction(() => document.querySelector('mol-figure img')?.naturalWidth > 0);
    const fits = () => p.evaluate(() => {
      const rect = sel => document.querySelector(sel).getBoundingClientRect();
      return rect('.rxnrow').top >= 0 && rect('svg.sk').bottom <= rect('#pkctl').top &&
        rect('#pkcheck').bottom <= (document.querySelector('.pk-dialog').open ? innerHeight : rect('.top nav').top);
    });
    assert(await fits(),'reaction, canvas and action bar fit at 375 × 812');
    // Give the note two lines even on platforms with narrower system fonts.
    const wrap = await p.addStyleTag({content: '.pk-task .note {max-width: 14rem}'});
    assert(await fits(),'a wrapped grading note leaves the full drawing canvas accessible');
    await wrap.evaluate(node => node.remove());
    await p.tap('#pkexpand'); assert(await fits(), 'expanded canvas fits');
    // Touch-only template, with a reversible move and clear.
    const tool = async name => p.tap(`#pksk [data-t="${name}"]`);
    const action = async name => p.locator(`#pksk [data-a="${name}"]`).first().tap();
    const formula = () => p.innerText('#pksk .sk-status');
    await tool('benz'); await p.tap('#pksk svg.sk');
    await tool('nitro'); await p.locator('svg.sk circle').first().tap();
    assert.match(await formula(), /C6H5NO2/);
    assert.equal(await p.locator('svg.sk .sk-charge').count(), 2);
    await tool('move');
    const oxygen = p.locator('svg.sk text:text-is("O")').first(), box = await oxygen.boundingBox();
    await p.mouse.move(box.x+4,box.y+5); await p.mouse.down();
    await p.mouse.move(box.x+19,box.y+7,{ steps:4 }); await p.mouse.up();
    assert.notEqual((await oxygen.boundingBox()).x, box.x);
    await action('undo'); await action('redo'); await action('fit');
    await action('clear'); assert.equal(await p.locator('svg.sk .sk-charge').count(), 0);
    await action('undo'); assert.match(await formula(), /C6H5NO2/);
    await p.keyboard.press('Escape'); assert.equal(await p.locator('.pk-dialog[open]').count(),0);
    assert.match(await formula(),/C6H5NO2/);
    await p.tap('#pkexpand');
    await p.tap('#pkcheck'); await p.waitForSelector('#pkfb .ok');
    assert.equal(await p.locator('.pk-dialog[open]').count(),0);
    console.log('ok    nitro template, charged formula, movement, fit, undo, redo and grading');

    // Use native keyboard actions for constructing and correcting a branched ring.
    await p.goto(base+'#/rxn/predict/sn2cn'); await p.waitForSelector('#pkexpand');
    await p.waitForFunction(() => document.querySelector('.pk-heading')?.innerText.includes('SN2'));
    const press = async (field,key='Enter') => p.locator('.sketcher ' + field).press(key);
    const listAction = name => press(`.sk-list [data-a="${name}"]`);
    const chooseFirst = async field => {
      const q = '[data-sk='+field+']';
      await press(q,'Home'); await press(q,'ArrowDown');
    };
    await press('.sk-list summary');
    for (let n=0; n<6; n++) await listAction('add');
    await chooseFirst('target'); await listAction('connect');
    assert.match(await formula(),/C6H12/);
    await press('[data-sk=order]','ArrowDown'); await listAction('connect');
    assert.match(await formula(),/C6H10/);
    await listAction('undo'); await press('[data-sk=order]','Home'); await listAction('add');
    assert.match(await formula(), /C7H14/);
    await listAction('layout');
    await p.waitForSelector('.sk-layout:not(:empty)');
    assert.match(await formula(), /C7H14/);
    assert.equal(await p.locator('.sk-num').count(), 7);
    await press('.sk-list summary');
    await press('.sk-text summary');
    const replace = async value => {
      await p.locator('[data-sk=smiles]').fill(value);
      await press('[data-a=apply]'); await p.waitForSelector('[data-a=apply]:enabled');
    };
    await replace('F/C=C/F');
    assert.match(await p.innerText('.sk-import-message'),/E\/Z/);
    assert.match(await formula(),/C7H14/);
    for (const [s,pattern] of [['[NH4+]',/neutral/],['CCCCBr',/starting material/],['CC#N',/carbon skeleton/],['CCCCC#N',/major product/]]) {
      await replace(s);
      await p.press('#pkcheck','Enter'); await p.waitForSelector('#pkcheck:enabled',{state:'attached'});
      assert.match(await p.innerText('#pkfb'),pattern);
    }
    assert(await p.isVisible('#pkfb .ok'));
    console.log('ok    keyboard branch, ring, order, undo, layout, SMILES, invalid charge and two corrections');

    await p.goto(base+'#/review/deck/guide');
    const shortcut = p.locator('#reveal .inkbd');
    await shortcut.waitFor();
    const contrast = () => shortcut.evaluate(k => {
      const style = getComputedStyle(k), parent = getComputedStyle(k.parentElement);
      const channels = color => color.match(/[\d.]+/g).map(Number);
      const mix = (a,b,t) => b.map((v,i) => v*(1-t)+a[i]*t);
      const bg = channels(parent.backgroundColor), ink = channels(style.color);
      const fg = mix(ink,bg,Number(style.opacity)*(ink[3]??1));
      const luminance = values => values.slice(0,3).reduce((sum,c,i) => {
        const v = c/255;
        return sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
      },0);
      const [a,b] = [luminance(bg),luminance(fg)].sort((a,b)=>a-b);
      return (b+.05)/(a+.05);
    });
    for (const theme of ['notebook','fumehood','litmus','chalkboard','blueprint','periodic','contrast']) {
      await p.evaluate(theme => { document.documentElement.dataset.theme = theme; document.activeElement.blur(); },theme);
      await p.mouse.move(0,0);
      assert(await contrast()>=4.5, theme+' shortcut');
      await shortcut.hover(); assert(await contrast()>=4.5,theme+' hover');
      await p.mouse.move(0,0); await p.focus('#reveal'); assert(await contrast()>=4.5,theme+' focus');
    }
    console.log('ok    shortcut contrast · 7 themes × normal, hover and focus');

    const counts = await p.evaluate(async () => {
      const { loadRDKit } = await import('./js/spec.js');
      const { parseStructure } = await import('./js/structure.js');
      const rd = await loadRDKit();
      const load = async name => (await fetch('data/'+ name + '.json')).json();
      const $ = sel => document.querySelector(sel);
      let item = '';
      const check = (value, message) => { if (!value) throw new Error(item + ' · ' + message); };
      const wait = async fn => {
        const start = performance.now();
        while (!fn()) {
          if (performance.now() - start > 5000) throw new Error(item + ' · timeout · ' + document.querySelector('#app').innerText.slice(-280));
          await new Promise(ok => setTimeout(ok, 2));
        }
      };
      const visit = async (hash, selector) => {
        const prev = $(selector);
        location.hash = '#/' + hash;
        await wait(() => !prev?.isConnected && $(selector));
      };
      const build = (smiles, host) => {
        const parsed = parseStructure(rd, smiles, { connectivityOnly:true });
        check(parsed.graph, 'unsupported ' + smiles);
        const {atoms, bonds} = parsed.graph;
        const list = host.querySelector('.sk-list');
        list.open = true;
        const choose = (field, v) => {
          const sel = list.querySelector('[data-sk="'+field+'"]');
          sel.value = String(v);
          check(sel.value === String(v), field + ' control unavailable ' + v);
          sel.dispatchEvent(new Event('change', { bubbles:true }));
        };
        const click = action => {
          const btn = list.querySelector('[data-a="'+action+'"]');
          check(btn && !btn.disabled, 'disabled ' + action);
          btn.click();
        };
        // Construct with individual fields. Branch points and ring closures
        // are independent of atom placement in the generated coordinates.
        const used = new Set();
        for (const [i,a] of atoms.entries()) {
          const edge = bonds.find(b => (b.a === i && b.b < i) || (b.b === i && b.a < i));
          choose('source', edge ? Math.min(edge.a,edge.b) : -1);
          choose('element',a.el); choose('charge',a.charge); choose('order',edge?.order || 1);
          click('add'); if (edge) used.add(edge);
        }
        for (const b of bonds) if (!used.has(b)) {
          choose('source',b.a); choose('target',b.b); choose('order',b.order); click('connect');
        }
        const actual = host.querySelector('.sk-readout').textContent;
        check(actual === parsed.formula, actual + ' vs ' + parsed.formula + ' for ' + smiles);
        if (smiles.includes('[N+]')) check(host.querySelectorAll('.sk-charge').length === atoms.filter(a => a.charge).length, 'charge count');
      };
      const stats = { predictions:0, nitro:0, names:0, puzzles:0, routes:0 };
      const {predict} = await load('reactions');
      for (const x of predict) check((x.alts?.length || 0) + 1 === x.keys.length,'product lacks a drawable key');
      for (const {x,smiles} of [...predict.map(x => ({x,smiles:x.product})),...predict.flatMap(x => x.alts.map(smiles=>({x,smiles})))]) {
        item = x.id + ' ' + smiles;
        await visit('rxn/predict/' + x.id, '#pksk .sk-list');
        build(smiles, $('#pksk'));
        if (x.geometry) $('[name=geometry][value="'+x.geometry+'"]').click();
        $('#pkcheck').click();
        await wait(() => !$('#pkcheck').disabled);
        check($('#pkfb .ok'), $('#pkfb').textContent);
        stats.predictions++;
        if (smiles.includes('[N+]')) stats.nitro++;
      }
      for (const x of await load('names')) {
        item = x.name;
        await visit('draw/name/'+encodeURIComponent(x.name), '#sk .sk-list');
        check($('#app .q b').textContent === x.name, 'wrong name');
        build(x.smiles,$('#sk')); $('#dcheck').click();
        await wait(() => !$('#dcheck').disabled);
        check($('#dfb .ok'),$('#dfb').textContent); stats.names++;
      }
      for (const x of (await load('spectra')).filter(x=>x.use==='puzzle')) {
        item = x.id;
        await visit('spec/sid/'+x.id, '#sidsk .sk-list');
        const {puzzleClues}=await import('./js/specpage.js'),{readMol}=await import('./js/spec.js');
        for (const f of puzzleClues(readMol(rd,x.smiles))) {
          const buttons=document.querySelectorAll('[data-pin="'+f.key+'"] input');
          [...buttons].find(b=>b.value===f.answer).click();
        }
        build(x.smiles,$('#sidsk')); $('#sidcheck').click();
        check($('#sidcheck').disabled && $('#sidfb .ok'),$('#sidfb').textContent); stats.puzzles++;
      }
      const problems = (await load('synth')).retro;
      for (let i = 0; i < Math.max(...problems.map(x => x.routes.length)); i++) {
        for (const x of problems.filter(x => x.routes[i])) {
          const path = x.routes[i];
          await visit('retro/'+x.id,'[data-start]');
          item = x.id + ' ' + path.start;
          const start = [...document.querySelectorAll('[data-start]')].find(b => b.dataset.start === path.start);
          check(start,'missing starting option'); start.click();
          await wait(() => $('#rtsk .sk-list'));
          for (const step of path.steps) {
            item = x.id + ' ' + step.mid;
            const sk = $('#rtsk');
            build(step.mid,sk); $('#rtcard').value = step.cards[0];
            $('#rtcheck').click();
            await wait(() => !sk.isConnected);
            check($('#rtfb .ok'), $('#rtfb').textContent); stats.routes++;
          }
        }
      }
      return stats;
    });
    console.log('ok    editor and graders · ' + JSON.stringify(counts));

    // localhost is a secure context, but auto-registration is HTTPS-only.
    await p.goto(base + '#/about');
    await p.evaluate(async () => {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
    });
    await p.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await p.click('#offline');
    await p.waitForFunction(() => /Saved|failed/.test(document.querySelector('#datamsg').textContent));
    assert.match(await p.innerText('#datamsg'), /^Saved/);
    await ctx.setOffline(true);
    await p.goto(base + '#/chains/3');
    await p.reload();
    await p.click('#chain-show');
    assert.equal(await p.innerText('#chain-key h2'), '2,3,5-trimethylhexane');
    await p.goto(base + '#/mol/ethanol');
    await p.waitForSelector('#atom-select');
    await p.selectOption('#atom-select','2');
    assert.match(await p.innerText('#atom-detail'), /Oxygen/);
    await p.goto(base + '#/play/study');
    await p.click('#rs-form .pri');
    await p.click('[data-rs="0"]');
    await p.waitForSelector('#rs-next');
    console.log('ok    saved collection, naming, atom selection and untimed practice with network disabled');
    await p.goto(base + '#/rxn/predict/nitrbz');
    await p.reload();
    await p.waitForSelector('.pk-task mol-figure img');
    await tool('benz'); await p.tap('#pksk svg.sk');
    await tool('nitro'); await p.locator('svg.sk circle').first().tap();
    await p.tap('#pkcheck'); await p.waitForSelector('#pkfb .ok');
    await p.goto(base + '#/play/isomers');
    await p.click('[data-f=C3H8O]');
    for (const smi of ['CCCO','OCCC','CC(O)C','COCC']) {
      if (!await p.locator('.sk-text').evaluate(d => d.open)) await p.click('.sk-text summary');
      const editor = await p.waitForSelector('.sk-text');
      await replace(smi);
      await p.click('#icheck');
      if (smi === 'OCCC') assert.match(await p.innerText('#ifb'), /already found/);
      else await editor.waitForElementState('hidden');
    }
    assert.match(await p.innerText('#app'), /All of them/);
    console.log('ok    saved site, offline reload, drawing, prediction, isomers and duplicate detection');
    assert.deepEqual(errors, []);
  } finally { await ctx.close(); }
}
