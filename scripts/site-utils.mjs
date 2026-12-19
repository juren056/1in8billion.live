import fs from 'node:fs';
export const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function csv(file){const s=fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''),rows=[];let row=[],cell='',q=false;for(let i=0;i<s.length;i++){const c=s[i];if(q){if(c==='"'&&s[i+1]==='"'){cell+='"';i++;}else if(c==='"')q=false;else cell+=c;}else if(c==='"')q=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell='';}else cell+=c;}if(cell||row.length){row.push(cell);rows.push(row);}const [head,...body]=rows.filter(r=>r.length>1);return body.map(r=>Object.fromEntries(head.map((k,i)=>[k,r[i]??''])));}
export const releaseVersion = '2.1.0';
export const comparisonCheckedOn = '2026-12-19';
export const origin='https://1in8billion.live';
export const layout=JSON.parse(fs.readFileSync('handoff/seo/layout-final.json'));
export const routes=JSON.parse(fs.readFileSync('content/redirects.json'));
export const meta=new Map(csv('handoff/seo/meta-copy.csv').map(r=>[r.path,r]));
export const clusters=new Map(routes.hreflangClusters.flatMap(c=>Object.entries(c.alternates).filter(([k])=>k!=='x-default').map(([,p])=>[p,c.alternates])));
export const languages=layout.languages;
export const prefix=l=>l.prefix?'/'+l.prefix:'';
export const brand=l=>l.prefix==='zh-cn'?'80亿分之一':l.prefix==='zh-tw'?'80億分之一':'1 in 8 Billion';
