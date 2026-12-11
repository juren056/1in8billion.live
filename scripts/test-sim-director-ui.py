"""Local QBN browser checks. Requires Python Playwright and Chrome; no production writes."""
import argparse
import json
import pathlib
import re
import subprocess
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--base', default='http://127.0.0.1:4186')
parser.add_argument('--output', default='handoff-report/qbn-director-20261212/browser')
args = parser.parse_args()
out = pathlib.Path(args.output)
out.mkdir(parents=True, exist_ok=True)
fixture_code = """
import fs from 'node:fs';
import {createNewLife} from './site/js/sim-engine.js';
import {setSimLocalePack} from './site/js/sim-i18n.js';
const english=JSON.parse(fs.readFileSync('content/data/story-locales/en.json','utf8'));
setSimLocalePack('en',english,english);
const {countries}=JSON.parse(fs.readFileSync('content/data/world-countries.json','utf8'));
const pack=JSON.parse(fs.readFileSync('content/data/story-pack.json','utf8'));
const birth=createNewLife({countries,options:{seed:42,forcedCountryId:'JPN'}});
const craft=structuredClone(JSON.parse(JSON.stringify(birth)));
craft.age=23;craft.tracks.craft=3;craft.activeArcTag='craft';craft.hobby.level=2;craft.stats.health=100;
craft.askedDecisions=pack.decisions.filter(d=>d.id!=='track_craft_commission').map(d=>d.storeId||d.id);
const check=structuredClone(craft);check.age=16;check.tracks={academic:3};check.activeArcTag='academic';check.stats.knowledge=70;
check.askedDecisions=pack.decisions.filter(d=>d.id!=='track_academic_olympiad').map(d=>d.storeId||d.id);
console.log(JSON.stringify({birth,craft,check}));
"""
fixtures = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', fixture_code], encoding='utf-8'))
rows = []
errors = []


def context(browser, width=390, active=None, lives=None):
    ctx = browser.new_context(viewport={'width': width, 'height': 844}, reduced_motion='reduce')
    ctx.route('**/*', lambda route: route.continue_() if route.request.url.startswith(args.base) else route.abort())
    archive = {'v': 1, 'lives': lives or [], 'settings': {'soft': True}}
    if active:
        archive['activeLife'] = active
    ctx.add_init_script('localStorage.setItem("cisheng.sim.v1",' + json.dumps(json.dumps(archive)) + ');')
    page = ctx.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    return ctx, page


def go(page, route):
    page.goto(args.base + route)
    page.wait_for_load_state('networkidle')


def valid_text(page):
    text = page.locator('#game').inner_text()
    assert not re.search(r'undefined|\b(?:ui|data)\.[a-zA-Z]|\{(?:v\d+|name|country|hobby|friend|spouse)\}', text), text
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), 'Horizontal overflow'


def passed(name):
    rows.append({'name': name, 'passed': True})
    print('PASS ' + name, flush=True)
    (out / 'checks.json').write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding='utf-8')


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel='chrome', headless=True)
    try:
        completed_lives = []
        for index, locale in enumerate(['en', 'zh-cn', 'zh-tw', 'ja', 'ko', 'es', 'pt-br', 'fr', 'de', 'ru', 'th']):
            prefix = '' if locale == 'en' else '/' + locale
            ctx, page = context(browser, 320 if index % 2 else 390)
            go(page, prefix + '/play/?seed=' + fixtures['birth']['seedCode'])
            page.locator('#game[data-phase="birth"]').wait_for()
            valid_text(page)
            page.locator('[data-act="begin-life"]').click()
            for guard in range(100):
                phase = page.locator('#game').get_attribute('data-phase')
                if phase == 'end':
                    break
                options = page.locator('.dec-btn:not([disabled])')
                if options.count():
                    modal = page.locator('.modal-box')
                    assert modal.evaluate('e=>e.getBoundingClientRect().height<=innerHeight*.85+2')
                    assert page.locator('.dec-btn').first.evaluate('e=>e.getBoundingClientRect().height>=44')
                    options.first.click()
                elif page.locator('[data-act="skip-pause"]').count():
                    page.locator('[data-act="skip-pause"]').click()
                else:
                    page.locator('[data-act="next-dec"]').click()
                valid_text(page)
            assert page.locator('#game').get_attribute('data-phase') == 'end', locale
            if locale in ['en', 'zh-cn', 'ja']:
                page.screenshot(path=str(out / ('ending-' + locale + '.png')), full_page=True)
            assert page.locator('.bio-card').inner_text()
            if locale == 'en':
                completed_lives = page.evaluate('JSON.parse(localStorage.getItem("cisheng.sim.v1")).lives')
            passed(locale + ': mobile birth, decisions, complete life and ending')
            ctx.close()

        for locale in ['en', 'zh-cn', 'zh-tw', 'ja', 'ko', 'es', 'pt-br', 'fr', 'de', 'ru', 'th']:
            prefix = '' if locale == 'en' else '/' + locale
            ctx, page = context(browser, 320, lives=completed_lives)
            for route in ['/', '/codex/', '/passport/']:
                go(page, prefix + route)
                surface = page.locator('#collection') if route != '/' else page.locator('main')
                assert surface.inner_text().strip()
                assert not re.search(r'\b(?:ui|data)\.[a-zA-Z]|undefined', surface.inner_text())
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), locale + route
            passed(locale + ': home, codex and passport load with an existing life')
            ctx.close()

        ctx, page = context(browser, 320, fixtures['craft'])
        go(page, '/zh-cn/play/?resume=1')
        page.locator('[data-act="next-dec"]').click()
        locked = page.locator('.dec-btn').first
        assert locked.is_disabled()
        assert locked.get_attribute('aria-disabled') == 'true'
        assert page.locator('.dec-tag.is-lock').inner_text()
        before = page.evaluate('localStorage.getItem("cisheng.sim.v1")')
        page.keyboard.press('1')
        assert page.locator('.dec-btn').first.is_disabled()
        assert page.evaluate('localStorage.getItem("cisheng.sim.v1")') == before
        assert page.locator('.modal-title').evaluate('e=>getComputedStyle(e).outlineStyle==="none"')
        valid_text(page)
        page.screenshot(path=str(out / 'locked-320px.png'), full_page=True)
        page.keyboard.press('Escape')
        assert page.locator('[role="dialog"]').count() == 0
        passed('320px locked choice rejects number key; Escape closes modal')
        ctx.close()

        unlocked = json.loads(json.dumps(fixtures['craft']))
        unlocked['hobby']['level'] = 3
        ctx, page = context(browser, 1280, unlocked)
        go(page, '/de/play/?resume=1')
        page.locator('[data-act="next-dec"]').click()
        assert not page.locator('.dec-btn').first.is_disabled()
        assert page.locator('.dec-tag.is-special').count()
        assert page.locator('.track-pill').inner_text()
        page.screenshot(path=str(out / 'unlocked-desktop.png'), full_page=True)
        passed('desktop: hobby threshold unlocks choice and localized track tag')
        ctx.close()

        ctx, page = context(browser, 390, fixtures['check'])
        go(page, '/fr/play/?resume=1')
        page.locator('[data-act="next-dec"]').click()
        assert page.locator('.dec-tag.is-check').count()
        page.locator('.dec-btn').first.click()
        assert page.locator('[data-sim-toast][role="status"]').inner_text()
        assert page.locator('.kind-check-pass,.kind-check-fail').count()
        passed('probability choice shows odds, result toast and outcome log')
        ctx.close()

        ctx, page = context(browser)
        page.route('**/assets/story-locale-ja.*.json', lambda route: route.abort())
        go(page, '/ja/play/')
        page.locator('#game[data-phase="ready"]').wait_for()
        assert 'Be born' in page.locator('#game').inner_text()
        passed('failed Japanese locale request falls back to English')
        ctx.close()
        assert not errors, errors
        passed('no browser JavaScript errors')
    finally:
        browser.close()
print('All ' + str(len(rows)) + ' QBN browser checks passed.')
