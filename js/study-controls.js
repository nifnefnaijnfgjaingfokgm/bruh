const paths={
  edit:'M4 16L16 4l4 4L8 20H4z M13 7l4 4',
  play:'M7 4v16l13-8z',
  hint:'M9 17h6M10 21h4 M9 14a6 6 0 1 1 6 0v1H9z',
  answer:'M2 12Q12-3 22 12Q12 27 2 12z M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  settings:'M3 6h9m4 0h5 M3 12h3m4 0h11 M3 18h11m4 0h3 M12 4h4v4h-4zM6 10h4v4H6zM14 16h4v4h-4z'
};
export function icon(name) {
  return `<svg class="study-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="${paths[name]}"/></svg>`;
}
export function arrowCue(r,step) {
  const wrong=r.items.find(it=>!it.ok);
  if (!wrong) return '';
  const [from,to]=wrong.arrow;
  const moves=[step.arrows,...(step.alts || [])][r.answerIndex || 0];
  const same=moves.find(([source])=>source===from);
  if (same?.[1]===to) return 'Count each pair once. A duplicate arrow would move the same two electrons twice.';
  if (same) return same[1].startsWith('b:')?
    'The pair is making a bond. Trace its destination to the space between the two atoms.':
    'Keep the tail where it is. Look for the atom that will receive the electron pair.';
  if (from.startsWith('lp:')) return 'A lone pair can be a source. Check whether this atom is donating or receiving electrons in this step.';
  return 'Imagine breaking the bond at the arrow tail. Which atom could keep the two electrons without exceeding its usual valence?';
}
