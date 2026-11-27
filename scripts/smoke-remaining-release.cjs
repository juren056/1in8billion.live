const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out='handoff-report/remaining-20261127';
fs.mkdirSync(out+'/screenshots',{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true}),rows=[];
try{for(const prefix of ['', '/zh-cn','/ja']){
 const c=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c.route(/^https?:\/\/(?!1in8billion\.live)/,r=>r.abort());const p=await c.newPage();
 const response=await p.goto('https://1in8billion.live'+prefix+'/play/?country=japan');assert.equal(response.status(),200);await p.locator('[data-game-mode=quick]').click();await p.locator('[data-action=start]').click();await p.locator('[data-action=advance]').click();await p.locator('[data-wish-index="0"]').click();await p.locator('[data-wish-confirm]').click();assert.deepEqual(await p.locator('#game .lb').evaluateAll(es=>es.filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>e.textContent)),[]);
 for(let i=0;i<60;i++){const stage=await p.locator('#game').getAttribute('data-stage');if(stage==='ending')break;if(stage==='choice'){const b=p.locator('.choice-options [data-choice="1"]');if(await b.getAttribute('data-hold')){await b.focus();await p.keyboard.down('Enter');await p.waitForTimeout(700);await p.keyboard.up('Enter');}else await b.click();}else await p.locator('[data-action=advance]').click();}
 assert.equal(await p.locator('#game').getAttribute('data-stage'),'ending');assert.equal(await p.locator('.ending-group').count(),2);await p.screenshot({path:out+'/screenshots/live-ending-'+(prefix.slice(1)||'en')+'.png'});
 await p.goto('https://1in8billion.live'+prefix+'/passport/');await p.locator('.passport-page').first().waitFor();assert((await p.locator('#passport-transfer>summary').boundingBox()).y<650);await p.locator('#passport-transfer>summary').click();await p.locator('[data-export]').click();assert((await p.locator('#passport-code').inputValue()).startsWith('CS1.'));
 await p.goto('https://1in8billion.live'+prefix+'/codex/');await p.locator('#codex-country').waitFor();await p.locator('#codex-country').selectOption('taiwan');await p.locator('[data-collection-tab=people]').click();await p.reload();await p.locator('[data-collection-tab=people][aria-selected=true]').waitFor();assert.equal(new URL(p.url()).searchParams.get('country'),'taiwan');rows.push({locale:prefix||'en',status:200,completeQuick:true,fullChoices:true,endingGroups:true,backupExport:true,codexState:true});await c.close();
}
fs.writeFileSync('handoff-report/checks/release-remaining-20261127-browser.json',JSON.stringify({checkedAt:new Date().toISOString(),cases:rows},null,2));console.log(JSON.stringify(rows));
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
