import { esc } from './md.js';

const REPO = 'https://github.com/nifnefnaijnfgjaingfokgm/bruh';
export const issueUrl=(title,body)=>REPO+'/issues/new?'+new URLSearchParams({title,body,labels:'content'});
export function reportDraft(flags) {
  const title=flags.length===1 ? 'Correction for '+flags[0].where : `Corrections for ${flags.length} items`;
  return {title:title.slice(0,120),body:flags.map(f=>f.where+(f.note?'\n'+f.note:'')).join('\n\n')};
}
export function reportPanel(flags) {
  return `<p>Flags stay in this browser until you choose to share them. <strong>Send</strong> opens the <a href="#/feedback">Feedback</a> page, which goes to the site’s owner and needs no account. <strong>Preview report</strong> is for GitHub. Review your wording for names, personal details and answers before sharing.</p>
    <div id="flags">${flags.length ? `<ol>${flags.map((f,i)=>`<li><strong>${esc(f.where)}</strong> · ${esc(f.at)}
      ${f.note?`<p>${esc(f.note)}</p>`:''}
      <a class="btn" href="#/feedback" data-sendflag="${i}">Send</a> <button data-report="${i}">Preview report</button></li>`).join('')}</ol>
      <div class="row">${flags.length>1?'<a class="btn" href="#/feedback" data-sendflag="all">Send all flags</a><button data-report="all">Preview all flags</button>':''}<button id="clearflags">Clear flags</button></div>`
    : '<p class="muted">No flags yet.</p>'}</div>
    <section id="report-draft" class="card" hidden>
      <h3>Review your report</h3>
      <p>Edit both fields below. Opening GitHub sends this draft to GitHub in the link. A submitted issue can be public. Copying keeps the draft on your clipboard without opening GitHub.</p>
      <label>Title <input id="report-title" type="text" maxlength="120"></label>
      <label>Report <textarea id="report-body" rows="6"></textarea></label>
      <button id="include-answer" hidden>Append the saved answer</button>
      <p class="note" id="report-size"></p>
      <div class="row"><button class="pri" id="copyflags">Copy draft</button>
        <a class="btn" target="_blank" rel="noopener noreferrer" id="github-draft">Open draft on GitHub</a>
        <button id="close-report">Close preview</button></div>
      <p role="status" id="copy-result"></p></section>`;
}
export function bindReports(host,flags) {
  const $=sel=>host.querySelector(sel);
  const panel=$('#report-draft'), title=$('#report-title'), body=$('#report-body');
  const link=$('#github-draft'), append=$('#include-answer'), result=$('#copy-result');
  const refresh=()=>{
    result.textContent='';
    const url=issueUrl(title.value,body.value);
    const empty=!title.value.trim()||!body.value.trim();
    link.hidden=empty || url.length>7800;
    if (link.hidden) link.removeAttribute('href'); else link.href=url;
    $('#report-size').textContent=empty?'Enter a title and report.':link.hidden?'Long draft. Copy it or shorten the text to open a link.':'Only the text shown above will be included in the draft.';
  };
  title.oninput=body.oninput=refresh;
  for (const button of host.querySelectorAll('[data-report]')) button.onclick=()=>{
    const list=button.dataset.report==='all'?flags:[flags[Number(button.dataset.report)]];
    const preset=reportDraft(list);
    title.value=preset.title;body.value=preset.body;
    const legacy=list.length===1 && list[0].given!=null;
    append.hidden=!legacy;
    append.onclick=()=>{
      body.value+='\nMy answer was '+list[0].given+'\nExpected answer was '+(list[0].want||'');
      append.hidden=true;refresh();body.focus();
    };
    $('#close-report').onclick=()=>{panel.hidden=true;link.removeAttribute('href');body.value=title.value='';button.focus();};
    panel.hidden=false;refresh();title.focus();
  };
  $('#copyflags').onclick=async()=>{
    try { await navigator.clipboard.writeText(title.value+'\n\n'+body.value);result.textContent='Draft copied.'; }
    catch {body.focus();body.select();result.textContent='Copy the selected report manually. The title is in the field above.';}
  };
}

export const erasePanel=`<details class="erase-panel"><summary>Remove data from this browser</summary>
  <p>Export progress first if you want a copy of your work. The export excludes the running exam, cached lookups and custom styles. An export of your display settings is available under Customize.</p>
  <p>Downloaded lessons are managed separately under Offline. Removing personal data leaves those lessons and files on your device intact.</p>
  <fieldset><legend>Choose what to remove</legend>
  <label><input type="checkbox" value="study"> Study progress, answer history, review cards, study plan, flags and unfinished exam</label>
  <label><input type="checkbox" value="notebook"> Synthesis notebook, including route notes</label>
  <label><input type="checkbox" value="lookups"> Cached molecule lookups</label>
  <label><input type="checkbox" value="appearance"> Appearance, navigation, keyboard, playback and chemistry display preferences</label>
  </fieldset>
  <p>Removing study work or the notebook also clears the import recovery copy. Personal review cards copied from the notebook are part of study progress.</p>
  <div class="row"><button id="export-first">Export progress</button><button id="erase-selected" disabled>Remove selected</button><button id="wipe">Remove all personal data</button></div>
  <p role="status" id="erase-note"></p></details>`;
export function bindErase(root,backup,erase) {
  const boxes=[...root.querySelectorAll('.erase-panel input')];
  const selected=root.querySelector('#erase-selected');
  for (const b of boxes) b.onchange=()=>selected.disabled=!boxes.some(x=>x.checked);
  root.querySelector('#export-first').onclick=backup;
  const run=all=>{
    const list=boxes.filter(b=>all || b.checked);
    const message=list.map(b=>b.parentElement.textContent.trim()).join('\n');
    if (!list.length || !confirm('Erase the following from this browser and refresh open study tabs? This cannot be undone.\n\n'+message)) return;
    try {erase(new Set(list.map(x=>x.value)));}
    catch { root.querySelector('#erase-note').textContent='Some data could not be removed. Check browser storage permissions and try again.'; }
  };
  selected.onclick=()=>run(false);
  root.querySelector('#wipe').onclick=()=>run(true);
}
