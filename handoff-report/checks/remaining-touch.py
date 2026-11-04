from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
result={};errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pat,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));cdp=ctx.new_cdp_session(page)
 def swipe(selector,dx,dy):
  r=page.locator(selector).bounding_box();x=r['x']+r['width']*.45;y=r['y']+r['height']*.75
  cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
  for i in range(1,9):
   cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x+dx*i/8,'y':y+dy*i/8}]});page.wait_for_timeout(25)
  cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(150)
 page.goto('http://127.0.0.1:8787/play/?country=india',wait_until='networkidle');page.locator('[data-action=start]').click();page.locator('[data-action=advance]').click();page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click();page.locator('[data-action=advance]').click()
 if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
 swipe('.reader',0,-140);result['reader_touch_scroll']=page.locator('.reader').evaluate('n=>n.scrollTop')>20
 page.locator('[data-action=advance]').click()
 for step in range(90):
  stage=page.locator('#game').get_attribute('data-stage')
  if stage=='ending':break
  if stage=='reader':
   if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   page.locator('[data-action=advance]').click()
  elif stage=='choice':
   if page.locator('.choice-context').count():page.locator('.choice-context').evaluate('n=>n.open=true')
   page.wait_for_timeout(60);card=page.locator('.choice-card');sizes=card.evaluate('n=>({client:n.clientHeight,scroll:n.scrollHeight})')
   if sizes['scroll']>sizes['client']+20:
    before=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current.history.length")
    swipe('.choice-card',0,-120)
    after=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current.history.length")
    result['long_card']={'sizes':sizes,'scrollTop':card.evaluate('n=>n.scrollTop') if page.locator('.choice-card').count() else 0,'history_before':before,'history_after':after}
    result['long_card_touch_scroll']=result['long_card']['scrollTop']>20 and before==after
    break
   option=page.locator('.choice-options [data-choice="0"]')
   if option.get_attribute('data-hold'):option.focus();page.keyboard.down('Enter');page.wait_for_timeout(710);page.keyboard.up('Enter')
   else:option.click()
  else:page.locator('[data-action=advance]').click()
 result['errors']=errors;ctx.close();b.close()
print(json.dumps(result))
Path('handoff-report/checks/remaining-touch-'+('after' if '--after' in sys.argv else 'before')+'.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
if '--after' in sys.argv:assert result.get('reader_touch_scroll') and result.get('long_card_touch_scroll') and not errors,result
