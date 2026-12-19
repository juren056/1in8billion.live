"""Validate simulated slot lifecycle and layout against local dist only."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.async_api import async_playwright
from statistics import median
import asyncio, json, mimetypes

DIST = Path(__file__).resolve().parents[1] / "dist"
BASE = "https://1in8billion.live"

async def check(browser, surface, mode, gate):
    async with gate:
        page = await browser.new_page(viewport={"width":390,"height":844}, service_workers="block")
        page.set_default_timeout(6500)
        errors, hits = [], []
        page.on("pageerror",lambda e:errors.append(str(e)))
        await page.add_init_script("""
          window.metrics = []; window.shifts = [];
          window.gtag=(k,e,v)=>metrics.push([e,v]);
          new PerformanceObserver(list=>list.getEntries().filter(s=>!s.hadRecentInput)
            .forEach(s=>shifts.push(s.value))).observe({type:'layout-shift',buffered:true});
        """)
        if mode=="denied":
            await page.add_init_script("""localStorage.setItem("1in8billion:advertising-choice:v1",JSON.stringify({value:"deny",at:Date.now()}))""")
        async def serve(route):
            url=urlparse(route.request.url)
            if url.hostname=="pagead2.googlesyndication.com":
                hits.append("sdk")
                status = "unfilled" if mode=="unfilled" else "filled"
                await route.fulfill(content_type="application/javascript",body="""
                  window.adsbygoogle.push=()=>{
                    const ad=document.querySelector("ins:not([data-mock])");
                    ad.dataset.mock='1';
                    setTimeout(()=>ad.dataset.adStatus='"""+status+"""',100);
                  }
                """)
            elif url.hostname!="1in8billion.live":
                await route.fulfill(status=204)
            elif url.path=="/api/ads/config":
                if mode=="slow":
                    await asyncio.sleep(0.6)
                await route.fulfill(json={"allowed": mode!="off"})
            else:
                path=DIST/url.path.lstrip("/")
                if path.is_dir(): path/="index.html"
                if path.is_file() and path.resolve().is_relative_to(DIST):
                    if "story-locale-" in url.path or "countries." in url.path:
                        await asyncio.sleep(0.28)
                    await route.fulfill(path=path,content_type={".js":"application/javascript",".html":"text/html;charset=utf-8"}.get(path.suffix,mimetypes.guess_type(str(path))[0]))
                else: await route.fulfill(status=404)
        await page.route("**/*",serve)
        await page.goto(BASE+"/"+surface+"/")
        await page.wait_for_selector("#collection:not([aria-busy])",state="attached")
        await page.wait_for_timeout(820)
        cls = await page.evaluate("shifts.reduce((a,b)=>a+b,0)")
        await page.evaluate("shifts.length=0")
        await page.locator('[data-ad-placement=early-break]').evaluate("el=>el.scrollIntoView({block:'center'})")
        await page.wait_for_timeout(1500)
        events=await page.evaluate("metrics.filter(([name,p])=>p?.placement==='early-break').map(e=>e[0])")
        if mode in ["off","denied"]:
            assert not hits and not events,(mode,hits,events)
        else:
            expected=["slot_eligible","slot_requested","slot_unfilled" if mode=="unfilled" else "slot_filled"]
            if mode!="unfilled": expected.append("slot_viewable")
            assert events==expected,(mode,surface,events,errors)
            assert len(hits)==1
        assert not errors,errors
        after = await page.evaluate("shifts.reduce((a,b)=>a+b,0)")
        await page.close()
        return round(cls,4),round(after,4)

async def main():
    async with async_playwright() as pw:
        browser=await pw.chromium.launch()
        gate=asyncio.Semaphore(3)
        for surface in ["passport","codex"]:
            for mode in ["off","slow","filled","unfilled","denied"]:
                values=await asyncio.gather(*(check(browser,surface,mode,gate) for _ in range(3)))
                medians = [median(group) for group in zip(*values)]
                print(surface,mode,values,"median before and after scrolling",medians,flush=True)
                assert max(medians)<=0.1
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
