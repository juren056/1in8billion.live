import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  createNewLife, stepYear, resolveDecision, pickAutoOptionIndex,
  performSpendAction, finishLife, lifeTable, pDie, encodeSeed, parseSeed,
  eraAdjustedCountry, serializeLifeSummary, makeRng, readArchive, saveArchive, setStoryPack
} from '../site/js/sim-engine.js';

const { countries } = JSON.parse(fs.readFileSync('content/data/world-countries.json', 'utf8'));
const storyPack = JSON.parse(fs.readFileSync('content/data/story-pack.json', 'utf8'));
setStoryPack(storyPack);

test('seed encoding and deterministic replay reproduce identical birth and peers', () => {
  const code = encodeSeed({ seed: 987654, countryIndex: 23, era: 'past', year: 1980, birthMode: 'baby' });
  const parsed = parseSeed(code);
  assert.deepEqual(parsed, { seed: 987654, countryIndex: 23, era: 'past', year: 1980, birthMode: 'baby' });

  const a = createNewLife({ countries, seedCode: code, locale: 'en' });
  const b = createNewLife({ countries, seedCode: code, locale: 'en' });
  assert.equal(a.name, b.name);
  assert.equal(a.rawCountryId, b.rawCountryId);
  assert.equal(a.birthYear, 1980);
  assert.equal(a.peers.length, 4);
  assert.deepEqual(a.peers.map(p => p.name), b.peers.map(p => p.name));
});

test('era adjustment scales historical and future indicators cleanly', () => {
  const chn = countries.find(c => c.id === 'CHN');
  const past = eraAdjustedCountry(chn, 1980);
  const future = eraAdjustedCountry(chn, 2065);
  assert(past.le < chn.le);
  assert(past.u5 > chn.u5);
  assert(past.ppp < chn.ppp);
  assert(future.le >= chn.le);
});

test('Gompertz life tables and pDie remain bounded across all 172 countries', () => {
  for (const c of countries) {
    const lt = lifeTable(c, 'F');
    assert.equal(lt.q.length, 111);
    assert(lt.l[0] === 1);
    assert(pDie(0, c, 'M') > 0 && pDie(0, c, 'M') < 0.35);
    assert(pDie(108, c, 'M') === 1);
  }
});

test('full simulated life completes from age 0 to death with grain, aptitudes, and inheritance', () => {
  const life = createNewLife({ countries, options: { seed: 424242, era: 'now', forcedCountryId: 'ETH' }, locale: 'en' });
  for (let i = 0; i < 120 && !life.died; i++) {
    const r = stepYear(life, 'en');
    if (r.decision) {
      const idx = pickAutoOptionIndex(r.decision, 'balanced');
      resolveDecision(life, r.decision, idx, 'en', true);
    }
    if (life.age === 26) {
      life.stats.netAssets = Math.max(life.stats.netAssets, 5000);
      const sp = performSpendAction(life, 'checkup', 'en');
      assert.equal(sp.ok, true);
    }
  }
  if (!life.died) finishLife(life, makeRng(1), 'en');
  assert.equal(life.died, true);
  assert(life.grain && life.grain.code.length === 4);
  assert(life.serialId.startsWith('ETH-'));
  assert(life.statHistory.length >= 2);
  assert.equal(typeof life.inheritance.estate, 'number');

  const summary = serializeLifeSummary(life);
  const mem = {};
  const mockStorage = { getItem: k => mem[k] || null, setItem: (k, v) => { mem[k] = v; } };
  const arch = readArchive(mockStorage);
  arch.lives.push(summary);
  assert.equal(saveArchive(arch, mockStorage), true);
  assert.equal(readArchive(mockStorage).lives.length, 1);
});

test('narrative depth: multi-stage decisions, zero duplicate yearly events, pet naming, and cultural funeral', () => {
  const life = createNewLife({ countries, options: { seed: 778899, era: 'past', pastYear: 1980, forcedCountryId: 'CHN' }, locale: 'zh-cn' });
  for (let i = 0; i < 95 && !life.died; i++) {
    const r = stepYear(life, 'zh-cn');
    if (r.decision) {
      const idx = r.decision.id === 'age9' ? 0 : pickAutoOptionIndex(r.decision, 'family');
      resolveDecision(life, r.decision, idx, 'zh-cn', false, '豆豆');
    }
  }
  if (!life.died) finishLife(life, makeRng(11), 'zh-cn');
  assert(new Set(life.usedEventIds).size === life.usedEventIds.length, 'No repeated annual event IDs');
  assert(life.decisions.length >= 6, `Expected rich branching decisions, got ${life.decisions.length}`);
  assert(life.funeralText && life.funeralText.length > 10, 'Expected localized funeral ritual');
  if (life.decisions.some(d => d.id === 'age9')) {
    assert.equal(life.pet?.name, '豆豆');
  }
});
