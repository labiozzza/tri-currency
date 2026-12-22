import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
  '.png':'image/png','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const port=Number(process.env.PORT||42888);
http.createServer(async(req,res)=>{
  try{
    const url=new URL(req.url,'http://localhost'),prefix='/tri-currency/mahjong/';
    if(url.pathname==='/__qa/away'){res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'max-age=60'});res.end('<!doctype html><title>Away</title>');return;}
    if(!url.pathname.startsWith(prefix)){res.writeHead(404);res.end('Not found');return;}
    const rel=decodeURIComponent(url.pathname.slice(prefix.length))||'index.html',file=path.resolve(root,rel);
    if(!file.startsWith(root+path.sep)||!(await stat(file)).isFile())throw Error();
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});
    res.end(await readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/tri-currency/mahjong/'));
