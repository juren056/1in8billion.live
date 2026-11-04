// Owner-only after launch. Never called by build, tests or verification.
import fs from 'node:fs';
const {newPages}=JSON.parse(fs.readFileSync(new URL('../content/redirects.json',import.meta.url)));
const key=fs.readFileSync(new URL('../content/data/indexnow-key.txt',import.meta.url),'utf8').trim();
const host='1in8billion.live';
if(!/^[a-f0-9]{32}$/.test(key)||newPages.length!==85)throw Error('Invalid committed inventory/key');
if(!process.argv.includes('--submit')){console.log('Dry run only: 85 frozen URLs. After launch the owner may use node scripts/indexnow.mjs --submit.');process.exit(0);}
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host,key,keyLocation:`https://${host}/${key}.txt`,urlList:newPages.map(p=>`https://${host}${p}`)})});
console.log('IndexNow response:',r.status);if(!r.ok)process.exitCode=1;
