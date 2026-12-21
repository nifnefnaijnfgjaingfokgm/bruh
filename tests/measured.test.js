import {test,eq,ok,load} from './t.js';
import {describe,examples,targets,nextCheck,bounds,grade,mz,percent} from '../js/measured.js';
import {parseBackup} from '../js/backup.js';
import {reconcile} from '../js/reconcile.js';

const data=await load('../data/measured.json');
const cases=data.samples.map(describe);
const rejects=fn=>{try {fn();} catch {return true;}return false;};

test('Empa data retains all 191 peaks, eight sample identities and acquisition details',()=>{
  eq([data.release,data.license,data.energy,data.method],['2026.11','CC BY','70 eV','GC-EI-TOF']);
  eq(new Set(cases.map(d=>d.sample.splash)).size,8);
  eq(cases.map(d=>d.measured.length),[12,10,23,8,28,31,43,36]);
  eq(cases.flatMap(d=>d.measured).length,191);
  for(const d of cases) {
    ok(d.sample.cas && d.sample.code.startsWith('MSBNK-Empa_Air_Pollution-EAP__'));
    const [left,right]=bounds(d,false), [start,end]=bounds(d,true);
    eq(d.measured.map(p=>[p.mass,p.intensity]),d.sample.peaks);
    eq(d.base.height,100);
    ok(d.measured.every(p=>p.height>0 && p.height<=100 && p.mass>=left && p.mass<=right));
    ok(d.cluster.every((p,i)=>p.mass>start && p.mass<end && Math.round(p.mass)===d.M+2*i));
    eq(d.cluster.map(p=>Math.round(p.mass)),d.model.map(p=>p.mass));
    ok(d.low.mass<d.M-.5);
    ok(rejects(()=>describe({...d.sample,peaks:d.sample.peaks.filter(([x])=>Math.round(x)!==d.M)})));
  }
});

test('molecular ion position and ratio are independent of the base peak',()=>{
  eq(cases.map(x=>x.M),[50,94,84,172,64,108,112,96]);
  eq(cases.slice(0,4).map(d=>d.model.map(p=>p.height)),[[100,32],[100,97],[100,64,10],[51,100,49]]);
  eq(cases.map(d=>d.relative[1].toFixed(1)),['33.1','96.9','63.7','193.0','31.8','98.3','31.1','63.8']);
  const d=cases[7];
  eq(mz(d.base.mass),'60.98408');
  eq(d.cluster.map(p=>percent(p.height)),['59.8%','38.2%','6.0%']);
  eq(cases[3].base,cases[3].cluster[1]);
  eq(percent(.004),'<0.1%');
});

test('each point requires the right peak and its explanation on a separate practice sample',()=>{
  eq(cases.filter(d=>!d.practice).map(d=>d.sample.id),examples);
  const done={};
  for (const d of cases.filter(d=>d.practice)) {
    const first=targets(d);
    eq(nextCheck(data,done),d.sample.id);
    eq(grade(d,{}),null);
    for (const k of Object.keys(first)) eq(grade(d,{...first,[k]:''}),null);
    for (let mask=0;mask<16;mask++) {
      const answers=Object.fromEntries(Object.entries(first).map(([k,v],i)=>[k,mask&(1<<i)?v:'incorrect']));
      eq(grade(d,answers).points,Number((mask&3)===3)+Number((mask&12)===12));
    }
    done[d.sample.id]={first};
  }
  eq(Object.keys(done).length,4);
  eq(nextCheck(data,done,'1-1-dichloroethene'),'chloroethane');
});

test('measured spectra backups preserve valid drafts and reject incomplete or malformed results',()=>{
  const parse=measured=>parseBackup(JSON.stringify({cards:{},flags:[],read:{},measured})).measured;
  const first=targets(cases[4]),draft={low:first.low,position:''};
  const saved={chloroethane:{first},bromoethane:{draft}};
  eq(parse(saved),saved);
  for(const row of [{first:draft},{first,draft},{first:{...first,lowWhy:'unknown'}},{draft:{peak:'0'}},{draft:{position:'<i>'}}])
    ok(rejects(()=>parse({chloroethane:row})));
});

test('a draft in a stale tab cannot replace a first submission or discard work on another sample',()=>{
  const first=targets(cases[4]);
  const a={measured:{chloroethane:{first}}};
  const b={measured:{chloroethane:{draft:{position:first.position}},bromoethane:{draft:{low:'29.03896'}}}};
  const expected={measured:{...b.measured,...a.measured}};
  for (const [x,y] of [[a,b],[b,a]]) eq(reconcile({},x,y,()=>{throw Error('Unrelated draft conflict');}),expected);
});
