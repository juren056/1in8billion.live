import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import{existsSync}from'node:fs';
const root=path.resolve('dist');
// Preview the exact one-hop rules emitted for Cloudflare, including answer anchors.
const redirects = new Map((await readFile(path.join(root, '_redirects'), 'utf8')).trim().split(/\r?\n/).map(line => {
  const [from, to] = line.split(/\s+/);
  return [from, to];
}));
createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');
if (redirects.has(u.pathname)) {
  const to = new URL(redirects.get(u.pathname), u);
  if (!to.search) to.search = u.search;
  res.writeHead(301, {Location: to.pathname + to.search + to.hash, 'Cache-Control': 'no-store'});
  res.end();
  return;
}
if(u.pathname==='/api/ads/config'){res.setHeader('Content-Type','application/json');res.end('{"enabled":false}');return;}let file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep)&&file!==root)throw Error();try{if((await stat(file)).isDirectory())file=path.join(file,'index.html');}catch{res.statusCode=404;file=path.join(root,'404.html');}let data=await readFile(file);if(path.extname(file)==='.html'){data=Buffer.from(data.toString('utf8').replace(/<script\b(?=[^>]*\bdata-site-clarity\b)[^>]*>[\s\S]*?<\/script>/g,'').replace(/window\.GA4_ID\s*=\s*[^;]*;/g,'window.GA4_ID=null;'));}if(path.basename(file)==='analytics.js')data=Buffer.from('window.siteEvent=function(){};');res.setHeader('Cache-Control','no-store');if(existsSync(path.join(root,'design-preview.json')))res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ttf':'font/ttf','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain'})[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.writeHead(404);res.end('Not found');}}).listen(4186,'127.0.0.1',()=>console.log('http://127.0.0.1:4186'));

