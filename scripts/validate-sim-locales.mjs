import fs from 'node:fs';
import path from 'node:path';

const LOCALES = ['en', 'zh-cn', 'zh-tw', 'ja', 'ko', 'es', 'pt-br', 'fr', 'de', 'ru', 'th'];
const DIR = path.resolve('content/data/story-locales');

function flatten(obj, prefix = '', out = {}) {
  for (const [k, v] of Object.entries(obj || {})) {
    const p = prefix ? `${prefix}.${k}` : k; if (v && typeof v === 'object' && !Array.isArray(v)) flatten(v, p, out); else if (Array.isArray(v)) v.forEach((item, i) => { if (item && typeof item === 'object') flatten(item, `${p}[${i}]`, out); else out[`${p}[${i}]`] = item; }); else out[p] = v; } return out; }  const getVars = s => [...String(s || '').matchAll(/\{([a-zA-Z0-9_]+)\}/g)].map(m => m[1]).sort().join(','); const base = flatten(JSON.parse(fs.readFileSync(path.join(DIR, 'en.json'), 'utf8'))); let errors = 0;  for (const loc of LOCALES) { const file = path.join(DIR, `${loc}.json`);
  if (!fs.existsSync(file)) { console.error(`MISSING FILE: ${loc}.json`); errors++; continue; } const cur = flatten(JSON.parse(fs.readFileSync(file, 'utf8'))); let sameAsEn = 0, totalStr = 0;  for (const [k, enVal] of Object.entries(base)) { if (k === 'locale') continue; if (!(k in cur)) { console.error(`[${loc}] Missing key: ${k}`); errors++; continue; } if (typeof enVal === 'string') { totalStr++; if (!String(cur[k] || '').trim()) { console.error(`[${loc}] Empty value: ${k}`); errors++; } if (getVars(enVal) !== getVars(cur[k])) { console.error(`[${loc}] Placeholder mismatch at ${k}: expected {${getVars(enVal)}} got {${getVars(cur[k])}}`); errors++; } if (loc !== 'en' && enVal.length > 18 && cur[k] === enVal) sameAsEn++; } } if (loc !== 'en' && totalStr > 0 && sameAsEn / totalStr > 0.08) { console.error(`[${loc}] Too many untranslated strings: ${sameAsEn}/${totalStr}`);
    errors++;
  }
}

if (errors > 0) { console.error(`FAILED with ${errors} error(s).`); process.exit(1); } console.log(`OK: All ${LOCALES.length} sim locale packs validated with 0 errors.`);
