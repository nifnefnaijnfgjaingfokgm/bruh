// A reaction can have several valid reagents. Sample by the displayed
// transformation so that equivalent entries never compete for one answer.
export function distinctChanges(items, label = r => r.does) {
  const seen = new Set();
  return items.filter(r => {
    const key = label(r).trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function filters(reagents, maps, chapters) {
  const groups = [{ label:'All topics', items:reagents }];
  for (const map of maps) {
    const chs = new Set(map.lessons.flatMap(l => l.chapters));
    groups.push({ label:map.title, items:reagents.filter(r => chs.has(r.ch)) });
  }
  for (const {number,title} of chapters) {
    const items = reagents.filter(r => r.ch === number);
    if (items.length) groups.push({label:`Topic ${number} · ${title}`,items});
  }
  return groups;
}

export function studyPage(esc,groups) {
  return `<h1>Untimed reagent practice</h1>
    <div id="reagent-study">
      <form class="card" id="rs-form">
        <h2>Match a change to a reagent</h2>
        <p>Try up to six questions. Explain your choice, then check the conditions. For any you miss, try the reverse question.</p>
        <label for="rs-topic">Choose a course or topic</label>
        <select id="rs-topic">${groups.map((g,i)=>`<option value="${i}" ${g.items.length?'':'disabled'}>${esc(g.label)} (${g.items.length})</option>`).join('')}</select>
        <p id="rs-count" class="note" role="status"></p>
        <div class="row"><button class="pri">Start practice</button><a href="#/course">Edit course maps</a></div>
      </form>
      <p class="note">Take as long as you need. Leaving this page clears the round and your notes. It won’t change a timed score or a review date.</p>
    </div>`;
}

export function bindStudy(esc,groups,shuffle,show) {
  const root = document.getElementById('reagent-study');
  const find = selector => root.querySelector(selector);
  const select = find('#rs-topic');
  const items = () => distinctChanges(groups[select.value].items);
  select.onchange = () => {
    const count = Math.min(6,items().length);
    find('#rs-count').textContent = count === 1 ? 'One reaction. Recall the reagent, then check your answer.' :
      `${count} questions · All choices come from this selection.`;
  };
  select.onchange();
  find('#rs-form').onsubmit = e => {
    e.preventDefault();
    const pool = distinctChanges(shuffle(groups[select.value].items));
    const first = pool.slice(0,6), missed = [], unresolved = [];
    let round = first, index = 0, repair = false;
    function render(html) {
      root.innerHTML = html;
      const heading = find('h2');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      root.scrollIntoView({block:'start'});
    }
    function result() {
      render(`<section class="card">
        <h2>Round complete</h2>
        <p>First try <b>${first.length-missed.length} / ${first.length}</b>${missed.length?` · Reverse questions <b>${missed.length-unresolved.length} / ${missed.length}</b>`:''}</p>
        ${unresolved.length ? `<h3>Review these changes</h3>${unresolved.map(x=>`<p><b>${esc(x.r)}</b><br>${esc(x.does)} <a href="#/ch/${x.ch}">Topic ${x.ch}</a></p>`).join('')}` :
          '<p>Try predicting the products from a molecular drawing next.</p>'}
        <div class="row"><button class="pri" id="rs-again">Choose another set</button><a href="#/rxn">Predict products</a><a href="#/play">All games</a></div></section>`);
      find('#rs-again').onclick = () => show();
    }
    function question() {
      const reverse = repair;
      const target = round[index];
      const opts = shuffle([target,...shuffle(pool.filter(x=>x!==target)).slice(0,3)]);
      const self = opts.length === 1;
      const choice = r => esc(reverse ? r.does : r.r);
      render(`<section class="card">
        <div class="note">${reverse?'Reverse questions':'First try'} · ${index+1} of ${round.length} · Topic ${target.ch}</div>
        <h2>${reverse?'What change does this reagent make?':'Which reagent fits this change?'}</h2>
        <p class="rs-prompt">${esc(reverse?target.r:target.does)}</p>
        <label for="rs-why">${self?'Recall the answer and explain why.':reverse?'What happens to the functional group?':'Which clue distinguishes the reagent?'}</label>
        <textarea id="rs-why" rows="2" placeholder="Optional notes for yourself"></textarea>
        <div class="choices col">${self?'<button>Reveal answer</button>':opts.map((x,i)=>`<button data-rs="${i}">${choice(x)}</button>`).join('')}</div>
        <div id="rs-feedback"></div></section>`);
      function grade(ok) {
        if (!ok) (reverse ? unresolved : missed).push(target);
        const last = index+1 === round.length;
        const retry = last && !reverse && missed.length;
        const buttons = find('#rs-actions');
        buttons.innerHTML = `<button class="pri" id="rs-next">${retry?'Try missed questions in reverse':last?'See results':'Next question'}</button>`;
        find('#rs-next').onclick = () => {
          if (retry) {round = shuffle(missed); index = 0; repair = true;}
          else index++;
          if (index < round.length) question(); else result();
        };
      }
      const buttons = [...root.querySelectorAll('.choices button')];
      buttons.forEach((btn,i) => btn.onclick = () => {
        const given = opts[i], ok = given === target;
        for (const b of buttons) b.disabled = true;
        if (!self) {
          const mark = (button, state, label) => {
            const tag = document.createElement('strong');
            tag.textContent = label + ' · ';
            button.prepend(tag);
            button.classList.add(state);
          };
          mark(buttons[opts.indexOf(target)],'right',ok?'Correct choice':'Correct answer');
          if (!ok) mark(btn,'wrong','Your choice');
        }
        const feedback = find('#rs-feedback');
        feedback.innerHTML = `<h3 tabindex="-1">${self?'Check your reasoning':ok?'Correct':'Compare the two changes'}</h3>
          <p><b>${esc(target.r)}</b> · ${esc(target.role)}<br>${esc(target.does)}</p>
          <p><b>Conditions</b> · ${esc(target.conditions)}</p>
          ${ok?'':`<p><b>${reverse?'Your answer describes':'You chose'} ${esc(given.r)}</b><br>${esc(given.does)}</p>`}
          <div class="row" id="rs-actions"></div>`;
        if (self) {
          find('#rs-actions').innerHTML = '<button id="rs-yes">I got it</button><button id="rs-no">Needs practice</button>';
          find('#rs-yes').onclick = () => { grade(true); find('#rs-next').focus(); };
          find('#rs-no').onclick = () => { grade(false); find('#rs-next').focus(); };
        } else grade(ok);
        find('h3').focus();
      });
    }
    question();
  };
}
