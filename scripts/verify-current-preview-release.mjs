import fs from 'node:fs';
import assert from 'node:assert/strict';
import {routes,meta,origin,esc} from './site-utils.mjs';
const base='handoff-report/checks/release-current-preview-20261206';
const expected=JSON.parse(fs.readFileSync(base+'-before.json')).revision;
const pages=[],assets=new Set();
const config=html=>JSON.parse(html.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);
async function get(path,status=200){const r=await fetch(origin+path,{signal:AbortSignal.timeout(30000)});assert.equal(r.status,status,path);return r.text();}
try{
 const release=JSON.parse(await get('/release.json'));assert.equal(release.revision,expected);
 const index=await get('/sitemap.xml');assert.equal(index,fs.readFileSync('dist/sitemap.xml','utf8'));
 const maps=[...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>new URL(m[1]).pathname);assert.equal(maps.length,11);
 for(const path of maps)assert.equal(await get(path),fs.readFileSync('dist'+path,'utf8'),path);
 assert((await get('/robots.txt')).includes('Sitemap: '+origin+'/sitemap.xml'));
 let cursor=0;
 await Promise.all(Array.from({length:4},async()=>{while(cursor<routes.newPages.length){const path=routes.newPages[cursor++];const html=await get(path);if(path.endsWith('/play/')){assert(html.includes('id="game"'),path+' game entry');assert(!html.includes('class="feature-grid"'),path+' lower explanation still exists');}const local=fs.readFileSync('dist'+path+'index.html','utf8'),row=meta.get(path);assert(html.includes(`rel="canonical" href="${origin+path}"`),path+' canonical');assert(html.includes(`name="description" content="${esc(row.description)}"`),path+' description');assert.deepEqual(config(html),config(local),path+' config');for(const a of Object.values(config(local).assets))if(typeof a==='string'&&a.startsWith('/assets/'))assets.add(a);pages.push(path);await new Promise(r=>setTimeout(r,250));}}));
 // Follow every hashed JS import; verify new simulator and data bytes, not only entry points.
 for(const path of assets){const data=fs.readFileSync('dist'+path,'utf8');assert.equal(await get(path),data,path+' byte mismatch');if(path.endsWith('.js'))for(const m of data.matchAll(/["'](\/assets\/[^"']+\.js)["']/g))assets.add(m[1]);}
 assert.equal(JSON.parse(fs.readFileSync('dist'+config(fs.readFileSync('dist/index.html','utf8')).assets.countries,'utf8')).countries.length,172);
 await get('/nonexistent-release-check-20261206/',404);
 fs.writeFileSync(base+'-http.json',JSON.stringify({checkedAt:new Date().toISOString(),revision:expected,pages:pages.length,sitemaps:maps.length,assets:[...assets],notFound:404,results:pages},null,2));
 console.log(JSON.stringify({revision:expected,pages:pages.length,sitemaps:maps.length,assets:assets.size,notFound:404}));
}catch(e){fs.writeFileSync(base+'-http.json',JSON.stringify({error:String(e),pages},null,2));throw e;}
