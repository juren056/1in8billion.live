import fs from 'node:fs';
import assert from 'node:assert/strict';

const world = JSON.parse(fs.readFileSync('content/data/world-countries.json', 'utf8'));
assert.equal(world.countries.length, 172);
assert.equal(new Set(world.countries.map(c => c.id)).size, 172);
assert.equal(new Set(world.countries.map(c => c.slug)).size, 172);

for (const c of world.countries) {
  assert(c.iso2 && c.iso2.length === 2, 'iso2 ' + c.id);
  assert(Number.isFinite(c.births) && c.births > 0, 'births ' + c.id);
  assert(Number.isFinite(c.pop) && c.pop > 0, 'pop ' + c.id);
  assert(Number.isFinite(c.le) && c.le > 30 && c.le < 100, 'le ' + c.id);
  assert(Number.isFinite(c.lon) && Number.isFinite(c.lat), 'coords ' + c.id);
}
console.log('Data passed: 172 unique countries/territories validated with coordinates, births, population and life tables.');
