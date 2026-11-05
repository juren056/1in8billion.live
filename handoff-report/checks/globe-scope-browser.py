from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,time,urllib.request
base='http://127.0.0.1:8787';rows=[];errors=[]
for _ in range(100):
 try:urllib.request.urlopen(base+'/release.json',timeout=1);break
 except Exception:time.sleep(1)
instrument="""window.pageMarker=Math.random();window.lobbyDraws=0;const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(...args){const ctx=get.apply(this,args);if(this.id==='globe'&&ctx&&!ctx.audit){ctx.audit=true;const clear=ctx.clearRect.bind(ctx);ctx.clearRect=(...a)=>{window.lobbyDraws++;return clear(...a)}}return ctx};"""
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 def fresh(width):
  c=b.new_context(viewport={'width':width,'height':844},reduced_motion='no-preference');c.add_init_script(instrument)
  for pattern in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pattern,lambda r:r.abort())
  pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));return c,pg
 def stopped(pg):
  expect(pg.locator('#globe')).to_be_hidden();pg.wait_for_timeout(250);n=pg.evaluate('lobbyDraws');pg.wait_for_timeout(1900);assert pg.evaluate('lobbyDraws')==n
 for prefix in ['', '/zh-cn']:
  for width in [390,1280]:
   for route in ['/play/','/passport/','/codex/','/about/']:
    c,pg=fresh(width);pg.goto(base+prefix+route);pg.wait_for_load_state('networkidle');stopped(pg);assert pg.evaluate('lobbyDraws')==0;rows.append({'direct':prefix+route,'width':width,'lobbyHidden':True});c.close()
   for target in ['play','passport']:
    c,pg=fresh(width);pg.goto(base+prefix+'/');pg.wait_for_function('lobbyDraws>2');expect(pg.locator('#globe')).to_be_visible();marker=pg.evaluate('pageMarker')
    if target=='play':
     pg.locator('#s-home a[href$="play/?start=1"]').click();expect(pg.locator('#game')).to_have_attribute('data-stage','birth');expect(pg.locator('.birth-globe')).to_be_visible()
    else:
     if width<900:
      pg.locator('.site-menu summary').click();pg.locator('.site-menu a[href$="/passport/"]').click()
     else:pg.locator('.primary-nav a[href$="/passport/"]').click()
     pg.wait_for_url('**/passport/')
    assert marker==pg.evaluate('pageMarker');stopped(pg)
    pg.locator('button[data-soft]').click();pg.locator('button[data-soft]').click();stopped(pg)
    if target=='play' and prefix=='/zh-cn' and width==1280:
     Path('handoff-report/screenshots/globe-scope').mkdir(parents=True,exist_ok=True);pg.screenshot(path='handoff-report/screenshots/globe-scope/birth-1280.png')
    pg.go_back();pg.wait_for_function('document.documentElement.dataset.page==="home"&&lobbyDraws>2');expect(pg.locator('#globe')).to_be_visible();rows.append({'transition':prefix+'/'+target,'width':width,'sameDocument':True,'lobbyHiddenAndStopped':True,'softToggleDoesNotRestart':True,'homeBackRestored':True});c.close()
 b.close()
assert not errors,errors
Path('handoff-report/checks/globe-scope-browser.json').write_text(json.dumps(rows,indent=2)+'\n',encoding='utf-8');print('PASS',len(rows),'direct/transition cases; no page errors')
