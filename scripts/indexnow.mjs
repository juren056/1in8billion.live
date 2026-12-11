// Owner-only after launch. Never called by build, tests or verification.
import fs from 'node:fs';
const {newPages}=JSON.parse(fs.readFileSync(new URL('../content/redirects.json',import.meta.url)));
const key=fs.readFileSync(new URL('../content/data/indexnow-key.txt',import.meta.url),'utf8').trim();
const host='1in8billion.live';
if(!/^[a-f0-9]{32}$/.test(key)||newPages.length!==85)throw Error('Invalid committed inventory/key');
if(!process.argv.includes('--submit')){console.log('Dry run only: 85 frozen URLs. After launch the owner may use node scripts/indexnow.mjs --submit.');process.exit(0);}
// Verify domain ownership and the deployed inventory before submitting.
const keyLocation=`https://${host}/${key}.txt`;
const proof=await fetch(keyLocation,{redirect:'manual',signal:AbortSignal.timeout(30000)});
if(proof.status!==200||(await proof.text()).trim()!==key)throw Error('Public IndexNow key verification failed');
const liveRelease=await(await fetch(`https://${host}/release.json`)).json();
const localRelease=JSON.parse(fs.readFileSync(new URL('../dist/release.json',import.meta.url),'utf8'));
if(liveRelease.revision!==localRelease.revision)throw Error('Local build is not the active production release');
const liveRoutes=await(await fetch(`https://${host}/routes.json`)).json();
if(JSON.stringify(liveRoutes)!==JSON.stringify(newPages))throw Error('Production URL inventory mismatch');
const r=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host,key,keyLocation:`https://${host}/${key}.txt`,urlList:newPages.map(p=>`https://${host}${p}`)})});
const receipt={checkedAt:new Date().toISOString(),status:r.status,keyLocation,submitted:newPages.length,urls:newPages.map(p=>`https://${host}${p}`),body:(await r.text()).slice(0,2000),meaning:r.status===200?'Notification accepted; indexing not guaranteed':r.status===202?'Received; key verification pending':'Rejected'};
fs.mkdirSync(new URL('../handoff-report/checks/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../handoff-report/checks/indexnow-latest.json',import.meta.url),JSON.stringify(receipt,null,2));
console.log(JSON.stringify(receipt));if(![200,202].includes(r.status))process.exitCode=1;
