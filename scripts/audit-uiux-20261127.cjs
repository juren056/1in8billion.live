const fs=require('node:fs');
const {chromium}=require('C:/Users/lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const axe='C:/Users/lenovo/AppData/Local/npm-cache/_npx/0f94ee7615faf582/node_modules/axe-core/axe.min.js';
const out='handoff-report/uiux-20261127',base='http://127.0.0.1:4186';
fs.mkdirSync(out+'/screenshots',{recursive:true});
const routes=JSON.parse(fs.readFileSync('dist/routes.json'));
async function inspect(page,a11y=false){
 const layout=await page.evaluate(()=>{
  const visible=e=>!!(e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
  const box=e=>{const r=e.getBoundingClientRect();return {text:(e.innerText||e.getAttribute('aria-label')||e.tagName).trim().slice(0,85),selector:e.id?'#'+e.id:e.tagName.toLowerCase()+'.'+[...e.classList].join('.'),width:Math.round(r.width),height:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y)};};
  const controls=[...document.querySelectorAll('a,button,summary,input,textarea,[tabindex="0"]')].filter(visible).map(box);
  return {title:document.title,h1:document.querySelector('h1')?.innerText,overflow:document.documentElement.scrollWidth>innerWidth+1,scrollHeight:document.documentElement.scrollHeight,mainText:document.querySelector('main')?.innerText.slice(0,900),tinyTargets:controls.filter(c=>c.width<24||c.height<24),smallTargets:controls.filter(c=>c.width<44||c.height<44),tinyText:[...document.querySelectorAll('p,small,a,button,span,label')].filter(e=>visible(e)&&e.innerText.trim()&&parseFloat(getComputedStyle(e).fontSize)<12).slice(0,15).map(e=>({...box(e),fontSize:getComputedStyle(e).fontSize})),outside:[...document.querySelectorAll('main *,header *')].filter(e=>visible(e)&&e.getBoundingClientRect().right>innerWidth+2&&!e.closest('.table-wrap')).slice(0,10).map(box)};
 });
 if(a11y){await page.addScriptTag({path:axe});const result=await page.evaluate(()=>axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa','wcag22aa']}}));layout.axe=result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,helpUrl:v.helpUrl,nodes:v.nodes.map(n=>({target:n.target,html:n.html.slice(0,400),failure:n.failureSummary}))}));layout.axeIncomplete=result.incomplete.map(v=>({id:v.id,nodes:v.nodes.length}));}
 return layout;
}
async function ready(page,route){await page.goto(base+route,{waitUntil:'networkidle'});if(route.endsWith('/codex/'))await page.locator('[data-country]').first().waitFor();if(route.endsWith('/passport/'))await page.locator('.pp-dock').waitFor();if(route.endsWith('/play/'))await page.locator('[data-game-mode]').first().waitFor();}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});const rows=[];
 try{
 for(const width of [390,1280]){
  const context=await browser.newContext({viewport:{width,height:844},reducedMotion:'reduce'});await context.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());
  const page=await context.newPage();
  for(const route of routes){await ready(page,route);const row={route,width,...await inspect(page,width===390)};rows.push(row);
   if(!/^\/(?:es|fr|de|ru|pt-br|ja|ko|th|zh-tw)\//.test(route))await page.screenshot({path:out+'/screenshots/'+(route==='/'?'home':route.replace(/^\/|\/$/g,'').replaceAll('/','_'))+'-'+width+'.png',fullPage:true});
  }
  await context.close();console.log('Completed all 85 routes at '+width+'px');
  fs.writeFileSync(out+'/pages.json',JSON.stringify(rows,null,2));
 }
 // Additional narrow, tablet and landscape coverage of each English page type.
 for(const [width,height] of [[320,740],[768,1024],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'reduce'});await context.route(/^https?:\/\/(?!127\.0\.0\.1:4186)/,r=>r.abort());const page=await context.newPage();
  for(const route of ['/','/play/','/codex/','/passport/','/about/','/privacy/','/terms/','/alternatives/1in8b/']){await ready(page,route);rows.push({route,width,height,...await inspect(page)});}
  await context.close();
 }
 fs.writeFileSync(out+'/pages.json',JSON.stringify(rows,null,2));
 console.log(JSON.stringify({cases:rows.length,overflow:rows.filter(r=>r.overflow).map(r=>({route:r.route,width:r.width})),axeAffected:rows.filter(r=>r.axe?.length).length,axeRules:[...new Set(rows.flatMap(r=>(r.axe||[]).map(v=>v.id)))]}));
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
