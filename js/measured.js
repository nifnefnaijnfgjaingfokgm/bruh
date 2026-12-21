// Use the same simplified Cl and Br ratios as the existing mass spectrum drill.
import {haloKey, HALO_PATTERNS, nominalMass} from './spec.js';

export const examples=['chloromethane','bromomethane','dichloromethane','dibromomethane'];
const assignments={
  chloromethane:'CH₂Cl⁺', bromomethane:'CH₂Br⁺', dichloromethane:'CH₂Cl⁺', dibromomethane:'CH₂Br⁺',
  chloroethane:'C₂H₅⁺', bromoethane:'C₂H₅⁺', chlorobenzene:'C₆H₅⁺', '1-1-dichloroethene':'C₂H₂Cl⁺'
};
export const ratios={Cl:'3 ∶ 1',Br:'1 ∶ 1',Cl2:'9 ∶ 6 ∶ 1',Br2:'1 ∶ 2 ∶ 1'};
export const mz = n=>n.toFixed(5);
export const percent = n=>n>0 && n<.05 ? '<0.1%' : n.toFixed(1)+'%';

export function describe(sample) {
  const count=Object.fromEntries([...sample.formula.matchAll(/(Cl|Br|C|H)(\d*)/g)].map(([,atom,n])=>[atom,Number(n||1)]));
  const M=nominalMass(count), key=haloKey(count);
  const model=HALO_PATTERNS[key].map((height,i)=>({mass:M+2*i,height,tag:['M','M + 2','M + 4'][i]}));
  const base=Math.max(...sample.peaks.map(p=>p[1]));
  const measured=sample.peaks.map(([mass,intensity])=>({mass,intensity,height:intensity/base*100}));
  // Pick the largest signal in each nominal window, never add intensities from neighboring peaks.
  const strongest=ps=>ps.reduce((best,p)=>!best || p.height>best.height?p:best,null);
  const cluster=model.map(p=>strongest(measured.filter(q=>Math.abs(q.mass-p.mass)<.3)));
  const low=strongest(measured.filter(p=>Math.round(p.mass)<M));
  if (cluster.some(p=>!p) || !low || !assignments[sample.id]) throw Error('Incomplete spectrum');
  const relative=cluster.map(p=>100*p.height/cluster[0].height);
  return {sample,key,M,model,measured,cluster,low,base:strongest(measured),fragment:assignments[sample.id],
    relative,practice:!examples.includes(sample.id)};
}

export function bounds(d,zoom) {
  if (zoom) return [d.M-1.6,d.model.at(-1).mass+1.65];
  const left=Math.min(d.measured[0].mass,d.M),right=Math.max(d.measured.at(-1).mass,d.model.at(-1).mass);
  return [Math.max(0,Math.floor(left/5)*5-2),Math.ceil(right/5)*5+2];
}

export const reasons={
  low:[
    ['ion','Electron ionization can break a molecular ion into smaller charged fragments.'],
    ['heavy','A heavier halogen isotope moves an intact ion to a lower m/z.'],
    ['percent','Scaling the tallest peak to 100% creates additional ions.']
  ],
  position:[
    ['height','The number of ions detected shifts the nominal mass to a decimal value.'],
    ['broken','A decimal m/z always identifies a broken bond.'],
    ['isotope','Nominal masses use whole numbers. Actual isotope masses need not be integers.']
  ]
};

export function targets(d) {
  return {low:mz(d.low.mass),lowWhy:'ion',position:mz(d.cluster[1].mass),positionWhy:'isotope'};
}

export function grade(d,answers) {
  const want=targets(d);
  if (Object.keys(want).some(key=>!answers?.[key])) return null;
  const marks=Object.fromEntries(Object.keys(want).map(k=>[k,answers[k]===want[k]]));
  const full=k=>marks[k] && marks[k+'Why'];
  return {marks,points:Number(full('low'))+Number(full('position'))};
}

// Four distinct traces are reserved for practice. Keep navigation stable when a saved sample is revisited.
export function nextCheck(data,progress={},current) {
  const pool=data.samples.filter(s=>!examples.includes(s.id));
  return pool.find(s=>!progress[s.id]?.first && s.id!==current)?.id || pool[(pool.findIndex(s=>s.id===current)+1)%pool.length].id;
}

export function feedback(d,k) {
  if(k==='low') {
    return `At m/z ${mz(d.low.mass)}, the strongest peak at a lower nominal mass has ${percent(d.low.height)} of the base peak’s intensity. Its mass is consistent with ${d.fragment}. The model shows only intact ions. A fragment assignment from mass alone is tentative.`;
  }
  const p=d.cluster[1],gap=p.mass-d.cluster[0].mass;
  return `The nominal M + 2 position is ${d.M+2}. The measured peak is at ${mz(p.mass)}, ${gap.toFixed(4)} m/z above the first member. Replacing ${d.key.startsWith('Cl')?'³⁵Cl with ³⁷Cl':'⁷⁹Br with ⁸¹Br'} adds close to two mass units. The model rounds to whole numbers. A measured value also has experimental uncertainty.`;
}
