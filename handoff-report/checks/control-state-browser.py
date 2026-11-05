from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
base='http://127.0.0.1:8787'
for _ in range(100):
 try:urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception:time.sleep(.5)
rows=[];errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 for lang in ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']:
  for width in [320,390,1280]:
   c=browser.new_context(viewport={'width':width,'height':844},reduced_motion='no-preference')
   for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
   page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+('' if lang=='en' else '/'+lang)+'/');page.locator('.volume-tools>summary').click();page.wait_for_function('window.Snd && window.Snd.state.unlocked')
   music=page.locator('[data-audio=music]');sfx=page.locator('[data-audio=sfx]');soft=page.locator('button[data-soft]')
   assert music.get_attribute('data-state')=='on';music.click();assert music.get_attribute('data-state')=='off';assert music.get_attribute('aria-pressed')=='false'
   page.reload();page.locator('.volume-tools>summary').click();page.wait_for_function('window.Snd && window.Snd.state.unlocked');assert music.get_attribute('data-state')=='off'
   music.click();soft.click();assert soft.get_attribute('data-state')=='on';page.locator('.volume-tools>summary').click();assert music.get_attribute('data-state')=='muted';assert music.get_attribute('aria-pressed')=='true';assert page.locator('[data-soft-note]').is_visible()
   soft.click();page.locator('.volume-tools>summary').click();assert music.get_attribute('data-state')=='on';sfx.click();music.click();assert page.locator('.volume-tools>summary').get_attribute('data-state')=='off'
   for b in [music,sfx]:assert b.locator('[data-audio-state]').inner_text() in b.get_attribute('aria-label')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(lang,width)
   row={'lang':lang,'width':width,'persistedOff':True,'softMuteAndRestore':True,'bothOffSummary':True};rows.append(row)
   if (lang,width) in [('zh-cn',390),('de',1280)]:
    Path('handoff-report/screenshots/controls').mkdir(parents=True,exist_ok=True);page.screenshot(path=f'handoff-report/screenshots/controls/{lang}-{width}.png')
   c.close()
 browser.close()
assert not errors,errors
Path('handoff-report/checks/control-state-browser.json').write_text(json.dumps({'cases':rows,'errors':errors},indent=2)+'\n',encoding='utf-8')
print('33 localized responsive control cases passed: toggle, reload, soft mute and restore, names, no overflow; zero browser errors')
