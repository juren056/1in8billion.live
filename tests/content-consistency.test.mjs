import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { brand, csv, esc, languages, meta, prefix, routes } from '../scripts/site-utils.mjs';
import { validateCopy } from '../scripts/validate-i18n.mjs';
import { page } from '../site/templates/page.mjs';
import { content } from '../site/templates/content.mjs';

const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const english = json('content/i18n/en.json');
const world = json('content/data/world-countries.json');
const guides = json('content/data/about-guides.json');
const stale = /three minutes|trois minutes|drei Minuten|3 (minutes?|Minuten|minutos|минуты|นาที)|3[分분]|三分鐘|三分钟|seven chapters|sieben Kapitel|sept chapitres|siete capítulos|sete capítulos|семь глав|เจ็ดบท|일곱 장|七つの章|七章|30 (?:countries|Länder|pays|países|стран|ประเทศ)|30[개か]|三十個出生地|三十个出生地|cisheng\.v1\b|This One Life/i;
const snapshots = new Map();

for (const lang of languages) {
  const locale = lang.prefix || 'en';
  const c = json(`content/i18n/${locale}.json`);
  for (const [route, row] of meta) {
    if (row.lang !== lang.hreflang) continue;
    const assets = { game: '/g.js', shell: '/s.js', collection: '/c.js', css: '/c.css',
      countries: '/world.json', storyPack: '/events.json', storyLocale: '/' + locale + '.json' };
    const body = content({ type: row.page, row, lang, c });
    const html = page({ route, row, lang, c, body, assets, sprite: '' });
    snapshots.set(route, { body, html, c, row, lang, locale });
  }
}

test('localized About shortcuts lead to visible answers and the home pace selector', () => {
  for (const lang of languages) {
    const p = prefix(lang);
    const about = snapshots.get(p + '/about/').body;
    for (const id of ['guides','compare']) {
      assert(about.indexOf('href="#' + id + '"') >= 0);
      assert(about.indexOf('href="#' + id + '"') < about.indexOf('id="' + id + '"'));
    }
    const quick = about.split('id="quick-play"')[1].split('</article>')[0];
    assert(quick.includes('href="' + p + '/#life-pace"'));
    const home = snapshots.get(p + '/').body;
    assert.equal(home.split('id="life-pace"').length, 2);
    assert.match(home, /data-opt-group="length"[^>]*id="life-pace"[^>]*>[\s\S]*?data-val="quick"/);
  }
});

test('all 85 routes agree with localized settings, headings and visible FAQ answers', () => {
  assert.equal(snapshots.size, 85);
  assert.equal(world.countries.length, 172);
  assert.deepEqual([...snapshots.keys()].sort(), [...routes.newPages].sort());
  for (const [route, { html, body, c, row, lang, locale }] of snapshots) {
    assert.doesNotMatch(html, stale, route);
    assert.doesNotMatch(html, /undefined|\bNaN\b/, route);
    assert(html.includes('data-light="' + esc(c.ux.light) + '" data-dark="' + esc(c.ux.dark) + '"'), route);
    if (locale.startsWith('zh-')) assert(row.title.includes(brand(lang)), route);
    if (row.page === 'home') {
      validateCopy(english, c, locale);
      validateCopy(guides.en, guides[locale], locale + '.guide');
      assert.equal(row.h1, brand(lang));
      assert(row.description.includes(String(world.totalCountries)), route);
      for (const pace of [c.quick, c.full, c.slow]) {
        assert(!/\d/.test(pace), route);
        assert(body.includes(esc(pace)), route + ' ' + pace);
      }
    }
    if (row.page === 'about') assert(body.includes('1in8billion.live v2.1.0'), route);
    if (row.page === 'privacy') {
      for (const key of ['cisheng.sim.v1', 'cisheng:audio-v2', 'cisheng.sim.undo', 'snapshots', 'cisheng.sim.v1.undo', 'localStorage']) assert(body.includes(key), route);
    }
    if (row.page === 'alternatives') {
      assert(body.includes('US$3.99'), route);
      assert(body.includes('<td>21</td><td>15</td><td>11</td>'), route);
      assert(body.includes('<time datetime="2026-12-19">2026-12-19</time>'), route);
      assert(!html.includes('{date}'), route);
    }
    if (['home', 'about', 'alternatives'].includes(row.page)) {
      const faq = [...html.matchAll(/type="application\/ld\+json">(.*?)<\/script>/gs)]
        .map(m => JSON.parse(m[1])).find(n => n['@type'] === 'FAQPage');
      assert(faq, route);
      for (const entry of faq.mainEntity) {
        assert(body.includes(esc(entry.name)), route + ' ' + entry.name);
        assert(body.includes(esc(entry.acceptedAnswer.text)), route + ' FAQ text');
      }
    }
  }
});

test('all seven comparison places use reproducible annual birth shares and current LE', () => {
  const source = new Map(json('data/countries.json').map(c => [c.id, c]));
  const total = [...source.values()].reduce((sum, c) => sum + c.births, 0);
  assert.equal(total, world.totalBirths);
  for (const lang of languages) {
    const { body } = snapshots.get(prefix(lang) + '/about/');
    const format = new Intl.NumberFormat(lang.hreflang);
    const percent = new Intl.NumberFormat(lang.hreflang, { style: 'percent', minimumFractionDigits: 3, maximumFractionDigits: 3 });
    for (const id of ['JPN','USA','CHN','KOR','IND','TWN','NGA']) {
      const raw = source.get(id);
      const row = body.split('data-country="' + id + '">')[1]?.split('</li>')[0];
      assert(row?.includes(format.format(raw.births) + ' ÷ ' + format.format(total)), id);
      assert(row.includes(percent.format(raw.births / total)), id);
      assert(row.includes('LE ' + format.format(raw.le)), id);
      assert(row.includes(prefix(lang) + '/play/?country=' + id + '&amp;autostart=1'), id);
    }
  }
});

test('44 guide and 42 country-pair routes and their two aliases lead to the localized answer', () => {
  const mappings = csv('handoff/seo/intent-proposals.csv');
  const handoff = new Map(csv('handoff/seo/redirects-map.csv').map(r => [r.old_path, r]));
  const redirects = new Map(routes.redirects.map(r => [r.from, r]));
  assert.equal(redirects.size, 843);
  assert.equal(mappings.length, 86);
  assert.equal(new Set(mappings.map(r => r.proposed_destination)).size, 86);
  assert.equal(mappings.filter(r => r.legacy_url.includes('/guides/')).length, 44);
  assert.equal(mappings.filter(r => r.legacy_url.includes('/compare/')).length, 42);
  const migrated = new Set();

  for (const { legacy_url: source, current_destination: old, proposed_destination: target, status } of mappings) {
    const [path, id] = target.split('#');
    assert(snapshots.has(path), target);
    const { body, lang, locale, c } = snapshots.get(path);
    const p = prefix(lang);
    const pair = id.includes('-vs-');
    const topic = pair ? 'compare/' + id : id === 'guides' ? 'guides' : 'guides/' + id;
    assert.equal(source, p + '/' + topic + '/');
    assert.equal(target, p + '/about/#' + id);
    assert.equal(status, 'mapped', source);
    assert.equal(old, p + '/play/' + (pair ? '?country=' + id.split('-vs-')[0] : ''), source);
    assert.equal(handoff.get(source)?.new_target, target, source);
    assert.equal(handoff.get(source)?.new_status, '301', source);
    for (const from of [source, source.slice(0, -1), source + 'index.html']) {
      const rule = redirects.get(from);
      assert.equal(rule?.status, 301, from);
      assert.equal(rule.to, target, from);
      assert(!redirects.has(path), from + ' redirect chain');
      migrated.add(from);
    }

    const sections = body.split(' id="' + id + '"');
    assert.equal(sections.length, 2, target + ' needs exactly one anchor');
    const tag = id === 'guides' ? 'section' : 'article';
    const openingTag = sections[0].slice(sections[0].lastIndexOf('<'));
    assert.equal(openingTag.split(' ')[0], '<' + tag, target);
    const block = sections[1].split('</' + tag + '>')[0];
    if (pair) {
      const ids = id.split('-vs-').map(slug => world.countries.find(c => c.slug === slug).id);
      assert.deepEqual([...block.matchAll(/data-country="([^"]+)"/g)].map(m => m[1]), ids, target);
      for (const country of ids) {
        const row = block.split('data-country="' + country + '"')[1].split('</li>')[0];
        assert(row.includes('href="' + p + '/play/?country=' + country + '&amp;autostart=1"'), target);
        assert(row.includes('<strong>') && row.includes('LE '), target);
      }
    } else {
      const g = guides[locale];
      const expected = { guides: g.guide, 'quick-play': c.faq[1][1], 'speed-controls': g.speed,
        'auto-mode': g.autoRule, 'replay-links': g.replay };
      assert(expected[id] && block.includes(esc(expected[id])), target + ' missing answer');
      const action = id === 'replay-links' ? '/passport/' : '/play/';
      assert(block.includes('href="' + p + action + '"'), target + ' missing action');
    }
  }
  assert.equal(migrated.size, 258);
  assert.deepEqual(new Set(routes.redirects.filter(r => r.to.includes('#')).map(r => r.from)), migrated);
});
