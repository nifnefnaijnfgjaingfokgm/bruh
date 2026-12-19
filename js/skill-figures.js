import { esc } from './md.js';

// Groups are identified by fixed letters. The four slots run clockwise,
// with the solid wedge nearest the reader and the hashed wedge farthest.
export const centers={
  worked:{name:'2-butanol',groups:['OH','CH₃','CH₂CH₃','H'],slots:'ABCD',order:'ACBD',
    why:'O outranks C, which outranks H. Ethyl and methyl both start with carbon. Compare the next atoms, C,H,H versus H,H,H. Ethyl wins.'},
  compare:{name:'2-butanol · two groups exchanged',groups:['OH','CH₃','CH₂CH₃','H'],slots:'ABDC',order:'ACBD',
    why:'The priorities stay the same. Swapping just H and ethyl reverses the configuration. H now points toward you.'},
  near:{name:'2-bromobutane',groups:['CH₂CH₃','H','CH₃','Br'],slots:'CDAB',order:'DACB',
    why:'Br has the largest atomic number. Ethyl beats methyl at the first point of difference, C,H,H versus H,H,H. H is last.'},
  far:{name:'Lactic acid',groups:['H','CO₂H','OH','CH₃'],slots:'CBAD',order:'CBDA',
    why:'O has priority over C. For the carboxyl carbon, count its double bond to oxygen twice. O,O,O outranks H,H,H on methyl. H is last.'},
  sheet:{name:'Bromochlorofluoromethane',groups:['Cl','H','Br','F'],slots:'ACBD',order:'CADB',
    why:'All four directly attached atoms differ. Decreasing atomic number gives Br, Cl, F, H.'}
};
export function configuration({slots,order}) {
  const [one,two,three,four]=[...order].map(letter=>slots.indexOf(letter));
  if (four<2) throw Error('This lesson requires priority 4 on a wedge.');
  const clockwise=(two-one+4)%4 < (three-one+4)%4;
  return {order,view:four===2?'Toward':'Away',turn:clockwise?'Clockwise':'Counterclockwise',
    hand:clockwise===(four===3)?'R':'S'};
}
const directions=[[-1,-1],[1,-1],[1,1],[-1,1]];
// The arcs pass through priorities 1, 2 and 3 in the current projection.
// Priority 4 stays inside the arcs so it cannot be mistaken for a stop.
function trace(c,turns) {
  const {turn}=configuration(c),sign=turn==='Clockwise'?1:-1;
  const angles=[...c.order].map(k=>(c.slots.indexOf(k)+turns)*90-135);
  const pt=(angle,r=63)=>[Math.cos(angle*Math.PI/180)*r,Math.sin(angle*Math.PI/180)*r].map(x=>x.toFixed(2)).join(' ');
  const arcs=angles.slice(0,2).map((a,i)=>{
    const delta=((angles[i+1]-a)*sign+360)%360,mid=a+sign*delta/2;
    return `<path pathLength="1" class="trace-arc arc-${i}" d="M${pt(a)} A63 63 0 0 ${sign>0?1:0} ${pt(angles[i+1])}"/>
      <path class="trace-arrow arc-${i}" transform="translate(${pt(mid)}) rotate(${mid+sign*90})" d="M6 0L-6 -5V5Z"/>`;
  });
  return `<g class="stereo-trace">${arcs.join('')}${angles.map((a,i)=>
    `<g transform="translate(${pt(a,i===3?32:63)})"><circle r="11"/><text y="5">${i+1}</text></g>`).join('')}</g>`;
}
export function centerFigure(c,turns=0,showTrace=false) {
  const labels=[];
  const paths=[...c.slots].map((letter,i)=>{
    const [dx,dy]=directions[(i+turns)%4],group=c.groups['ABCD'.indexOf(letter)];
    const tag=i===2?'solid wedge toward you':i===3?'hashed wedge away from you':'in the plane';
    const shown=dx<0?({OH:'HO','CH₃':'H₃C','CH₂CH₃':'H₃CCH₂','CO₂H':'HO₂C'}[group] || group):group;
    labels.push(letter+' '+group+', '+(dy<0?'upper ':'lower ')+(dx<0?'left':'right')+', '+tag);
    const x=dx*66,y=dy*56, line=(ax,ay,bx,by)=>`<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}"/>`;
    let bond=line(dx*11,dy*9,x,y);
    if (i===2) bond=`<path d="M${dx*10} ${dy*8} L${x-dy*7} ${y+dx*8} L${x+dy*7} ${y-dx*8}Z"/>`;
    if (i===3) bond=Array.from({length:7},(_,k)=>{
      const u=.22+.13*k, w=1+k;
      return line(x*u-dy*w,y*u+dx*w,x*u+dy*w,y*u-dx*w);
    }).join('');
    return `<g class="chem-bond">${bond}</g>
      <text x="${dx*102}" y="${dy*73+5}">${esc(shown)}</text>
      <g transform="translate(${dx*151} ${dy*73})"><circle class="ligand" r="13"/><text class="letter" y="5">${letter}</text></g>`;
  });
  return `<svg class="skill-figure" viewBox="0 0 350 205" role="img" aria-label="${esc(c.name+' · '+labels.join('. ')+(showTrace?'. '+priorityLine(c)+'. '+configuration(c).turn:''))}">
    <g transform="translate(175 102)">${paths.join('')}<text y="6">C</text>${showTrace?trace(c,turns):''}</g></svg>`;
}
export const priorityLine=c=>[...c.order].map(k=>k+' '+c.groups['ABCD'.indexOf(k)]).join(' > ');
export function centerReason(c) {
  const a=configuration(c);
  return [priorityLine(c)+'. '+c.why,'Priority 4 points '+(a.view==='Away'?'away on the hashed wedge.':'toward you on the solid wedge.'),
    'The 1 → 2 → 3 trace runs '+a.turn.toLowerCase()+'. '+(a.view==='Away'?'Read it directly.':'Reverse the result because 4 is in front.')+' The configuration is '+a.hand+'.'];
}

export function fischer(same=true,mirror=false) {
  const positions=[mirror,same?mirror:!mirror];
  return `<svg class="skill-figure fischer" viewBox="0 0 180 190" role="img" aria-label="Tartaric acid Fischer projection. OH at top ${positions[0]?'left':'right'}, bottom ${positions[1]?'left':'right'}.">
    <path class="chem-line" d="M90 33V157 M48 61H132 M48 129H132"/>
    <text x="90" y="23">CO₂H</text><text x="90" y="181">CO₂H</text>
    ${positions.map((left,i)=>`<text x="24" y="${67+i*68}">${left?'HO':'H'}</text><text x="155" y="${67+i*68}">${left?'H':'OH'}</text>`).join('')}
    ${same?'<path d="M14 95H166" class="symmetry-line"/>':''}</svg>`;
}

// Each side of the central atom holds a bond (label and order) or a lone pair.
export const chargeCases={
  worked:{name:'Ammonium',symbol:'N',valence:5,sides:['H','H','H','H']},
  compare:{name:'Ammonia',symbol:'N',valence:5,sides:['','H','H','H']},
  near:{name:'Oxygen in a fragment',symbol:'O',valence:6,sides:['','CH₃','','']},
  far:{name:'Nitrogen in a double bond',symbol:'N',valence:5,sides:['H','CH₂','H',null],double:1},
  sheet:{name:'Oxygen in a fragment',symbol:'O',valence:6,sides:['H','CH₃','H','']}
};
export function countCharge(c) {
  const pairs=c.sides.filter(x=>x==='').length, lines=c.sides.filter(Boolean).length+Number(c.double!=null);
  return {pairs,lines,charge:c.valence-2*pairs-lines};
}
export function lewisFigure(c) {
  const desc=[];
  const marks=c.sides.map((atom,i)=>{
    if (atom===null) return '';
    const [x,y]=[[0,-1],[1,0],[0,1],[-1,0]][i];
    if (!atom) {
      desc.push('two dots');
      return [-4,4].map(n=>`<circle cx="${x*21+y*n}" cy="${y*21+x*n}" r="2.8"/>`).join('');
    }
    desc.push((c.double===i?'double':'single')+' bond to '+atom);
    return (c.double===i?[-3,3]:[0]).map(n=>`<line class="chem-line" x1="${x*15+y*n}" x2="${x*52+y*n}" y1="${y*15+x*n}" y2="${y*52+x*n}"/>`).join('')+
      `<text x="${x*(atom.length>1?78:68)}" y="${y*68+6}">${atom}</text>`;
  });
  return `<svg class="skill-figure lewis" viewBox="0 0 255 184" role="img" aria-label="Central ${c.symbol}. ${desc.join('. ')}. Formal charge omitted.">
    <g transform="translate(127 92)">${marks}<text class="central" y="7">${c.symbol}</text></g></svg>`;
}
export function chargeReason(c) {
  const {pairs,lines,charge}=countCharge(c);
  return [`${pairs} lone ${pairs===1?'pair gives':'pairs give'} ${pairs*2} nonbonding electrons. Count both dots in each pair.`,
    `${lines} bond lines give ${lines} assigned electrons. Take one per line${c.double!=null?', including two for the double bond':''}.`,
    `${c.symbol} has ${c.valence} valence electrons as a neutral atom. Formal charge = ${c.valence} − ${2*pairs} − ${lines} = ${charge>0?'+':''}${charge}.`];
}
