// Build a single offline exercise file using only the site's checked-in data,
// renderer and grading rules. No study profile, analytics or remote assets.
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');

export async function arrowPracticeHTML(){
  const [shell,css,mechanisms,notes]=await Promise.all([
    read('tools/arrow-practice.html.in'),read('style.css'),read('data/mechanisms.json'),read('data/notes.json')
  ]);
  // Bundle the small ES module graph in dependency order. Reject new imports
  // until their source has explicitly been included in the standalone file.
  const code=[],names=new Set();
  for(const file of ['mech-view','arrow-input','mech','why','diagram-key']){
    const source=await read('js/'+file+'.js');
    const js=source.replace(/^import .* from '\.\/([^']+)\.js';$/gm,(_,name)=>{
      if(!names.has(name)) throw Error('Missing local dependency '+name);
      return '';
    }).replace(/^export (?=function |const )/gm,'');
    if(/^(?:export|import)\b/m.test(js)) throw Error('Unexpected module dependency in '+file);
    code.push(js);names.add(file);
  }
  const data=JSON.stringify({all:JSON.parse(mechanisms),notes:JSON.parse(notes).mech}).replaceAll('<','\\u003c');
  const script=code.join('\n')+'\nconst deck='+data+';';
  if(/<\/script/i.test(script)||/<\/style/i.test(css))throw Error('Unexpected HTML delimiter in source');
  return shell.replace('/* SITE_CSS */',()=>css).replace('/* DIAGRAM_CODE */',()=>script);
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  if(!process.argv[2])throw Error('Supply a new .html destination outside the site.');
  await writeFile(process.argv[2],await arrowPracticeHTML(),{flag:'wx'});
}
