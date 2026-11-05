from playwright.sync_api import sync_playwright,expect
from pathlib import Path
import json
base='http://127.0.0.1:8787';rows=[];errors=[]
Path('handoff-report/screenshots/birth-effects').mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True)
 def setup(effect,width=390,reduced='no-preference',fail=False):
  c=browser.new_context(viewport={'width':width,'height':844},reduced_motion=reduced)
  last='cards' if effect!='cards' else 'stars'
  c.add_init_script('if(!localStorage.getItem("cisheng:birth-effects-v1"))localStorage.setItem("cisheng:birth-effects-v1",'+json.dumps(json.dumps({'last':last,'bag':[effect],'lifeId':'previous'}))+');')
  for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:c.route(pat,lambda r:r.abort())
  if fail:c.route('**/photography/reflection-*',lambda r:r.abort())
  page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)));page.goto(base+'/zh-cn/play/?country=japan');page.locator('[data-game-mode=quick]').click();page.locator('[data-action=start]').click();expect(page.locator('#game')).to_have_attribute('data-stage','birth');expect(page.locator('#game')).to_have_attribute('data-birth-effect',effect);return c,page
 for effect in ['stars','cards','moments']:
  for width in [390,1280]:
   c,page=setup(effect,width);advance=page.locator('[data-action=advance]');assert advance.is_disabled();page.wait_for_timeout(1800)
   if effect=='moments':assert page.locator('.birth-moments img').count()==3;assert page.locator('.birth-moments img').evaluate_all('(imgs)=>imgs.some(i=>i.complete&&i.naturalWidth>0)')
   if effect=='cards':assert page.locator('.fate.dealt').count()==3
   page.screenshot(path=f'handoff-report/screenshots/birth-effects/{effect}-{width}-during.png');expect(advance).to_be_enabled(timeout=9000);assert page.locator('.fate.revealed').count()==3;assert page.locator('.birth-moments').count()==0;assert page.locator('[data-action=skip]').is_hidden();assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
   if width==390:page.screenshot(path=f'handoff-report/screenshots/birth-effects/{effect}-{width}-complete.png')
   page.locator('[data-action=advance]').click();expect(page.locator('#game')).to_have_attribute('data-stage','wish');page.locator('[data-wish-index="0"]').click();page.locator('[data-wish-confirm]').click();expect(page.locator('#game')).to_have_attribute('data-stage','choice');rows.append({'effect':effect,'width':width,'naturalCompleteAndContinue':True});c.close()
  for mode in ['skip','soft-during','reduced']:
   c,page=setup(effect,reduced='reduce' if mode=='reduced' else 'no-preference')
   if mode=='skip':page.locator('[data-action=skip]').click()
   elif mode=='soft-during':page.locator('button[data-soft]').click()
   expect(page.locator('[data-action=advance]')).to_be_enabled();assert page.locator('.birth-moments').count()==0;assert page.locator('.fate.revealed').count()==3;rows.append({'effect':effect,'mode':mode,'complete':True});c.close()
 c,page=setup('moments',fail=True);expect(page.locator('[data-action=advance]')).to_be_enabled(timeout=9000);rows.append({'effect':'moments','failedImagesDoNotBlock':True});c.close()
 c,page=setup('cards');before=page.locator('#game').get_attribute('data-birth-effect');seed=page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).current.seed');page.reload();page.locator('[data-action=resume]').click();expect(page.locator('#game')).to_have_attribute('data-birth-effect',before);assert seed==page.evaluate('JSON.parse(localStorage.getItem("cisheng.v1")).current.seed');rows.append({'refreshSameLifeEffectAndSeed':True});c.close();browser.close()
assert not errors,errors
Path('handoff-report/checks/birth-effects-browser.json').write_text(json.dumps({'cases':rows,'errors':errors},indent=2)+'\n',encoding='utf-8');print(str(len(rows))+' browser cases passed; three natural openings at both widths, skip, soft/reduced mode, failed photos, same-life refresh; zero errors')
