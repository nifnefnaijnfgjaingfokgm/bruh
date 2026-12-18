// Work on an isolated draft. References use lesson IDs, never screen position.
export function openCourseEditor(c, source, commit) {
  const esc = c.esc;
  const draft = source ? structuredClone(source) : { title: '', lessons: [], exams: [] };
  const { lessons, exams } = draft;
  if (source?.sample) draft.title = draft.title.replace(/^Sample: /, '');
  const ids = new Set(lessons.map(l => l.id));
  for (const ex of exams) if (!ex.lessons.length) ex.lessons = [...ids];
  let counter = 0;
  function addLesson() {
    do { counter++; } while (ids.has('L' + counter));
    const id = 'L' + counter;
    ids.add(id);
    lessons.push({ id, title: '', date: '', chapters: [], rankings: [], mechanisms: [] });
  }
  if (!lessons.length) addLesson();
  const dialog = document.createElement('dialog');
  dialog.className = 'course-editor settings';
  dialog.setAttribute('aria-labelledby', 'ce-title');
  c.app.append(dialog);
  dialog.onclose = () => dialog.remove();
  const q = s => dialog.querySelector(s);
  const names = ['Lessons', 'Exams', 'Preview'];
  const name = (entry, i, prefix) => entry.title.trim() || prefix + ' ' + (i + 1);
  const chips = (options, on) => options.map(([v,label],i) =>
    `<label class="ce-chip"><input type="checkbox" data-option="${i}"${on.includes(v) ? ' checked' : ''}>${esc(label)}</label>`).join('');
  const details = (x, i) => `<b>${esc(name(x,i,'Lesson'))}</b>${x.date ? ' · ' + esc(x.date) : ''}
    <div class="muted">${[x.chapters.length && 'Topics ' + x.chapters.join(', '), x.mechanisms.length && x.mechanisms.length + ' mechanisms',
      x.rankings.length && x.rankings.length + ' ranking groups'].filter(Boolean).join(' · ') || 'Choose a topic'}</div>`;
  const preview = () => `<h3>${esc(draft.title.trim() || 'My course')}</h3>
    <ol>${lessons.map((x,i) => `<li>${details(x,i)}</li>`).join('')}</ol>
    ${exams.length ? exams.map((x,i) => {
      const included = lessons.filter(l => x.lessons.includes(l.id));
      return `<section class="card"><h3>${esc(name(x,i,'Exam'))}${x.date ? ' · ' + esc(x.date) : ''}</h3>
        <p>${included.map(l => esc(name(l,lessons.indexOf(l),'Lesson'))).join(' · ')}</p>
        ${included.some(l => l.date && x.date && l.date > x.date) ? '<p class="no">Check the dates. A lesson comes after this exam.</p>' : ''}</section>`;
    }).join('') : '<p>No exams added. You can plan by topic.</p>'}
    <p class="note">Saving makes this your active map in this browser. Existing study plans keep their saved topics.</p>`;
  function draw(step, i = 0, focus = '#ce-title') {
    const isLesson = step === 0, list = isLesson ? lessons : exams, entry = list[i];
    const type = isLesson ? 'Lesson' : 'Exam', key = isLesson ? 'chapters' : 'lessons';
    const opts = isLesson ? c.guide.chapters.map(x => [x.number, x.number + '. ' + x.title]) :
      lessons.map((x,k) => [x.id, (k + 1) + '. ' + name(x,k,'Lesson')]);
    dialog.innerHTML = `<div class="ce-head"><div><span class="muted">Course map · Step ${step+1} of 3</span>
      <h2 tabindex="-1" id="ce-title">${names[step]}</h2></div><button id="ce-cancel">Cancel</button></div>
      <div class="ce-body">${isLesson ? `<label>Course name <input id="ce-name" type="text" maxlength="160" placeholder="My course" value="${esc(draft.title)}"></label>` : ''}
      ${step === 2 ? preview() : `<div class="row">
        ${entry ? `<label>${type} <select id="ce-select">${list.map((x,k) => `<option value="${k}"${i === k ? ' selected' : ''}>${k+1} · ${esc(name(x,k,type))}</option>`).join('')}</select></label>` : ''}
        <button id="ce-add"${list.length >= (isLesson ? 300 : 30) ? ' disabled' : ''}>Add ${type.toLowerCase()}</button></div>
        ${entry ? `<label>${type} title <input id="ce-label" type="text" placeholder="${type} ${i+1}" maxlength="160" value="${esc(entry.title)}"></label>
        <label>Date (optional) <input type="date" id="ce-date" value="${esc(entry.date || '')}"></label>
        <div class="row">${isLesson ? `<button id="ce-up"${!i ? ' disabled' : ''}>Move up</button><button id="ce-down"${i === list.length-1 ? ' disabled' : ''}>Move down</button>` : ''}
        <button id="ce-remove"${isLesson && list.length === 1 ? ' disabled' : ''}>Remove ${type.toLowerCase()}</button></div>
        <fieldset><legend id="ce-count">${isLesson ? 'Topics' : 'Lessons on this exam'} · ${entry[key].length} selected</legend>
        <div class="ce-chips">${chips(opts,entry[key])}</div></fieldset>
        ${isLesson && (entry.mechanisms.length || entry.rankings.length) ? '<p class="note">Existing mechanism and ranking links stay with this lesson.</p>' : ''}` :
        '<p>Add an exam and choose any combination of lessons, or go straight to the preview.</p>'}`}</div>
      <div class="ce-end"><div id="ce-error" role="alert" class="no"></div>
      <div class="row">${step ? '<button id="ce-back">Back</button>' : ''}
      <button class="pri" id="ce-next">${['Choose exams','Preview course','Save course'][step]}</button></div></div>`;
    if (dialog.open) q(focus)?.focus();
    q('#ce-cancel').onclick = () => dialog.close();
    if (step) q('#ce-back').onclick = () => draw(step-1);
    if (isLesson) q('#ce-name').oninput = e => draft.title = e.target.value;
    if (step < 2) {
      q('#ce-add').onclick = () => {
        if (isLesson) addLesson(); else exams.push({ title: '', date: '', lessons: [] });
        draw(step,list.length-1,'#ce-label');
      };
      if (entry) {
        q('#ce-select').onchange = e => draw(step, Number(e.target.value),'#ce-select');
        q('#ce-label').oninput = e => {
          entry.title = e.target.value;
          q('#ce-select').selectedOptions[0].textContent = (i+1) + ' · ' + name(entry,i,type);
        };
        q('#ce-date').oninput = e => entry.date = e.target.value;
        q('#ce-remove').onclick = () => {
          list.splice(i,1);
          if (isLesson) for (const ex of exams) ex.lessons = ex.lessons.filter(id => id !== entry.id);
          draw(step,Math.max(0,i-1));
        };
        if (isLesson) for (const [btn,j] of [['#ce-up',i-1],['#ce-down',i+1]]) q(btn).onclick = () => {
          [list[i],list[j]] = [list[j],list[i]];
          draw(step,j,'#ce-select');
        };
        q('.ce-chips').onchange = () => {
          entry[key] = [...dialog.querySelectorAll('[data-option]:checked')].map(x => opts[Number(x.dataset.option)][0]);
          q('#ce-count').textContent = (isLesson ? 'Topics' : 'Lessons on this exam') + ' · ' + entry[key].length + ' selected';
          q('#ce-error').textContent = '';
        };
      }
    }
    q('#ce-next').onclick = () => {
      if (step === 2) {
        if (commit(draft)) dialog.close();
        else q('#ce-error').textContent = 'Check the lesson dates and topics before saving.';
        return;
      }
      const invalid = list.findIndex(x => !(x[key].length || (isLesson && (x.rankings.length || x.mechanisms.length))));
      if (invalid !== -1) {
        draw(step,invalid,'#ce-select');
        q('#ce-error').textContent = 'Choose at least one ' + (isLesson ? 'topic' : 'lesson') + ' for ' + name(list[invalid],invalid,type) + '.';
        return;
      }
      draw(step+1);
    };
  }
  draw(0);
  dialog.showModal();
  q('#ce-title').focus();
}
