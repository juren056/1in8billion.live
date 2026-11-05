from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
base='http://127.0.0.1:8787';out=Path('handoff-report/screenshots/audit');out.mkdir(parents=True,exist_ok=True)
for _ in range(90):
 try:urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception:time.sleep(.5)
errors=[];results=[];axe_results=[]
axe=Path('C:/Users/lenovo/AppData/Local/npm-cache/_npx/ffe2131771d88588/node_modules/axe-core/axe.min.js').read_text(encoding='utf-8')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width,height in [(390,844),(1280,800)]:
  for locale,prefix in [('en',''),('zh-cn','/zh-cn')]:
   ctx=b.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pat,lambda r:r.abort())
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   def snap(name):
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(name,width,locale)
    page.screenshot(path=str(out/f'{name}-{width}-{locale}.png'))
   page.goto(base+prefix+'/',wait_until='networkidle');snap('home')
   assert 'hreflang=' not in page.locator('.volume-tools').inner_html()
   page.locator('.locale-switch summary').click();assert page.locator('.language-window a').count()==11;assert page.locator('.language-window').is_visible();assert page.locator('.language-window a[aria-current=true]').count()==1;snap('language-window');page.locator('.locale-switch summary').click()
   assert page.locator('.primary-nav' if width==1280 else '.site-menu').is_visible()
   city=page.locator('[data-city-slot]>div').first
   assert city.inner_text().startswith('京都' if locale=='zh-cn' else 'Kyoto')
   page.goto(base+prefix+'/play/?country=nigeria',wait_until='networkidle')
   box=page.locator('#game>.mode').bounding_box();assert abs(box['x']+box['width']/2-width/2)<3
   snap('lobby');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.wait_for_selector('#game[data-stage=birth]')
   assert page.locator('.fate-deck .front').nth(2).locator('svg [fill="#A73342"]').count()==1
   assert ('埃努古' if locale=='zh-cn' else 'Enugu') in page.locator('[data-birth-place]').inner_text();snap('birth')
   page.locator('[data-action=advance]').click();page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click()
   for i in range(35):
    stage=page.locator('#game').get_attribute('data-stage')
    if stage=='ending':break
    if stage=='choice':
     age=page.locator('[data-current-age]');assert age.is_visible() and age.inner_text().strip()
     option=page.locator('.choice-options [data-choice="1"]')
     if option.get_attribute('data-hold'):option.focus();page.keyboard.down('Enter');page.wait_for_timeout(720);page.keyboard.up('Enter')
     else:option.click()
    else:page.locator('[data-action=advance]').click()
   assert page.locator('#game').get_attribute('data-stage')=='ending';snap('ending-portrait')
   link=page.locator('.poster-challenge').get_attribute('href');assert '?seed=5q' in link and '&' not in link
   page.locator('[data-poster-format=square]').click();assert page.locator('#poster').evaluate('(c)=>c.width===540&&c.height===540');snap('ending-square')
   with page.expect_download() as dl:page.locator('[data-action=poster]').click()
   dl.value.save_as(str(out/f'square-poster-{locale}-{width}.png'))
   page.locator('[data-poster-format=portrait]').click();assert page.locator('#poster').evaluate('(c)=>c.width===540&&c.height===960')
   page.goto(base+prefix+'/passport/',wait_until='networkidle');page.wait_for_selector('.pp-grid');snap('passport')
   assert page.locator('h1').inner_text()==('人生护照' if locale=='zh-cn' else 'Life Passport')
   assert ('埃努古' if locale=='zh-cn' else 'Enugu') in page.locator('.stamp small').first.inner_text()
   if locale=='en':assert '1 passport' in page.locator('.pp-count').inner_text() and '1 passports' not in page.locator('.pp-count').inner_text()
   assert float(page.locator('main').evaluate('(n)=>getComputedStyle(n).paddingBottom').removesuffix('px'))>=148
   assert page.locator('.pp-codex').bounding_box()['width']<350
   assert page.locator('.pp-head>.kicker').evaluate('(n)=>{let r=n.getBoundingClientRect(),h=n.parentElement.getBoundingClientRect();return Math.abs(r.x+r.width/2-h.x-h.width/2)<2}')
   page.goto(base+prefix+'/codex/',wait_until='networkidle');page.wait_for_selector('[data-country]');snap('codex')
   assert page.locator('h1').inner_text()==('结局图鉴' if locale=='zh-cn' else 'Endings Codex')
   assert page.locator('[data-country]').first.get_attribute('data-country')=='nigeria'
   assert page.locator('[data-country]').first.get_attribute('aria-pressed')=='true'
   assert '1 / 15' in page.locator('[data-country]').first.inner_text()
   assert page.locator('.regions li').count()==9
   assert '1 / 15' in page.locator('[data-collection-tab=endings]').inner_text()
   assert page.locator('.tiers .tier').count()==4
   page.add_script_tag(content=axe);v=page.evaluate("async()=> (await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}})).violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}))")
   axe_results.append({'width':width,'locale':locale,'violations':v});assert not v,v
   page.goto(base+prefix+'/alternatives/1in8b/',wait_until='networkidle');snap('comparison')
   assert page.locator('table tbody tr').count()==7
   page.goto(base+prefix+'/about/',wait_until='networkidle');headings=page.locator('h2').all_text_contents();assert len(headings)==len(set(headings)),headings
   results.append({'width':width,'locale':locale,'passed':True});ctx.close()
 b.close()
assert not errors,errors
Path('handoff-report/checks/audit-ui.json').write_text(json.dumps({'checks':results,'axe':axe_results,'errors':errors},indent=2),encoding='utf-8');print(json.dumps({'checks':results,'errors':errors}))
