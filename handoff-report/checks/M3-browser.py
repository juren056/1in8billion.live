from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import urllib.request,time
for attempt in range(120):
 try:
  urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
 except Exception:time.sleep(.5)
out=Path('handoff-report/screenshots');errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width,height in [(390,844),(1280,800)]:
  for lang,prefix in [('en',''),('zh-cn','/zh-cn')]:
   ctx=b.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
   for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:
    ctx.route(pattern,lambda r:r.abort())
   page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto('http://127.0.0.1:8787'+prefix+'/play/',wait_until='networkidle')
   page.wait_for_selector('[data-game-mode=quick]');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click()
   page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-action=wish-1]').click()
   for i in range(7):
    option=page.locator('[data-choice="1"]')
    if option.get_attribute('data-hold'):
     option.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
    else:option.click()
    page.wait_for_selector('[data-stage=result]');page.locator('[data-action=advance]').click()
   page.wait_for_selector('[data-stage=ending]')
   if width==390 and lang=='en':
    with page.expect_download() as dl:page.locator('[data-action=poster]').click()
    dl.value.save_as(str(out/'share-poster-en.png'))
   page.locator('a[href="'+prefix+'/passport/"]').filter(has_text='人生护照' if lang=='zh-cn' else 'Passport').last.click()
   page.wait_for_selector('.passport-page');page.screenshot(path=str(out/f'passport-{width}-{lang}.png'))
   page.locator('[data-export]').click();code=page.locator('#passport-code').input_value();assert code.startswith('CS1.')
   before=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))")
   page.once('dialog',lambda d:d.accept());page.locator('[data-reset]').click()
   assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives.length")==0
   page.locator('#passport-code').fill(code[:-1]+('0' if code[-1]!='0' else '1'));page.locator('[data-import]').click()
   assert page.locator('dialog').count()==0
   assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives.length")==0
   page.locator('#passport-code').fill(code);page.locator('[data-import]').click();page.wait_for_selector('dialog[open]')
   page.locator('[data-replace]').click();assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))")==before
   page.goto('http://127.0.0.1:8787'+prefix+'/codex/',wait_until='networkidle');page.wait_for_selector('.codex-item')
   assert page.locator('.codex-item:not(.locked)').count()==1
   page.screenshot(path=str(out/f'codex-{width}-{lang}.png'))
   page.locator('[data-collection-tab=threads]').click();page.locator('[data-thread]').first.click()
   assert len(page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).settings.carry"))==1
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   ctx.close()
 assert not errors,errors
 print(json.dumps({'quickLives':4,'passportIdenticalAfterResetImport':True,'corruptCodeRejected':True,'actualUnlocksOnly':True,'threadCarried':True,'screenshots':8,'pageErrors':errors}))
 b.close()
