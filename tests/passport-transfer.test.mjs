import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVE_KEY, MAX_ARCHIVE_LIVES, readArchive } from '../site/js/sim-shared.js';
import { changeArchive, decodeBackup, encodeBackup, mergeSimulatorArchives } from '../site/js/passport-transfer.js';

const record = { age: 77, happy: 55, completedAt: 123, netAssets: 981 };
function fixture(count) {
  return {
    v: 1, settings: { simOptions: { gentler: true } },
    lives: Array.from({ length: count }, (_, n) => ({
      id: 'simulation-' + n, age: n % 87, badges: ['three_generations'],
      name: '旅人 ' + n, thoughts: ['心愿🌏'.repeat(2100)], grain: { code: '0110', color: '#1D6F63' }
    })),
    dailyRecords: { '20261212': record }
  };
}
function memory(data) {
  const items = new Map([[ARCHIVE_KEY, JSON.stringify(data)]]);
  return {
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, text) { items.set(key, text); },
    removeItem(key) { items.delete(key); }
  };
}

for (const size of [1, 8, 120]) {
  test('Backup round trip, merge and replace for ' + size + ' lives', async () => {
    const source = fixture(size);
    const code = encodeBackup(source);
    if (size >= 8) assert.ok(code.length > 204800);
    const decoded = decodeBackup(code);
    assert.deepEqual(decoded, source);
    for (const action of ['merge', 'replace']) {
      const storage = memory({ v: 1, lives: [], settings: source.settings });
      await changeArchive(action, decoded, storage);
      assert.deepEqual(readArchive(storage), source);
      assert.deepEqual(decodeBackup(encodeBackup(readArchive(storage))), source);
    }
  });
}

test('Old backup codes work, active runs survive merge, and today’s first score wins', async () => {
  const old = { v: 1, lives: [{ id: 'a' }], activeLife: { id: 'same', runId: 'second' }, parkedLives: [{ id: 'old' }] };
  const incoming = decodeBackup(Buffer.from(JSON.stringify(old)).toString('base64'));
  assert.deepEqual(incoming, old);
  const current = { ...fixture(1), activeLife: { id: 'same', runId: 'first' }, parkedLives: [{ id: 'third' }] };
  const combined = mergeSimulatorArchives(current, incoming);
  assert.equal(combined.activeLife.runId, 'first');
  assert.deepEqual(combined.parkedLives, [{ id: 'third' }, incoming.activeLife, { id: 'old' }]);
  assert.deepEqual(mergeSimulatorArchives(combined, incoming), combined);
  incoming.dailyRecords = { '20261212': { ...record, age: 80 } };
  for (const replace of [true, false]) {
    assert.deepEqual(mergeSimulatorArchives(current, incoming, replace).dailyRecords, current.dailyRecords);
  }
});

test('Corrupt, truncated and invalid backups are refused', async () => {
  const original = encodeBackup(fixture(1));
  assert.throws(() => decodeBackup(original.slice(0, -7)));
  const changed = JSON.parse(Buffer.from(original, 'base64'));
  changed.lives[0].age = 5;
  assert.throws(() => decodeBackup(Buffer.from(JSON.stringify(changed)).toString('base64')));
  changed.backupIntegrity.bytes++;
  changed.lives[0].age = 0;
  assert.throws(() => decodeBackup(Buffer.from(JSON.stringify(changed)).toString('base64')));
  assert.throws(() => decodeBackup(Buffer.from('{"lives":[null]}').toString('base64')));
  assert.throws(() => encodeBackup({ lives: [], readFailed: true }));
});

test('Reset, restore and failed writes keep the correct undo point', async () => {
  const original = fixture(1), storage = memory(original);
  await changeArchive('reset', null, storage);
  assert.equal(readArchive(storage).lives.length, 0);
  const save = storage.setItem;
  storage.setItem = (key, value) => {
    if (key === ARCHIVE_KEY) throw Error('QuotaExceededError');
    save(key, value);
  };
  await assert.rejects(() => changeArchive('replace', fixture(2), storage));
  assert.equal(readArchive(storage).lives.length, 0);
  storage.setItem = save;
  await changeArchive('undo', null, storage);
  assert.deepEqual(readArchive(storage), original);
  storage.setItem = () => { throw Error('QuotaExceededError'); };
  await assert.rejects(() => changeArchive('reset', null, storage));
  assert.deepEqual(readArchive(storage), original);
});

test('Merging over the archive limit never silently drops current lives', async () => {
  const original = { v: 1, lives: [{ id: 'local' }] }, storage = memory(original);
  const many = { lives: Array.from({ length: MAX_ARCHIVE_LIVES }, (_, id) => ({ id })) };
  await assert.rejects(() => changeArchive('merge', many, storage), RangeError);
  assert.deepEqual(readArchive(storage), original);
});
