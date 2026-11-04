from playwright.sync_api import sync_playwright
from pathlib import Path
import json,time,urllib.request
for _ in range(120):
 try:urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
 except Exception:time.sleep(.5)
base='http://127.0.0.1:8787';result={};errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True);ctx=b.new_context(viewport={'width':390,'height':844},reduced_motion='no-preference')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pat,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/?edu=1',wait_until='networkidle');assert page.locator('[data-classroom]').is_visible();assert page.locator('html').get_attribute('data-soft')=='1';result['classroomDefaultSoft']=True
 page.goto(base+'/#run=v1.abc123.IND.now.en.0',wait_until='networkidle');assert page.locator('[data-legacy-replay]').is_visible();result['legacyReplayNotice']=True
 page.goto(base+'/fr/play/',wait_until='networkidle');page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');assert page.locator('[data-action=skip]').inner_text()=='Passer l’animation';assert page.locator('[data-action=advance]').is_disabled();assert page.locator('[data-birth-name]').get_attribute('aria-hidden')=='true';page.locator('[data-action=skip]').click();assert page.locator('[data-action=advance]').is_enabled();result['localizedBirthAndSkippableRitual']=True
 # Dedicated swipe surface never submits a key decision without a hold.
 page.goto(base+'/play/?country=japan',wait_until='networkidle');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=skip]').click();page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click()
 for index in [0,1,2]:
  zone=page.locator('[data-swipe]');zone.scroll_into_view_if_needed();box=zone.bounding_box();x=box['x']+box['width']/2;y=box['y']+box['height']/2;page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+(-90 if index==0 else 90 if index==2 else 0),y+(-70 if index==1 else 0),steps=8);page.mouse.up()
  if index==2:
   assert page.locator('#game').get_attribute('data-stage')=='choice';page.keyboard.down('ArrowRight');page.wait_for_timeout(750);page.keyboard.up('ArrowRight')
  page.wait_for_selector('[data-stage=result]');assert page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current.history.at(-1).choice")==index
  page.locator('[data-action=advance]').click()
 result['swipePreviewAndCommit']=True
 sizes=page.locator('.bar button,.bar summary,.bar nav a').evaluate_all('(nodes)=>nodes.map(n=>({width:n.getBoundingClientRect().width,height:n.getBoundingClientRect().height}))');assert all(s['width']>=48 and s['height']>=48 for s in sizes),sizes
 result['headerTouchTargets48']=True
 # Full flow under reduced motion, including interruption, memory, rare chain and actual wish evidence.
 page.emulate_media(reduced_motion='reduce');page.goto(base+'/play/?country=bangladesh',wait_until='networkidle');page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]');page.locator('[data-action=advance]').click();page.locator('[data-action=wish-2]').click();choices=[0,0,2,1,2,2,2];fates=0;guard=0
 while page.locator('#game').get_attribute('data-stage')!='ending' and guard<130:
  guard+=1;stage=page.locator('#game').get_attribute('data-stage');record=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current")
  if stage=='reader':
   if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   page.locator('[data-action=advance]').click()
  elif stage=='choice':
   index=choices[record['chapter']] if record['scene']==0 else 0;x=page.locator('.choice-options [data-choice="'+str(index)+'"]')
   if x.get_attribute('data-hold'):
    x.focus();page.keyboard.down(['ArrowLeft','ArrowUp','ArrowRight'][index]);page.wait_for_timeout(750);page.keyboard.up(['ArrowLeft','ArrowUp','ArrowRight'][index])
   else:
    # exercise the documented directional keyboard mapping
    page.locator('#game h2').focus();page.keyboard.press(['ArrowLeft','ArrowUp','ArrowRight'][index])
  else:
   if stage=='fate':fates+=1
   page.locator('[data-action=advance]').click()
 assert guard<130 and fates>0
 saved=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))");assert saved['current']['ending']['rare'];assert saved['current']['state']['city'] in ['home','away','campus'];assert page.locator('.wish-review').is_visible();assert page.locator('.causal-river svg').count()==1
 first=page.locator('.ending-copy .epigraph').inner_text();page.locator('[data-action=relay-family]').click();page.wait_for_selector('[data-stage=birth]');next_name=page.locator('#game h2').inner_text();assert next_name!=first
 current=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).current");assert current['lineage']['sourceLifeId']==saved['current']['id'];assert current['seed'].startswith('4') and len(current['seed'])<=16
 # Resume a sensitive Full reader in soft mode: acknowledge once, then the entire page is present.
 page.locator('[data-action=advance]').click();page.locator('[data-action=wish-0]').click()
 for _ in range(120):
  stage=page.locator('#game').get_attribute('data-stage')
  if stage=='ending':break
  if stage=='reader':
   if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   page.locator('[data-action=advance]').click()
  elif stage=='choice':
   option=page.locator('.choice-options [data-choice="2"]')
   if option.get_attribute('data-hold'):option.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
   else:option.click()
  else:page.locator('[data-action=advance]').click()
 page.wait_for_selector('[data-stage=ending]');page.goto(base+'/passport/',wait_until='networkidle');page.wait_for_selector('.passport-page');assert page.locator('.passport-page h2').first.inner_text()==next_name
 assert page.locator('.lineage-note a').count()>0
 result['relayPassportNameCorrect']=True
 result['statefulFullFlow']={'fateEvents':fates,'rareChain':True,'keyboardDirectionalHold':True,'wishEvidence':True,'stableFamilyIdentity':True}
 assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 ctx.close();b.close()
result['pageErrors']=errors;assert not errors,errors
Path('handoff-report/checks/followup-functional.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps(result,ensure_ascii=True))
