import { esc } from './md.js';

// Topic reviews include all new text cards. Interactive ones enter after
// practice. The chapter preview and the queue must use exactly this partition.
export function reviewParts(deck, state, isDue, interactive) {
  const due = [], fresh = [], locked = [], scheduled = [];
  for (const c of deck) {
    if (isDue(c.id)) due.push(c);
    else if (state[c.id]?.reps) scheduled.push(c);
    else if (interactive.has(c.deck)) locked.push(c);
    else fresh.push(c);
  }
  due.sort((a,b)=>state[a.id].due - state[b.id].due);
  return { due, fresh, locked, scheduled };
}
export function reviewDetails(parts,names) {
  const { due, fresh, locked, scheduled } = parts;
  const byDeck = Object.groupBy(locked,x=>x.deck);
  return `<p class="review-count">${due.length} due · ${fresh.length} new · ${scheduled.length} scheduled for later</p>
    ${locked.length ? `<details class="review-unlock"><summary>${locked.length} interactive questions unlock with practice</summary>
    <p>Try a question and rate your answer to add it to your review schedule.</p>
    <div class="row">${Object.entries(byDeck).map(([deck,items])=>`<a class="btn" href="#/review/item/${encodeURIComponent(items[0].id)}">Try ${esc(names[deck])} (${items.length})</a>`).join('')}</div></details>` : ''}`;
}
export function recentMistakes(answers, findCard, itemLabel, itemHref) {
  const recent = answers.slice(-20), misses = recent.filter(a=>a.wrong);
  const ids = [...new Set(misses.map(a=>a.id).reverse())].slice(0,5);
  const link = id => {
    const c = findCard(id);
    const href = c ? '#/review/item/' + encodeURIComponent(c.id) : itemHref(id);
    const label = esc(itemLabel(id));
    return `<li>${label} ${href ? `<a href="${esc(href)}">${c ? 'Try again' : 'Open activity'}</a>` : ''}</li>`;
  };
  return `<section class="card"><h2>Recent mistakes</h2>
    ${recent.length ? `<p>${misses.length} missed or assisted out of your last ${recent.length} eligible answers. First views of new review cards are excluded.</p>` : '<p>Complete a few practice questions to see what to revisit here.</p>'}
    ${ids.length ? `<p>Most recent items, with repeat misses grouped together</p><ul class="recent-errors">${ids.map(link).join('')}</ul>` : '<a href="#/mix">Try mixed practice</a>'}
    </section>`;
}
export function goalLinks(goal) {
  const options = [['foundations','#/ch/1','Start with bonds'],['topic','#/learn','Find my topic'],['exam','#/plan','Prepare for an exam']];
  return `<div class="row">${options.map(([k,href,label])=>`<a class="btn${goal === k || (!goal && k === 'foundations') ? ' pri' : ''}" href="${href}" data-goal="${k}">${label}</a>`).join('')}</div>`;
}
export function bindGoal(host,S,save) {
  host.querySelectorAll('[data-goal]').forEach(a=>a.addEventListener('click',()=>{ S.studyGoal = a.dataset.goal; save(); }));
}
export function bindToolFilter(host, key) {
  const field = host.querySelector('#tools-query');
  field.oninput = () => {
    const q = key(field.value.trim());
    let n = 0;
    for (const group of host.querySelectorAll('#tool-groups .grid')) {
      let visible = 0;
      for (const item of group.querySelectorAll('.tile')) {
        item.hidden = !key(group.previousElementSibling.textContent + ' ' + item.textContent).includes(q);
        if (!item.hidden) visible++;
      }
      group.hidden = group.previousElementSibling.hidden = !visible;
      n += visible;
    }
    host.querySelector('#tools-found').textContent = n ? n + (n === 1 ? ' tool' : ' tools') : 'No tools match. Try a product, exam or structure.';
  };
}
