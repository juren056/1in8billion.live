from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
base='http://127.0.0.1:8787';out=Path('handoff-report/screenshots/reference');out.mkdir(parents=True,exist_ok=True)
for _ in range(100):
 try: urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception: time.sleep(.5)
errors=[];checks=[];axe_results=[]
axe=Path('C:/Users/lenovo/AppData/Local/npm-cache/_npx/ffe2131771d88588/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 for width,height in [(390,844),(1280,800)]:
  for lang,prefix in [('zh-cn','/zh-cn'),('en','')]:
   ctx=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pattern,lambda r:r.abort())
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   def snap(stage):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(stage,width,lang,'overflow')
    page.screenshot(path=str(out/f'{stage}-{width}-{lang}.png'))
    if width==390 and lang=='en':
     page.add_script_tag(content=axe)
     violations=page.evaluate("async()=>{let r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));}")
     axe_results.append({'stage':stage,'violations':violations})
   page.goto(base+prefix+'/',wait_until='networkidle');snap('home')
   page.locator('.home-dock a.cta').click();page.wait_for_selector('#game[data-stage=birth]');page.wait_for_timeout(550);snap('birth')
   assert page.locator('.fate-deck article').count()==3
   page.locator('[data-action=advance]').click();snap('wish')
   page.locator('[data-wish-index="2"]').click();assert page.locator('#game').get_attribute('data-stage')=='wish'
   page.locator('[data-wish-confirm]').click();page.wait_for_selector('#game[data-stage=title]');snap('chapter-title')
   page.locator('[data-action=advance]').click();snap('chapter-reader')
   seen=set();steps=0
   while page.locator('#game').get_attribute('data-stage')!='ending' and steps<150:
    steps+=1;stage=page.locator('#game').get_attribute('data-stage')
    if stage=='reader':
     if page.locator('[data-warning]').count():
      page.locator('[data-action=advance]').click();continue
     if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
     assert page.locator('[data-reader-choice]').count()==3
     assert page.locator('.river circle[data-age]').evaluate_all("ns=>ns.every(n=>Math.abs(Number(n.getAttribute('cy'))-(16+Number(n.dataset.age)/72*968))<.01)")
     chapter=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current.chapter")
     if chapter in [1,2]:
      rb=page.locator('[data-reader-choice="2"]');rb.focus()
      if rb.get_attribute('data-hold'):
       page.keyboard.down('ArrowRight');page.wait_for_timeout(160);page.keyboard.up('ArrowRight');assert page.locator('#game').get_attribute('data-stage')=='reader'
       page.keyboard.down('ArrowRight');page.wait_for_timeout(710);page.keyboard.up('ArrowRight')
      else:page.keyboard.press('ArrowRight')
      assert page.locator('#game').get_attribute('data-stage')=='result'
     else:page.locator('[data-action=advance]').click()
    elif stage=='choice':
     if stage not in seen:snap('choice');seen.add(stage)
     b=page.locator('.choice-options [data-choice="2"]');b.scroll_into_view_if_needed()
     if b.get_attribute('data-hold'):
      b.click();assert page.locator('#game').get_attribute('data-stage')=='choice'
      b.focus();page.keyboard.down('Enter');page.wait_for_timeout(160);page.keyboard.up('Enter');assert page.locator('#game').get_attribute('data-stage')=='choice'
      b.focus();page.keyboard.down('Enter');page.wait_for_timeout(710);page.keyboard.up('Enter')
     else:b.click()
    elif stage in ['title','result','fate','hook']:
     if stage=='hook' and stage not in seen:snap('chapter-hook');seen.add(stage)
     page.locator('[data-action=advance]').click()
    else:raise AssertionError(stage)
   assert steps<150
   snap('ending');assert page.locator('#poster').count()==1
   saved=json.loads(page.evaluate("localStorage.getItem('cisheng.v1')"));assert len(saved['lives'])==1
   # Two additional Quick lives create three genuine passport books, matching
   # the reference's populated shelf without inserting demo records.
   for country in ['japan','nigeria']:
    page.goto(base+prefix+'/play/?country='+country,wait_until='networkidle')
    page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.locator('[data-action=advance]').click();page.locator('[data-wish-index="1"]').click();page.locator('[data-wish-confirm]').click()
    for quick_step in range(35):
     qs=page.locator('#game').get_attribute('data-stage')
     if qs=='ending':break
     if qs=='choice':
      qb=page.locator('.choice-options [data-choice="1"]')
      if qb.get_attribute('data-hold'):qb.focus();page.keyboard.down('Enter');page.wait_for_timeout(710);page.keyboard.up('Enter')
      else:qb.click()
     else:page.locator('[data-action=advance]').click()
    assert page.locator('#game').get_attribute('data-stage')=='ending'
   page.goto(base+prefix+'/passport/',wait_until='networkidle');page.wait_for_selector('.passport-page');snap('passport');snap('passport-stamps');assert page.locator('.pp-grid .stamp').count()==27
   page.locator('[data-export]').click();assert page.locator('#passport-code').input_value().startswith('CS1.')
   page.goto(base+prefix+'/codex/',wait_until='networkidle');page.wait_for_selector('[data-country]');snap('codex')
   assert page.locator('[data-country]').count()==30
   page.locator('[data-country=india]').click();page.locator('#tab-threads').click();assert page.locator('#tab-threads').get_attribute('aria-selected')=='true'
   checks.append({'width':width,'locale':lang,'full_steps':steps,'completed':True,'quick_lives':2,'stamps':27,'countries':30})
   ctx.close()
 browser.close()
Path('handoff-report/checks/reference-browser.json').write_text(json.dumps({'checks':checks,'errors':errors,'axe':axe_results},ensure_ascii=False,indent=2),encoding='utf-8')
assert not errors,errors
assert not [v for r in axe_results for v in r['violations'] if v['impact'] in ['serious','critical']],axe_results
print(json.dumps({'checks':checks,'errors':errors}))
