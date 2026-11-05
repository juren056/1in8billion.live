from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json
rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True);c=browser.new_context(reduced_motion='no-preference')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
 page=c.new_page();page.goto('http://127.0.0.1:8787/zh-cn/play/');page.locator('[data-game-mode=quick]').click();page.wait_for_function('window.Snd?.state.unlocked');page.locator('[data-action=start]').click();page.locator('[data-action=skip]').click();page.locator('[data-action=advance]').click();page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click()
 for i in range(24):
  stage=page.locator('#game').get_attribute('data-stage');rows.append(page.evaluate('({stage:document.querySelector("#game").dataset.stage,phase:window.Snd.state.phase})'))
  if stage=='ending':break
  if stage=='choice':
   b=page.locator('[data-choice="0"]').first
   if b.get_attribute('data-hold'):b.focus();page.keyboard.down('Enter');page.wait_for_timeout(720);page.keyboard.up('Enter')
   else:b.click()
  else:page.locator('[data-action=advance]').click()
 browser.close()
Path('handoff-report/checks/omissions-quick-music.json').write_text(json.dumps(rows,indent=2)+'\n',encoding='utf-8');print(json.dumps(rows))
