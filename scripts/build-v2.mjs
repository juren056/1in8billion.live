import {pageSources,sourceLastmod} from './page-lastmod.mjs';
import {validateCopy} from './validate-i18n.mjs';
import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
import {esc,origin,languages,routes,meta,clusters,prefix} from './site-utils.mjs';
import {page} from '../site/templates/page.mjs';import {content} from '../site/templates/content.mjs';
const out=path.resolve('dist');if(out!==path.resolve(process.cwd(),'dist'))throw Error('Unexpected output directory');const clearFiles=dir=>{for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())clearFiles(f);else fs.rmSync(f,{force:true,maxRetries:5,retryDelay:100});}};if(fs.existsSync(out))clearFiles(out);
const write=(p,s)=>{fs.mkdirSync(path.dirname(out+p),{recursive:true});fs.writeFileSync(out+p,s);};
const cp=(src,to='/'+src)=>{fs.mkdirSync(path.dirname(out+to),{recursive:true});fs.copyFileSync(src,out+to);};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex').slice(0,12),assetMap=new Map();
function asset(file){if(assetMap.has(file))return assetMap.get(file);let s=fs.readFileSync('site/js/'+file,'utf8');s=s.replace(/(['"])\.\/([a-z0-9-]+\.js)\1/g,(all,q,dep)=>q+asset(dep)+q);const dest='/assets/'+file.replace('.js','.'+hash(s)+'.js');write(dest,s);assetMap.set(file,dest);return dest;}
const css=fs.readFileSync('site/css/tokens.css','utf8')+'\n'+fs.readFileSync('site/css/site.css','utf8');
const referenceCss=['reference-app.css','reference-adapter.css'].map(f=>fs.readFileSync('site/css/'+f,'utf8')).join('\n');
const repairsCss=fs.readFileSync('site/css/ux-repairs.css','utf8');
const finalCss=css+'\n'+referenceCss+'\n'+repairsCss;
const codexCss=css+'\n'+['reference-app.css','reference-codex.css','reference-adapter.css'].map(f=>fs.readFileSync('site/css/'+f,'utf8')).join('\n')+'\n'+repairsCss,codexCssUrl='/assets/codex.'+hash(codexCss)+'.css';write(codexCssUrl,codexCss);
const assets={css:'/assets/site.'+hash(finalCss)+'.css',shell:asset('shell.js'),globe:asset('globe.js'),sound:asset('sound-v2.js')};
if(fs.existsSync('site/js/game.js'))assets.game=asset('game.js');if(fs.existsSync('site/js/collection.js'))assets.collection=asset('collection.js');write(assets.css,finalCss);
function dataAsset(file,name){const s=fs.readFileSync(file);const dest='/assets/'+name+'.'+hash(s)+'.json';write(dest,s);return dest;}
assets.countries=dataAsset('content/data/featured-countries.json','countries');
if(fs.existsSync('content/story/en/chapters.json'))assets.storyEn=dataAsset('content/story/en/chapters.json','story-en');
if(fs.existsSync('content/story/zh-cn/chapters.json'))assets.storyZh=dataAsset('content/story/zh-cn/chapters.json','story-zh-cn');
const birthData=JSON.parse(fs.readFileSync('content/data/featured-countries.json'));const coverage=100*birthData.countries.reduce((n,c)=>n+c.births.value,0)/birthData.worldBirths.value;
const sprite=fs.readFileSync('site/icons/sprite.svg','utf8');
const copies=Object.fromEntries(languages.map(l=>[l.prefix||'en',JSON.parse(fs.readFileSync('content/i18n/'+(l.prefix||'en')+'.json'))]));
for(const [lang,c] of Object.entries(copies))validateCopy(copies.en,c,lang);
const pageDates=new Map(routes.newPages.map(route=>{const row=meta.get(route),lang=languages.find(l=>l.hreflang===row.lang);return[route,sourceLastmod(pageSources(row,lang.prefix||'en'))];}));const modified=date=>date?`<lastmod>${date}</lastmod>`:'';
for(const route of routes.newPages){const row=meta.get(route);if(!row)throw Error('Missing metadata '+route);const lang=languages.find(l=>l.hreflang===row.lang),c=structuredClone(copies[lang.prefix||'en']);c.dataIntro=c.dataIntro.replace('{coverage}',new Intl.NumberFormat(lang.hreflang,{maximumFractionDigits:1}).format(coverage));let body=content({type:row.page,row,c,lang});
 if(!['privacy','terms'].includes(row.page)){const ad=`<aside class="ad-space" aria-label="${esc(c.advertisement)}"><div class="content-ad" role="group" style="min-height:280px" data-content-ad data-publisher="ca-pub-2031710024449901" data-slot="9459958473"></div></aside>`;body+=ad+'<script type="module" src="/content-ads-bootstrap.js"></script>';}
 write(route+'index.html',page({route,row,lang,c,body,assets:row.page==='codex'?{...assets,css:codexCssUrl}:assets,sprite}));
}
const en=languages.find(l=>l.hreflang==='en');write('/404.html',page({route:'/404.html',row:{title:'Page not found · This One Life | 1in8billion.live',description:'This page does not exist. Return to the game to begin a new life.',page:'error'},lang:en,c:copies.en,body:'<article class="content"><h1>Page not found</h1><p>This address does not exist.</p><a class="cta" href="/play/">Start this life</a></article>',assets,sprite,noindex:true}));
write('/_redirects',routes.redirects.map(r=>`${r.from} ${r.to} 301`).join('\n')+'\n');
write('/robots.txt','User-agent: *\nAllow: /\n\nSitemap: '+origin+'/sitemap.xml\n');
write('/sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${languages.map(l=>`<sitemap><loc>${origin+l.sitemap}</loc>${modified([...pageDates].filter(([p])=>meta.get(p).lang===l.hreflang).map(([,d])=>d).filter(Boolean).sort().at(-1))}</sitemap>`).join('')}</sitemapindex>`);
for(const lang of languages){const urls=routes.newPages.filter(p=>meta.get(p).lang===lang.hreflang);write(lang.sitemap,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.map(p=>`<url><loc>${origin+p}</loc>${modified(pageDates.get(p))}${Object.entries(clusters.get(p)).map(([k,v])=>`<xhtml:link rel="alternate" hreflang="${k}" href="${origin+v}"/>`).join('')}</url>`).join('')}</urlset>`);}
write('/_headers','/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n/\n  Cache-Control: public, max-age=0, must-revalidate\n/*/\n  Cache-Control: public, max-age=0, must-revalidate\n/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/sw.js\n  Cache-Control: no-cache\n/favicon.ico\n  Cache-Control: no-cache\n/public-assets/icon-*\n  Cache-Control: no-cache\n/public-assets/brand.svg\n  Cache-Control: no-cache\n/public-assets/apple-touch-icon.png\n  Cache-Control: no-cache\n/manifest.json\n  Cache-Control: no-cache\n/public-assets/og.png\n  Cache-Control: public, max-age=86400\n');
fs.cpSync('public-assets',out+'/public-assets',{recursive:true});
for(const file of ['manifest.json','yandex_5a1d54042883dd6c.html','LICENSE','advertising-privacy.js','content-ads-bootstrap.js','content-ads.js','content-ads-copy.js','content-ads.css','play-ads-layout.js','analytics-url.js'])cp(file);
cp('public-assets/favicon.ico','/favicon.ico');
write('/sw.js',"self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));self.addEventListener('activate',e=>e.waitUntil((async()=>{const old=()=>caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('1in8billion')||k.startsWith('born-somewhere')).map(k=>caches.delete(k))));await old();await self.clients.claim();await old();await self.registration.unregister();})()));\n");
const indexKey=fs.readFileSync('content/data/indexnow-key.txt','utf8').trim();if(!/^[a-f0-9]{32}$/.test(indexKey))throw Error('Invalid IndexNow key');write('/'+indexKey+'.txt',indexKey);
write('/ads.txt','google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0\n');
cp('content/data/featured-countries.json','/data/countries.json');write('/routes.json',JSON.stringify(routes.newPages,null,2));
let revision='local';try{revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();}catch{}
write('/release.json',JSON.stringify({version:'2.0.0',revision,project:'1in8billion.live'}));
write('/llms.txt','# This One Life\n\nFree fictional life game. Birth sampling uses UN WPP 2024 data (2023), among 30 featured countries.\n\n'+routes.newPages.map(p=>'- '+origin+p).join('\n'));
write('/analytics-config.js',`(()=>{if(!['1in8billion.live','www.1in8billion.live'].includes(location.hostname))return;const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-NKD2PNDL3P';document.head.append(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','G-NKD2PNDL3P',{page_location:location.origin+location.pathname,page_referrer:document.referrer?new URL(document.referrer).origin:'',send_page_view:true});})();`);
console.log('Built '+routes.newPages.length+' frozen v2 pages; '+routes.redirects.length+' explicit 301s; allowlisted assets only.');
