from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
for attempt in range(120):
 try:urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
 except Exception:time.sleep(.5)
base='http://127.0.0.1:8787';results={};errors=[]
axe=Path('C:/Users/lenovo/AppData/Local/npm-cache/_npx/ffe2131771d88588/node_modules/axe-core/axe.min.js').read_text(encoding='utf8')
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='no-preference')
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**','**/*doubleclick.net/**']:
  ctx.route(pattern,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("""window.__audioStarts=0;const Orig=window.AudioContext;if(Orig)window.AudioContext=new Proxy(Orig,{construct(t,args){window.__audioStarts++;return Reflect.construct(t,args);}});""")
 page.goto(base+'/?edu=1',wait_until='networkidle');assert page.locator('[data-classroom]').is_visible()
 assert page.evaluate('window.__audioStarts')==0
 page.locator('.hero h1').click();page.wait_for_function('window.Snd?.state.unlocked');assert page.evaluate('window.__audioStarts')==1
 s=page.evaluate('window.Snd.state');assert s['music']==.5 and s['sfx']==.8 and s['musicOn'] and s['sfxOn'],s
 # Clicking ordinary content must never toggle soft mode.
 assert page.locator('html').get_attribute('data-soft')=='0'
 page.locator('button[data-audio=music]').click();assert page.evaluate('!window.Snd.state.musicOn')
 page.locator('button[data-soft]').click();assert page.evaluate('window.Snd.state.soft')
 page.reload(wait_until='networkidle');assert page.locator('button[data-audio=music]').get_attribute('aria-pressed')=='false'
 assert page.locator('html').get_attribute('data-soft')=='1'
 assert page.evaluate("localStorage.getItem('cisheng:soft')===null")
 page.locator('button[data-soft]').click();page.locator('.volume-tools summary').click();page.locator('[data-volume=sfx]').fill('25');page.locator('[data-volume=sfx]').dispatch_event('input')
 page.wait_for_function('window.Snd?.state.sfx===.25');assert page.evaluate("JSON.parse(localStorage.getItem('cisheng:audio-v2')).sfx===.25")
 results['audio']={'noContextBeforeGesture':True,'defaults50and80':True,'separateMuteRetained':True,'volumeRetained':True,'softRetainedInSingleProgressKey':True}
 page.goto(base+'/play/',wait_until='networkidle');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click()
 for i in range(7):
  x=page.locator('[data-choice="0"]')
  if x.get_attribute('data-hold'):
   x.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
  else:x.click()
  page.locator('[data-action=advance]').click()
 page.wait_for_selector('[data-stage=ending]');assert page.locator('[data-action^=relay-]').count()==3
 ending_progress=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))");before_name=page.locator('.ending-copy .epigraph').inner_text()
 for kind in ['family','friend']:
  page.locator('[data-action=relay-'+kind+']').click();page.wait_for_selector('[data-stage=birth]');assert page.locator('#game h2').inner_text()!=before_name
  assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives.length")==1
  page.evaluate("p=>localStorage.setItem('cisheng.v1',JSON.stringify(p))",ending_progress);page.goto(base+'/play/',wait_until='networkidle');page.locator('[data-action=resume]').click();page.wait_for_selector('[data-stage=ending]')
 page.locator('[data-action=relay-stranger]').click();page.wait_for_selector('[data-stage=birth]')
 original=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current");assert original['relay']['kind']=='stranger';assert len(original['seed'])<=16
 assert len(page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives"))==1
 note=page.locator('.relay-note').inner_text();seed=original['seed']
 page.goto(base+'/play/?seed='+seed,wait_until='networkidle');page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');assert page.locator('.relay-note').inner_text()==note
 results['relay']={'threeTypes':True,'completedLifeRetained':True,'challengeKeepsSourceObject':True}
 # Run axe on all four shell types and the active reader/choice/ending views.
 audits=[]
 for route in ['/','/play/','/codex/','/passport/','/zh-cn/']:
  page.goto(base+route,wait_until='networkidle');page.add_script_tag(content=axe)
  r=page.evaluate("async()=>{const r=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21aa']}});return r.violations.map(v=>({id:v.id,impact:v.impact,nodes:v.nodes.map(n=>n.target)}));}")
  audits.append({'route':route,'violations':r})
 results['axe']=audits
 results['pageErrors']=errors
 Path('handoff-report/lighthouse/axe-and-behavior.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
 assert not errors,errors
 ctx.close()
 # A returning browser's exact old worker must clear old caches and unregister after normal navigation.
 ctx=b.new_context();page=ctx.new_page()
 for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:
  ctx.route(pattern,lambda r:r.abort())
 old=Path('sw.js').read_text(encoding='utf8')
 ctx.route('**/sw.js',lambda r:r.fulfill(status=200,content_type='application/javascript',headers={'Cache-Control':'no-store','ETag':'"test-old-v1"'},body=old))
 page.goto(base+'/',wait_until='networkidle');page.evaluate("async()=>{await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});await navigator.serviceWorker.ready;await caches.open('1in8billion-live-v1');await caches.open('born-somewhere-older');await caches.open('unrelated-app');}")
 assert any(w.evaluate('typeof CACHE')=='string' for w in ctx.service_workers),'exact old v1 worker must be installed'
 ctx.unroute('**/sw.js');page.reload(wait_until='networkidle')
 for _ in range(100):
  if page.evaluate("async()=>!(await navigator.serviceWorker.getRegistrations()).length"):break
  page.wait_for_timeout(100)
 assert page.evaluate("async()=>!(await navigator.serviceWorker.getRegistrations()).length"),'old worker must upgrade after ordinary reload'
 keys=page.evaluate('caches.keys()');assert 'unrelated-app' in keys and not any(k.startswith(('1in8billion','born-somewhere')) for k in keys),keys
 results['workerUpdate']='one normal reload'
 results['oldCacheCleared']=True
 ctx.close();b.close()
Path('handoff-report/lighthouse/axe-and-behavior.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(results,ensure_ascii=False))

assert not [v for a in results['axe'] for v in a['violations'] if v['impact'] in ['serious','critical']],results['axe']
