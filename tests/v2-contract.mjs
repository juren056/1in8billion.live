import {placementUnit} from '../scripts/placement-units.mjs';
import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';import {routes,meta,clusters,languages,origin,esc,brand} from '../scripts/site-utils.mjs';
export const html=p=>fs.readFileSync('dist'+p+'index.html','utf8');
export const checks={
 inventory(){assert.deepEqual(JSON.parse(fs.readFileSync('dist/routes.json')),routes.newPages);assert.equal(routes.newPages.length,85);for(const l of languages)for(const type of ['','play/','codex/','passport/','about/','privacy/','terms/'])assert(routes.newPages.includes((l.prefix?'/'+l.prefix:'')+'/'+type));assert(!fs.existsSync('dist/en'));},
 metadata(){
  for(const p of routes.newPages){
   const m=meta.get(p),h=html(p),lang=languages.find(l=>l.hreflang===m.lang);
   const copy=JSON.parse(fs.readFileSync('content/i18n/'+(lang.prefix||'en')+'.json'));
   assert(h.includes(`<title>${esc(m.title)}</title>`),p);
   assert(h.includes(`name="description" content="${esc(m.description)}"`),p);
   const headings=[...h.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)];
   assert.equal(headings.length,1,p);
   const expected=m.h1 || (m.page==='play' ? copy.nav.play+' · '+brand(lang) : copy.collectionTitles[m.page] || copy.nav[m.page]);
   assert(expected,p+' missing heading source');
   if(m.page==='home')assert.equal(m.h1,brand(lang),p+' home brand');
   assert.equal(headings[0][1].replace(/<[^>]+>/g,'').trim(),esc(expected),p+' visible H1');
  }
 },
 redirects(){
  const out=fs.readFileSync('dist/_redirects','utf8').trim().split(/\r?\n/);
  const handoff=fs.readFileSync('handoff/seo/_redirects.draft','utf8').trim().split(/\r?\n/).filter(line=>line&&!line.startsWith('#'));
  const sources=new Set(routes.redirects.map(r=>r.from));
  assert.equal(out.length,843);
  assert.equal(sources.size,843);
  assert.deepEqual(out,routes.redirects.map(r=>`${r.from} ${r.to} ${r.status}`));
  assert.deepEqual(handoff,out);
  const pages=new Map();
  for(const {from,to,status} of routes.redirects){
   assert.equal(status,301,from);
   const target=new URL(to,origin);
   assert.equal(target.origin,origin,from);
   assert(routes.newPages.includes(target.pathname)||to==='/public-assets/og.png',from);
   assert(!sources.has(target.pathname),from+' must not chain');
   if(target.hash){
    if(!pages.has(target.pathname))pages.set(target.pathname,html(target.pathname));
    assert(pages.get(target.pathname).includes(' id="'+target.hash.slice(1)+'"'),from+' missing target '+to);
   }
  }
  assert.equal(fs.readFileSync('content/redirects.json','utf8'),fs.readFileSync('handoff/seo/redirects.json','utf8'));
 },
 sources(){const data=JSON.parse(fs.readFileSync('content/data/world-countries.json')),pub=JSON.parse(fs.readFileSync('dist/data/countries.json'));assert.deepEqual(data,pub);assert.equal(data.countries.length,172);assert.equal(new Set(data.countries.map(c=>c.id)).size,172);for(const c of data.countries){assert(c.births>0&&c.pop>0&&c.le>30);}},
 privacy(){for(const p of routes.newPages){const h=html(p);assert.equal((h.match(/data-site-clarity/g)||[]).length,1,p);assert.equal((h.match(/src="\/analytics-config.js"/g)||[]).length,1,p);if(p.endsWith('/play/'))assert(h.includes('id="game" class="screen-shell" data-clarity-mask="true"'));if(p.endsWith('/passport/'))assert(h.includes('data-clarity-mask="true"'));if(p.endsWith('/privacy/')){assert(h.includes('Google Analytics'));assert(h.includes('Microsoft Clarity'));assert(h.includes('https://privacy.microsoft.com/privacystatement'));assert(!h.includes('src="/content-ads-bootstrap.js"'));}}},
 icons(){for(const p of routes.newPages){const h=html(p);assert(h.includes('href="/public-assets/icon-96.png"'));assert(h.includes('sizes="180x180"'));assert(h.includes('href="/manifest.json"'));assert(h.includes('href="#i-play"'));}for(const name of fs.readdirSync('handoff/design/icons/public-assets'))assert.deepEqual(fs.readFileSync('dist/public-assets/'+name),fs.readFileSync('handoff/design/icons/public-assets/'+name));assert.deepEqual(fs.readFileSync('dist/manifest.json'),fs.readFileSync('handoff/design/icons/manifest.json'));},
 home(){for(const l of languages){const p=(l.prefix?'/'+l.prefix:'')+'/',h=html(p);assert(h.includes('class="hero-split"'));assert(h.includes('data-opt-group="birthMode"'));assert(h.includes('data-be-born'));assert(h.includes('href="'+p+'play/'));assert(h.includes('data-classroom'));assert(!h.includes('12,408'));assert(!/<script[^>]*src="[^"]*app\.js/.test(h));}},
 crawlable(){for(const p of routes.newPages){const h=html(p);assert.equal((h.match(/<h1\b/g)||[]).length,1,p);assert.equal((h.match(/<main\b/g)||[]).length,1,p);if(p.endsWith('/play/')){assert(h.includes('id="game"'),p+' game entry');assert(!h.includes('class="feature-grid"'),p+' removed explanatory cards');}else assert(h.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1].replace(/<[^>]+>/g,'').length>=160,p);if(p.endsWith('/about/'))for(const k of ['?country=JPN','?country=IND','?country=USA','?country=CHN','?country=NGA'])assert(h.includes(k));}},
 breadcrumbs(){
  for(const p of routes.newPages){
   const nodes=[...html(p).matchAll(/type="application\/ld\+json">(.*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
   const m=meta.get(p),lang=languages.find(l=>l.hreflang===m.lang),name=brand(lang);
   if(m.page==='home'){
    const site=nodes.find(n=>n['@type']==='WebSite');
    assert.equal(site.name,name,p);
    assert.equal(site.alternateName,'1in8billion.live',p);
    assert.equal(site.url,origin+'/',p);
    assert(nodes.some(n=>n['@type']==='FAQPage'));
   }else{
    const items=nodes.find(n=>n['@type']==='BreadcrumbList').itemListElement;
    assert.equal(new Set(items.map(i=>i.item)).size,items.length);
    assert.equal(items[0].name,name,p);
    assert.equal(items.at(-1).item,origin+p);
   }
   if(['play','home'].includes(m.page)){
    const app=nodes.find(n=>Array.isArray(n['@type'])&&n['@type'].includes('VideoGame'));
    assert.equal(app.name,name,p);
    assert.deepEqual(app.alternateName,['1in8billion.live','1 in 8 Billion'].filter(n=>n!==name),p);
   }
   assert(!nodes.some(n=>n.aggregateRating||n.review));
  }
 },
 sitemap(){const idx=fs.readFileSync('dist/sitemap.xml','utf8');assert(idx.includes('<sitemapindex'));const found=[];for(const l of languages){assert(idx.includes(origin+l.sitemap));const s=fs.readFileSync('dist'+l.sitemap,'utf8');for(const m of s.matchAll(/<url>(.*?)<\/url>/g)){const p=m[1].match(/<loc>(.*?)<\/loc>/)[1].replace(origin,'');found.push(p);assert(meta.get(p).lang===l.hreflang);for(const [k,v]of Object.entries(clusters.get(p)))assert(m[1].includes(`hreflang="${k}" href="${origin+v}"`));assert(/<lastmod>\d{4}-\d\d-\d\d/.test(m[1]));}}assert.deepEqual(found.sort(),[...routes.newPages].sort());},
 noPayments(){for(const p of routes.newPages){assert(!p.includes('/keepsake/'));const h=html(p);assert(!h.includes('checkout.stripe.com'));assert(!h.includes('US$2.99'));assert(!h.includes('id="premiumPreview"'));}assert(routes.redirects.some(r=>r.from==='/keepsake/'&&r.to==='/passport/'));},
 isolation(){assert(!fs.existsSync('dist/handoff'));assert(!fs.existsSync('dist/handoff-report'));assert(!fs.existsSync('dist/tests'));assert(!fs.existsSync('dist/node_modules'));assert(!fs.existsSync('dist/app.js'));assert(fs.readFileSync('dist/sw.js','utf8').includes('unregister'));assert(fs.readFileSync('dist/404.html','utf8').includes('noindex'));},
 dates(){assert.equal(JSON.parse(fs.readFileSync('dist/release.json')).version,'2.1.0');},
 assets(){
  for(const p of routes.newPages){
   const h=html(p),type=meta.get(p).page;
   const {assets,locale}=JSON.parse(h.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);
   const expectedData=type==='play'?[assets.countries,assets.storyPack,assets.storyLocale]:[];
   const expectedModules=type==='play'?[assets.game]:['codex','passport'].includes(type)?[assets.collection]:[];
   const preloaded=[],modules=[];
   for(const [tag,f] of h.matchAll(/<[^>]+?\b(?:src|href)="(\/assets\/[^"]+)"[^>]*>/g)){
    assert.match(f,/^\/assets\/[a-z0-9-]+\.[0-9a-f]{12}\.(js|css|json)$/,p+' '+f);
    assert(fs.existsSync('dist'+f),p+' '+f);
    if(f.endsWith('.json')){
     assert.match(tag,/^<link\b/,p);
     assert.match(tag,/\srel="preload"/,p);
     assert.match(tag,/\sas="fetch"/,p);
     assert.match(tag,/\scrossorigin(?:="(?:anonymous)?")?(?=[\s>])/,p);
     assert(expectedData.includes(f),p+' unexpected data '+f);
     preloaded.push(f);
    }else if(tag.includes('rel="modulepreload"')){
     assert(f.endsWith('.js'),p);
     modules.push(f);
    }else assert(!tag.includes('rel="preload"'),p+' unexpected preload '+f);
   }
   assert.deepEqual(preloaded,expectedData,p);
   assert.deepEqual(modules,expectedModules,p);
   if(type==='play'){
    assert.equal(locale,languages.find(l=>l.hreflang===meta.get(p).lang).prefix||'en',p);
    assert(assets.storyLocale.startsWith('/assets/story-locale-'+locale+'.'),p);
    assert(assets.countries.startsWith('/assets/countries.'),p);
    assert(assets.storyPack.startsWith('/assets/story-pack.'),p);
   }
  }
  const headers=fs.readFileSync('dist/_headers','utf8');
  assert(headers.includes('immutable'));assert(headers.includes('must-revalidate'));assert(headers.includes('nosniff'));
 },
 ads(){
  for(const p of routes.newPages){
   const h=html(p),type=meta.get(p).page,allowed=!['privacy','terms'].includes(type);
   const contentBreak=type==='home';
   const earlyBreak=['home','codex','passport','about','alternatives'].includes(type);
   assert(h.includes('google-adsense-account'),p);
   assert.equal(h.includes('src="/content-ads-bootstrap.js"'),allowed,p);
   assert.equal((h.match(/data-content-ad\b/g)||[]).length,Number(allowed)+Number(contentBreak)+Number(earlyBreak),p);
   assert.equal(h.includes('data-ad-placement="content-break"'),contentBreak,p);
   assert.equal(h.includes('data-ad-placement="early-break"'),earlyBreak,p);
   if(allowed)assert.match(h,/<\/main><aside class="ad-space" data-ad-placement="footer"[^>]*><div[^>]*data-slot="\d{10}"[^>]*><\/div><\/aside>/);
   for(const [,position,slot] of h.matchAll(/data-ad-placement="([^"]+)"[^>]*><div[^>]*data-slot="([^"]+)"/g)) {
    assert.equal(slot,placementUnit(type,position),p);
   }
   assert.doesNotMatch(h,/<script\b[^>]+googlesyndication/,p);
  }
  assert.equal(fs.readFileSync('dist/ads.txt','utf8').trim(),'google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0');
 },
 brand(){for(const p of routes.newPages){const h=html(p),b=p.startsWith('/zh-cn/')?'80亿分之一':p.startsWith('/zh-tw/')?'80億分之一':'in 8 Billion';assert(h.includes(b),p);}},
 languageKeys(){const all=languages.map(l=>JSON.parse(fs.readFileSync(`content/i18n/${l.prefix||'en'}.json`))),keys=Object.keys(all[0]).sort();for(const c of all)assert.deepEqual(Object.keys(c).sort(),keys);assert.equal(all.length,11);},
 checksums(){assert.equal(crypto.createHash('sha256').update(routes.newPages.join('\n')).digest('hex'),crypto.createHash('sha256').update(JSON.parse(fs.readFileSync('handoff/seo/redirects.json')).newPages.join('\n')).digest('hex'));}
};
