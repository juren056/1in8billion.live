from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
base='http://127.0.0.1:8787';result={};errors=[]
with sync_playwright() as p:
 b=p.chromium.launch(headless=True)
 ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,reduced_motion='reduce')
 for pat in ['**/*clarity.ms/**','**/*googlesyndication.com/**','**/*googletagmanager.com/**']:ctx.route(pat,lambda r:r.abort())
 page=ctx.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base+'/play/',wait_until='networkidle');page.locator('[data-game-mode=quick]').click();page.reload(wait_until='networkidle')
 result['mode_survives_reload']=page.locator('[data-game-mode=quick]').get_attribute('aria-checked')=='true'
 page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]')
 result['birth_focus_continues']=page.locator('[data-action=advance]').evaluate('(n)=>document.activeElement===n')
 page.goto(base+'/fr/play/',wait_until='networkidle');page.locator('[data-game-mode=full]').click();page.locator('[data-action=start]').click();page.wait_for_selector('[data-stage=birth]')
 result['fallback_notice_has_visible_box']=page.locator('[data-fallback]').evaluate('''n=>{let r=n.getBoundingClientRect(),p=n.closest('.play-heading');return r.width>20&&r.height>10&&(!p||getComputedStyle(p).clipPath==='none')}''')
 page.locator('[data-action=advance]').click();page.locator('[data-wish-index="2"]').click();page.locator('[data-wish-confirm]').click()
 if page.locator('#game').get_attribute('data-stage')=='title':page.locator('[data-action=advance]').click()
 if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
 result['native_tab_lang']=page.locator('.tabs').evaluate("n=>n.closest('[lang]')?.lang")
 result['duplicate_reading_echoes']=page.evaluate('''()=>{let p=[...document.querySelectorAll('.rd-page>.rd-p')].map(n=>n.textContent).join(' ');return [...document.querySelectorAll('.rd-page [data-echo]')].filter(n=>p.includes(n.querySelector('p').textContent)).length}''')
 # Expand the card's existing context until it actually needs to scroll.
 page.locator('[data-action=advance]').click()
 if page.locator('.choice-context').count():page.locator('.choice-context summary').click()
 card=page.locator('.choice-card');result['card_scroll']=card.evaluate("n=>({height:n.clientHeight,scrollHeight:n.scrollHeight,touchAction:getComputedStyle(n).touchAction})")
 page.emulate_media(reduced_motion='no-preference');page.wait_for_function("document.documentElement.dataset.soft==='0'");page.locator('button[data-soft]').click();page.locator('.choice-options [data-choice="0"]').click()
 result['soft_survives_choice']=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).settings.soft===true")
 page.reload(wait_until='networkidle');result['soft_survives_reload']=page.locator('html').get_attribute('data-soft')=='1'
 result['errors']=errors;ctx.close();b.close()
print(json.dumps(result,ensure_ascii=True))
Path('handoff-report/checks/remaining-ui-'+('after' if '--after' in sys.argv else 'before')+'.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')

if '--after' in sys.argv:assert all(result[k] is True for k in ['mode_survives_reload','birth_focus_continues','fallback_notice_has_visible_box','soft_survives_choice','soft_survives_reload']) and result['native_tab_lang']=='fr' and not errors,result
