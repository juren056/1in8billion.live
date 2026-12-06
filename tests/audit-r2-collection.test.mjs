import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { content } from '../site/templates/content.mjs';
import { languages, meta } from '../scripts/site-utils.mjs';

test('N8 collection SSR renders codex container cleanly in every language', () => {
  for (const lang of languages) {
    const route = (lang.prefix ? '/' + lang.prefix : '') + '/codex/';
    const copy = JSON.parse(fs.readFileSync('content/i18n/' + (lang.prefix || 'en') + '.json'));
    const h = content({ type: 'codex', row: meta.get(route), c: copy, lang });
    assert(h.includes('id="collection"'));
  }
});

test('N7 comparison feature column has its own native label across the eight frozen pages', () => {
  let n = 0;
  for (const [route, row] of meta) {
    if (row.page !== 'alternatives') continue;
    const lang = languages.find(l => l.hreflang === row.lang);
    const copy = JSON.parse(fs.readFileSync('content/i18n/' + (lang.prefix || 'en') + '.json'));
    const h = content({ type: 'alternatives', row, c: copy, lang });
    assert(h.includes('<th scope="col">' + copy.compare.featureCol + '</th>'));
    assert.notEqual(copy.compare.featureCol, copy.compare.label);
    n++;
  }
  assert.equal(n, 8);
});
