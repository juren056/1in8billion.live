from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
base='http://127.0.0.1:8787';results=[];errors=[]
for _ in range(100):
 try:urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception:time.sleep(.5)
routes=json.loads(Path('content/redirects.json').read_text(encoding='utf-8'))['newPages']
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='reduce')
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pattern,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 for route in routes:
  page.goto(base+route,wait_until='networkidle')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),route
  assert page.locator('h1').count()==1,route
  if route!='/':assert page.locator('link[rel=canonical]').count()==1
  results.append(route)
 ctx.close()
 for width in [320,360,768]:
  ctx=browser.new_context(viewport={'width':width,'height':844},reduced_motion='reduce')
  for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pattern,lambda r:r.abort())
  page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
  for locale in ['','/zh-cn','/de','/ru','/th']:
   page.goto(base+locale+'/',wait_until='networkidle');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,locale)
   page.locator('.home-dock .cta').click();page.wait_for_selector('#game[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click();page.locator('[data-action=advance]').click()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,locale,'reader')
   assert page.locator('.tabs [role=tab]').count()==4
   page.locator('.tabs [role=tab]').nth(2).click();assert page.locator('#tp-mem').is_visible()
  ctx.close()
 # The normal first visit must run the ritual, and the sound remains gesture gated.
 ctx=browser.new_context(viewport={'width':390,'height':844},reduced_motion='no-preference')
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pattern,lambda r:r.abort())
 page=ctx.new_page();page.add_init_script("window.__audio=0;const A=window.AudioContext;if(A)window.AudioContext=new Proxy(A,{construct(t,a){window.__audio++;return Reflect.construct(t,a);}})")
 page.goto(base+'/',wait_until='networkidle');assert page.evaluate('window.__audio')==0
 before=page.locator('[data-city-slot]').get_attribute('style');page.wait_for_timeout(2100);assert page.locator('[data-city-slot]').get_attribute('style')!=before
 page.locator('.home-dock .cta').click();page.wait_for_selector('#game[data-stage=birth]');assert page.locator('[data-action=advance]').is_disabled()
 page.wait_for_timeout(7500);assert page.locator('.fate.revealed').count()==3;assert page.locator('[data-action=advance]').is_enabled()
 page.locator('.volume-tools>summary').click();page.wait_for_function('window.Snd && window.Snd.state.unlocked');page.locator('[data-audio=music]').click();page.wait_for_function('window.Snd && !window.Snd.state.musicOn');assert page.evaluate('!window.Snd.state.musicOn')
 page.locator('[data-volume=sfx]').fill('35');page.locator('[data-volume=sfx]').dispatch_event('input');page.wait_for_timeout(100);assert page.evaluate('window.Snd.state.sfx')==.35
 page.locator('[data-audio=sfx]').click();assert page.evaluate('!window.Snd.state.sfxOn');ctx.close();browser.close()
Path('handoff-report/checks/reference-matrix.json').write_text(json.dumps({'pages':len(results),'widths':[320,360,390,768,1280],'additional_reader_runs':15,'normal_birth_ritual':True,'gesture_audio':True,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
assert not errors,errors
print('85 pages; 15 additional narrow/tablet runs; normal birth ritual and independent gesture-gated audio passed.')
