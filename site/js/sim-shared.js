import {localizedCountryName} from './sim-i18n.js';
// Lightweight shared utilities for Home, Shell, and Simulator (keeps Home initial JS < 8KB gzip)
export const ARCHIVE_KEY = 'cisheng.sim.v1';
export const MAX_ARCHIVE_LIVES = 120;

export const CURRENCIES = {
  USD: { symbol: '$', code: 'USD', rate: 1, name: 'US ($)' },
  CNY: { symbol: '¥', code: 'CNY', rate: 3.7, name: 'CNY (¥)' },
  TWD: { symbol: 'NT$', code: 'TWD', rate: 15.5, name: 'TWD (NT$)' },
  JPY: { symbol: '¥', code: 'JPY', rate: 105, name: 'JPY (¥)' },
  EUR: { symbol: '€', code: 'EUR', rate: 0.78, name: 'EUR (€)' },
  GBP: { symbol: '£', code: 'GBP', rate: 0.68, name: 'GBP (£)' },
  KRW: { symbol: '₩', code: 'KRW', rate: 890, name: 'KRW (₩)' },
  BRL: { symbol: 'R$', code: 'BRL', rate: 2.6, name: 'BRL (R$)' },
  RUB: { symbol: '₽', code: 'RUB', rate: 32, name: 'RUB (₽)' },
  THB: { symbol: '฿', code: 'THB', rate: 13, name: 'THB (฿)' }
};

export const DAILY_THEMES = [
  { id: 'poverty', en: 'Poverty', zh: '贫困', tw: '貧困', ja: '貧困', ko: '빈곤' },
  { id: 'family', en: 'Family', zh: '家人', tw: '家人', ja: '家族', ko: '가족' },
  { id: 'education', en: 'First classroom', zh: '第一间教室', tw: '第一間教室', ja: '最初の教室', ko: '첫 교실' },
  { id: 'water', en: 'Clean water', zh: '干净的水', tw: '乾淨的水', ja: '安全な水', ko: '깨끗한 물' },
  { id: 'roads', en: 'Safe roads', zh: '平安的路', tw: '平安的路', ja: '安全な道', ko: '안전한 길' },
  { id: 'kindness', en: 'Small acts of kindness', zh: '微小善意', tw: '微小善意', ja: '小さな親切', ko: '작은 친절' },
  { id: 'health', en: 'Longer mornings', zh: '更长的清晨', tw: '更長的清晨', ja: '長い朝', ko: '긴 아침' },
  { id: 'work', en: 'Dignified work', zh: '体面劳动', tw: '體面勞動', ja: '尊厳ある仕事', ko: '존엄한 일' },
  { id: 'memory', en: 'What stays behind', zh: '留下的东西', tw: '留下的東西', ja: '残るもの', ko: '남는 것' }
];

export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyTheme(date = new Date()) {
  const dayKey = date.toISOString().slice(0, 10);
  const idx = hashStr(dayKey) % DAILY_THEMES.length;
  return { dayKey, ...DAILY_THEMES[idx], i18nKey: 'data.themes.'+DAILY_THEMES[idx].id };
}

export function countryDisplayName(country,locale){return localizedCountryName(country,locale);}

export function readArchive(storage) {
  try {
    storage ??= globalThis.localStorage;
    const raw = storage.getItem(ARCHIVE_KEY);
    if (raw == null) return { v: 1, lives: [], settings: {} };
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.lives)) throw Error('Invalid archive');
    return parsed;
  } catch {
    return { v: 1, lives: [], settings: {}, readFailed: true };
  }
}

export function saveArchive(archive, storage) {
  try {
    storage ??= globalThis.localStorage;
    if (archive.readFailed) return false;
    archive.lives = archive.lives.slice(-MAX_ARCHIVE_LIVES);
    storage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
    return true;
  } catch {
    return false;
  }
}

export function saveActiveLife(life, locale, storage) {
  const a = readArchive(storage);
  if (!life || life.died) delete a.activeLife;
  else a.activeLife = life;
  return saveArchive(a, storage);
}
