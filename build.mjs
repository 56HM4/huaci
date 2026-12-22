import {createRequire} from 'node:module';
const {build}=createRequire(import.meta.url)('esbuild');
import {readFile, writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=fileURLToPath(new URL('./public/',import.meta.url));
const read=name=>readFile(path.join(here,name),'utf8');
const html=await read('index.html');
const lazy=['art-prompts','prompt-passages','prompt-reading','art-prompt-records'];
const bundle=await build({
 absWorkingDir:here, entryPoints:['app.js'],write:false,bundle:true,format:'iife',
 target:'es2022',charset:'utf8',minify:true,legalComments:'inline',
 plugins:[{name:'local-reading',setup(b){
  b.onLoad({filter:/reading-loader\.js$/},async()=>{
   const source=await read('reading-loader.js');
   const marker='export function mountPromptReading';
   if(!source.includes(marker))throw Error('阅读入口已改，请检查离线构建。');
   const imports=lazy.map(name=>"case './"+name+".js': return import('./"+name+".js');").join('\n');
   return {contents:"function load(file){switch(file){"+imports+"default:throw Error(file)}}\n"+source.slice(source.indexOf(marker))};
  });
 }}]
});
const styles=[...html.matchAll(/<link rel="stylesheet"[^>]*?href="([\w.-]+\.css)">/g)];
if(!styles.length||!html.includes('<script type="module" src="app.js"></script>'))throw Error('入口不匹配');
const css=(await Promise.all(styles.map(m=>read(m[1])))).join('\n');
let local=html;
for(const m of styles)local=local.replace(m[0],'');
local=local.replace('</head>',()=>'<style id="pose-styles">\n'+css+'\n</style></head>')
 .replace('<script type="module" src="app.js"></script>','<script src="offline.js"></script>')
 .replace('词库未能载入，请检查网络后重试。','请先完整解压。若改过个人词条或配图，请检查 my-words.js 和 my-pictures.js。')
 .replace("const res=await fetch(location.href,{cache:'no-store'});if(!res.ok)throw Error();","");
await writeFile(path.join(here,'offline.js'),bundle.outputFiles[0].contents);
await writeFile(path.join(here,'offline.html'),local);
