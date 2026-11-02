from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os

base = os.environ.get('SIMULATOR_BASE', 'http://127.0.0.1:4186')
out = Path('audit/auto-ads-20261103')
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    context = browser.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce')
    context.route('**/*google-analytics.com/**', lambda r:r.abort())
    context.route('**/*clarity.ms/**', lambda r:r.abort())
    context.route('**/*doubleclick.net/**', lambda r:r.abort())
    context.route('**/*googlesyndication.com/**', lambda r:r.abort())
    sdk_requests=[]
    def sdk(route):
        sdk_requests.append(route.request.url)
        route.fulfill(content_type='application/javascript',body="window.mockAutoLoaded=true;window.adsbygoogle.push=function(){window.mockManualPushes=(window.mockManualPushes||0)+1;};")
    context.route('**/pagead/js/adsbygoogle.js?*', sdk)
    context.route('**/api/ads/config',lambda r:r.fulfill(content_type='application/json',body='{"allowed":true,"personalized":false}'))
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base+'/zh-cn/',wait_until='networkidle')
    page.wait_for_function('window.mockAutoLoaded===true')
    assert page.evaluate('scrollY===0')
    assert len(sdk_requests)==1
    assert page.locator('.ad-controls,.ad-permission').count()==0
    page.locator('[data-placement="home-top"]').scroll_into_view_if_needed()
    page.wait_for_selector('[data-placement="home-top"] ins')
    assert len(sdk_requests)==1
    assert page.evaluate('window.adsbygoogle.requestNonPersonalizedAds===1')
    page.evaluate("localStorage.setItem('1in8billion:advertising-choice:v1',JSON.stringify({value:'deny',at:Date.now()}))")
    page.goto(base+'/zh-cn/',wait_until='networkidle')
    assert not page.locator('script[src*="adsbygoogle.js"]').count()
    page.evaluate('localStorage.clear()')
    before=len(sdk_requests)
    for suffix in ['?seed=private','#private']:
        page.goto(base+'/zh-cn/'+suffix,wait_until='networkidle')
        assert not page.locator('script[src*="adsbygoogle.js"]').count()
    assert len(sdk_requests)==before
    context.unroute('**/api/ads/config')
    context.route('**/api/ads/config',lambda r:r.fulfill(content_type='application/json',body='{"allowed":false}'))
    page.goto(base+'/zh-cn/',wait_until='networkidle')
    assert not page.locator('script[src*="adsbygoogle.js"]').count()
    context.unroute('**/api/ads/config')
    context.route('**/api/ads/config',lambda r:r.fulfill(content_type='application/json',body='{"allowed":true}'))
    page.goto(base+'/zh-cn/guides/quick-play/',wait_until='networkidle')
    page.wait_for_function('window.mockAutoLoaded===true')
    assert page.evaluate('scrollY===0')
    page.goto(base+'/zh-cn/privacy/',wait_until='networkidle')
    assert not page.locator('script[src*="adsbygoogle.js"]').count()
    assert page.locator('#advertisingPrivacyChoice').count()==1
    assert not errors, errors
    result={'base':base,'autoSdkBeforeScroll':True,'sharedSdkWithManualUnits':True,'noPermissionPopupOrAdSwitches':True,'priorOptOutRespected':True,'protectedRegionsBlocked':True,'privateUrlsBlocked':True,'privacyPageAdFree':True,'realGoogleRequests':0,'pageErrors':errors}
    (out/'browser-verification.json').write_text(json.dumps(result,indent=2),encoding='utf8')
    print(json.dumps(result))
    browser.close()
