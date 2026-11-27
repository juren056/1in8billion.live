const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs');
(async()=>{
 const out='1in8billion.live-audit';fs.mkdirSync(out+'/screenshots',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',headless:true});const results=[];
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},javaScriptEnabled:false});
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());
  const page=await context.newPage();
  for(const route of JSON.parse(fs.readFileSync('dist/routes.json')).filter(r=>r.endsWith('/play/')||r.endsWith('/about/'))){
   await page.goto('http://127.0.0.1:4186'+route);
   const result=await page.evaluate(()=>({h1:document.querySelector('h1')?.innerText,overflow:document.documentElement.scrollWidth>innerWidth+1,visibleText:document.querySelector('main').innerText.length,paragraphs:[...document.querySelectorAll('main p')].map(p=>p.innerText)}));
   if(!result.h1||result.overflow)throw Error(route+' invalid no-JS layout '+JSON.stringify(result));
   if(route.endsWith('/play/')){const cfg=JSON.parse(await page.locator('#page-config').textContent());if(!result.paragraphs.includes(cfg.copy.dataIntro))throw Error(route+' missing visible odds explanation');}
   results.push({route,width,h1:result.h1,overflow:result.overflow,mainCharacters:result.visibleText});
   if(['/about/','/zh-cn/play/'].includes(route))await page.screenshot({path:out+'/screenshots/'+route.replaceAll('/','_')+'-'+width+'.png',fullPage:true});
  }
  await context.close();
 }
 // The LCP fix must preserve the SSR heading and still start a fresh game.
 for(const locale of ['','zh-cn/']){
  const context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());
  const page=await context.newPage();
  await page.addInitScript(()=>{const observer=new MutationObserver(()=>{const h=document.querySelector('#game > h2');if(h){window.initialGameHeading=h;observer.disconnect();}});observer.observe(document,{subtree:true,childList:true});});
  await page.goto('http://127.0.0.1:4186/'+locale+'play/');
  await page.locator('[data-game-mode="quick"]').waitFor();
  if(!await page.evaluate(()=>window.initialGameHeading===document.querySelector('#game > h2')))throw Error(locale+' replaced initial heading');
  await page.locator('[data-game-mode="quick"]').click();
  if(await page.locator('[data-game-mode="quick"]').getAttribute('aria-checked')!=='true')throw Error('Quick mode');
  await page.locator('[data-action="start"]').click();
  await page.waitForFunction(()=>document.documentElement.dataset.gameActive==='1');
  results.push({route:'/'+locale+'play/',javascript:true,headingPreserved:true,quickStart:true});
  await context.close();
 }
 await browser.close();fs.writeFileSync(out+'/browser.json',JSON.stringify(results,null,2));console.log('44 no-JavaScript checks and 2 hydration/Quick-start regressions passed; 4 screenshots saved.');
})().catch(e=>{console.error(e);process.exitCode=1;});
