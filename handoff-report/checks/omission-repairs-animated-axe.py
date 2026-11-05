from playwright.sync_api import sync_playwright
from pathlib import Path
import json
axe=Path('C:/Users/lenovo/AppData/Local/npm-cache/_npx/ffe2131771d88588/node_modules/axe-core/axe.min.js').read_text(encoding='utf8');report=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);page=b.new_page(viewport={'width':390,'height':844},reduced_motion='no-preference')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:page.route(pat,lambda r:r.abort())
 page.goto('http://127.0.0.1:8787/play/?country=bangladesh',wait_until='networkidle');page.add_script_tag(content=axe);page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');seen=set()
 for _ in range(110):
  stage=page.locator('#game').get_attribute('data-stage')
  if stage not in seen:
   seen.add(stage);page.wait_for_timeout(6000 if stage=='ending' else 1400);page.locator('[data-action=advance]').wait_for(state='visible') if stage=='birth' else None;violations=page.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));}");report.append({'stage':stage,'violations':violations})
  if stage=='ending':break
  if stage=='wish':page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click()
  elif stage=='reader':
   if page.locator('[data-warning]').count():page.locator('[data-action=advance]').click();continue
   if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   page.locator('[data-action=advance]').click()
  elif stage=='choice':
   x=page.locator('.choice-options [data-choice="0"]')
   if x.get_attribute('data-hold'):x.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
   else:x.click()
  else:page.locator('[data-action=advance]').click()
 b.close()
Path('handoff-report/checks/omission-repairs-animated-axe.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(report,ensure_ascii=True));assert not [v for s in report for v in s['violations'] if v['impact'] in ['serious','critical']]
