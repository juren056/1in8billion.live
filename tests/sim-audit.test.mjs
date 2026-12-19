import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createNewLife, createHeirLife, emigrateProtagonist, finishLife, getDailyTheme,
  makeRng, parseSeed, pickAutoOptionIndex, resolveDecision, setStoryPack, stepYear
} from '../site/js/sim-engine.js';
import { SUPPORTED_SIM_LOCALES, localizedCountryName, setSimLocalePack, textSim } from '../site/js/sim-i18n.js';
import { locText, sourceLabel } from '../site/js/sim-events.js';
import { SIXTEEN_GRAINS } from '../site/js/sim-data.js';

const read = path => JSON.parse(fs.readFileSync(`content/data/${path}.json`, 'utf8'));
const { countries } = read('world-countries');
const en = read('story-locales/en');
const theme = getDailyTheme(new Date('2026-12-18T00:00:00Z'));
setStoryPack(read('story-pack'));
setSimLocalePack('zh-cn', read('story-locales/zh-cn'), en);

test('S3 replays 400 complete births, including all relatives and peers', () => {
  for (const mode of [{}, { forcedCountryId: 'CHN' }, { era: 'future' }, { era: 'any', birthMode: 'all' }]) {
    for (let seed = 1; seed <= 100; seed++) {
      const life = createNewLife({ countries, locale: 'zh-cn', options: { seed, ...mode } });
      assert.match(life.seedCode, /^S3\./);
      const replay = createNewLife({ countries, locale: 'zh-cn', seedCode: life.seedCode,
        options: { forcedCountryId: 'AGO', era: 'past', pastYear: 1965 } });
      // The front page theme follows the current day, not the shared birthday.
      assert.deepEqual({ ...replay, dailyTheme: null }, { ...life, dailyTheme: null });
    }
  }
});

test('legacy S2 links and D1 keep the original replay sequence', () => {
  for (const [seedCode, expected] of [
    ['S2.1.27.n1ka.b', ['MAR', 'Layla Mahmoud', 2, 'Zainab Ibrahim', 'Karim Mohammed', 'Hyun-woo Lim']],
    ['D1.20261218', ['ZAF', 'Sadia Ndlovu', 1, 'Zuri Kamau', 'Chinedu Mwangi', 'Grace Banda']]
  ]) {
    const life = createNewLife({ countries, seedCode, locale: 'zh-cn' });
    assert.equal(life.seedCode, seedCode);
    assert.deepEqual([life.rawCountryId, life.name, life.quintile, life.mother.name, life.father.name, life.peers[0].name], expected);
  }
  assert.equal(parseSeed('S4.1.27.n1ka.b'), null);
});

function run(life, strategy) {
  // Reproduce the audit's independent, uniform choice stream over unlocked options.
  life.dailyTheme = theme;
  const rng = makeRng(life.seed * 672012059);
  while (!life.died && life.age < 111) {
    if (strategy === 'family' && life.age >= 18 && life.age < 100) life.focus = 'family';
    if (strategy === 'bold' && life.age >= 16 && life.age < 68) life.focus = 'work';
    if (strategy === 'cautious' && life.age >= 20 && life.age < 70) life.focus = 'save';
    const { decision } = stepYear(life, 'zh-cn');
    if (!decision) continue;
    const open = decision.options.map((o, i) => i).filter(i => !decision.options[i].locked);
    const index = strategy ? pickAutoOptionIndex(decision, strategy) : open[Math.floor(rng() * open.length)];
    assert.ok(resolveDecision(life, decision, index, 'zh-cn', !!strategy, '', countries).ok);
  }
  assert.ok(life.died);
  return life;
}

test('500-seed audit covers all 16 endings and reuses known dates without double paying', t => {
  const counts = new Map();
  let reached = 0, heirs = 0, repeats = 0, annual = 0, saturated = 0;
  for (let seed = 1; seed <= 500; seed++) {
    const life = run(createNewLife({ countries, options: { seed }, locale: 'zh-cn' }));
    counts.set(life.grain.code, (counts.get(life.grain.code) || 0) + 1);
    const phrases = life.log.filter(e => e.kind === 'life').map(e => e.text);
    annual += phrases.length;
    repeats += phrases.length - new Set(phrases).size;
    saturated += ['knowledge', 'happy', 'social'].filter(k => life.stats[k] === 100).length;
    const child = life.children.find(c => c.alive);
    if (!child) continue;
    heirs++;
    const heir = run(createHeirLife({ parentLife: life, countries, locale: 'zh-cn' }), 'balanced');
    const parent = life.sex === 'F' ? heir.mother : heir.father;
    const paid = heir.log.filter(e => e.source === 'Family Legacy');
    const unlock = Math.max(18, child.age);
    assert.deepEqual(paid.map(e => e.age), life.inheritance.perChildAmount && heir.age >= unlock ? [unlock] : []);
    assert.equal(parent.alive, heir.age < child.age);
    if (parent.alive) continue;
    reached++;
    assert.equal(parent.deathYear, life.deathYear);
    assert.equal(parent.age, life.age);
    const losses = heir.log.filter(e => e.kind === 'loss' && e.source === 'Family' && e.text.includes(parent.name));
    assert.deepEqual(losses.map(e => e.year), child.age ? [life.deathYear] : []);
  }
  const topTwo = [...counts.values()].sort((a, b) => b - a).slice(0, 2).reduce((a, b) => a + b);
  t.diagnostic(JSON.stringify({ heirs, reached, topTwo, annual: annual / 500, repeats: repeats / 500, saturated,
    endings: Object.fromEntries(counts) }));
  assert.deepEqual(new Set(counts.keys()), new Set(SIXTEEN_GRAINS.map(g => g.code)));
  assert.ok(topTwo < 250);
  assert.ok(reached > 100);
  assert.ok(annual / 500 >= 35);
  assert.ok(repeats / 500 < 4);
  assert.ok(saturated < 250);
});

test('choices and long-term focus change outcomes at the same starting point', t => {
  const strategies = ['balanced', 'family', 'bold', 'cautious'];
  const outcomes = Object.fromEntries(strategies.map(s => [s, new Set()]));
  let changed = 0, workAhead = 0, moreReserves = 0;
  for (let seed = 1; seed <= 100; seed++) {
    const grains = strategies.map(s => {
      const life = run(createNewLife({ countries, locale: 'zh-cn', options: { seed } }), s);
      outcomes[s].add(life.grain.code);
      return life.grain;
    });
    if (new Set(grains.map(g => g.code)).size > 1) changed++;
    if (grains[2].axes[0] > grains[1].axes[0]) workAhead++;
    if (grains[3].axes[3] > grains[1].axes[3]) moreReserves++;
  }
  t.diagnostic(JSON.stringify({ changed, workAhead, moreReserves,
    variety: Object.fromEntries(strategies.map(s => [s, outcomes[s].size])) }));
  assert.ok(changed > 75 && workAhead > 70 && moreReserves > 70);
});

test('early parent death, partner history and age-only old saves survive a future-era succession', () => {
  const life = createNewLife({ countries, options: { seed: 123, forcedCountryId: 'JPN' } });
  life.birthYear = 2080;
  life.sex = 'M';
  life.age = 36;
  life.children = [{ name: 'Kai', sex: 'F', age: 10, alive: true }];
  life.spouse = { name: 'Aya', age: 33, alive: false, sex: 'F', deathYear: 2111 };
  finishLife(life);
  const heir = createHeirLife({ countries, parentLife: life });
  assert.equal(heir.birthYear, 2106);
  assert.equal(heir.mother.alive, true);
  const old = JSON.parse(JSON.stringify(heir));
  delete old.father.legacyDeathYear;
  delete old.focusYears;
  for (const child of [heir, old]) {
    for (let age = 1; age <= 12; age++) {
      stepYear(child);
      assert.equal(child.mother.alive, age < 5);
      assert.equal(child.father.alive, age < 10);
    }
    assert.equal(child.mother.deathYear, 2111);
    assert.equal(child.father.deathYear, 2116);
    assert.deepEqual(child.log.filter(e => e.source === 'Family' && e.kind === 'loss').map(e => e.age), [5, 10]);
  }
});

test('28 migrations in each language use both local country names and translated copy; offline fallback is neutral', () => {
  for (const lang of SUPPORTED_SIM_LOCALES) {
    const pack = read(`story-locales/${lang}`);
    setSimLocalePack(lang, pack, en);
    for (const key of ['migrationLog', 'paperBoat', 'rainyMelody', 'newRecipe', 'oldLetter']) {
      assert.ok(pack.ui[key]);
      if (lang !== 'en') assert.notEqual(pack.ui[key], en.ui[key]);
    }
    for (let seed = 1; seed <= 28; seed++) {
      const life = createNewLife({ countries, options: { seed }, locale: lang });
      assert.ok(emigrateProtagonist(life, makeRng(seed), countries, lang));
      const from = localizedCountryName(life.birthCountry, lang);
      const to = localizedCountryName(life.country, lang);
      const line = life.log.at(-1).text;
      assert.equal(line, pack.ui.migrationLog.replace('{from}', from).replace('{to}', to));
      assert.doesNotMatch(line, /\{\w+\}|ui\./);
      if (lang !== 'en') assert.doesNotMatch(line, /You moved from/);
    }
  }
  setSimLocalePack('ja', en, en);
  const life = createNewLife({ countries, options: { seed: 1 }, locale: 'ja' });
  emigrateProtagonist(life, makeRng(1), countries, 'ja');
  assert.equal(life.log.at(-1).text, `${localizedCountryName(life.birthCountry, 'ja')} → ${localizedCountryName(life.country, 'ja')}`);
});

test('a single locale pack renders citations, life events, end screens and stat changes without English lookups', () => {
  const pack = read('story-pack');
  const sources = new Set([
    ...pack.events.map(e => e.source), ...pack.historical.map(e => e.source),
    ...pack.decisions.map(d => d.cite), 'Journal', 'Migration', 'Family Legacy', 'WHO · Regional Mortality'
  ]);
  for (const lang of SUPPORTED_SIM_LOCALES) {
    const dict = read(`story-locales/${lang}`);
    setSimLocalePack(lang, dict, dict);
    for (const source of sources) {
      const label = sourceLabel(source);
      if (/^[A-Z0-9 ]+$/.test(source)) assert.equal(label, source);
      else assert.equal(label, dict.sources[source], `${lang}: ${source}`);
      const acronym = source.match(/^[A-Z]{2,}/)?.[0];
      if (acronym) assert.ok(label.startsWith(acronym), source);
    }
    for (const key of Object.keys(en.sources)) {
      if (!key.includes('{')) assert.equal(textSim(key), dict.sources[key]);
    }
    const life = createNewLife({ countries, locale: lang, options: { seed: 1 } });
    life.dailyTheme = theme;
    while (!life.died && life.age < 111) {
      const { decision } = stepYear(life, lang);
      if (!decision) continue;
      assert.ok(sourceLabel(decision.cite));
      resolveDecision(life, decision, pickAutoOptionIndex(decision), lang, true, '', countries);
    }
    assert.ok(life.died);
    assert.equal(locText(life.grain, lang), dict.data[life.grain.i18nKey.slice(5)]);
    assert.equal(locText(life.cause.labels, lang), dict.data[life.cause.labels.i18nKey.slice(5)]);
    for (const entry of life.log) {
      assert.doesNotMatch(entry.text, /\{\w+\}|\b(?:ui|data|events|decisions)\./);
      if (entry.source?.startsWith('Theme: ')) {
        assert.equal(sourceLabel(entry.source), dict.sources['Theme: {theme}'].replace('{theme}', dict.data.themes.family));
      }
      for (const key of Object.keys(entry.deltas || {})) {
        assert.ok(dict.ui['stat_' + key], `${lang}: ${key}`);
      }
    }
  }
});
