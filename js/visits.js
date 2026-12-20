// This preference belongs to the browser, never the portable study profile.
// Accept a fixed navigation category. No hash, query, lesson, answer or title.
const key='isomentor-section-counts-v1';
const paths=new Map([['#/','/today'],['#/learn','/learn'],['#/practice','/practice'],
  ['#/exams','/exams'],['#/stats','/progress']]);
export const visitPath=section=>paths.get(section);
const blocked=()=>navigator.globalPrivacyControl===true || navigator.doNotTrack==='1';
function consent() {
  try {return !blocked() && localStorage.getItem(key)==='yes';}
  catch {return false;}
}
let last;
export function countVisit(section) {
  const path=visitPath(section);
  if (!path || !consent() || path===last || /^(localhost$|127\.|\[::1\]$)/.test(location.hostname)) return;
  last=path;
  if (window.goatcounter) {
    window.goatcounter.count?.({path,title:'Isomentor',referrer:''});
    return;
  }
  window.goatcounter={path:()=>last,title:'Isomentor',referrer:()=>''};
  const tag=document.createElement('script');
  tag.async=true;
  tag.referrerPolicy='no-referrer';
  tag.dataset.goatcounter='https://mendbej.goatcounter.com/count';
  tag.src='https://gc.zgo.at/count.js';
  document.head.appendChild(tag);
}
export function consentPanel() {
  return `<h3>Optional visit counts</h3>
    <p>Your learning summaries stay on this device. If enabled, the site loads a script from <a href="https://www.goatcounter.com/" target="_blank" rel="noopener noreferrer">GoatCounter</a> to count visits to five sections. The count uses the section name and leaves out your answers, drawings and search terms. A connection to this service shares network information such as your IP address.</p>
    <label><input type="checkbox" id="share-sections" ${consent()?'checked':''} ${blocked()?'disabled':''}> Allow section visit counts on this browser</label>
    <p class="note" id="visit-status" role="status">${blocked()?'Your browser privacy signal keeps counts off.':'Off by default. Changing this setting reloads this page.'}</p>`;
}
export function bindConsent(root) {
  const el=root.querySelector('#share-sections');
  el.onchange=()=>{
    try {
      if (el.checked) localStorage.setItem(key,'yes'); else localStorage.removeItem(key);
      location.reload();
    } catch {
      el.checked=consent();
      root.querySelector('#visit-status').textContent='The browser could not save this preference.';
    }
  };
}
