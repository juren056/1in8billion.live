import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SUPPORTED_SIM_LOCALES } from '../site/js/sim-i18n.js';

const read = file => JSON.parse(fs.readFileSync('content/data/' + file, 'utf8'));
const eventIds = read('story-pack.json').events.map(event => event.id).sort();

for (const locale of SUPPORTED_SIM_LOCALES) {
  test(`journal highlights match exactly one passage per event in ${locale}`, () => {
    const { events, logHighlights, ui } = read(`story-locales/${locale}.json`);
    assert.deepEqual(Object.keys(logHighlights).sort(), eventIds);
    const passages = { ...events, conflict: ui.c0270 };
    const phrases = { ...logHighlights, conflict: ui.conflictFocus };

    for (const [id, phrase] of Object.entries(phrases)) {
      assert.match(phrase, /\S/, id);
      assert.doesNotMatch(phrase, /[{}]/, id);
      const text = passages[id];
      assert.equal(typeof text, 'string', id);
      assert.equal(text.split(phrase).length, 2, `${id} must contain “${phrase}” exactly once`);
      const matches = Object.keys(phrases).filter(key => text.includes(phrases[key]));
      assert.deepEqual(matches, [id], `Ambiguous highlight in ${id}`);
    }
  });
}
