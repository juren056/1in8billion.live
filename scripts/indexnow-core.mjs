import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const origin='https://1in8billion.live';
export const fingerprint=text=>crypto.createHash('sha256').update(text.replaceAll('\r\n','\n')).digest('hex');
export function changes(before,after){return [...new Set([...Object.keys(before),...Object.keys(after)])].filter(u=>before[u]!==after[u]).sort();}
const get=async url=>{const r=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(30000)});assert.equal(r.status,200,url);return r.text();};
async function live(){
 const revision=JSON.parse(await get(origin+'/release.json')).revision;
 const routes=JSON.parse(await get(origin+'/routes.json'));assert(Array.isArray(routes)&&routes.length);
 const pages={};let i=0;
 await Promise.all(Array.from({length:4},async()=>{while(i<routes.length){const p=routes[i++];assert(p.startsWith('/')&&!p.includes('?')&&new URL(p,origin).origin===origin);const u=origin+p;pages[u]=fingerprint(await get(u));}}));
 assert.equal(JSON.parse(await get(origin+'/release.json')).revision,revision,'Release changed during snapshot');
 return {revision,pages};
}
export function stateFile(){const common=execFileSync('git',['rev-parse','--git-common-dir'],{cwd:root,encoding:'utf8'}).trim();return path.resolve(fileURLToPath(root),common,'indexnow/production.json');}
export async function locked(file,fn){
 fs.mkdirSync(path.dirname(file),{recursive:true});const fd=fs.openSync(file+'.lock','wx');
 try{return await fn();}finally{fs.closeSync(fd);fs.unlinkSync(file+'.lock');}
}
function save(file,data){fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2));fs.renameSync(file+'.tmp',file);}
export async function ensureIndexNowBaseline(){const file=stateFile();return locked(file,async()=>{
 if(fs.existsSync(file))return;
 const snapshot=await live();save(file,{schema:1,...snapshot,note:'Existing production baseline; no backfill notification',accepted:{...snapshot.pages}});
 console.log('IndexNow baseline initialized without a full submission:',Object.keys(snapshot.pages).length);
});}
export async function deliver(state,snapshot,send){
 const urls=changes(state.accepted,snapshot.pages);if(!urls.length)return {state,receipt:{submitted:0,urls:[],reason:'No changed URLs'}};
 const response=await send(urls);assert([200,202].includes(response.status),'IndexNow rejected: '+response.status);
 // 202 is received but key validation pending; deduplicate receipt, not an indexing claim.
 return {state:{...state,...snapshot,accepted:{...snapshot.pages}},receipt:{submitted:urls.length,urls,status:response.status,body:response.body,meaning:response.status===202?'Received; key validation pending':'Received; indexing not guaranteed'}};
}
export async function submitIndexNowChanges(expectedRevision){const file=stateFile();return locked(file,async()=>{
 assert(fs.existsSync(file),'Missing baseline. Capture it before deployment; refusing full submission.');
 const state=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(state.schema,1);assert(state.accepted);
 const build=JSON.parse(fs.readFileSync(new URL('dist/release.json',root),'utf8'));
 // Wait for the public release marker before reading pages; no POST during propagation.
 const deadline=Date.now()+60000;
 while(JSON.parse(await get(origin+'/release.json')).revision!==(expectedRevision||build.revision)){
  assert(Date.now()<deadline,'Production release propagation timed out; retry npm run indexnow');
  await new Promise(resolve=>setTimeout(resolve,5000));
 }
 const snapshot=await live();
 assert.equal(snapshot.revision,expectedRevision||build.revision,'Production revision does not match requested release');
 const routes=JSON.parse(fs.readFileSync(new URL('content/redirects.json',root),'utf8')).newPages;
 const local=Object.fromEntries(routes.map(p=>[origin+p,fingerprint(fs.readFileSync(new URL('dist'+p+'index.html',root),'utf8'))]));
 assert.deepEqual(snapshot.pages,local,'Production HTML differs from local build; retry after propagation');
 const key=fs.readFileSync(new URL('content/data/indexnow-key.txt',root),'utf8').trim();assert.match(key,/^[a-f0-9]{32}$/);
 const keyLocation=origin+'/'+key+'.txt';assert.equal((await get(keyLocation)).trim(),key);
 for(const u of changes(state.accepted,snapshot.pages).filter(u=>!(u in snapshot.pages))){const r=await fetch(u,{redirect:'manual',signal:AbortSignal.timeout(30000)});assert([301,302,307,308,404,410].includes(r.status),'Removed URL is still live: '+u);}
 const result=await deliver(state,snapshot,async urls=>{
  assert(urls.length<=10000);const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json; charset=utf-8'},body:JSON.stringify({host:new URL(origin).host,key,keyLocation,urlList:urls}),signal:AbortSignal.timeout(30000)});return {status:r.status,body:(await r.text()).slice(0,2000)};
 });
 save(file,result.state);const receipt={checkedAt:new Date().toISOString(),revision:snapshot.revision,...result.receipt};
 fs.mkdirSync(new URL('handoff-report/checks/',root),{recursive:true});fs.writeFileSync(new URL('handoff-report/checks/indexnow-incremental-latest.json',root),JSON.stringify(receipt,null,2));console.log(JSON.stringify(receipt));return receipt;
});}
