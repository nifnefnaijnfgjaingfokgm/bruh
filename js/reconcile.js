// Reconcile changes made since this tab last saved. A card's scheduling
// fields form one unit. Never splice the interval from one grade into another.
export const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);
export const chooseLocal = name => globalThis.confirm?.(
  `Another tab changed ${name}. OK keeps this tab’s version. Cancel keeps the version already saved in the other tab.`
) === true;
const maps=new Set(['cards','read','workshop','measured','studio','mech','names','draws','path','rank','rxn','display']);
const object=x=>x && typeof x==='object' && !Array.isArray(x);
const keys=(...objects)=>[...new Set(objects.flatMap(o=>Object.keys(o||{})))];
function mergeMap(base,local,remote,pick) {
  const own=(object,key)=>object && Object.hasOwn(object,key)?object[key]:undefined;
  return Object.fromEntries(keys(base,local,remote).map(k=>[k,pick(k,own(base,k),own(local,k),own(remote,k))]).filter(([,v])=>v!==undefined));
}
export function mergeList(base,local,remote,key,pick) {
  const index=rows=>Object.fromEntries((rows || []).map(x=>[key(x),x]));
  return Object.values(mergeMap(index(base),index(local),index(remote),pick));
}
export function resolve(base,local,remote,name,choose=chooseLocal) {
  if (same(local,base)) return remote;
  if (same(remote,base) || same(local,remote)) return local;
  return choose(name) ? local : remote;
}
// Apply the local delta to the stored rows. Count identical tuples separately.
// This also preserves another tab's answers when undoing a local grade.
function history(base,local,remote) {
  const delta=new Map();
  const count=(rows,n)=>{for (const row of rows) {
    const k=JSON.stringify(row);
    delta.set(k,(delta.get(k)||0)+n);
  }};
  count(base,-1);count(local,1);
  const kept=remote.filter(row=>{
    const k=JSON.stringify(row),n=delta.get(k)||0;
    if(n>=0) return true;
    delta.set(k,n+1);return false;
  });
  for(const [key,n] of delta) for(let i=0;i<n;i++) kept.push(JSON.parse(key));
  return kept.sort((a,b)=>a[0]-b[0]).slice(-20000);
}
export function reconcile(base,local,remote,choose=chooseLocal,day) {
  let duplicate=0;
  const merged=mergeMap(base,local,remote,(k,b,l,r)=>{
    if (k==='hist' && [b,l,r].every(Array.isArray)) return history(b,l,r);
    if (k==='lastVisit') return (l?.at||0)>(r?.at||0) ? l : r;
    if (k==='newLog') return mergeMap(b,l,r,(_,v,x,y)=>Math.max(0,(x||0)+(y||0)-(v||0)));
    if (same(b,l)) return r;
    if (same(b,r)) return l;
    if (maps.has(k) && object(l) && object(r)) {
      return mergeMap(b,l,r,(id,v,x,y)=>{
        // A stale draft must never replace an already graded spectrum.
        if (k==='measured' && y?.first && !v?.first) return y;
        if (k==='measured' && x?.first && y?.draft) return x;
        if (k==='cards' && !v?.reps && x?.reps && y?.reps) duplicate++;
        return resolve(v,x,y,k==='cards' ? 'the review schedule for card '+id : k+' · '+id,choose);
      });
    }
    if (['own','flags'].includes(k) && Array.isArray(l) && Array.isArray(r)) {
      return mergeList(b,l,r,x=>k==='own'?x.front:x.where,(id,v,x,y)=>resolve(v,x,y,k+' · '+id,choose));
    }
    return resolve(b,l,r,'your '+k,choose);
  });
  if (duplicate && merged.newLog?.[day]) merged.newLog[day]=Math.max(0,merged.newLog[day]-duplicate);
  return merged;
}

// A browser may deliver storage events after both tabs have read the same
// predecessor. If our write lost that race, replay only our own delta once.
export function observeRace(key,replay) {
  let write;
  if (typeof addEventListener==='function') addEventListener('storage',event=>{
    if (event.key!==key || !write || event.oldValue!==write.before || !event.newValue ||
        event.newValue===write.after || localStorage.getItem(key)!==event.newValue) return;
    write=null;
    replay(event.oldValue,event.newValue);
  });
  return (before,after)=>{write=before===after?null:{before,after};};
}
