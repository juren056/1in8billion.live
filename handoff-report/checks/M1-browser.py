from playwright.sync_api import sync_playwright
from pathlib import Path
import json
out=Path('handoff-report/screenshots');errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 for w,h in [(390,844),(1280,800)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  page.route('**/*clarity.ms/**',lambda r:r.abort())
  page.route('**/*googlesyndication.com/**',lambda r:r.abort())
  page.route('**/*googletagmanager.com/**',lambda r:r.abort())
  page.on('pageerror',lambda e:errors.append(str(e)))
  for lang,url in [('en','/'),('zh-cn','/zh-cn/')]:
   page.goto('http://127.0.0.1:8787'+url,wait_until='networkidle')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), (lang,w)
   page.screenshot(path=str(out/f'home-{w}-{lang}.png'))
  page.close()
 b.close()
assert not errors,errors
print(json.dumps({'homeScreenshots':4,'widths':[390,1280],'pageErrors':errors}))
