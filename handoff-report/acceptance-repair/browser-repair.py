from playwright.sync_api import sync_playwright
from pathlib import Path
import json
out=Path('handoff-report/acceptance-repair');rows=[];errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for width in [320,360,390,768,1280]:
  c=b.new_context(viewport={'width':width,'height':844},reduced_motion='reduce',is_mobile=width<800,has_touch=width<800)
  for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto('http://127.0.0.1:8787/zh-cn/play/?country=japan',wait_until='networkidle')
  controls=page.locator('.bar button,.bar summary,.bar nav a').evaluate_all('(ns)=>ns.filter(n=>n.getClientRects().length).map(n=>({label:n.getAttribute("aria-label")||n.textContent.trim(),w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height}))')
  row={'width':width,'overflow':page.evaluate('document.documentElement.scrollWidth>innerWidth'),'smallControls':[x for x in controls if x['w']<48 or x['h']<48]}
  page.screenshot(path=str(out/f'intro-{width}.png'),full_page=True)
  page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click();page.locator('[data-action=advance]').click()
  if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
  page.screenshot(path=str(out/f'reader-{width}.png'),full_page=False);row['readerOverflow']=page.evaluate('document.documentElement.scrollWidth>innerWidth')
  page.locator('[data-action=advance]').click();page.locator('[data-choice="0"]').click();page.locator('[data-action=advance]').click();row['infantTimeAllocationText']=page.locator('#game').inner_text();assert '工作两份' not in row['infantTimeAllocationText'];assert not row['smallControls'];row['choiceBounds']=page.locator('.choice-options button').evaluate_all('(ns)=>ns.map(n=>({top:n.getBoundingClientRect().top,bottom:n.getBoundingClientRect().bottom}))');page.screenshot(path=str(out/f'infant-choice-{width}.png'),full_page=False)
  rows.append(row);c.close()
 b.close()
(out/'browser-evidence.json').write_text(json.dumps({'viewports':rows,'pageErrors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'viewports':[{'width':r['width'],'overflow':r['overflow'] or r['readerOverflow'],'smallControls':len(r['smallControls'])} for r in rows],'pageErrors':errors}))
