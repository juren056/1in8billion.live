from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
import json
base='http://127.0.0.1:8787';errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce',permissions=['clipboard-read','clipboard-write'])
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pattern,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 def complete():
  for _ in range(40):
   stage=page.locator('#game').get_attribute('data-stage')
   if stage=='ending':return
   if stage=='choice':
    button=page.locator('.choice-options [data-choice="0"]')
    if button.get_attribute('data-hold'):button.focus();page.keyboard.down('Enter');page.wait_for_timeout(710);page.keyboard.up('Enter')
    else:button.click()
   else:page.locator('[data-action=advance]').click()
  raise AssertionError('Life failed to complete')
 page.goto(base+'/play/?country=japan',wait_until='networkidle');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.locator('[data-action=advance]').click();page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click();complete()
 with page.expect_download() as download:page.locator('[data-action=poster]').click()
 image_path=Path('handoff-report/screenshots/reference/exported-poster.png');download.value.save_as(image_path);image=Image.open(image_path);assert image.size==(540,960);assert len(image.getcolors(540*960))>100
 page.locator('[data-action=challenge]').click();assert '/play/?seed=5' in page.evaluate('navigator.clipboard.readText()')
 old=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives[0]");page.locator('[data-action=rewind]').click();assert page.locator('#game').get_attribute('data-stage')=='choice'
 assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives[0]")==old;complete()
 page.locator('[data-action=relay-family]').click();page.wait_for_selector('#game[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-wish-index="2"]').click();page.locator('[data-wish-confirm]').click();complete()
 page.goto(base+'/passport/',wait_until='networkidle');page.wait_for_selector('.passport-page');assert page.locator('.lineage-note a').count()==1
 before=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))");page.locator('[data-export]').click();code=page.locator('#passport-code').input_value();assert code.startswith('CS1.')
 page.once('dialog',lambda d:d.accept());page.locator('[data-reset]').click();assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives.length")==0
 page.locator('#passport-code').fill(code[:-1]+('0' if code[-1]!='0' else '1'));page.locator('[data-import]').click();assert page.locator('dialog').count()==0
 page.locator('#passport-code').fill(code);page.locator('[data-import]').click();page.wait_for_selector('dialog[open]');page.locator('[data-replace]').click();assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))")==before
 assert page.locator('.passport-page').count()==3
 ctx.close();b.close()
result={'poster_png':[540,960],'clipboard_challenge':True,'rewind_keeps_original':True,'family_lineage':True,'corrupt_import_rejected':True,'reset_import_identical':True,'errors':errors}
Path('handoff-report/checks/reference-lifecycle.json').write_text(json.dumps(result,indent=2),encoding='utf-8');assert not errors,errors;print(json.dumps(result))
