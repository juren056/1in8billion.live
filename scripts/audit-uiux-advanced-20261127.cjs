const fs=require('node:fs');const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out='handoff-report/uiux-20261127',base='http://127.0.0.1:4186';
(async()=>{const b=await chromium.launch({channel:'chrome',headless:true});const results=[];
try{
 for(const locale of ['en','zh-cn']){
  const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());const p=await c.newPage(),prefix=locale==='en'?'':'/'+locale;
  await p.goto(base+prefix+'/play/?country=japan');await p.locator('[data-game-mode=full]').click();await p.locator('[data-action=start]').click();await p.locator('#game[data-stage=birth]').waitFor();await p.locator('[data-action=advance]').click();await p.locator('[data-wish-index="0"]').click();await p.locator('[data-wish-confirm]').click();const stages=[];
  for(let i=0;i<12;i++){
   const stage=await p.locator('#game').getAttribute('data-stage');stages.push(stage);
   if(stage==='reader'){
    await p.screenshot({path:out+'/screenshots/full-'+locale+'-reader.png'});
    const texts=await p.locator('#game .rd-page').innerText();results.push({name:'full-reading',locale,stage,textLength:texts.length,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});
    const tabs=p.locator('#s-play .tabs button');await tabs.nth(1).click();await p.screenshot({path:out+'/screenshots/full-'+locale+'-people.png'});results.push({name:'full-people-tab',locale,selected:await tabs.nth(1).getAttribute('aria-selected'),visiblePanel:await p.locator('#tp-people').isVisible()});await tabs.first().click();
    break;
   }
   if(stage==='choice'){const x=p.locator('[data-choice="1"]');await x.focus();if(await x.getAttribute('data-hold')){await p.keyboard.down('Enter');await p.waitForTimeout(710);await p.keyboard.up('Enter');}else await x.click();}else await p.locator('[data-action=advance]').click();
  }
  // Create and identify a real, partially read saved life; no seeded fixture.
  const prior=await p.evaluate(()=>JSON.parse(localStorage.getItem('cisheng.v1')).current);await p.reload();await p.locator('[data-action=resume]').waitFor();
  await c.route('**/assets/story-*.json',r=>r.abort());await p.locator('[data-action=resume]').click();await p.waitForFunction(()=>/This page could not open|这一页暂时没能打开/.test(document.querySelector('#game').innerText));const errorText=await p.locator('#game').innerText();await c.unroute('**/assets/story-*.json');await p.locator('[data-action=start]').click();await p.locator('#game[data-stage=birth]').waitFor();const next=await p.evaluate(()=>JSON.parse(localStorage.getItem('cisheng.v1')).current);
  results.push({name:'resume-network-retry',locale,beforeId:prior.id,afterId:next.id,beforeHistory:prior.history.length,afterHistory:next.history.length,errorText,retained:prior.id===next.id});
  await c.close();
 }
 const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await c.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());const p=await c.newPage();await p.goto(base+'/');await p.locator('.locale-switch>summary').click();results.push({name:'mobile-language-confirmation',summaryVisible:await p.locator('.locale-switch>summary').isVisible(),visibleLanguages:await p.locator('.locale-switch a:visible').count()});await p.screenshot({path:out+'/screenshots/mobile-language.png'});
 // Main action in a short mobile viewport and 200% text scaling.
 await p.setViewportSize({width:390,height:667});await p.goto(base+'/');results.push({name:'short-mobile-home',button:await p.locator('.home-dock>.cta').boundingBox(),height:667});
 for(const route of ['/','/play/','/codex/','/passport/']){await p.goto(base+route);await p.evaluate(()=>{const sizes=[...document.querySelectorAll('body,p,h1,h2,h3,span,button,a,summary,label,small,input,textarea')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);for(const [e,size]of sizes)e.style.fontSize=(size*2)+'px';});results.push({name:'text-scale-200-percent',route,overflow:await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)});await p.screenshot({path:out+'/screenshots/text200-'+(route==='/'?'home':route.replaceAll('/',''))+'.png'});}
 await c.close();fs.writeFileSync(out+'/advanced.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results));
}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
