from playwright.sync_api import sync_playwright
from pathlib import Path
import json
import urllib.request,time
for attempt in range(120):
    try:
        urllib.request.urlopen('http://127.0.0.1:8787/release.json',timeout=1);break
    except Exception:time.sleep(.5)
base='http://127.0.0.1:8787';out=Path('handoff-report/screenshots');errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width,height in [(390,844),(1280,800)]:
        for lang,prefix in [('en',''),('zh-cn','/zh-cn')]:
            context=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce')
            context.route('**/*clarity.ms/**',lambda r:r.abort())
            context.route('**/*googlesyndication.com/**',lambda r:r.abort())
            context.route('**/*googletagmanager.com/**',lambda r:r.abort())
            page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base+prefix+'/play/?country=japan',wait_until='networkidle')
            page.wait_for_selector('[data-action=start]');page.locator('[data-action=start]').click()
            page.wait_for_selector('[data-stage=birth]')
            page.screenshot(path=str(out/f'birth-{width}-{lang}.png'))
            assert page.locator('.fate-deck article').count()==3
            page.locator('[data-action=advance]').click();page.locator('[data-action=wish-2]').click()
            page.wait_for_selector('[data-stage=title]');page.screenshot(path=str(out/f'chapter-title-{width}-{lang}.png'))
            page.locator('[data-action=advance]').click();page.wait_for_selector('[data-stage=reader]')
            page.screenshot(path=str(out/f'chapter-reader-{width}-{lang}.png'))
            captured_hook=False;hold_tested=False;safety=0
            while page.locator('#game').get_attribute('data-stage')!='ending' and safety<100:
                safety+=1;stage=page.locator('#game').get_attribute('data-stage')
                if stage=='reader':
                    if page.locator('[data-action=all]').count():page.locator('[data-action=all]').click()
                    page.locator('[data-action=advance]').click()
                elif stage=='choice':
                    button=page.locator('[data-choice="2"]')
                    if button.get_attribute('data-hold'):
                        if not hold_tested:
                            button.click();assert page.locator('#game').get_attribute('data-stage')=='choice'
                            button.focus();page.keyboard.down('Enter');page.wait_for_timeout(200);page.keyboard.up('Enter')
                            assert page.locator('#game').get_attribute('data-stage')=='choice'
                            hold_tested=True
                        button.focus();page.keyboard.down('Enter');page.wait_for_timeout(750);page.keyboard.up('Enter')
                        page.wait_for_selector('[data-stage=result]')
                    else:button.click()
                else:
                    if stage=='hook' and not captured_hook:
                        page.screenshot(path=str(out/f'chapter-hook-{width}-{lang}.png'));captured_hook=True
                    page.locator('[data-action=advance]').click()
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(width,lang,stage)
            assert safety<100
            page.screenshot(path=str(out/f'ending-{width}-{lang}.png'))
            data=page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1'))")
            assert len(data['lives'])==1 and len(data['lives'][0]['history'])==14
            page.reload(wait_until='networkidle');page.wait_for_selector('[data-action=start]')
            # Completed lives remain recorded; a new run is never silently started.
            assert len(page.evaluate("JSON.parse(localStorage.getItem('cisheng.v1')).lives"))==1
            context.close()
    assert not errors,errors
    print(json.dumps({'fullRuns':4,'widths':[390,1280],'locales':['en','zh-cn'],'keyHoldCancelAndCommit':True,'noOverflow':True,'pageErrors':errors}))
    browser.close()
