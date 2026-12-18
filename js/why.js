// Says why a drawn arrow is wrong. A reason written for that exact arrow (data/notes.json, mech[id].arrows) wins;
// otherwise general rules compare the arrow with the step's answer, so every mechanism gets more than "wrong".
// No DOM here: tests/why.test.js runs it in Node.
import { arrowKey } from './mech.js';

const ends = b => b.slice(2).split('-');
const isBond = s => s.startsWith('b:'), isPair = s => s.startsWith('lp:');
const same = (p, q) => arrowKey([p, '']) === arrowKey([q, '']);
const NAMES = { H: 'hydrogen', B: 'boron', C: 'carbon', N: 'nitrogen', O: 'oxygen', F: 'fluorine', P: 'phosphorus', S: 'sulfur', Cl: 'chlorine', Br: 'bromine', I: 'iodine', Al: 'aluminum', Mg: 'magnesium', Li: 'lithium', Na: 'sodium', Fe: 'iron' };
// "HO", "OCH₃" and "NH" carry their lone pairs on the heteroatom, so that is the atom to name.
const element = (st, id) => {
  const a = st.atoms.find(x => x.id === id), t = a?.t || 'C';
  const sym = (a?.lp && t.match(/Br|Cl|[NOSFPI]/)?.[0]) || t.replace(/^H[₀-₉]*(?=[A-Z])/, '').match(/^(Br|Cl|Al|Mg|Li|Na|Fe|[HBCNOFPSI])/)?.[0];
  return NAMES[sym] || 'that atom';
};

/** Why this arrow is wrong in step i of mechanism m. notes: data/notes.json's mech entry for m, if any. */
export function explainArrow(m, i, arrow, notes) {
  const st = m.steps[i], [f, t] = arrow, key = arrowKey(arrow);
  const written = notes?.arrows?.[i]?.no?.[key];
  if (written) return written;
  const right = [st.arrows, ...(st.alts || [])].flat();
  if (isPair(f)) {
    const x = f.slice(3);
    if (right.some(([g, u]) => u === x && isBond(g) && ends(g).includes(x))) return `This runs backward. In this step electrons move onto ${element(st, x)}, not away from it.`;
  }
  for (const [g, u] of right.filter(([g]) => same(g, f))) {
    if (isBond(f) && !isBond(u) && !isBond(t) && ends(f).includes(u) && ends(f).includes(t)) return 'Right bond, wrong end. The other atom keeps these electrons.';
    if (isBond(u) && ends(u).includes(t)) return 'Very close. Let go on the middle of the bond instead of on an atom, because these electrons become part of that bond.';
    if (!isBond(u) && isBond(t) && ends(t).includes(u)) return `Very close. Let go on the ${element(st, u)} itself.`;
  }
  // The same move, with the same kinds of atom, further on.
  const here = id => ends('b:' + id.replace(/^(lp|b):/, '')).map(x => element(st, x)).join();
  const there = (s, id) => ends('b:' + id.replace(/^(lp|b):/, '')).map(x => element(s, x)).join();
  if (m.steps.slice(i + 1).some(s => s.arrows.some(a => arrowKey(a) === key && a.every((e, k) => there(s, e) === here(arrow[k]) || isBond(e))))) return 'That does happen, but in a later step.';
  const into = right.find(([, u]) => same(u, t));
  if (into) return `Electrons do end up there, but not these ones. Look for a different ${isPair(into[0]) ? 'lone pair' : 'bond'}.`;
  if (right.some(([g]) => same(g, f))) return 'Those are the right electrons, but they’re going to the wrong place. Which atom is short of electrons, or able to hold more?';
  return 'Nothing moves there in this step. Find the electron-rich spot first, then the electron-poor one.';
}

/** What to say after Check. r is what createMech's check() returned. */
export function explainCheck(r, m, i, notes) {
  const st = m.steps[i], answer = [st.arrows,...(st.alts || [])][r.answerIndex || 0];
  const atom = id => {
    const index=st.atoms.findIndex(a=>a.id===id);
    return (st.atoms[index]?.t || 'C')+' ('+(index+1)+')';
  };
  const place = k => isBond(k) ? 'the '+ends(k).map(atom).join('–')+' bond' :
    isPair(k) ? 'a lone pair on '+atom(k.slice(3)) : atom(k);
  const missing=answer.filter(a=>!r.items.some(x=>x.ok && arrowKey(x.arrow)===arrowKey(a)));
  const bad = r.items.flatMap(({arrow,ok},j) => {
    if (ok) return [];
    const [f,t]=arrow;
    const change=missing.some(([g])=>same(g,f))?'Keep the source and change the destination.':
      missing.some(([,u])=>same(u,t))?'Keep the destination and change the source.':
      !missing.length?'Remove this extra arrow.':'Remove this arrow and check the remaining sources.';
    const reason=[st.arrows,...(st.alts || [])].flat().some(a=>arrowKey(a)===arrowKey(arrow))
      ? 'This move belongs to another accepted set. Use one consistent set of arrows.'
      : explainArrow(m,i,arrow,notes);
    return [`Arrow ${j+1} would direct a pair from ${place(f)} toward ${place(t)}. ${reason} ${change}`];
  });
  const written=!r.answerIndex && notes?.arrows?.[i]?.miss?.[r.missAt];
  const nudge=r.missing ? written || (missing.length ? 'Add one arrow starting at '+place(missing[0][0])+'. Where does that pair go?' : '') : '';
  return {
    title: !r.items.length ? 'Draw an arrow first' : r.right ? `${r.right} of ${r.total} right so far` : 'Not yet',
    bad, numbers:r.items.flatMap((item,j)=>item.ok?[]:[j+1]),
    // Nothing right yet: fixing the wrong arrows comes first, so the nudge waits.
    next: !bad.length ? nudge : '',
  };
}
