from playwright.sync_api import sync_playwright
from pathlib import Path
import json
results={}
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);c=b.new_context(viewport={'width':390,'height':844},reduced_motion='no-preference')
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:
  c.route(pattern,lambda r:r.abort())
 page=c.new_page();page.goto('http://127.0.0.1:8787/?edu=1',wait_until='networkidle')
 results['classroom']={'noticeVisible':page.locator('[data-classroom]').is_visible(),'softMode':page.locator('html').get_attribute('data-soft')}
 results['footerLinks']=page.locator('footer a').evaluate_all('(links)=>links.map(a=>a.getAttribute("href"))')
 page.goto('http://127.0.0.1:8787/fr/play/',wait_until='networkidle');page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]')
 results['french']={'rootLanguage':page.locator('html').get_attribute('lang'),'skipButton':page.locator('[data-action=skip]').inner_text(),'unfoldButton':page.locator('[data-action=advance]').inner_text(),'notice':page.locator('[data-fallback]').inner_text()}
 page.goto('http://127.0.0.1:8787/play/?country=japan',wait_until='networkidle');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]')
 def finish():
  page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click()
  for _ in range(7):
   x=page.locator('[data-choice="0"]')
   if x.get_attribute('data-hold'):
    x.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
   else:x.click()
   page.locator('[data-action=advance]').click()
  page.wait_for_selector('[data-stage=ending]')
 finish();first=page.locator('.ending-copy .epigraph').inner_text();page.locator('[data-action=relay-family]').click();page.wait_for_selector('[data-stage=birth]');second=page.locator('#game h2').inner_text();finish()
 page.goto('http://127.0.0.1:8787/passport/',wait_until='networkidle');page.wait_for_selector('.passport-page');displayed=page.locator('.passport-page h2').all_inner_texts()
 results['relayPassport']={'firstLifeName':first,'familyLifeName':second,'passportNamesNewestFirst':displayed,'mismatch':displayed[0]!=second}
 assert results['relayPassport']['mismatch']
 b.close()
Path('handoff-report/checks/requirements-audit-browser.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(results,ensure_ascii=True))
