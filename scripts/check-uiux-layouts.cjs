const fs=require('node:fs'),assert=require('node:assert/strict');
const {chromium,webkit}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out=process.env.UIUX_OUTPUT_DIR||'handoff-report/uiux-repairs-20261127',base='http://127.0.0.1:4186',axe='C:/Users/lenovo/AppData/Local/npm-cache/_npx/0f94ee7615faf582/node_modules/axe-core/axe.min.js';
fs.mkdirSync(out+'/screenshots',{recursive:true});
(async()=>{const browser=await(process.env.UIUX_ENGINE==='webkit'?webkit:chromium).launch(process.env.UIUX_ENGINE==='webkit'?{headless:true,executablePath:'C:/Users/lenovo/AppData/Local/ms-playwright/webkit-2359/Playwright.exe'}:{channel:'chrome',headless:true}),rows=[],routes=JSON.parse(fs.readFileSync('dist/routes.json'));
try{for(const [width,height]of [[390,844],[1280,844],[320,740],[768,1024],[844,390]]){
 const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});await context.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());const page=await context.newPage();
 for(const route of width===390||width===1280?routes:['/','/play/','/codex/','/passport/','/about/','/privacy/','/terms/','/alternatives/1in8b/']){
  await page.goto(base+route,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.ThisOneLifeAudio);if(route.endsWith('/codex/'))await page.locator('#codex-country').waitFor();if(route.endsWith('/passport/'))await page.locator('.pp-dock').waitFor();if(route.endsWith('/play/'))await page.locator('[data-game-mode]').first().waitFor();
  const result=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelector('h1')?.innerText,backupY:document.querySelector('#passport-transfer>summary')?.getBoundingClientRect().y,counts:[...document.querySelectorAll('.tab-count,.regions small')].map(e=>parseFloat(getComputedStyle(e).fontSize))}));assert(!result.overflow,route+' overflow '+width);assert(result.h1,route+' h1');if(result.backupY!==undefined&&width===390)assert(result.backupY<650,route+' backup hidden below fold');assert(result.counts.every(n=>n>=13),route+' small task counts');
  if(width===390&&['/','/play/','/codex/','/passport/','/alternatives/1in8b/','/zh-cn/codex/','/zh-cn/passport/','/ja/codex/','/de/passport/'].includes(route)){
   await page.addScriptTag({path:axe});const violations=await page.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>({target:n.target,failure:n.failureSummary}))}));});result.axe=violations;assert.deepEqual(violations,[],route+' axe');
  }
  rows.push({route,width,height,...result});
  if(['/','/passport/','/codex/','/alternatives/1in8b/'].includes(route)&&[390,1280].includes(width))await page.screenshot({path:out+'/screenshots/'+(route==='/'?'home':route.replaceAll('/','_'))+'-'+width+'.png',fullPage:true});
 }
 await context.close();fs.writeFileSync(out+'/layouts.json',JSON.stringify(rows,null,2));console.log('PASS layouts '+width+' × '+height);
}assert.equal(rows.length,194);console.log('194 responsive cases passed; targeted axe checks passed.');}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
