// A release is published by replacing one Cache API entry after every asset
// has passed its size and SHA-256 checks. Never write to a live pack.
const scope = new URL('../',import.meta.url).href;
const prefix = 'isomentor-study:' + scope;
const metaName = prefix + ':metadata';
const pointer = new URL('.study-release',scope).href;
const size = bytes => (bytes/1000000).toFixed(1) + ' MB';
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
const local = path => new URL(path,scope);
async function manifest(signal) {
  const response = await fetch(local('offline-v2.json'), {cache:'no-store',signal});
  if (!response.ok) throw Error('Cannot read the file list.');
  const {format,version,assets} = await response.json();
  if (format!==2 || !Array.isArray(assets) || !assets.every(a=>typeof a.path==='string' &&
      local(a.path).href.startsWith(scope) && !/[?#]/.test(a.path) && Number.isSafeInteger(a.bytes) && a.bytes>=0 &&
      /^[0-9a-f]{64}$/.test(a.sha256)) || new Set(assets.map(a=>local(a.path).href)).size!==assets.length ||
      !['./','index.html','js/app.js','style.css'].every(p=>assets.some(a=>a.path===p)) ||
      await digest(new TextEncoder().encode(JSON.stringify(assets)))!==version) throw Error('The file list is invalid.');
  return {version,assets,bytes:assets.reduce((n,a)=>n+a.bytes,0)};
}
async function readActive() {
  const saved = await caches.match(pointer,{cacheName:metaName});
  return saved ? saved.json() : null;
}
function cleanup() {
  const worker = navigator.serviceWorker.controller;
  if (!worker) return;
  return new Promise(resolve=>{
    const channel = new MessageChannel();
    const done = () => { channel.port1.close(); clearTimeout(timer); resolve(); };
    const timer = setTimeout(done,3000);
    channel.port1.onmessage = done;
    worker.postMessage({type:'study-cleanup'},[channel.port2]);
  });
}
async function install(controller,progress) {
  const {signal} = controller;
  if (!navigator.serviceWorker.controller) {
    await navigator.serviceWorker.register(local('sw.js'));
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) throw Error('Reload once to enable offline study.');
  }
  const {version,assets,bytes} = await manifest(signal);
  const name = prefix + ':pack:' + crypto.randomUUID();
  const stage = await caches.open(name);
  let cursor = 0, count = 0, loaded = 0, error;
  const worker = async () => {
    try {
      while (cursor < assets.length) {
        signal.throwIfAborted();
        const asset = assets[cursor++], url = local(asset.path);
        const fresh = new URL(url);
        fresh.searchParams.set('study-download',version.slice(0,12));
        const response = await fetch(fresh,{cache:'no-store', signal});
        if (!response.ok) throw Error('Could not download ' + asset.path + '.');
        const data = await response.clone().arrayBuffer();
        if (data.byteLength !== asset.bytes || await digest(data)!==asset.sha256)
          throw Error('A file changed during download (' + asset.path + ').');
        signal.throwIfAborted();
        await stage.put(url,response);
        loaded += data.byteLength;
        progress(++count,assets.length,loaded,bytes);
      }
    } catch (err) {
      error ||= err;
      controller.abort();
    }
  };
  try {
    await Promise.all(Array.from({length:4},worker));
    if (error) throw error;
    if ((await stage.keys()).length!==assets.length) throw Error('The download is incomplete.');
    const release = {cache:name,version,bytes,paths:assets.map(a=>local(a.path).pathname)};
    const meta = await caches.open(metaName);
    signal.throwIfAborted();
    await meta.put(pointer,Response.json(release));
    await cleanup().catch(()=>{});
    return release;
  } catch (err) {
    await caches.delete(name);
    throw err;
  }
}

export const offlineControls = `<section class="card offline-study">
  <h2>Offline study</h2>
  <p id="offline-state">Checking saved files…</p><p class="note" id="offline-size"></p>
  <div class="row"><button id="offline">Save the site for offline use</button>
    <button id="cancel-offline" hidden>Cancel download</button>
    <button id="remove-offline" hidden>Remove download</button></div>
  <progress id="offline-progress" aria-label="Offline download" hidden></progress>
  <p id="offline-message" role="status"></p>
  <p class="note">Keep this tab open until saving finishes. Use Check for updates to refresh the saved copy. A new version opens after reload. Removing a download keeps your answers, notes and study plans.</p>
  </section>`;

export async function bindOffline(root) {
  const get = id => root.querySelector('#'+id);
  const button = get('offline'), cancel = get('cancel-offline'), remove = get('remove-offline');
  const state = get('offline-state'), estimate = get('offline-size'), bar = get('offline-progress');
  const report = get('offline-message'), legacy = get('datamsg');
  const notify = text => { report.textContent=text; legacy.textContent=text; };
  const locked = fn=>navigator.locks.request(prefix,{ifAvailable:true},lock=>{
    if (!lock) throw Error('Another tab is changing your download.');
    return fn();
  });
  let current, retry = false, busy = false;
  const paint = ()=>{
    state.textContent = current ? 'Saved version ' + current.version.slice(0,12) + ' · ' + current.paths.length +
      ' files · about ' + size(current.bytes) : 'No verified download saved.';
    button.textContent = retry ? 'Retry download' : current ? 'Check for updates' : 'Save the site for offline use';
    remove.hidden = !current; remove.disabled = button.disabled = busy;
  };
  button.disabled=true;
  try {
    if (!navigator.serviceWorker || !crypto.subtle || !navigator.locks) throw Error();
    current=await readActive();
  } catch {
    state.textContent='Offline downloads need a secure browser with service workers and storage enabled.';
    return;
  }
  paint();
  const describe = info => {
    estimate.textContent = `${info.assets.length} files · estimated ${size(info.bytes)} of lessons, practice data and molecular tools. ${current && current.version!==info.version ? 'An update is available.' : ''}`;
  };
  manifest().then(describe).catch(()=>{estimate.textContent='Connect to check the latest version and download size.';});
  button.onclick=async()=>{
    const controller = new AbortController();
    let cancelled = false;
    retry=false; busy=true; paint(); remove.dataset.confirm=''; remove.textContent='Remove download';
    cancel.hidden=false; bar.hidden=false; bar.removeAttribute('value');
    cancel.onclick=()=>{cancelled=true;controller.abort();};
    notify('Checking the download…');
    try {
      current=await locked(()=>install(controller,(n,total,loaded,bytes)=>{
        bar.max=total;bar.value=n;
        report.textContent=`Verified ${n} of ${total} files · ${size(loaded)} of about ${size(bytes)}`;
      }));
      estimate.textContent='Includes lessons, practice data and molecular tools.';
      notify(`Saved ${current.paths.length} files. Reload to study with this version.`);
    } catch(err) {
      retry=true;
      const detail = cancelled ? 'Download cancelled.' : 'Saving failed. ' + (err.name==='QuotaExceededError' ? 'Free some browser storage.' : err.message);
      notify(detail + (current ? ' Your previous download is still available.' : ' Retry when connected.'));
    } finally {
      busy=false;cancel.hidden=bar.hidden=true;paint();
    }
  };
  remove.onclick=async()=>{
    if (!remove.dataset.confirm) {
      remove.dataset.confirm='1';remove.textContent='Confirm removal';return;
    }
    busy=true;paint();
    try {
      await locked(async()=>{
        // The metadata and packs belong only to this site. Never clear a
        // different app's caches, the progress profile or the answer log.
        await caches.delete(metaName);
        for (const key of await caches.keys()) if (key.startsWith(prefix+':pack:')) await caches.delete(key);
        if (await caches.has('hydride-seek')) {
          const cache=await caches.open('hydride-seek');
          for (const req of await cache.keys()) if (req.url.startsWith(scope)) await cache.delete(req);
        }
      });
      retry=false;current=null;
      notify('Download removed. Your progress remains in this browser.');
    } catch(err) { notify('Removal failed. '+err.message); }
    finally { busy=false; remove.dataset.confirm='';remove.textContent='Remove download';paint(); }
  };
}
