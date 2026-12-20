// Compare one or more local site directories, alternating order across five trials.
// Example: node tools/measure_today.mjs ../previous .
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,resolve,sep} from 'node:path';

const roots=process.argv.slice(2);
if (!roots.length) roots.push('.');
const mime={'.js':'text/javascript','.json':'application/json','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
  try {
    const [,id,...rest]=new URL(req.url,'http://localhost').pathname.split('/');
    if (!Object.hasOwn(roots,id) || !/^\d+$/.test(id)) throw Error('Unknown directory');
    const root=resolve(roots[id]);
    const path=resolve(root,rest.join('/')||'index.html');
    if (!path.startsWith(root+sep)) throw Error('Invalid path');
    const body=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)]||'application/octet-stream','Cache-Control':'max-age=3600','Content-Length':body.length});
    res.end(body);
  } catch { res.writeHead(404);res.end(); }
});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const results=roots.map(()=>[]);
try {
  for (let run=0;run<5;run++) for (let i=0;i<roots.length;i++) {
    const j=run%2?roots.length-1-i:i;
    const ctx=await browser.newContext({viewport:{width:375,height:812},serviceWorkers:'block'});
    try {
      const p=await ctx.newPage(), session=await ctx.newCDPSession(p);
      await session.send('Network.enable');
      await session.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:750000,uploadThroughput:250000});
      await session.send('Emulation.setCPUThrottlingRate',{rate:4});
      await p.addInitScript(()=>{
        const observer=new MutationObserver(()=>{
          if(document.querySelector('#app .today')) {
            window.readyAt=performance.now();
            observer.disconnect();
          }
        });
        observer.observe(document,{childList:true,subtree:true});
      });
      const home=async()=>{
        await p.waitForFunction(()=>window.readyAt>0);
        await p.waitForSelector('.motd img');
        return p.evaluate(()=>({
          ms:Math.round(window.readyAt),
          bytes:performance.getEntriesByType('resource').filter(e=>e.name.startsWith(location.origin))
            .reduce((sum,r)=>sum+r.encodedBodySize,0)
        }));
      };
      await p.goto('http://127.0.0.1:'+server.address().port+'/'+j+'/#/');
      const cold=await home();
      await p.reload();
      const warm=await home();
      const firstDrill=await p.evaluate(()=>new Promise(resolve=>{
        const start=performance.now();
        const observer=new MutationObserver(()=>{
          if(document.querySelector('#mech svg')) {
            observer.disconnect();
            resolve(Math.round(performance.now()-start));
          }
        });
        observer.observe(document,{childList:true,subtree:true});
        location.hash='#/mech/sn2';
      }));
      const sample={cold:cold.ms,warm:warm.ms,firstDrill,bytes:cold.bytes};
      results[j].push(sample);
      console.log(roots[j],run+1,sample);
    } finally {await ctx.close();}
  }
  for (const [i,rows] of results.entries()) {
    const median=key=>rows.map(r=>r[key]).sort((a,b)=>a-b)[2];
    console.log(roots[i],'median',Object.fromEntries(Object.keys(rows[0]).map(key=>[key,median(key)])));
  }
} finally {await browser.close();server.close();}
