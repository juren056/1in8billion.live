from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json,time
base='http://127.0.0.1:8787';rows=[];errors=[]
out=Path('handoff-report/screenshots/omission-repairs');out.mkdir(parents=True,exist_ok=True)
instrument="""window.auditPage=Math.random();window.auditContexts=[];window.auditCues=[];window.auditOsc=0;const AC=window.AudioContext;window.AudioContext=class extends AC{constructor(...args){super(...args);window.auditContexts.push(this)}createOscillator(){const o=super.createOscillator(),start=o.start.bind(o);o.start=(...a)=>{window.auditOsc++;return start(...a)};return o}};let snd;Object.defineProperty(window,'Snd',{configurable:true,get(){return snd},set(api){snd=api;const play=api.play;api.play=(name,...args)=>{window.auditCues.push(name);return play(name,...args)}}});"""
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 def context(width=390):
  c=browser.new_context(viewport={'width':width,'height':844},reduced_motion='no-preference');c.add_init_script(instrument)
  for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));return c,page
 for lang in ['en','zh-cn','zh-tw','ja','ko','es','pt-br','fr','de','ru','th']:
  prefix='' if lang=='en' else '/'+lang;c,page=context();page.goto(base+prefix+'/');marker=page.evaluate('window.auditPage');assert page.evaluate('auditContexts.length')==0
  page.locator('#s-home a[href$="play/?start=1"]').click();expect(page.locator('#game')).to_have_attribute('data-stage','birth');assert marker==page.evaluate('window.auditPage');page.wait_for_function('window.Snd?.state.unlocked&&auditContexts[0]?.state=="running"');assert page.evaluate('auditOsc>0');assert 'riser' in page.evaluate('auditCues');assert '/play/' in page.url;assert page.locator('link[rel=canonical]').get_attribute('href').endswith(prefix+'/play/');assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if lang not in ['en','zh-cn']:assert page.locator('[data-fallback]').is_visible()
  if lang=='zh-cn':page.screenshot(path=str(out/'cold-home-birth-390.png'))
  rows.append({'entry':lang,'sameDocument':True,'runningContext':True,'scheduledOscillators':True,'riser':True});c.close()
 c,page=context();c.add_init_script('localStorage.setItem("cisheng:audio-v2",JSON.stringify({music:.5,sfx:.8,musicOn:false,sfxOn:false}))');page.goto(base+'/');page.locator('#s-home a[href$="play/?start=1"]').click();expect(page.locator('#game')).to_have_attribute('data-stage','birth');assert page.evaluate('Snd.state.musicOn===false&&Snd.state.sfxOn===false&&auditOsc===0');rows.append({'mutedPreferencesRetained':True});c.close()
 c,page=context();page.goto(base+'/play/?start=1');assert page.evaluate('auditContexts.length===0');page.locator('[data-action=start]').click();expect(page.locator('#game')).to_have_attribute('data-stage','birth');assert page.evaluate('auditContexts[0].state')=='running';rows.append({'directLinkRequiresRealGesture':True});c.close()
 for lang,width,mode in [('en',1280,'full'),('zh-cn',390,'full'),('en',390,'quick'),('zh-cn',1280,'quick')]:
  prefix='' if lang=='en' else '/'+lang;c,page=context(width);page.goto(base+prefix+'/play/?country=japan');page.locator('[data-game-mode='+mode+']').click();page.locator('[data-action=start]').click();page.locator('[data-action=skip]').click();stages=[];music=[];motto=None
  for step in range(150):
   stage=page.locator('#game').get_attribute('data-stage');stages.append(stage);phase=page.evaluate('Snd.phase');music.append({'stage':stage,'phase':phase})
   if stage not in ['birth','wish','ending']:assert phase==('crisis' if stage=='choice' and page.locator('[data-choice][data-hold]').count() else 'life'),(stage,phase)
   if stage=='ending':
    assert phase=='ending';page.wait_for_timeout(5100);motto=page.locator('.epi').inner_text();assert motto in json.loads(Path('content/story/'+('zh-cn' if lang=='zh-cn' else 'en')+'/chapters.json').read_text(encoding='utf-8'))['chapters'][6]['options'];assert 'edition=2' in page.locator('.poster-challenge').get_attribute('href');page.screenshot(path=str(out/f'ending-{lang}-{width}.png'));break
   if stage=='wish':page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click()
   elif stage=='reader' and page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
   elif stage=='choice':
    current=page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).current');ch=current['chapter'];index=2 if current['scene']==1 or ch==3 else 1 if ch in [2,4,5] else 0;b=page.locator('[data-choice="'+str(index)+'"]').first
    if b.get_attribute('data-hold'):b.focus();page.keyboard.down('Enter');page.wait_for_timeout(720);page.keyboard.up('Enter')
    else:b.click()
   else:
    if stage in ['title','hook']:assert page.locator('.reveal-letter').count()>0
    page.locator('[data-action=advance]').click()
  else:raise AssertionError('did not finish')
  cues=page.evaluate('auditCues');assert 'constellation' in cues and 'unlock' in cues
  if mode=='full':assert 'chapter' in cues and 'hook' in cues
  page.locator('.end-dock a[href$="/passport/"]').click();page.locator('.pp-grid .stamp').first.wait_for();page.wait_for_timeout(1900);assert page.locator('.stamp.slam').count()==9;assert page.evaluate('auditCues.filter(x=>x=="stamp").length')==9;assert page.evaluate('Snd.phase')=='passport';places=page.locator('.pp-grid .stamp small').all_text_contents();assert len(set(places))>=2,places;page.screenshot(path=str(out/f'passport-{lang}-{width}.png'));page.reload();page.locator('.pp-grid .stamp').first.wait_for();assert page.locator('.stamp.slam').count()==0;assert page.locator('.stamp-activate').count()==0;page.locator('[data-export]').click();assert page.locator('#passport-code').input_value().startswith('CS1.');page.locator('[data-import]').click();page.locator('dialog [data-merge]').click();assert page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).lives.length')==1;assert page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).lives[0].presentation')==2;rows.append({'mode':mode,'lang':lang,'width':width,'music':music,'motto':motto,'places':places,'stampOnce':True,'exportImportPreserved':True,'cues':sorted(set(cues))});c.close()
 browser.close()
assert not errors,errors
Path('handoff-report/checks/omission-repairs-browser.json').write_text(json.dumps({'cases':rows,'errors':errors},ensure_ascii=False,indent=2)+'\n',encoding='utf-8');print(str(len(rows))+' cases passed: all-language first start, mute, direct link, Full/Quick music and ending, new stamps only and actual places; zero browser errors')
