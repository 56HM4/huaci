// Read-only local preview of the maintained public edition. Local development only.
import http from 'node:http';
import {createReadStream} from 'node:fs';
import {realpath,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.txt':'text/plain; charset=utf-8'};
export async function publicServer(directory=fileURLToPath(new URL('./public/',import.meta.url))){
 const root=await realpath(directory);
 return http.createServer(async(req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405,{Allow:'GET, HEAD'}).end();return}
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=await realpath(path.join(root,name==='/'?'index.html':name));
  const rel=path.relative(root,file),type=types[path.extname(file)];
  if(rel.startsWith('..')||path.isAbsolute(rel)||!type)throw Error();
  const st=await stat(file);if(!st.isFile())throw Error();
  res.writeHead(200,{'Content-Type':type,'Content-Length':st.size,'Cache-Control':'no-cache','X-Huaci-Preview':'public-worktree'});
  if(req.method==='HEAD')res.end();else createReadStream(file).on('error',()=>res.destroy()).pipe(res);
 }catch{res.writeHead(404).end()}
});
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)(await publicServer()).listen(4418,'127.0.0.1',()=>console.log('画词本机开发版：http://127.0.0.1:4418/'));
