import { ARCHIVE_KEY, MAX_ARCHIVE_LIVES, readArchive, saveArchive } from './sim-shared.js';

const SNAPSHOT_KEY = ARCHIVE_KEY + '.undo';
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const validId = value => (typeof value === 'string' && value.length > 0) || Number.isFinite(value);

function checkArchive(data) {
  if (!object(data) || data.readFailed || !Array.isArray(data.lives) ||
      (data.v != null && data.v !== 1) || (data.settings != null && !object(data.settings)) ||
      (data.dailyRecords != null && !object(data.dailyRecords)) ||
      (data.parkedLives != null && !Array.isArray(data.parkedLives))) throw Error('Invalid archive');
  if (data.lives.length > MAX_ARCHIVE_LIVES) throw RangeError('Too many lives');
  for (const life of [...data.lives, ...(data.parkedLives || []), ...(data.activeLife == null ? [] : [data.activeLife])]) {
    if (!object(life) || !validId(life.id) || (life.runId != null && !validId(life.runId)) ||
        (life.badges != null && !Array.isArray(life.badges)) ||
        (life.age != null && !Number.isFinite(life.age)) ||
        (life.grain?.color && !/^#[0-9a-f]{6}$/i.test(life.grain.color))) throw Error('Invalid life');
  }
  for (const [day, record] of Object.entries(data.dailyRecords || {})) {
    if (!/^\d{8}$/.test(day) || !object(record) ||
        ![record.age, record.netAssets, record.happy, record.completedAt].every(Number.isFinite)) throw Error('Invalid daily record');
  }
  return data;
}

// CRC-32 catches damaged or truncated copies. The code remains ordinary Base64 JSON for older readers.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let bit = 0; bit < 8; bit++) n = (n >>> 1) ^ (n & 1 ? 0xedb88320 : 0);
  return n;
});
function measure(archive) {
  const bytes = encoder.encode(JSON.stringify(archive));
  let crc = 0xffffffff;
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255];
  return { bytes: bytes.length, crc32: ((crc ^ 0xffffffff) >>> 0).toString(16).padStart(8, '0') };
}

export function encodeBackup(archive) {
  checkArchive(archive);
  const clean = { ...archive };
  delete clean.backupIntegrity;
  const bytes = encoder.encode(JSON.stringify({ ...clean, backupIntegrity: measure(clean) }));
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export function decodeBackup(code) {
  const raw = atob(code.trim());
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const archive = JSON.parse(decoder.decode(bytes));
  if (Object.hasOwn(archive, 'backupIntegrity')) {
    const saved = archive.backupIntegrity;
    delete archive.backupIntegrity;
    const actual = measure(archive);
    if (saved?.bytes !== actual.bytes || saved?.crc32 !== actual.crc32) throw Error('Backup checksum mismatch');
  }
  return checkArchive(archive);
}

export function mergeSimulatorArchives(current, incoming, replace = false) {
  checkArchive(current);
  checkArchive(incoming);
  const next = structuredClone(replace ? incoming : current);
  if (!replace) {
    const key = life => life.runId ? 'run:' + life.runId : 'life:' + life.id;
    const completed = new Set(next.lives.map(key));
    for (const life of incoming.lives) {
      if (completed.has(key(life))) continue;
      next.lives.push(structuredClone(life));
      completed.add(key(life));
    }
    const running = new Set();
    const parked = [];
    for (const life of [current.activeLife, ...(current.parkedLives || []), incoming.activeLife, ...(incoming.parkedLives || [])]) {
      if (!life || life.died || running.has(key(life))) continue;
      running.add(key(life));
      if (!next.activeLife && life === incoming.activeLife) next.activeLife = structuredClone(life);
      else if (life !== current.activeLife) parked.push(structuredClone(life));
    }
    if (parked.length || next.parkedLives) next.parkedLives = parked;
  }
  // The first official result on this device also survives a replace.
  if (incoming.dailyRecords || current.dailyRecords) {
    next.dailyRecords = structuredClone({ ...incoming.dailyRecords, ...current.dailyRecords });
  }
  return checkArchive(next);
}

// Keep the previous archive out of the game's localStorage quota whenever IndexedDB is available.
async function snapshotStore(storage) {
  try {
    const db = await new Promise((resolve, reject) => {
      const request = indexedDB.open('cisheng.sim.undo', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('snapshots');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      request.onblocked = () => reject(Error('Storage busy'));
    });
    const run = (mode, operation) => new Promise((resolve, reject) => {
      const tx = db.transaction('snapshots', mode);
      const request = operation(tx.objectStore('snapshots'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
    return {
      read: () => run('readonly', store => store.get(SNAPSHOT_KEY)),
      write: value => run('readwrite', store => value == null ? store.delete(SNAPSHOT_KEY) : store.put(value, SNAPSHOT_KEY)),
      close: () => db.close()
    };
  } catch {
    return {
      read: () => storage.getItem(SNAPSHOT_KEY),
      write: value => value == null ? storage.removeItem(SNAPSHOT_KEY) : storage.setItem(SNAPSHOT_KEY, value),
      close() {}
    };
  }
}

// Never write the archive before the undo copy is committed. Recheck it after the async operation.
export async function changeArchive(action, incoming, storage = globalThis.localStorage) {
  const snapshots = await snapshotStore(storage);
  try {
    const previous = await snapshots.read();
    const raw = storage.getItem(ARCHIVE_KEY);
    const current = checkArchive(readArchive(storage));
    let next;
    if (action === 'undo') next = decodeBackup(previous);
    else if (action === 'reset') next = { v: 1, lives: [], settings: {} };
    else if (action === 'merge' || action === 'replace') next = mergeSimulatorArchives(current, incoming, action === 'replace');
    else throw Error('Unknown archive action');
    await snapshots.write(encodeBackup(current));
    if (storage.getItem(ARCHIVE_KEY) !== raw || !saveArchive(next, storage)) {
      await snapshots.write(previous);
      throw Error('Archive write failed');
    }
    return next;
  } finally { snapshots.close(); }
}

export function mountTransfer() {
  const panel = document.querySelector('#passport-transfer');
  if (!panel) return;
  const code = panel.querySelector('#passport-code');
  const status = panel.querySelector('#import-status');
  const file = panel.querySelector('[data-backup-file]');
  const dialog = panel.querySelector('dialog');
  const undo = panel.querySelector('[data-undo]');
  const message = key => { status.textContent = panel.dataset[key]; };
  let incoming;
  async function showUndo() {
    const snapshots = await snapshotStore(localStorage);
    try { undo.hidden = !(await snapshots.read()); }
    finally { snapshots.close(); }
  }
  showUndo().catch(() => message('failed'));

  function confirmChange(action) {
    for (const node of dialog.querySelectorAll('[data-when]')) node.hidden = node.dataset.when !== action;
    dialog.showModal();
    dialog.querySelector('[data-backup-cancel]').focus();
  }
  function readCode(text) {
    try {
      incoming = decodeBackup(text);
      confirmChange('import');
    } catch (e) { message(e instanceof RangeError ? 'limit' : 'invalid'); }
  }

  panel.querySelector('[data-export]').onclick = async () => {
    try { code.value = encodeBackup(readArchive()); }
    catch { message('failed'); return; }
    try {
      await navigator.clipboard.writeText(code.value);
      message('copied');
    } catch {
      code.focus();
      code.select();
      message('manual');
    }
  };
  panel.querySelector('[data-download]').onclick = () => {
    try {
      const contents = encodeBackup(readArchive());
      const link = document.createElement('a');
      link.href = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
      link.download = '1in8billion-' + new Date().toISOString().slice(0, 10) + '.txt';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch { message('failed'); }
  };
  panel.querySelector('[data-upload]').onclick = () => file.click();
  file.onchange = async () => {
    const selected = file.files[0];
    if (!selected) return;
    file.value = '';
    try { readCode(await selected.text()); } catch { message('invalid'); }
  };
  panel.querySelector('[data-import]').onclick = () => readCode(code.value);
  panel.querySelector('[data-reset]').onclick = () => confirmChange('reset');
  undo.onclick = () => confirmChange('undo');
  dialog.querySelector('[data-backup-cancel]').onclick = () => dialog.close();
  dialog.oncancel = event => { if (dialog.hasAttribute('aria-busy')) event.preventDefault(); };
  dialog.onclose = () => { incoming = null; };
  for (const button of dialog.querySelectorAll('[data-backup-mode]')) {
    button.onclick = async () => {
      if (dialog.hasAttribute('aria-busy')) return;
      dialog.setAttribute('aria-busy', 'true');
      dialog.querySelector('[data-backup-cancel]').disabled = true;
      try {
        await changeArchive(button.dataset.backupMode, incoming);
        dialog.close();
        location.reload();
      } catch (e) {
        dialog.close();
        message(e instanceof RangeError ? 'limit' : 'failed');
      } finally {
        dialog.removeAttribute('aria-busy');
        dialog.querySelector('[data-backup-cancel]').disabled = false;
      }
    };
  }
}
