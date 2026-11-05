from playwright.sync_api import sync_playwright
from pathlib import Path
import json
results=[];errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width,height in [(320,844),(390,844),(1280,800)]:
  for locale,lang in [('zh-tw','zh-TW'),('ja','ja'),('ko','ko'),('es','es'),('pt-br','pt-BR'),('fr','fr'),('de','de'),('ru','ru'),('th','th')]:
   ctx=b.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pat,lambda r:r.abort())
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:8787/'+locale+'/play/?country=japan',wait_until='networkidle')
   assert page.locator('html').get_attribute('lang')==lang
   assert page.evaluate("document.querySelector('.play-heading').getBoundingClientRect().top+parseFloat(getComputedStyle(document.querySelector('.play-heading')).paddingTop)>=document.querySelector('[data-fallback]').getBoundingClientRect().bottom")
   page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.wait_for_selector('#game[data-stage=birth]')
   def disclosure():
    assert page.locator('[data-fallback]').evaluate('''n=>{let r=n.getBoundingClientRect();return r.width>100&&r.height>15&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===n}'''),(locale,width,page.locator('#game').get_attribute('data-stage'),page.locator('[data-fallback]').evaluate("n=>{let r=n.getBoundingClientRect();return {r:r.toJSON(),visibility:getComputedStyle(n).visibility,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,150)}}"))
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   assert page.locator('.bar>.brand,.bar-r>.pill,.bar-r>button,.bar-r>.volume-tools>summary').evaluate_all("ns=>ns.every(n=>{let r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=64})"),(locale,width,'header overflow')
   disclosure();page.locator('[data-action=advance]').click();page.locator('[data-wish-index="1"]').click();page.locator('[data-wish-confirm]').click();disclosure()
   assert page.locator('#game').get_attribute('lang')==lang;assert page.locator('.tabs').get_attribute('lang')==lang
   assert page.evaluate("document.querySelector('.cause').getBoundingClientRect().top>=document.querySelector('[data-fallback]').getBoundingClientRect().bottom")
   for step in range(40):
    stage=page.locator('#game').get_attribute('data-stage')
    if stage=='ending':break
    if stage=='choice':
     option=page.locator('.choice-options [data-choice="1"]')
     if option.get_attribute('data-hold'):option.focus();page.keyboard.down('Enter');page.wait_for_timeout(710);page.keyboard.up('Enter')
     else:option.click()
    else:page.locator('[data-action=advance]').click()
   assert page.locator('#game').get_attribute('data-stage')=='ending';disclosure()
   c=json.loads(Path('content/i18n/'+locale+'.json').read_text(encoding='utf-8'))
   assert page.locator('.wish-review').get_attribute('lang')==lang
   for goal in c['reference']['goalLabels']:assert goal in page.locator('.wish-review').inner_text()
   if locale=='fr':page.screenshot(path=f'handoff-report/screenshots/remaining-fallback-{width}-fr.png')
   results.append({'locale':locale,'width':width,'notice_visible':True,'native_control_language':True,'ending_goals_native':True});ctx.close()
 b.close()
Path('handoff-report/checks/remaining-native.json').write_text(json.dumps({'cases':results,'errors':errors},indent=2),encoding='utf-8');assert not errors,errors;print(f'{len(results)} fallback-language flows passed, no clipped notice or native control language mismatch.')
