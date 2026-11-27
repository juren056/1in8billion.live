const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out='handoff-report/remaining-20261127';
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true}),rows=[];
try{for(const prefix of ['', '/zh-cn']){
 const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());const p=await c.newPage();
 await p.goto('http://127.0.0.1:4186'+prefix+'/');await p.keyboard.press('Tab');assert.equal(await p.locator('.skip').evaluate(e=>e===document.activeElement),true);assert(await p.locator('.skip').isVisible());await p.keyboard.press('Enter');
 await p.goto('http://127.0.0.1:4186'+prefix+'/play/?country=japan');await p.locator('[data-game-mode=quick]').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('[data-game-mode=quick]').getAttribute('aria-checked'),'true');await p.locator('[data-action=start]').focus();await p.keyboard.press('Enter');await p.locator('#game[data-stage=birth]').waitFor();
 const stages=[];let causeTree;
 for(let i=0;i<60;i++){
  const stage=await p.locator('#game').getAttribute('data-stage');stages.push(stage);if(stage==='ending')break;
  if(stage==='wish'){await p.locator('[data-wish-index="0"]').focus();await p.keyboard.press('ArrowRight');assert.equal(await p.locator('[data-wish-index="1"]').getAttribute('aria-checked'),'true');await p.locator('[data-wish-confirm]').focus();await p.keyboard.press('Enter');}
  else if(stage==='choice'){causeTree??=await p.locator('.cause').ariaSnapshot();const button=p.locator('.choice-options [data-choice="1"]');await button.focus();if(await button.getAttribute('data-hold')){await p.keyboard.down('Enter');await p.waitForTimeout(710);await p.keyboard.up('Enter');}else await p.keyboard.press('Enter');}
  else{await p.locator('[data-action=advance]').focus();await p.keyboard.press('Enter');}
 }
 assert.equal(stages.at(-1),'ending');await p.locator('.ending-group>summary').first().focus();await p.keyboard.press('Enter');assert(await p.locator('[data-action=rewind]').isVisible());
 await p.goto('http://127.0.0.1:4186'+prefix+'/passport/');await p.locator('.passport-page').first().waitFor();await p.locator('#passport-transfer>summary').focus();await p.keyboard.press('Enter');await p.locator('[data-export]').focus();const focus=await p.locator('[data-export]').evaluate(e=>({outline:getComputedStyle(e).outlineStyle,width:getComputedStyle(e).outlineWidth}));assert.equal(focus.outline,'solid');assert(parseFloat(focus.width)>=2);await p.keyboard.press('Enter');assert((await p.locator('#passport-code').inputValue()).startsWith('CS1.'));
 rows.push({locale:prefix||'en',skip:true,keyboardQuick:true,keyboardWish:true,keyHold:true,endingDisclosure:true,keyboardExport:true,focus,causeTree});await c.close();
}fs.writeFileSync(out+'/keyboard.json',JSON.stringify({scope:'Keyboard activation, visible focus and accessibility-tree structure. Not a human screen-reader certification.',cases:rows},null,2));console.log('PASS keyboard activation and focus: English and Chinese complete lives.');}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
