// Index and drawings load only when requested. Cache successful requests in
// this tab. A missing chunk can be retried after the connection returns.
const requests=new Map();
function read(name) {
  if (!requests.has(name)) requests.set(name,fetch(new URL('../data/structures/'+name+'.json',import.meta.url))
    .then(r=>{if (!r.ok) throw Error('Missing '+name);return r.json();})
    .catch(e=>{requests.delete(name);throw e;}));
  return requests.get(name);
}
export const collection=()=>read('index');
const chunk=async(kind,i)=>(await read(kind+'-'+Math.floor(i/16)))[i%16];
export const nameKey=s=>s.trim().toLowerCase().replace(/[‐‑−–]/g,'-').replace(/\s+/g,' ').replace(/\s*([,-])\s*/g,'$1');
export function recordIndex(index,input) {
  // SMILES is case-sensitive, including aromatic atom symbols.
  if (input.startsWith('smiles:')) return index.models.findIndex(x=>x.smiles===input.slice(7));
  const name=nameKey(input);
  return Object.hasOwn(index.names,name)?index.names[name]:-1;
}
export async function localName(input) {
  const index=await collection();
  return index.models[recordIndex(index,input)];
}
export async function drawing(smiles) {
  const {figures}=await collection();
  if (!Object.hasOwn(figures,smiles)) return null;
  return chunk('figure',figures[smiles]);
}
export const svgURL=svg=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
export async function localModel(input) {
  const index=await collection(),i=recordIndex(index,input);
  if (i<0) return null;
  const info=index.models[i];
  const [model,picture]=await Promise.all([chunk('model',i),drawing(info.smiles)]);
  return {...info,...model,picture,title:info.name,dim:'3d',local:true,
    how:'Course collection · RDKit '+index.source+' · ETKDGv3 and MMFF94'};
}

// The result is an answer key, null for an unparseable name, or undefined
// when a check is unavailable. A service failure never consumes a try.
export async function checkName(value,field,feedback,lookup,accept) {
  const current=()=>field.isConnected && field.value.trim()===value;
  const run=async fn=>{
    if (!current()) return;
    field.readOnly=true;
    const form=field.form;
    const buttons=[...form.querySelectorAll('button')];
    buttons.forEach(b=>b.disabled=true);
    feedback.textContent='Checking…';
    try {
      const result=await fn();
      return result;
    } finally {
      field.readOnly=false;
      buttons.forEach(b=>b.disabled=false);
    }
  };
  const match=await run(()=>value.startsWith('smiles:')?null:localName(value).catch(()=>null));
  if (!current()) return;
  if (match) return accept(match.key);
  feedback.innerHTML='<p>This name is outside the local list or the list is unavailable. No attempt counted. Edit the name or ask OPSIN to check it online.</p><button type="button">Send this name to OPSIN</button>';
  const send=feedback.querySelector('button');
  field.addEventListener('input',()=>{if (send.isConnected) feedback.replaceChildren();},{once:true});
  send.onclick=async()=>{
    const result=await run(()=>lookup(value).catch(()=>undefined));
    if (!current()) return;
    if (result===undefined) feedback.textContent='Could not reach OPSIN. Your answer is still here and no attempt was counted.';
    else accept(result);
  };
}
