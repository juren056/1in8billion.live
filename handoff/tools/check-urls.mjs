#!/usr/bin/env node
// URL / SEO acceptance gate for the 1in8billion.live rewrite.
// Usage:
//   node tools/check-urls.mjs --offline                 # validate the handoff data only (no network)
//   node tools/check-urls.mjs --base http://127.0.0.1:8787
//   node tools/check-urls.mjs --base https://<preview>.workers.dev   (owner step: the preview URL is created by the owner, see AGENTS.md §0)
//   node tools/check-urls.mjs --base https://1in8billion.live --origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live
//        (after launch only: every page and every old URL requested on those origins must answer ONE 301 to https://1in8billion.live + the same path)
// Exit code 0 = all checks passed, 1 = at least one failure.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const args = process.argv.slice(2);
const offline = args.includes('--offline');
const base = (args[args.indexOf('--base') + 1] || '').replace(/\/$/, '');
if (!offline && !/^https?:\/\//.test(base)) { console.error('Pass --base <origin> or --offline'); process.exit(2); }
const ORIGINS_301 = args.includes('--origins-301') ? (args[args.indexOf('--origins-301') + 1] || '').split(',').map(o => o.trim().replace(/\/$/, '')).filter(Boolean) : [];

const hashedAssets=new Set();
const GA4 = 'G-NKD2PNDL3P', CLARITY = 'z10y02dkut', PUB = 'ca-pub-2031710024449901';
const ADS_TXT = 'google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0';
const ROBOTS = 'User-agent: *\nAllow: /\nSitemap: https://1in8billion.live/sitemap.xml';
const HREFLANG = { '': 'en', 'zh-cn': 'zh-CN', es: 'es', 'pt-br': 'pt-BR', fr: 'fr', de: 'de', ru: 'ru', ja: 'ja', ko: 'ko', 'zh-tw': 'zh-TW', th: 'th' };
// SEO content rules (AGENTS.md §10.1–10.4). PROD = the origin every absolute URL must use, also on previews.
const PROD = 'https://1in8billion.live';
const OG_LOCALE = { '': 'en_US', 'zh-cn': 'zh_CN', es: 'es_ES', 'pt-br': 'pt_BR', fr: 'fr_FR', de: 'de_DE', ru: 'ru_RU', ja: 'ja_JP', ko: 'ko_KR', 'zh-tw': 'zh_TW', th: 'th_TH' };
const CJK_LANGS = new Set(['zh-cn', 'zh-tw', 'ja', 'ko']);
const WIDE = /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/u;
const width = (t) => [...t].reduce((n, c) => n + (WIDE.test(c) ? 2 : 1), 0);
const decode = (t) => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n));
const textOf = (h) => decode(h.replace(/<(script|style|noscript|template|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const PLACEHOLDER = /\b(undefined|null|None|NaN|TODO|lorem)\b|\{\{|\}\}|^\s*—(?:\s|\/|$)/;
const seen = { title: new Map(), desc: new Map() };
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([a-z:-]+)\s*=\s*"([^"]*)"/gi)].map(a => [a[1].toLowerCase(), a[2]]));
const canonOf = (html) => [...html.matchAll(/<link\b[^>]*>/gi)].map(m => attrs(m[0])).find(l => (l.rel || '').toLowerCase() === 'canonical')?.href;

function parseCsv(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter(r => r.length > 1);
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])));
}

const map = parseCsv(fs.readFileSync(path.join(root, 'seo/redirects-map.csv'), 'utf8'));
const rj = JSON.parse(fs.readFileSync(path.join(root, 'seo/redirects.json'), 'utf8'));
const NEW = new Set(rj.newPages);
const rules = new Map(rj.redirects.map(r => [r.from, r.to]));
// hreflang clusters (AGENTS.md §10): the 7 core page types exist in all 11 languages; the same-kind comparison page (alternatives) only in 8
const CLUSTER = new Map();
for (const c of rj.hreflangClusters || []) for (const [hl, p] of Object.entries(c.alternates)) if (hl !== 'x-default') CLUSTER.set(p, c);
const ALT_PAGES = new Set((rj.hreflangClusters || []).filter(c => c.page === 'alternatives').flatMap(c => Object.entries(c.alternates).filter(([k]) => k !== 'x-default').map(([, v]) => v)));
const N_ALT = 8;
// ---------- frozen SEO layout (docs/SEO-LAYOUT-FINAL.md, seo/layout-final.json) ----------
// The 85 frozen pages may never be removed, renamed or moved. New pages may only be added under layout.reservedPatterns.
// Changing the frozen list means changing FROZEN_SHA256 here as well — that is the owner sign-off step (§0 of the spec).
const FROZEN_SHA256 = '7b95a1e6d0c670d3658a7d09912e2a12e0a71b792a067c288b2dea4ecdcaf93b';
const layout = JSON.parse(fs.readFileSync(path.join(root, 'seo/layout-final.json'), 'utf8'));
const FROZEN = layout.frozenPages;
const RESERVED = layout.reservedPatterns.map(r => ({ ...r, re: new RegExp(r.regex) }));
const SLUGS = new Set(parseCsv(fs.readFileSync(path.join(root, 'seo/country-slugs.csv'), 'utf8')).map(r => r.slug));
const reservedType = (p) => RESERVED.find(r => r.re.test(p));
const isFixedFile = (p) => layout.fixedFiles.includes(p) || layout.fixedFilePatterns.some(x => new RegExp(x).test(p));
const N_NEW = new Set(rj.newPages).size;
// names of other games: allowed only on the comparison pages (nominative, factual), never in other titles/descriptions (§10.1)
const brandFor = lang => lang === 'zh-cn' ? '80亿分之一' : lang === 'zh-tw' ? '80億分之一' : '1 in 8 Billion';
const OTHER_GAME = /80亿分之一|80億分之一|80億分の1|八十億分の一|80억 ?분의 ?1|1 in 8 billion|1in8b(?![a-z])|1 sur 8 milliards?|1 из 8 миллиард/i;
const failures = []; const fail = (m) => failures.push(m);

// ---------- seo/meta-copy.csv: the approved <title>/<meta description>/<h1> keyword for each of the 85 pages (AGENTS.md §10.1) ----------
const copyRows = parseCsv(fs.readFileSync(path.join(root, 'seo/meta-copy.csv'), 'utf8'));
const COPY = new Map(copyRows.map(r => [r.path, r]));
if (COPY.size !== copyRows.length) fail('seo/meta-copy.csv: duplicate path');
const PREFIX = { en: '', 'zh-CN': 'zh-cn', 'zh-TW': 'zh-tw', ja: 'ja', ko: 'ko', es: 'es', 'pt-BR': 'pt-br', fr: 'fr', de: 'de', ru: 'ru', th: 'th' };
// V2 titles use at most 55 code points and the localized brand. The historical
// description ceiling is a display heuristic. Approved copy must still match exactly.
const descLen = (lang, d) => CJK_LANGS.has(lang) ? [70, 200, width(d), 'width (CJK=2)'] : lang === 'th' ? [60, 170, [...d].length, 'code points'] : [70, 160, [...d].length, 'chars'];
function checkCopy() {
  const seenT = new Map(), seenD = new Map();
  if (COPY.size !== N_NEW) fail(`seo/meta-copy.csv has ${COPY.size} paths, expected ${N_NEW}`);
  for (const p of NEW) if (!COPY.has(p)) fail(`seo/meta-copy.csv: no row for ${p}`);
  for (const [p, r] of COPY) {
    if (!NEW.has(p)) fail(`seo/meta-copy.csv: ${p} is not a new page`);
    const lang = PREFIX[r.lang]; if (lang === undefined) { fail(`seo/meta-copy.csv ${p}: unknown lang ${r.lang}`); continue; }
    if (!(lang ? p.startsWith('/' + lang + '/') : !Object.keys(HREFLANG).some(k => k && p.startsWith('/' + k + '/')))) fail(`seo/meta-copy.csv ${p}: lang ${r.lang} does not match the path`);
    const brand = brandFor(lang);
    const t = r.title, d = r.description;
    if (!t.includes(brand) || t.endsWith(' | 1in8billion.live') || [...t].length > 55)
      fail(`seo/meta-copy.csv ${p}: title needs "${brand}", at most 55 characters, and no domain suffix`);
    if (/此生|This One Life/i.test(t + d + r.h1)) fail(`seo/meta-copy.csv ${p}: outdated brand`);
    if (width(t) < 15 || width(t) > 80) fail(`seo/meta-copy.csv ${p}: title width ${width(t)} outside 15–80`);
    const hook = t.split(' · ')[0]; if (width(hook) > 50) fail(`seo/meta-copy.csv ${p}: title hook width ${width(hook)} > 50 ("${hook}")`);
    const [lo, hi, n, unit] = descLen(lang, d);
    if (n < lo) fail(`seo/meta-copy.csv ${p}: description ${n} ${unit} below ${lo}`);
    if (n > hi) console.warn(`WARN seo/meta-copy.csv ${p}: description ${n} ${unit} exceeds suggested ${hi}`);
    for (const [m, k, v] of [[seenT, 'title', t], [seenD, 'description', d]]) { if (m.has(v)) fail(`seo/meta-copy.csv ${p}: duplicate ${k} (same as ${m.get(v)})`); else m.set(v, p); }
    for (const v of [t, d, r.h1]) if (PLACEHOLDER.test(v) || /[<>"]/.test(v)) fail(`seo/meta-copy.csv ${p}: placeholder or <>" in "${v}"`);
    const PAGE_TYPES = [...layout.corePageTypes, 'alternatives', ...RESERVED.map(x => x.type)];
    if (!PAGE_TYPES.includes(r.page)) fail(`seo/meta-copy.csv ${p}: page "${r.page}" is not a frozen or reserved page type`);
    if ((r.page === 'alternatives') !== ALT_PAGES.has(p)) fail(`seo/meta-copy.csv ${p}: page "${r.page}" does not match redirects.json hreflangClusters`);
    if (r.page !== 'alternatives' && OTHER_GAME.test([t, d, r.h1].join(' ').replaceAll(brand, ''))) fail(`seo/meta-copy.csv ${p}: another game's name outside the comparison pages (§10.1)`);
    const kw = r.primary_keyword.toLowerCase();
    if (!t.toLowerCase().includes(kw)) fail(`seo/meta-copy.csv ${p}: title missing keyword "${kw}"`);
    if (r.page === 'home' || r.page === 'alternatives') {
      if (!kw) fail(`seo/meta-copy.csv ${p}: missing primary keyword`);
      if (r.page === 'home' && r.h1 !== brand) fail(`seo/meta-copy.csv ${p}: home h1 must equal ${brand}`);
      if (r.page === 'alternatives' && !r.h1.toLowerCase().includes(kw)) fail(`seo/meta-copy.csv ${p}: comparison h1 missing keyword "${kw}"`);
    } else if (r.h1 || r.primary_keyword) fail(`seo/meta-copy.csv ${p}: h1/primary_keyword are only set for home and alternatives rows`);
  }
}
checkCopy();

// ---------- offline consistency ----------
if (map.length !== 275) fail(`redirects-map.csv has ${map.length} rows, expected 275`);
const pages = map.filter(r => r.lang !== '');
if (pages.length !== 258) fail(`expected 258 page rows, got ${pages.length}`);
if (rj.newPages.length !== NEW.size) fail(`redirects.json newPages has duplicates (${rj.newPages.length} entries, ${NEW.size} distinct)`);
if (ALT_PAGES.size < N_ALT) fail(`expected ≥ ${N_ALT} comparison (alternatives) pages, got ${ALT_PAGES.size}`);
// frozen inventory: nothing removed, nothing added outside the reserved patterns
if (crypto.createHash('sha256').update(FROZEN.join('\n')).digest('hex') !== FROZEN_SHA256 || layout.frozenPagesSha256 !== FROZEN_SHA256) fail('seo/layout-final.json frozenPages changed — the URL inventory is frozen (docs/SEO-LAYOUT-FINAL.md §0: owner sign-off required)');
if (FROZEN.length !== 85) fail(`frozen inventory must have 85 pages, has ${FROZEN.length}`);
for (const p of FROZEN) if (!NEW.has(p)) fail(`frozen page ${p} is missing from redirects.json newPages (frozen URLs can never be removed)`);
const HL_LAYOUT = Object.fromEntries(layout.languages.map(l => [l.prefix, l.hreflang]));
if (JSON.stringify(Object.entries(HL_LAYOUT).sort()) !== JSON.stringify(Object.entries(HREFLANG).sort())) fail('seo/layout-final.json languages differ from the gate language table');
for (const p of NEW) {
  if (!/^\/([a-z0-9-]+\/)*$/.test(p)) fail(`${p}: page URLs are lowercase ASCII and end with "/"`);
  if (layout.forbiddenPaths.includes(p)) fail(`${p}: forbidden path (docs/SEO-LAYOUT-FINAL.md §1)`);
  if (FROZEN.includes(p)) continue;
  const t = reservedType(p);
  if (!t) { fail(`${p}: new page outside the frozen inventory and outside every reserved pattern (docs/SEO-LAYOUT-FINAL.md §1.3)`); continue; }
  const g = p.match(t.re).groups || {};
  if (t.type === 'country' && !SLUGS.has(g.slug)) fail(`${p}: country slug "${g.slug}" is not in seo/country-slugs.csv`);
  if (t.type === 'compare') { if (!SLUGS.has(g.a) || !SLUGS.has(g.b) || g.a === g.b) fail(`${p}: compare slugs must be two different slugs from seo/country-slugs.csv`); if (NEW.has(p.replace(`${g.a}-vs-${g.b}`, `${g.b}-vs-${g.a}`))) fail(`${p}: the reverse order is also a page (only one order may exist)`); }
}
for (const p of NEW) {
  const c = CLUSTER.get(p)?.alternates; if (c && !c.en) fail(`${p}: its hreflang cluster has no English page (x-default must exist)`);
  if (rules.get(p + 'index.html') !== p) fail(`${p}: missing normalize rule ${p}index.html → ${p}`);
  if (p !== '/' && rules.get(p.replace(/\/$/, '')) !== p) fail(`${p}: missing normalize rule ${p.replace(/\/$/, '')} → ${p}`);
}
for (const p of NEW) if (!CLUSTER.has(p)) fail(`${p}: not in any hreflangClusters entry`);
for (const c of rj.hreflangClusters || []) { const xd = c.alternates['x-default']; if (!xd || xd !== c.alternates.en) fail(`hreflang cluster ${c.page}: x-default must be the English page`); }
for (const p of ALT_PAGES) { const r = map.find(x => x.old_path === p); if (!r || r.new_status !== '200') fail(`${p}: comparison page must stay 200 at the same URL (GSC top page)`); }
if (rules.size !== rj.redirects.length) fail('duplicate source in redirects.json');
for (const r of pages) {
  if (r.new_status === '200') { if (!NEW.has(r.old_path)) fail(`kept URL ${r.old_path} is not one of the ${N_NEW} new pages`); }
  else if (r.new_status === '301') {
    if (!NEW.has(r.new_target.split(/[?#]/, 1)[0])) fail(`${r.old_path} → ${r.new_target}: target not a new page`);
    if (rules.get(r.old_path) !== r.new_target) fail(`${r.old_path}: redirects.json disagrees with CSV`);
  } else fail(`${r.old_path}: unexpected status ${r.new_status}`);
}
for (const [from, to] of rules) {
  const t = to.split(/[?#]/, 1)[0];
  if (!NEW.has(t) && to !== '/public-assets/og.png') fail(`rule ${from} → ${to}: target not a new page`);
  if (rules.has(t)) fail(`chain: ${from} → ${to} → ${rules.get(t)}`);
  if (NEW.has(from)) fail(`rule source ${from} is itself a new page`);
}
console.log(`offline: ${map.length} csv rows, ${pages.length} pages, ${rules.size} redirect rules, ${NEW.size} new pages, ${COPY.size} meta-copy rows`);
if (offline) done();

// ---------- live checks ----------
const locales = new Map(Object.keys(HREFLANG).map(lang => [
  lang, JSON.parse(fs.readFileSync(path.join(root, '../content/i18n', (lang || 'en') + '.json'), 'utf8'))
]));
// V2 game and atlas entry screens have a short localized prompt and CTA, not an article.
function checkAppEntry(p, main, kind, lang, copy) {
  const prefix = lang ? '/' + lang : '';
  const start = [...main.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].some(([,attr,label]) =>
    attrs(attr).href === prefix + '/play/?autostart=1' && textOf(label) === copy.start);
  if (!start || !/\bdata-retry\b/.test(main)) fail(`${p}: missing localized start link or recovery control`);
  if (kind === 'play') {
    const game = main.match(/<section\b[^>]*\sid="game"[^>]*>([\s\S]*?)<\/section>/i)?.[1] || '';
    if (!textOf(game).includes(copy.poem) || !textOf(game).includes(copy.free) ||
        !textOf(main.match(/<noscript>([\s\S]*?)<\/noscript>/i)?.[1] || ''))
      fail(`${p}: missing server-rendered game prompt, explanation or no-script message`);
  } else if (!textOf(main).includes(copy.codexIntro) || !main.includes(' id="collection"') ||
      !main.includes('href="' + prefix + '/passport/"')) {
    fail(`${p}: missing server-rendered atlas introduction, collection or passport link`);
  }
}
async function get(p) {
  const res = await fetch(base + p, { redirect: 'manual', headers: { 'user-agent': 'rewrite-url-gate/1.0' } });
  const body = [200,404].includes(res.status) ? await res.text() : (await res.arrayBuffer(), '');
  if(res.status===404&&canonOf(body))fail(`${p}: 404 must not contain canonical`);
  const cache=res.headers.get('cache-control')||'';if((cache.match(/max-age\s*=/gi)||[]).length>1)fail(`${p}: conflicting Cache-Control max-age values`);
  return { status: res.status, loc: res.headers.get('location'), body, headers: res.headers };
}
async function expect301(from, to) {
  const a = await get(from);
  if (a.status !== 301) return fail(`${from}: expected 301, got ${a.status}`);
  const destination = new URL(to, base + '/');
  if (!a.loc || new URL(a.loc, base + '/').href !== destination.href)
    return fail(`${from}: Location ${a.loc} ≠ ${to}`);
  const b = await get(destination.pathname + destination.search);
  if (destination.hash && b.body.split(' id="' + destination.hash.slice(1) + '"').length !== 2)
    fail(`${from} → ${to}: missing or duplicated anchor`);
  if (b.status !== 200) fail(`${from} → ${to}: target returned ${b.status} (must be 200, single hop)`);
}
function checkPage(p, html) {
  const seg = p.split('/')[1]; const lang = HREFLANG[seg] !== undefined ? seg : '';
  const code = HREFLANG[lang];
  const htmlLang = html.match(/<html[^>]*\slang="([^"]+)"/i)?.[1];
  if (htmlLang !== code) fail(`${p}: <html lang="${htmlLang}"> should be "${code}"`);
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => Object.fromEntries([...m[0].matchAll(/([a-z-]+)\s*=\s*"([^"]*)"/gi)].map(a => [a[1].toLowerCase(), a[2]])));
  const canonicals = links.filter(l => (l.rel || '').toLowerCase() === 'canonical');
  const canon = canonicals[0]?.href;
  if (canonicals.length !== 1 || canon !== PROD + p) fail(`${p}: expected one self canonical ${PROD + p}`);
  const altLinks = links.filter(l => (l.rel || '').toLowerCase() === 'alternate' && l.hreflang);
  const alts = altLinks.map(l => l.hreflang);
  // hreflang = exactly the cluster of this page (redirects.json hreflangClusters): same page in every language that has it + x-default (English)
  const cl = CLUSTER.get(p)?.alternates || {}; const want = Object.keys(cl);
  if (alts.length !== want.length) fail(`${p}: ${alts.length} hreflang links, expected ${want.length} (${want.length - 1} langs + x-default)`);
  for (const c of want) if (!alts.includes(c)) fail(`${p}: missing hreflang ${c}`);
  for (const l of altLinks) {
    if (!(l.hreflang in cl)) { fail(`${p}: hreflang ${l.hreflang} has no page in this cluster`); continue; }
    if (l.href !== PROD + cl[l.hreflang]) fail(`${p}: hreflang ${l.hreflang} href ${l.href} ≠ ${PROD + cl[l.hreflang]}`);
  }
  const rest = lang ? p.slice(lang.length + 1) : p;
  if (!html.includes(CLARITY)) fail(`${p}: Clarity ${CLARITY} missing`);
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => Object.fromEntries([...m[0].matchAll(/([a-z:-]+)\s*=\s*"([^"]*)"/gi)].map(a => [a[1].toLowerCase(), a[2]])));
  const meta = (k) => metas.find(m => m.property === k || m.name === k)?.content;
  if (!/\/public-assets\/og\.png$/.test(meta('og:image') || '')) fail(`${p}: og:image must be https://1in8billion.live/public-assets/og.png`);
  if (meta('og:image:width') !== '1200' || meta('og:image:height') !== '630') fail(`${p}: og:image:width/height must be 1200/630`);
  if (!/\/public-assets\/og\.png$/.test(meta('twitter:image') || '')) fail(`${p}: twitter:image must be the same og.png`);
  // ---- §10.1–10.4 content SEO ----
  const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] || '').trim();
  const desc = decode(meta('description') || '').trim();
  const isHome = rest === '/', kind = ALT_PAGES.has(p) ? 'alternatives' : (rest.split('/')[1] || 'home');
  if ([...html.matchAll(/<title\b/gi)].length !== 1 || metas.filter(m => m.name === 'description').length !== 1)
    fail(`${p}: expected one title and one meta description`);
  if (decode(meta('og:title') || '') !== title || decode(meta('og:description') || '') !== desc)
    fail(`${p}: OG title and description must match page copy`);
  const cp = COPY.get(p);
  if (cp && title !== cp.title) fail(`${p}: <title> "${title}" differs from seo/meta-copy.csv "${cp.title}" (change the CSV first, then the page — §10.1)`);
  if (cp && desc !== cp.description) fail(`${p}: meta description differs from seo/meta-copy.csv (§10.1)`);
  for (const [k, v] of [['title', title], ['desc', desc]]) { if (seen[k].has(v)) fail(`${p}: duplicate ${k} (same as ${seen[k].get(v)})`); else seen[k].set(v, p); }
  for(const m of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))hashedAssets.add(m[1]);
  const copy = locales.get(lang);
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map(m => textOf(m[1].replace(/<\/?span\b[^>]*>/gi, '')));
  if (h1s.length !== 1) fail(`${p}: ${h1s.length} <h1>, expected exactly 1 (§10.2)`);
  for (const [k, v] of [['title', title], ['description', desc], ['h1', h1s[0] || '']]) if (PLACEHOLDER.test(v)) fail(`${p}: ${k} contains placeholder text: "${v}"`);
  if (kind === 'alternatives' && cp?.primary_keyword && !(h1s[0] || '').toLowerCase().includes(cp.primary_keyword.toLowerCase())) fail(`${p}: ${kind} <h1> must contain the keyword "${cp.primary_keyword}" from seo/meta-copy.csv (§10.2)`);
  const expectedH1 = cp?.h1 || (kind === 'play' ? copy.nav.play + ' · ' + brandFor(lang) : copy.collectionTitles[kind] || copy.nav[kind]);
  if (!h1s[0] || (expectedH1 && h1s[0] !== expectedH1)) fail(`${p}: <h1> differs from the localized heading "${expectedH1}"`);
  const mains = [...html.matchAll(/<main\b[^>]*>([\s\S]*?)<\/main>/gi)];
  if (mains.length !== 1) fail(`${p}: ${mains.length} <main>, expected exactly 1 (§10.2)`);
  else if (kind === 'play' || kind === 'codex') checkAppEntry(p, mains[0][1], kind, lang, copy);
  else {
    const t = textOf(mains[0][1]); const big = ['home', 'about'].includes(kind);
    const [n, min, unit] = (CJK_LANGS.has(lang) || lang === 'th') ? [t.replace(/\s/g, '').length, big ? 300 : 160, 'chars'] : [t.split(' ').filter(w => /\p{L}/u.test(w)).length, big ? 150 : 80, 'words'];
    if (n < min) fail(`${p}: only ${n} ${unit} of server-rendered text in <main>, need ≥ ${min} without JS (§10.2)`);
  }
  if (/noindex/i.test(meta('robots') || '') || /noindex/i.test(meta('googlebot') || '')) fail(`${p}: meta robots noindex on a sitemap page`);
  if (meta('og:url') !== canon) fail(`${p}: og:url ${meta('og:url')} ≠ canonical ${canon}`);
  if (!meta('og:title') || !meta('og:description') || meta('og:type') !== 'website') fail(`${p}: og:title/og:description/og:type=website required`);
  if (decode(meta('og:site_name') || '') !== brandFor(lang)) fail(`${p}: og:site_name must be "${brandFor(lang)}"`);
  if (meta('og:locale') !== OG_LOCALE[lang]) fail(`${p}: og:locale ${meta('og:locale')} ≠ ${OG_LOCALE[lang]}`);
  const locAlt = metas.filter(m => m.property === 'og:locale:alternate').map(m => m.content).sort();
  const hlToOg = Object.fromEntries(Object.entries(HREFLANG).map(([k, v]) => [v, OG_LOCALE[k]]));
  const wantAlt = want.filter(h => h !== 'x-default' && h !== code).map(h => hlToOg[h]).sort();
  if (locAlt.join() !== wantAlt.join()) fail(`${p}: og:locale:alternate must list the other ${wantAlt.length} locales of this page's cluster`);
  if (!(meta('og:image:alt') || '').trim()) fail(`${p}: og:image:alt missing`);
  if (meta('twitter:card') !== 'summary_large_image') fail(`${p}: twitter:card must be summary_large_image`);
  // JSON-LD
  const types = new Set(); const nodes = [];
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch (e) { fail(`${p}: invalid JSON-LD (${e.message})`); continue; }
    const walk = (o) => {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(walk);
      if (Object.hasOwn(o, 'aggregateRating') || Object.hasOwn(o, 'review') ||
          [].concat(o['@type']).some(t => t === 'Review' || t === 'AggregateRating'))
        fail(`${p}: aggregateRating/review in JSON-LD — no real ratings exist (§10.4)`);
      if (o['@type']) { [].concat(o['@type']).forEach(t => types.add(t)); nodes.push(o); }
      Object.values(o).forEach(walk);
    };
    walk(j);
  }
  const need = isHome ? ['WebSite', 'FAQPage'] : kind === 'play' ? ['VideoGame', 'BreadcrumbList'] : kind === 'about' ? ['FAQPage', 'BreadcrumbList'] : ['BreadcrumbList'];
  for (const t of need) if (!types.has(t)) fail(`${p}: JSON-LD ${t} missing (§10.4)`);
  // FAQPage must mirror visible text: every Question.name must appear in <main> (§10.4 — no hidden FAQ markup)
  const mainText = textOf(mains[0]?.[1] || '');
  for (const q of nodes.filter(n => [].concat(n['@type']).includes('Question'))) { const nm = decode(String(q.name || '')).replace(/\s+/g, ' ').trim(); if (!nm || !mainText.includes(nm)) fail(`${p}: FAQ question "${nm}" is in JSON-LD but not visible in <main> (§10.4)`); }
  // search intent: every page except /play/ links to that language's /play/ inside <main> (§10.2a)
  if (kind === 'alternatives' && !/<time\b[^>]*datetime="\d{4}-\d{2}-\d{2}"/i.test(mains[0]?.[1] || '')) fail(`${p}: comparison page needs a visible review date <time datetime="YYYY-MM-DD"> in <main> (§10.2a)`);
  if (isHome) { const ap = [...ALT_PAGES].find(a => CLUSTER.get(a)?.alternates[code] === a); if (ap && !new RegExp(`href="(${PROD.replace(/\./g, '\\.')})?${ap}"`).test(html)) fail(`${p}: home must link to ${ap} (§10.2a)`); }
  if (kind !== 'play') { const playPath = (lang ? '/' + lang : '') + '/play/'; const hrefs = [...(mains[0]?.[1] || '').matchAll(/<a\b[^>]*href="([^"]*)"/gi)].map(m => { try { return new URL(decode(m[1]), PROD + p).pathname; } catch { return ''; } }); if (!hrefs.includes(playPath)) fail(`${p}: <main> has no link to ${playPath} (§10.2a)`); }
  const ws = nodes.find(n => [].concat(n['@type']).includes('WebSite'));
  if (ws && (ws.name !== brandFor(lang) || ws.alternateName !== '1in8billion.live' ||
      ws.url !== PROD + '/' || ws.inLanguage !== code)) fail(`${p}: WebSite must match the localized brand, domain, site URL and language`);
  const bc = nodes.find(n => [].concat(n['@type']).includes('BreadcrumbList'));
  if (bc) { const items = (bc.itemListElement || []).map(e => typeof e.item === 'string' ? e.item : e.item?.['@id']); if (items.length < 2 || new Set(items).size !== items.length || items[items.length - 1] !== canon) fail(`${p}: BreadcrumbList needs ≥ 2 items with distinct URLs, last = canonical`); }
  if (!title.includes(brandFor(lang)) || /此生|This One Life/i.test(title)) fail(`${p}: incorrect title brand`);
  if (!/analytics-config\.js|G-NKD2PNDL3P/.test(html)) fail(`${p}: GA4 loader missing`);
  if (!/<meta\b(?=[^>]*name="google-adsense-account")(?=[^>]*content="ca-pub-2031710024449901")[^>]*>/i.test(html)) fail(`${p}: AdSense account meta missing`);
  // frozen inventory: every internal <a href> points at a page of the inventory (never at a redirect or an unknown URL) or at a fixed file
  for (const m of html.matchAll(/<a\b[^>]*\shref="([^"#]*)(?:#[^"]*)?"/gi)) {
    let u; try { u = new URL(decode(m[1]) || p, PROD + p); } catch { continue; }
    if (u.origin !== PROD && !(base && u.origin === new URL(base).origin)) continue;
    const t = u.pathname;
    if (NEW.has(t) || isFixedFile(t)) continue;
    fail(`${p}: internal link to ${t}${rules.has(t) ? ' (a redirect — link the final page)' : ' (not in the frozen inventory)'}`);
  }
}

const jobs = [];
for (const r of pages) jobs.push(async () => {
  if (r.new_status === '200') { const a = await get(r.old_path); if (a.status !== 200) fail(`${r.old_path}: expected 200, got ${a.status}`); }
  else await expect301(r.old_path, r.new_target);
});
for (const [from, to] of rules) if (!pages.some(r => r.old_path === from)) jobs.push(() => expect301(from, to));
for (const p of NEW) jobs.push(async () => { const a = await get(p); if (a.status !== 200) return fail(`new page ${p}: ${a.status}`); checkPage(p, a.body); });
const special = {
  '/yandex_5a1d54042883dd6c.html': (a) => a.status === 200 || 'must be 200 directly (no 307)',
  '/ads.txt': (a) => (a.status === 200 && a.body.trim() === ADS_TXT) || 'missing or content changed',
  '/robots.txt': (a) => (a.status === 200 && a.body.split('\n').map(l => l.trim()).filter(Boolean).join('\n') === ROBOTS) || `must be exactly the frozen robots.txt (docs/SEO-LAYOUT-FINAL.md §4): ${JSON.stringify(ROBOTS)}`,
  // /sitemap.xml = sitemap index of the 11 per-language sitemaps (docs/SEO-LAYOUT-FINAL.md §4); checked in its own job below
  '/LICENSE': (a) => a.status === 200 || 'linked from the live /about/ page; keep it answering 200',
  '/en/': (a) => a.status === 404 || 'there is no /en/ prefix; must be a plain 404',
  '/this-page-does-not-exist-404-check/': (a) => (a.status === 404) || 'unknown URLs must return a real 404 status (no soft 404)',
  '/play/?country=japan': (a) => (a.status === 200 && canonOf(a.body) === PROD + '/play/') || 'must open, canonical = /play/ without query',
  '/llms.txt': (a) => a.status === 200 || 'missing',
  '/favicon.ico': (a) => a.status === 200 || 'missing',
  '/manifest.json': (a) => {
    if (a.status !== 200) return 'missing';
    const expected = JSON.parse(fs.readFileSync(path.join(root, 'design/icons/manifest.json'), 'utf8'));
    try {
      const m = JSON.parse(a.body);
      return (isDeepStrictEqual(m, expected) && m.icons.some(i => i.purpose === 'maskable')) || 'manifest differs from handoff/design/icons/manifest.json or lacks maskable icon';
    } catch { return 'invalid JSON'; }
  },
  '/sw.js': (a) => (a.status === 200 && /caches\.delete/.test(a.body) && /unregister/.test(a.body)) || 'must be the cache-clearing, self-unregistering version',
  '/public-assets/apple-touch-icon.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-192.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-16.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-32.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-48.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-64.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-96.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-128.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-256.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-512.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-master.png': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-master.svg': (a) => a.status === 200 || 'missing',
  '/public-assets/brand.svg': (a) => a.status === 200 || 'missing',
  '/public-assets/icon-maskable-512.png': (a) => a.status === 200 || 'missing',
  '/analytics-config.js': (a) => (a.status === 200 && a.body.includes(GA4)) || 'GA4 id missing',
  '/?edu=1': (a) => (a.status === 200 && canonOf(a.body) === PROD + '/') || 'homepage param must open with canonical /',
  '/release.json': (a) => a.status === 200 || 'missing',
  '/data/countries.json': (a) => a.status === 200 || 'keep serving the public data file',
  '/api/keepsake/health': (a) => a.status === 200 || 'Worker /api/* must keep working',
};
jobs.push(async () => {
  const res = await fetch(base + '/public-assets/og.png', { redirect: 'manual' });
  if (res.status !== 200) return fail(`/public-assets/og.png: status ${res.status}`);
  const b = new Uint8Array(await res.arrayBuffer()); const dv = new DataView(b.buffer);
  const png = b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  if (!png || dv.getUint32(16) !== 1200 || dv.getUint32(20) !== 630) fail('/public-assets/og.png: must be the V1 PNG 1200×630 (handoff/design/icons/public-assets/og.png)');
});
for (const [p, fn] of Object.entries(special)) jobs.push(async () => { const a = await get(p); const ok = fn(a); if (ok !== true) fail(`${p}: ${ok} (status ${a.status})`); });
// sitemap index + per-language sitemaps: together exactly the pages of redirects.json newPages, each with its hreflang cluster
jobs.push(async () => {
  const bad = []; const idx = await get('/sitemap.xml');
  if (idx.status !== 200 || !/<sitemapindex\b/.test(idx.body)) return fail('/sitemap.xml: must be a <sitemapindex> (status ' + idx.status + ')');
  const want = layout.languages.map(l => PROD + l.sitemap).sort();
  const got = [...idx.body.matchAll(/<sitemap>([\s\S]*?)<\/sitemap>/g)].map(m => m[1]);
  const locs = got.map(u => u.match(/<loc>([^<]+)<\/loc>/)?.[1] || '').sort();
  if (locs.join() !== want.join()) bad.push(`index must list exactly ${want.length} per-language sitemaps`);
  const lmOk = (lm) => lm && /^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2}))?$/.test(lm) && Date.parse(lm) <= Date.now() + 864e5;
  for (const u of got) if (/<lastmod>/.test(u) && !lmOk(u.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1])) bad.push('index entry lastmod missing/invalid');
  const listed = [];
  for (const l of layout.languages) {
    const a = await get(l.sitemap); if (a.status !== 200) { bad.push(`${l.sitemap}: status ${a.status}`); continue; }
    for (const u of [...a.body.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => m[1])) {
      const loc = u.match(/<loc>([^<]+)<\/loc>/)?.[1] || ''; let pth = '';
      try { pth = new URL(loc).pathname; } catch {}
      if (!loc.startsWith(PROD + '/') || !NEW.has(pth) || new URL(loc).search || new URL(loc).hash) { bad.push(`${loc}: not one of the ${N_NEW} pages`); continue; }
      const seg = pth.split('/')[1]; const lp = HREFLANG[seg] !== undefined && seg ? seg : '';
      if (lp !== l.prefix) bad.push(`${loc}: listed in ${l.sitemap}, belongs to another language`);
      listed.push(pth);
      const cl = CLUSTER.get(pth).alternates; const xs = [...u.matchAll(/<xhtml:link\b[^>]*>/g)].map(m => attrs(m[0]));
      if (xs.length !== Object.keys(cl).length || xs.some(x => PROD + cl[x.hreflang] !== x.href)) bad.push(`${loc}: needs exactly the ${Object.keys(cl).length} xhtml:link alternates of its cluster`);
      if (/<lastmod>/.test(u) && !lmOk(u.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1])) bad.push(`${loc}: lastmod missing/invalid`);
    }
  }
  if (listed.length !== N_NEW || new Set(listed).size !== N_NEW) bad.push(`per-language sitemaps list ${listed.length} URLs (${new Set(listed).size} distinct), expected exactly the ${N_NEW} pages`);
  if (bad.length) fail('/sitemap.xml: ' + bad.slice(0, 5).join('; ') + (bad.length > 5 ? ` … +${bad.length - 5}` : ''));
});
// forbidden paths never answer 200 (docs/SEO-LAYOUT-FINAL.md §1)
jobs.push(async () => { const bad = []; for (const p of layout.forbiddenPaths) if (p !== '/en/') { const a = await get(p); if (a.status === 200) bad.push(p); } if (bad.length) fail(`forbidden paths answer 200 (must be 404): ${bad.join(' ')}`); });
// the handoff package and Codex's local report are repo-only: never served from dist/ (AGENTS.md §0, §12.0 allowlist build)
jobs.push(async () => { const bad = []; for (const p of ['/handoff/AGENTS.md', '/handoff/seo/redirects.json', '/handoff-report/REPORT.md']) { const a = await get(p); if (a.status === 200) bad.push(p); } if (bad.length) fail(`repo-only files are served (must be 404, keep handoff/ and handoff-report/ out of dist/): ${bad.join(' ')}`); });
// the 404 page body must be noindex (status 404 alone is checked above)
jobs.push(async () => { const r = await fetch(base + '/this-page-does-not-exist-404-check/', { redirect: 'manual' }); const t = await r.text(); if (r.status === 404 && !/<meta[^>]*name="robots"[^>]*noindex/i.test(t)) fail('404 page: must contain <meta name="robots" content="noindex">'); });

// http → https and www → apex: ONE 301 straight to https://1in8billion.live + the same path (AGENTS.md §10, after launch)
for (const o of ORIGINS_301) for (const p of [...NEW, ...pages.map(r => r.old_path).filter(x => !NEW.has(x))]) jobs.push(async () => {
  const res = await fetch(o + p, { redirect: 'manual', headers: { 'user-agent': 'rewrite-url-gate/1.0' } }); await res.arrayBuffer();
  if (res.status !== 301 || res.headers.get('location') !== PROD + p) fail(`${o}${p}: expected one 301 to ${PROD}${p}, got ${res.status} ${res.headers.get('location') || ''}`);
});

for(const p of ['/about//','//about/','/play//','/zh-cn//codex/'])jobs.push(async()=>{const r=await get(p);if(r.status!==301||r.loc!==PROD+p.replace(/\/{2,}/g,'/'))fail(`${p}: must normalize in one 301, never 307`);});
for(const p of ['/404.html','/404'])jobs.push(async()=>{const r=await get(p);if(r.status!==404||!/<meta[^>]*name="robots"[^>]*noindex/i.test(r.body))fail(`${p}: must serve noindex 404 directly, never redirect`);});
let i = 0; await Promise.all(Array.from({ length: 8 }, async () => { while (i < jobs.length) { const j = jobs[i++]; try { await j(); } catch (e) { fail(String(e)); } } }));
console.log(`live: ${jobs.length} checks against ${base}${ORIGINS_301.length ? ' + 301 origins ' + ORIGINS_301.join(' ') : ''}`);
await Promise.all([...hashedAssets].map(async p=>{try{const r=await get(p),cache=r.headers.get('cache-control')||'';if(r.status!==200||cache!=='public, max-age=31536000, immutable')fail(`${p}: hashed asset Cache-Control must be public, max-age=31536000, immutable (got ${cache})`);}catch(e){fail(String(e));}}));
done();

function done() {
  if (failures.length) { console.error(`FAIL (${failures.length})`); for (const f of failures.slice(0, Number(process.env.MAX_FAIL || 200))) console.error(' - ' + f); process.exit(1); }
  console.log('PASS'); process.exit(0);
}
