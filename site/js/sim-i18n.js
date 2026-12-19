// 11 语言运行时词典：支持嵌套 key 查找、变量插值、回退英文与原生 172 国国名
export const SUPPORTED_SIM_LOCALES = [
  'en', 'zh-cn', 'zh-tw', 'ja', 'ko', 'es', 'pt-br', 'fr', 'de', 'ru', 'th'
];

let ACTIVE_DICT = null;
let FALLBACK_DICT = null;
let ACTIVE_LOCALE = 'en';
const MESSAGE_KEYS = new Map();

export function normalizeSimLocale(locale) {
  const raw = String(locale || 'en').toLowerCase().replace('_', '-');
  if (SUPPORTED_SIM_LOCALES.includes(raw)) return raw;
  if (raw.startsWith('zh-hant') || raw.startsWith('zh-hk') || raw.startsWith('zh-tw')) return 'zh-tw';
  if (raw.startsWith('zh')) return 'zh-cn';
  if (raw.startsWith('pt')) return 'pt-br';
  const short = raw.split('-')[0];
  return SUPPORTED_SIM_LOCALES.includes(short) ? short : 'en';
}

export function setSimLocalePack(locale, dict, fallbackDict = null) {
  ACTIVE_LOCALE = normalizeSimLocale(locale);
  ACTIVE_DICT = dict || null;
  if (fallbackDict) FALLBACK_DICT = fallbackDict;
  else if (ACTIVE_LOCALE === 'en' && dict) FALLBACK_DICT = dict;
  MESSAGE_KEYS.clear();
  const index = (obj, prefix = '') => {
    for (const [key, value] of Object.entries(obj || {})) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (typeof value === 'string') MESSAGE_KEYS.set(value, path);
      else if (value && typeof value === 'object') index(value, path);
    }
  };
  index(FALLBACK_DICT);
}

function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  let cur = obj;
  for (const part of String(path).split('.')) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[part];
  }
  return cur;
}

export function formatVars(str, vars = null) {
  let out = String(str ?? '');
  if (!vars) return out;
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll(`{${k}}`, String(v ?? ''));
  }
  return out;
}

export function tSim(key, vars = null, defaultText = '') {
  const hit = getByPath(ACTIVE_DICT, key) ?? getByPath(FALLBACK_DICT, key);
  if (typeof hit === 'string') return formatVars(hit, vars);
  return formatVars(defaultText || key, vars);
}

export function tSimRaw(key) {
  return getByPath(ACTIVE_DICT, key) ?? getByPath(FALLBACK_DICT, key);
}

const REGION_CACHE = new Map();
export function localizedCountryName(country, locale = ACTIVE_LOCALE) {
  if (!country) return '';
  const loc = normalizeSimLocale(locale);
  const bcp47 = loc === 'zh-cn' ? 'zh-Hans' : loc === 'zh-tw' ? 'zh-Hant' : loc === 'pt-br' ? 'pt-BR' : loc;
  if (country.iso2 && typeof Intl !== 'undefined' && Intl.DisplayNames) {
    try {
      let dn = REGION_CACHE.get(bcp47);
      if (!dn) {
        dn = new Intl.DisplayNames([bcp47], { type: 'region' });
        REGION_CACHE.set(bcp47, dn);
      }
      const name = dn.of(String(country.iso2).toUpperCase());
      if (name && name !== country.iso2) return name;
    } catch {}
  }
  if (loc === 'zh-cn' || loc === 'zh-tw') return country.name_zh || country.name_en || '';
  if (loc === 'ko') return country.name_ko || country.name_en || '';
  return country.name_en || country.name_zh || '';
}

export function textSim(english, vars = null) {
  const source = ACTIVE_DICT?.sources?.[english];
  if (source) return formatVars(source, vars);
  const key = MESSAGE_KEYS.get(english);
  if (key) return tSim(key, vars, english);
  return formatVars(english, vars);
}

export async function fetchSimJson(url) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    if (!url) throw Error('Missing asset');
    const response = await fetch(url, {signal:controller.signal});
    if (!response.ok) throw Error('Asset unavailable');
    return await response.json();
  } finally { clearTimeout(timeout); }
}

const packLoads = new Map();
function dictionary(url, expectedLocale) {
  if (!packLoads.has(url)) packLoads.set(url, fetchSimJson(url).then(pack => {
    if (pack?.locale !== expectedLocale || !pack.ui?.birthSummary || !pack.ui.deathLog ||
        !pack.ui.c0021 || !pack.data?.themes || !pack.decisions?.age2 ||
        Object.keys(pack.decisions).length !== 38 || Object.keys(pack.events || {}).length !== 48 ||
        !Object.values(pack.decisions).every(d => d.title && d.prompt && d.options?.length >= 2 &&
          d.options.every(o => o.label))) throw Error('Incomplete locale');
    return pack;
  }).catch(() => { packLoads.delete(url); return null; }));
  return packLoads.get(url);
}

export async function loadSimLocalePack(config) {
  const locale = normalizeSimLocale(config.locale);
  const url = config.assets?.storyLocale;
  const fallbackUrl = config.assets?.storyLocaleFallback || url;
  const primary = await dictionary(url, locale);
  // All active language packs are complete. English is only needed on failure.
  const dict = primary || (url !== fallbackUrl && await dictionary(fallbackUrl, 'en'));
  if (!dict) throw Error('Locale unavailable');
  setSimLocalePack(locale, dict, dict);
}
