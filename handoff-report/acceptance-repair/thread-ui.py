from pathlib import Path
import json
from playwright.sync_api import sync_playwright
out=Path('handoff-report/acceptance-repair')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);c=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
 page=c.new_page();page.goto('http://127.0.0.1:8787/zh-cn/play/?country=japan',wait_until='networkidle');page.evaluate('(p)=>localStorage.setItem("cisheng.v1",JSON.stringify(p))',json.loads((out/'thread-start.json').read_text()));page.reload(wait_until='networkidle');page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click()
 for _ in range(45):
  life=page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).current');stage=page.locator('#game').get_attribute('data-stage')
  if stage=='choice' and life['chapter']==2 and life['scene']==0:break
  if stage=='reader':
   if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   page.locator('[data-action=advance]').click()
  elif stage=='choice':page.locator('.choice-options [data-choice="0"]' if life['scene']==0 else '.choice-options [data-choice="2"]').click()
  else:page.locator('[data-action=advance]').click()
 x=page.locator('[data-thread-choice=wander]');x.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter');page.wait_for_selector('[data-stage=result]');s=page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).current');text=page.locator('.result-card').inner_text();assert s['state']['education']=='primary';assert 'advocate' not in s['state']['flags'];assert '继续中学' not in text;assert '联系方式' in text
 page.screenshot(path=str(out/'thread-result-390.png'));(out/'thread-ui.json').write_text(json.dumps({'education':s['state']['education'],'flags':s['state']['flags'],'resultText':text},ensure_ascii=False,indent=2),encoding='utf-8');b.close()
print('PASS: actual carried-thread UI applies only the friend contact; no school or advocate effect.')
