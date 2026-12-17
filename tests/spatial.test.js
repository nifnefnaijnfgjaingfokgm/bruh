import { test, eq, ok } from './t.js';
import { stops, energy } from '../js/butane.js';
import { chair } from '../js/chairs.js';

test('butane uses six extrema, repeats every turn and has mirror symmetry about anti', () => {
  eq(stops.map(([d])=>energy(d)), [19,3.8,16,0,16,3.8]);
  for (let i=0; i<=360; i++) {
    ok(Math.abs(energy(i)-energy(-i))<1e-9, 'mirror at '+i);
    eq(energy(i),energy(i+360));
    ok(energy(i)>=0 && energy(i)<=19);
    if (i<360) eq(energy(i+1)>energy(i),Math.floor(i/60)%2===1,'trend at '+i);
  }
});

test('chair flips preserve ring bonds, carbon identities and faces while swapping axial and equatorial', () => {
  for (const groups of [{1:'up'}, {1:'up',4:'up'}, {1:'up',4:'down'}]) {
    const pair = [chair(false,groups),chair(true,groups)];
    const counts = pair.map(c => c.filter(a => a.axial).length);
    eq(counts, groups[4]==='up' ? [1,1] : groups[4]==='down' ? [2,0] : [1,0]);
    for (const atoms of pair) for (const [i,atom] of atoms.entries()) {
      const a = atom.position, b = atoms[(i+1)%6].position;
      const length = Math.hypot(...a.map((v,k)=>v-b[k]));
      ok(Math.abs(length-Math.sqrt(1+1/8))<1e-9,'bond length');
      eq(atom.carbon, i+1); eq(atom.face,groups[i+1]);
      if (atom.face) {
        eq(atom.end[2]>a[2],atom.face==='up');
        eq(atom.end[0]===a[0] && atom.end[1]===a[1],atom.axial);
        ok(pair[0][i].axial!==pair[1][i].axial);
      }
    }
  }
});
