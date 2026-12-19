"""Offline browser regression. Run after npm run build, with Playwright installed."""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import json, mimetypes

ROOT = Path(__file__).resolve().parents[1] / "dist"
HOST = "https://1in8billion.live"
KEY = "cisheng.sim.v1"


def run(browser):
    ctx = browser.new_context(viewport={"width":390, "height":844},
                              reduced_motion="reduce", service_workers="block")
    errors, blocked, requests, events = [], set(), [], []

    def serve(route):
        url = urlparse(route.request.url)
        path = url.path
        if url.hostname != "1in8billion.live":
            route.fulfill(status=204)
            return
        requests.append(path)
        if any(part in path for part in blocked):
            route.fulfill(status=503, body="offline")
            return
        if path == "/api/ads/config":
            route.fulfill(json={"allowed":False})
            return
        file = ROOT / path.lstrip("/")
        if file.is_dir():
            file /= "index.html"
        if file.is_file() and file.resolve().is_relative_to(ROOT):
            route.fulfill(path=file, content_type={"js":"application/javascript",
                          "html":"text/html;charset=utf-8"}.get(file.suffix[1:],mimetypes.guess_type(str(file))[0]))
        else:
            route.fulfill(status=404)

    ctx.route("**/*", serve)
    ctx.expose_function("captureEvent", lambda name, info: events.append((name,info)))
    ctx.add_init_script("""
        window.gtag=(kind,name,info)=>{if(kind==='event')window.captureEvent(name,info)};
        Object.defineProperty(navigator,'clipboard',{value:{writeText(){throw Error("denied")}}});
        Object.defineProperty(navigator,'share',{value(){throw new DOMException("cancel","AbortError")}});
        const original=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){
          if(window.simulateFull && k==='cisheng.sim.v1')throw new DOMException('full','QuotaExceededError');
          return original.call(this,k,v);
        };
    """)
    page = ctx.new_page()
    page.on("pageerror", lambda exc: errors.append((page.url,str(exc),exc.stack)))
    page.set_default_timeout(6000)
    def archive():
        return page.evaluate("key=>JSON.parse(localStorage.getItem(key))||{}", KEY)
    def active():
        return archive()["activeLife"]
    def go(suffix="", phase=None):
        page.goto(HOST + "/zh-cn/play/" + suffix, wait_until="domcontentloaded")
        if phase:
            page.wait_for_selector('[data-phase="'+phase+'"]')
    def click(act):
        page.locator('[data-act="'+act+'"]').last.click()
    def dialog():
        page.wait_for_selector('[role="dialog"]')
    daily = "?seed=D1.20261217"
    go(daily, "birth")
    run_id = active()["runId"]
    click("copy-seed")
    assert "D1.20261217" in page.locator("[data-seed-msg] textarea").input_value()
    assert any(n=="share_action" and e["outcome"]=="manual_copy" for n,e in events)
    click("begin-early")
    click("next-dec")
    dialog()
    original = active()
    decision = original["checkpoint"]["decision"]
    assert decision["id"] and original["age"] == 2
    page.keyboard.press("Escape")
    page.keyboard.press("1")
    assert active()["checkpoint"]["decision"] == decision and not active()["decisions"]
    page.reload()
    dialog()
    assert active()["runId"] == run_id and active()["checkpoint"]["decision"] == decision
    page.once("dialog", lambda d: d.dismiss())
    go("?seed=D1.20261218","play")
    dialog()
    assert active()["runId"] == run_id
    assert "D1.20261218" not in page.url
    page.once("dialog",lambda d:d.accept())
    go("?seed=D1.20261218","birth")
    assert archive()["parkedLives"][0]["checkpoint"]["decision"] == decision
    page.once("dialog",lambda d:d.accept())
    go(daily,"play")
    dialog()
    assert active()["runId"] == run_id
    page.locator('[data-dec-idx]:not(:disabled)').first.click()
    assert len(active()["decisions"]) == 1
    for _ in range(6):
        click("next-dec")
        dialog()
        if active()["age"]==9:
            page.reload()
            dialog()
            page.locator('[data-dec-idx="0"]').click()
            assert active().get("pet")
            break
        page.locator('[data-dec-idx]:not(:disabled),[data-act=skip-pause]').first.click()
    else:
        raise AssertionError("Age-9 prompt missing")
    click("exit-life")
    click("suspend")
    page.wait_for_selector("[data-phase=ready]")
    assert active()["checkpoint"]["paused"] and not archive().get("dailyRecords")
    click("resume-life")
    # Reading, starring and appending a note must keep the same journal entry in view.
    journal = page.locator(".log-list")
    choice = journal.locator(".kind-decision summary").last
    assert choice.locator("strong").inner_text()
    assert journal.locator(".kind-life strong").count()
    choice.focus()
    page.keyboard.press("Space")
    entry = choice.locator("..")
    assert entry.evaluate("el => el.open") and active()["checkpoint"]["paused"]
    idx = choice.get_attribute("data-toggle-log")
    star = journal.locator(f'[data-star="{idx}"]')
    star.focus()
    top = journal.evaluate("el => el.scrollTop")
    page.keyboard.press("Enter")
    assert star.get_attribute("aria-pressed") == "true"
    assert star.evaluate("el => el === document.activeElement")
    assert journal.evaluate("el => el.scrollTop") == top
    assert active()["bookmarks"][-1]["idx"] == int(idx)
    def position():
        return choice.evaluate("el => el.getBoundingClientRect().top - el.closest('ol').getBoundingClientRect().top")
    before_note = position()
    click("open-thought")
    note = "<b>日记</b> & 警报与宵禁"
    page.locator("#thought-input").fill(note)
    click("save-thought")
    assert abs(position() - before_note) <= 1 and entry.evaluate("el => el.open")
    assert note in journal.locator(".kind-thought .log-txt").first.inner_text()
    assert not journal.locator(".kind-thought strong").count()
    page.reload()
    page.wait_for_selector("[data-phase=play]")
    assert star.get_attribute("aria-pressed") == "true"
    star.press("Space")
    assert star.get_attribute("aria-pressed") == "false" and not active()["bookmarks"]
    click("exit-life")
    page.keyboard.press("Escape")
    assert active()["checkpoint"]["paused"]
    click("exit-life")
    page.once("dialog",lambda d:d.dismiss())
    click("abandon")
    assert active()["runId"] == run_id
    page.once("dialog",lambda d:d.accept())
    click("abandon")
    page.wait_for_selector("[data-phase=ready]")
    assert not archive().get("activeLife") and not archive().get("dailyRecords") and not archive()["lives"]
    click("restore-parked")
    assert active()["seedCode"] == "D1.20261218"
    before = archive()
    blocked.add("story-pack.")
    go("?resume=1")
    page.wait_for_selector("[data-retry]")
    assert archive()==before
    blocked.clear()
    page.locator("[data-retry]").click()
    page.wait_for_selector('[data-phase="birth"]')
    blocked.update(["story-locale-zh-cn.","story-locale-en."])
    go("?resume=1")
    page.wait_for_selector("[data-retry]")
    assert archive()==before
    blocked.remove("story-locale-en.")
    go("?resume=1","birth")
    assert "Start" in page.locator(".birth-continue").inner_text()
    blocked.clear()
    blocked.add("story-locale-en.")
    go("?resume=1","birth")
    assert "人生" in page.locator(".birth-continue").inner_text()
    blocked.clear()
    page.evaluate("window.simulateFull=true")
    click("begin-early")
    page.wait_for_selector("[data-save-error]")
    assert archive()==before
    page.evaluate("window.simulateFull=false")
    page.locator("[data-save-error] button").first.click()
    page.wait_for_selector("[data-phase=play]")
    click("toggle-auto")
    page.locator("[data-speed]").last.click()
    page.wait_for_selector('[data-phase=end]',timeout=38000)
    assert not archive().get("dailyRecords") and len(archive()["lives"])==1
    assert page.locator(".practice-tag").count() == 1
    click("native-share")
    page.wait_for_timeout(200)
    assert not page.locator("[data-seed-msg] textarea").count()
    assert not any(name=="share_action" and info["outcome"] in ("copied","shared") for name,info in events)
    assert any(name=="share_action" and info["outcome"]=="cancelled" for name,info in events)
    copied = page.locator('[data-act=copy-seed]').get_attribute("data-url")
    assert "#result=" in copied
    assert "D1." not in json.dumps(events)
    assert sum(name=="daily_life_complete" for name,_ in events)==1
    assert sum(name=="first_manual_choice" for name,_ in events)==1
    page.goto(copied)
    page.wait_for_selector("[data-phase=birth]")
    assert active().get("sharedResult")
    def complete_manually():
        click("begin-early")
        page.evaluate("""() => {
          for(let count=0;count<160 && !document.querySelector('[data-phase=end]');count++) {
            const btn = document.querySelector('[data-dec-idx]:not(:disabled), [data-act=skip-pause]') ||
              document.querySelector('[data-act=next-dec]');
            if(!btn)throw Error('Cannot continue');
            btn.click();
          }
        }""")
        page.wait_for_selector("[data-phase=end]")
    complete_manually()
    official = archive()["dailyRecords"]["20261218"]
    assert page.locator(".practice-tag").count() == 0
    assert "与分享者的结局差值" in page.locator("#game").inner_text()
    go("?seed=D1.20261218","birth")
    assert active()["dailyPractice"]
    complete_manually()
    assert archive()["dailyRecords"]["20261218"] == official
    assert page.locator(".practice-tag").count() == 1
    page.wait_for_timeout(150)
    assert [v["official"] for k,v in events if k=="daily_life_complete"] == [False,True,False]
    assert not errors,errors
    print(browser.browser_type.name, "passed - resume, switch, Esc, exit, packs, storage, automatic finish, share, events")
    ctx.close()


if __name__=="__main__":
    with sync_playwright() as pw:
        for engine in [pw.chromium, pw.webkit]:
            browser=engine.launch()
            run(browser)
            browser.close()
