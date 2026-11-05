from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json
rows=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 for path in ['home-primary','play-same-page']:
  c=browser.new_context(viewport={'width':390,'height':844},reduced_motion='no-preference')
  for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
  c.add_init_script("window.auditContexts=[];const AC=window.AudioContext;window.AudioContext=class extends AC{constructor(...args){super(...args);window.auditContexts.push(this)}}")
  page=c.new_page();page.goto('http://127.0.0.1:8787/zh-cn/'+('' if path=='home-primary' else 'play/'))
  if path=='home-primary':page.locator('#s-home a[href$="play/?start=1"]').click()
  else:page.locator('[data-action=start]').click()
  expect(page.locator('#game')).to_have_attribute('data-stage','birth');page.wait_for_timeout(2200)
  row=page.evaluate('({snd:!!window.Snd,unlocked:window.Snd?.state.unlocked,contexts:window.auditContexts.map(c=>c.state),effect:document.querySelector("#game").dataset.birthEffect,stage:document.querySelector("#game").dataset.stage,cribOpacity:getComputedStyle(document.querySelector(".crib")).opacity,coordinateCount:document.querySelectorAll(".coord").length,altitudeCount:document.querySelectorAll(".alt").length,flashCount:document.querySelectorAll(".flash").length,nameLetterSpans:document.querySelectorAll("[data-birth-name] span").length})');row['entry']=path;rows.append(row)
  c.close()
 browser.close()
Path('handoff-report/checks/omissions-browser.json').write_text(json.dumps(rows,indent=2)+'\n',encoding='utf-8');print(json.dumps(rows,indent=2))
