import fs from 'node:fs';
import assert from 'node:assert/strict';
import {routes,meta,origin,esc} from './site-utils.mjs';
const expectedRevision='62cce05be742b050b9a608be9da26749d227511b';
const output='handoff-report/checks/release-seo-20261127-http.json';
const results=[];
async function get(path){const response=await fetch(origin+path,{headers:{'User-Agent':'SEOReleaseVerification/1.0'},signal:AbortSignal.timeout(30000)});const body=await response.text();assert.equal(response.status,200,path+' HTTP '+response.status);return body;}
try{
 const release=JSON.parse(await get('/release.json'));assert.equal(release.revision,expectedRevision,'Old release');
 const robots=await get('/robots.txt');assert(robots.includes('Sitemap: '+origin+'/sitemap.xml'));assert(!/Disallow:\s*\/(?:\s|$)/.test(robots));
 const index=await get('/sitemap.xml');const maps=[...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);assert.equal(maps.length,11);
 for(const map of maps){assert(map.startsWith(origin+'/sitemap-'));const path=new URL(map).pathname;assert.equal(await get(path),fs.readFileSync('dist'+path,'utf8'),path+' differs from deployment');}
 let cursor=0;
 await Promise.all(Array.from({length:5},async()=>{while(cursor<routes.newPages.length){const path=routes.newPages[cursor++];await new Promise(r=>setTimeout(r,1000));const html=await get(path),row=meta.get(path);assert(html.includes(`rel="canonical" href="${origin+path}"`),path+' canonical');assert(html.includes(`name="description" content="${esc(row.description)}"`),path+' description');
  if(row.page==='play'){const cfg=JSON.parse(html.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);assert(html.includes('<p>'+esc(cfg.copy.dataIntro)+'</p>'),path+' odds');const local=fs.readFileSync('dist'+path+'index.html','utf8');assert(local.includes(cfg.assets.game),path+' stale game asset');}
  results.push({path,status:200,metadataMatches:true,canonicalMatches:true});
 }}));
 const play=await get('/play/');const cfg=JSON.parse(play.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);assert.equal(await get(cfg.assets.game),fs.readFileSync('dist'+cfg.assets.game,'utf8'),'Game asset differs');
 fs.writeFileSync(output,JSON.stringify({checkedAt:new Date().toISOString(),revision:release.revision,sitemaps:11,pages:results.length,gameAsset:cfg.assets.game,results},null,2));
 console.log('Production verified: expected revision, all 85 page metadata/canonicals, 11 sitemaps, odds explanations and exact game asset.');
}catch(error){fs.writeFileSync(output,JSON.stringify({checkedAt:new Date().toISOString(),error:String(error),completed:results},null,2));throw error;}
