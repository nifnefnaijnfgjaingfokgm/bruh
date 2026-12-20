import { esc } from './md.js';

// Indices still refer to the original cards. Only the two adjacent members
// in an authored equivalence band share a position for grading.
export const band = (set,i) => set?.tie?.start === i-1 ? i-1 : i;
export const placed = (set,i,pos) => band(set,i) === band(set,pos);
export function rankCorrect(set,order) {
  return order.length === set.items.length && new Set(order).size === order.length &&
    order.every((i,pos)=>Number.isInteger(i) && i>=0 && i<order.length && placed(set,i,pos));
}
export const direction = set => set.id==='stabilit6' ? 'lowest → highest' :
  set.id==='acidity10' ? 'lowest pKa → highest' : 'most → least';
export function rankScope(set) {
  if (!set.scope) return '';
  return `<div class="rank-scope"><b>Comparison</b> · ${esc(set.scope)}${set.tie?
    '<p>One pair belongs in the same group. Place its members next to each other in either order. You’ll see which pair after checking.</p>':''}</div>`;
}
export function rankText(set,order=set.items.map((_,i)=>i)) {
  return order.map((i,pos)=>(!pos?'':placed(set,order[pos-1],i)?' ≈ ':' → ')+set.items[i][0]).join('');
}
export function tieNote(set) {
  if (!set.tie) return '';
  const {start,reason}=set.tie;
  return `<aside class="tie-note"><strong>Either order earns credit</strong>
    <p>${esc(set.items[start][0])} ≈ ${esc(set.items[start+1][0])}</p>${esc(reason)}</aside>`;
}
export function markPosition(set,k,pos) {
  const ok=placed(set,k,pos);
  const text=ok ? (k!==pos?'Equivalent position':'In place') : 'Move to '+(set.tie && band(set,k)===set.tie.start?
    `${set.tie.start+1} or ${set.tie.start+2}`:k+1);
  return `<small class="position-label">${text}</small>`;
}
// Limit distractors to factors unrelated to the specified comparison.
// In particular, a second valid explanation must never appear as a wrong option.
const unused = {
  'Acidity':['strain','oxcount','steric','imf'], 'α-H acidity':['strain','oxcount','steric','size'],
  'Nucleophiles':['strain','oxcount','aromatic'], 'SN1, SN2, E1, E2':['aromatic','oxcount','strain'],
  'Physical properties':['aromatic','oxcount','hybrid'], 'Leaving groups':['strain','oxcount','aromatic'],
  'Aromatic rings':['oxcount','strain','imf'], 'Carbocations':['oxcount','imf','strain'],
  'Carbonyls':['strain','aromatic','oxcount'], 'Radicals':['oxcount','imf','strain'],
  'Amine basicity':['strain','oxcount','size'], 'Basicity':['strain','oxcount','size'],
  'Stability':['oxcount','conj','aromatic'], 'Oxidation level':['strain','aromatic','size'],
  'Diels–Alder':['oxcount','conj','aromatic']
};
export const distractors = set => unused[set.cat] || ['strain','oxcount','size'];
export const reasonQuestion = set => ({
  acidity10:'What links the tabulated order to the direction of proton transfer?',
  sn1sn2e17:'Which comparison separates the substitution-favoring choice from both elimination-favoring choices?',
  sn1sn2e16:'Which change shifts the competition toward E2 as substitution increases?',
  carbonyl3:'Which effect helps explain why chloral favors its hydrate?'
}[set.id] || 'Which factor helps explain this order?');
