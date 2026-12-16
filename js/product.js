// The sketcher records connectivity. When the task also assesses geometry, grade it explicitly.
export function checkProduct(x, key, choice) {
  const hit = x.keys.findIndex(k => k.slice(0, 14) === key.slice(0, 14));
  return { hit, correct: hit >= 0 && (!x.geometry || x.geometry === choice) };
}
const drawing = z => `<svg viewBox="-24 0 258 104" aria-hidden="true" width="225">
  <g fill="none" stroke="currentColor" stroke-width="2.4">
    <path d="M77 47H133 M77 55H133 M77 51L52 24 M77 51L52 78 M133 51L158 24 M133 51L158 78"/>
  </g>
  <g fill="currentColor" font-size="16" font-family="sans-serif">
    <text x="50" y="22" text-anchor="end">H₃CCH₂</text><text x="50" y="94" text-anchor="end">H</text>
    <text x="158" y="22">${z ? 'CH₂CH₃' : 'H'}</text><text x="158" y="94">${z ? 'H' : 'CH₂CH₃'}</text>
  </g></svg>`;

export function geometryChoices() {
  return `<fieldset class="alkene"><legend>Which geometry do you predict?</legend>
    <div>${['Z','E'].map(g => `<label><span><input type="radio" name="geometry" value="${g}"> <b>${g}</b> · ethyl groups ${g === 'Z' ? 'on the same side' : 'on opposite sides'}</span>${drawing(g === 'Z')}</label>`).join('')}</div>
  </fieldset>`;
}
export function geometryFeedback(g) {
  return `<p><b>Expected · ${g}</b> Each ethyl group has higher priority than H. Look across the double bond and compare their positions.</p>`;
}
