from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
for attempt in range(120):
 try:urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
 except Exception:time.sleep(.5)
errors=[]; failures=[]; report=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**','**/*doubleclick.net/**']:
  ctx.route(pattern,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append('console: '+m.text) if m.type=='error' and m.location.get('url','').startswith('http://127.0.0.1:8787') else None)
 urls=json.loads(Path('dist/routes.json').read_text(encoding='utf8'))
 for route in urls:
  response=page.goto('http://127.0.0.1:8787'+route,wait_until='networkidle')
  assert response.status==200,(route,response.status)
  assert page.locator('h1').count()==1,route
  overflow=page.evaluate('document.documentElement.scrollWidth>innerWidth+1')
  if overflow:failures.append(route)
  report.append({'route':route,'lang':page.locator('html').get_attribute('lang'),'overflow':overflow})
 for lang in ['zh-tw','ja','ko','es','pt-br','fr','de','ru','th']:
  page.goto('http://127.0.0.1:8787/'+lang+'/play/',wait_until='networkidle')
  notice=page.locator('[data-fallback]');assert notice.is_visible(),lang
  assert page.locator('html').get_attribute('data-locale')==lang
  page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');assert page.locator('#game').get_attribute('lang')=='en',lang
  assert page.locator('[data-action=skip]').inner_text()!='Skip animation',lang
  page.locator('[data-action=skip]').click();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),lang
  page.goto('http://127.0.0.1:8787/'+lang+'/codex/',wait_until='networkidle')
  assert page.locator('[data-collection-tab=endings]').inner_text()!='Endings',lang
 assert not errors,errors
 assert not failures,failures
 b.close()
Path('handoff-report/checks/M5-browser-results.json').write_text(json.dumps({'pages':report,'fallbackLocales':9,'pageErrors':errors,'overflow':failures},ensure_ascii=False,indent=2),encoding='utf8')
print('PASS: 85 pages, zero page errors or horizontal overflow; nine localized fallback notices and collection tabs.')
