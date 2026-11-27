const fs=require('node:fs');const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const out='handoff-report/uiux-20261127',base='http://127.0.0.1:4186',axe='C:/Users/lenovo/AppData/Local/npm-cache/_npx/0f94ee7615faf582/node_modules/axe-core/axe.min.js';
fs.mkdirSync(out+'/screenshots',{recursive:true});
async function ctx(browser,width=390){const c=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});await c.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());return c;}
async function measure(page){return page.evaluate(()=>({stage:document.querySelector('#game')?.dataset.stage,overflow:document.documentElement.scrollWidth>innerWidth+1,active:document.activeElement?.outerHTML.slice(0,180),controls:[...document.querySelectorAll('#game button,#game a')].filter(e=>e.getClientRects().length).map(e=>({text:e.innerText.slice(0,100),height:Math.round(e.getBoundingClientRect().height),width:Math.round(e.getBoundingClientRect().width),font:getComputedStyle(e).fontSize,disabled:e.disabled})),truncated:[...document.querySelectorAll('#game .lb')].filter(e=>e.scrollHeight>e.clientHeight+1).map(e=>({text:e.innerText,client:e.clientHeight,scroll:e.scrollHeight}))}));}
(async()=>{const browser=await chromium.launch({channel:'chrome',headless:true}),result={flows:[],checks:[]};
try{
 for(const [locale,width] of [['en',390],['zh-cn',390],['ja',390],['en',1280]]){
  const c=await ctx(browser,width),p=await c.newPage(),prefix=locale==='en'?'':'/'+locale;await p.goto(base+prefix+'/play/?country=japan');await p.locator('[data-game-mode=quick]').click();await p.locator('[data-action=start]').click();await p.locator('#game[data-stage=birth]').waitFor();const flow={locale,width,steps:[],states:[]},seen=new Set();
  for(let i=0;i<70;i++){
   const m=await measure(p);flow.steps.push(m.stage);
   if(!seen.has(m.stage)){
    seen.add(m.stage);await p.screenshot({path:out+'/screenshots/flow-'+locale+'-'+width+'-'+m.stage+'.png',fullPage:true});
    await p.addScriptTag({path:axe});const violations=await p.evaluate(async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>({target:n.target,html:n.html.slice(0,300),failure:n.failureSummary}))}));});
    flow.states.push({...m,axe:violations});
   }
   if(m.stage==='ending')break;
   if(m.stage==='birth')await p.locator('[data-action=advance]').click();
   else if(m.stage==='wish'){
    await p.locator('[data-wish-index="0"]').focus();await p.keyboard.press('ArrowRight');flow.wishArrowResult=await p.locator('[role=radio][aria-checked=true]').count();
    await p.locator('[data-wish-index="0"]').click();await p.locator('[data-wish-confirm]').click();
   }else if(m.stage==='choice'){
    const b=p.locator('.choice-options [data-choice="1"]');if(await b.getAttribute('data-hold')){await b.focus();await p.keyboard.down('Enter');await p.waitForTimeout(710);await p.keyboard.up('Enter');}else await b.click();
   }else await p.locator('[data-action=advance]').click();
  }
  flow.completed=flow.steps.at(-1)==='ending';
  const progress=await p.evaluate(()=>JSON.parse(localStorage.getItem('cisheng.v1')));flow.savedLives=progress.lives.length;
  await p.goto(base+prefix+'/passport/');await p.locator('.passport-page').first().waitFor();await p.locator('[data-export]').click();flow.exportGenerated=(await p.locator('#passport-code').inputValue()).startsWith('CS1.');await p.locator('#passport-code').fill('invalid-backup');await p.locator('[data-import]').click();flow.invalidImport={text:await p.locator('#import-status').innerText(),focused:await p.evaluate(()=>document.activeElement?.id)};
  await p.screenshot({path:out+'/screenshots/flow-'+locale+'-'+width+'-passport.png',fullPage:true});
  await p.locator('[data-export]').click();await p.locator('[data-import]').click();await p.locator('dialog').waitFor();await p.keyboard.press('Escape');flow.escapeDialog={visible:await p.locator('dialog').isVisible(),remaining:await p.locator('dialog').count()};
  await p.goto(base+prefix+'/codex/');await p.locator('[data-country]').first().waitFor();await p.locator('[data-collection-tab=people]').click();await p.reload();await p.locator('[data-collection-tab]').first().waitFor();flow.codexReloadSelected=await p.locator('[data-collection-tab][aria-selected=true]').getAttribute('data-collection-tab');
  result.flows.push(flow);fs.writeFileSync(out+'/flows.json',JSON.stringify(result,null,2));await c.close();console.log('Completed Quick, passport and codex: '+locale+' '+width);
 }
 // Header languages at mobile and same-document navigation at desktop.
 for(const width of [390,1280]){
  const c=await ctx(browser,width),p=await c.newPage();await p.goto(base+'/');
  if(width===390){await p.locator('.site-menu>summary').click();result.checks.push({name:'mobile-language-switch',visibleLocaleLinks:await p.locator('a[hreflang]:visible').count(),menu:await p.locator('.site-menu').innerText()});await p.screenshot({path:out+'/screenshots/mobile-menu.png'});}
  else{await p.locator('.primary-nav a[href="/passport/"]').click();await p.waitForURL('**/passport/');await p.locator('.locale-switch>summary').click();result.checks.push({name:'same-document-language-destination',current:p.url(),zhLink:await p.locator('.locale-switch a[lang="zh-CN"]').getAttribute('href')});}
  await c.close();
 }
 // Failure cases are injected only into isolated local browser contexts.
 for(const kind of ['game-module','collection-data','story-data']){
  const c=await ctx(browser),p=await c.newPage();
  await c.route(kind==='game-module'?'**/assets/game.*.js':kind==='collection-data'?'**/assets/countries.*.json':'**/assets/story-en.*.json',r=>r.abort());
  await p.goto(base+(kind==='collection-data'?'/codex/':'/play/'));
  if(kind==='story-data'){await p.locator('[data-game-mode]').first().waitFor();await p.locator('[data-action=start]').click();}
  else if(kind==='game-module'){await p.locator('[data-start]').click();}
  await p.waitForTimeout(800);result.checks.push({name:'failure-'+kind,text:await p.locator(kind==='collection-data'?'#collection':'#game').innerText(),buttons:await p.locator(kind==='collection-data'?'#collection button':'#game button').allTextContents()});await p.screenshot({path:out+'/screenshots/error-'+kind+'.png'});await c.close();
 }
 fs.writeFileSync(out+'/flows.json',JSON.stringify(result,null,2));console.log('All flow and edge-case evidence saved.');
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
