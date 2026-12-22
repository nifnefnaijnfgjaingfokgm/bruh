// Teaching symbols stay legible when element colors and status colors look alike.
const symbols = {
  mech: [
    ['dots','••','Two dots mark one lone pair.'],
    ['ring','','The solid ring marks a chosen source or a hint.'],
    ['inspect','','A dashed outline follows the atom you inspect. Select a bond in the inspector to visit its neighbor.'],
    ['preview','','A dotted arrow follows your pointer as you drag.'],
    ['solid','','An arrow starts solid. After Check, a solid arrow is correct.'],
    ['repair','2','A dashed arrow needs a change. Its number matches the arrow list.']
  ],
  nmr: [
    ['box','','A solid outline marks the selected signal.'],
    ['assigned','','A dashed outline marks an assigned signal.'],
    ['check','✓','A check and a letter in the list keep track of an assignment, even when peaks overlap.']
  ],
  energy: [
    ['point','','A circle marks an energy level. The letter and number identify the point.'],
    ['inspect','','A dashed ring marks the point in focus.'],
    ['square','','A square marks your selection. After Check, squares show the correct points.']
  ],
  paths: [
    ['solid','','Path A follows the solid line.'],
    ['dash','','Path B follows the dashed line after the paths split.']
  ],
  model: [
    ['ring','','A ring marks the atom you selected in the 2D drawing.'],
    ['label','C1','The matching label locates it in 3D. The number links the views.'],
    ['label','O','Colors indicate elements. Use the atom list to read each name and its neighbors.']
  ]
};

export function diagramKey(kind, {paths=false, open=false}={}) {
  const entries=paths ? symbols[kind].concat(symbols.paths) : symbols[kind];
  return `<details class="diagram-key"${open?' open':''}>
    <summary>How to read this diagram</summary>
    <ul>${entries.map(([style,mark,note])=>`<li>
      <span aria-hidden="true" class="key-sample ${style}">${mark}</span><span>${note}</span></li>`).join('')}</ul>
  </details>`;
}

// Render alongside the option so that the accessible name also carries the result.
export function answerMark(correct, chosen) {
  if (!correct && !chosen) return '';
  return ` <span class="option-mark"><span aria-hidden="true">${correct?'✓':'×'}</span><span class="sr-only">${correct?'Correct answer':'Incorrect choice'}</span></span>`;
}
