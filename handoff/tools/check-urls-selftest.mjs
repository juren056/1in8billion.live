#!/usr/bin/env node
// Self-test for tools/check-urls.mjs (no network, nothing deployed).
// Starts a throw-away local mock of the *target* site built from seo/redirects.json, then runs the gate against it twice:
//   1) a mock that follows every rule  → the gate must print PASS
//   2) the same mock with 12 known defects → the gate must FAIL and report exactly those defects (15 lines: the duplicate title also differs from seo/meta-copy.csv, and the soft 404 also breaks /en/ and the forbidden paths)
//   2b) the compliant mock but serving the repo-only handoff/ and handoff-report/ files → the gate must FAIL with exactly that one line
//   3) offline, frozen inventory: an unreserved page added → FAIL; a frozen page removed → FAIL; a valid reserved-pattern page added → PASS
// Both runs also pass --origins-301 with a second mock that plays http:// / www (defect 10: one page answers 302 there).
// Usage: node tools/check-urls-selftest.mjs      (exit 0 = the gate behaves as specified)
// The mock text is filler for the test only — it is NOT site copy.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const rj = JSON.parse(fs.readFileSync(path.join(root, 'seo/redirects.json'), 'utf8'));
const NEW = rj.newPages; const RULES = new Map(rj.redirects.map(r => [r.from, r.to]));
const CL = new Map(); for (const c of rj.hreflangClusters) for (const [h, p] of Object.entries(c.alternates)) if (h !== 'x-default') CL.set(p, c.alternates);
const ALT = new Set(Object.entries(rj.hreflangClusters.find(c => c.page === 'alternatives').alternates).filter(([h]) => h !== 'x-default').map(([, p]) => p));
const PROD = 'https://1in8billion.live';
const L = { '': 'en', 'zh-cn': 'zh-CN', es: 'es', 'pt-br': 'pt-BR', fr: 'fr', de: 'de', ru: 'ru', ja: 'ja', ko: 'ko', 'zh-tw': 'zh-TW', th: 'th' };
const OGL = { '': 'en_US', 'zh-cn': 'zh_CN', es: 'es_ES', 'pt-br': 'pt_BR', fr: 'fr_FR', de: 'de_DE', ru: 'ru_RU', ja: 'ja_JP', ko: 'ko_KR', 'zh-tw': 'zh_TW', th: 'th_TH' };
// titles, descriptions and home h1s come from seo/meta-copy.csv, exactly as the real build must use them
const COPY = new Map(fs.readFileSync(path.join(root, 'seo/meta-copy.csv'), 'utf8').replace(/^\uFEFF/, '').trim().split('\n').slice(1).map(l => { const c = []; let cell = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"' && l[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') q = false; else cell += ch; } else if (ch === '"') q = true; else if (ch === ',') { c.push(cell); cell = ''; } else cell += ch; } c.push(cell); return [c[0], { title: c[3], description: c[4], h1: c[5] }]; }));
const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const CJK = new Set(['zh-cn', 'zh-tw', 'ja', 'ko']);
const split = (p) => { const s = p.split('/')[1]; const lang = s in L && s !== '' ? s : ''; return { lang, rest: lang ? p.slice(lang.length + 1) : p }; };
const words = (n, seed) => Array.from({ length: n }, (_, i) => ['alpha', 'river', 'stone', 'cloud', 'maple', 'ember', 'harbor', 'meadow'][(i + seed) % 8]).join(' ');
const cjk = (n, seed) => Array.from({ length: n }, (_, i) => '天地山水风云日月星海'[(i + seed) % 10]).join('');
const og = fs.readFileSync(path.join(root, 'design/icons/public-assets/og.png'));
const manifest = fs.readFileSync(path.join(root, 'design/icons/manifest.json'), 'utf8');

function page(p, broken, auditDefect='') {
  const { lang, rest } = split(p); const kind = ALT.has(p) ? 'alternatives' : rest.split('/')[1] || 'home'; const id = NEW.indexOf(p);
  const brand = lang === 'zh-cn' ? '80亿分之一' : lang === 'zh-tw' ? '80億分之一' : '1 in 8 Billion';
  let title = esc(COPY.get(p).title);
  if (broken && p === '/de/codex/') title = esc(COPY.get('/fr/codex/').title); // defect 1: duplicate of /fr/codex/ (and ≠ meta-copy.csv)
  const desc = esc(COPY.get(p).description);
  const copy = JSON.parse(fs.readFileSync(path.join(root, '../content/i18n', (lang || 'en') + '.json'), 'utf8'));
  const heading = COPY.get(p).h1 || (kind === 'play' ? copy.nav.play + ' · ' + brand : copy.collectionTitles[kind] || copy.nav[kind]);
  const h1 = auditDefect === 'dash' && p === '/ja/codex/' ? '— / 30' : esc(heading).replace(/^80[亿億]/, '<span>$&</span>');
  const body = CJK.has(lang) || lang === 'th' ? cjk(320, id) : words(170, id);
  const canon = PROD + p;
  const cl = CL.get(p);
  const alts = Object.entries(cl).map(([h, u]) => `<link rel="alternate" hreflang="${h}" href="${PROD}${u}">`).join('');
  const loc = Object.keys(OGL).filter(k => k !== lang && L[k] in cl).map(k => `<meta property="og:locale:alternate" content="${OGL[k]}">`).join('');
  const home = PROD + (lang ? '/' + lang + '/' : '/');
  const ld = [];
  if (kind === 'home') ld.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: brand, alternateName: '1in8billion.live', url: PROD + '/', inLanguage: L[lang] });
  else ld.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: brand, item: home }, { '@type': 'ListItem', position: 2, name: kind, item: canon }] });
  if (kind === 'play') ld.push({ '@context': 'https://schema.org', '@type': 'VideoGame', name: brand, url: canon, gamePlatform: 'Web browser', isAccessibleForFree: true });
  if (auditDefect === 'rating' && p === '/') ld[0].publisher = { review: { name: 'Injected rating' } };
  const faqQ = `Mock question ${id} for ${kind}?`;
  if (kind === 'about' || kind === 'home') ld.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: faqQ, acceptedAnswer: { '@type': 'Answer', text: 'Mock answer.' } }] });
  const faqHtml = (kind === 'about' || kind === 'home') && !(broken && p === '/fr/about/') ? `<h2>${faqQ}</h2><p>Mock answer.</p>` : ''; // defect 7: FAQ only in JSON-LD
  const playLink = kind === 'play' || (broken && p === '/ko/privacy/') ? '' : `<a href="${lang ? '/' + lang : ''}/play/">play</a>`; // defect 8: no link to /play/
  const badLink = !broken ? '' : p === '/de/terms/' ? '<a href="/de/guides/">old</a>' : p === '/th/about/' ? '<a href="/th/blog/">new</a>' : ''; // defect 11: link to a redirect; defect 12: link to a URL outside the frozen inventory
  const altLink = kind === 'home' ? [...ALT].filter(a => CL.get(a)[L[lang]] === a).map(a => `<a href="${a}">compare</a>`).join('') : '';
  const reviewed = kind === 'alternatives' && !(broken && p === '/fr/alternatives/1in8b/') ? '<p>Checked <time datetime="2026-11-01">2026-11-01</time></p>' : ''; // defect 9: comparison page without a review date
  const siteName = broken && p === '/ja/' ? '' : `<meta property="og:site_name" content="${brand}">`; // defect 2
  const h1html = broken && p === '/es/' ? `<h1>${h1}</h1><h1>extra</h1>` : `<h1>${h1}</h1>`; // defect 3: two h1
  const start = `<a href="${lang ? '/' + lang : ''}/play/?autostart=1">${esc(copy.start)}</a><button data-retry>Reload</button>`;
  const content = kind === 'play'
    ? `<noscript>Enable JS</noscript><section id="game"><h2>${esc(copy.poem)}</h2><p>${esc(copy.free)}</p>${start}</section>`
    : kind === 'codex'
      ? `<p>${esc(copy.codexIntro)}</p><div id="collection"></div>${start}<a href="${lang ? '/' + lang : ''}/passport/">Passport</a>`
      : `<p>${body}</p>`;
  const ids = new Set([...RULES.values()].filter(to => to.startsWith(p+'#')).map(to => to.split('#')[1]));
  if (auditDefect === 'anchor' && p === '/about/') ids.delete('quick-play');
  const topics = [...ids].map(id => `<section id="${id}"></section>`).join('');
  return `<!doctype html><html lang="${L[lang]}"><head><meta charset="utf-8"><title>${title}</title><meta name="description" content="${desc}">
<link rel="canonical" href="${canon}">${alts}
<meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}"><meta property="og:url" content="${canon}">${siteName}
<meta property="og:locale" content="${OGL[lang]}">${loc}<meta property="og:image" content="${PROD}/public-assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="alt ${id}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${PROD}/public-assets/og.png">
<meta name="google-adsense-account" content="ca-pub-2031710024449901"><link rel="stylesheet" href="/assets/mock.012345abcdef.css"><script src="/analytics-config.js"></script><script>/* clarity z10y02dkut */</script>
<script type="application/json" id="page-config">{"review":"localized label"}</script>
${ld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('')}</head>
<body><main>${h1html}${topics}${auditDefect === 'prompt' && p === '/play/' ? '' : content}${faqHtml}${playLink}${altLink}${reviewed}${badLink}<a href="/play/?country=japan">japan</a><a href="https://example.org/x">ext</a></main></body></html>`;
}
const LP = (p) => split(p).lang;
const SITEMAPS = Object.keys(L).map(k => `/sitemap-${k || 'en'}.xml`);
function sitemapIndex() {
  return `<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` + SITEMAPS.map(f => `<sitemap><loc>${PROD}${f}</loc><lastmod>2026-11-01</lastmod></sitemap>`).join('') + '</sitemapindex>';
}
function sitemap(lang, broken) {
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">` + NEW.filter(p => LP(p) === lang).map(p => {
    const x = Object.entries(CL.get(p)).map(([h, u]) => `<xhtml:link rel="alternate" hreflang="${h}" href="${PROD}${u}"/>`).join('');
    return `<url><loc>${PROD}${p}</loc>${broken && lang === 'fr' ? '<lastmod>not-a-date</lastmod>' : '<lastmod>2026-11-01</lastmod>'}${x}</url>`; // defect 4: no lastmod (fr sitemap)
  }).join('') + '</urlset>';
}
function serve(broken, leak = false, auditDefect='') {
  const S = {
    '/ads.txt': 'google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0\n', '/robots.txt': 'User-agent: *\nAllow: /\nSitemap: https://1in8billion.live/sitemap.xml\n',
    '/llms.txt': 'x', '/yandex_5a1d54042883dd6c.html': 'x', '/favicon.ico': 'x', '/manifest.json': manifest, '/sw.js': 'caches.delete(k); self.registration.unregister();',
    '/analytics-config.js': 'G-NKD2PNDL3P', '/release.json': '{}', '/data/countries.json': '[]', '/api/keepsake/health': '{"ok":true}', '/LICENSE': 'MIT',
  };
  for (const f of fs.readdirSync(path.join(root, 'design/icons/public-assets'))) S['/public-assets/' + f] = fs.readFileSync(path.join(root, 'design/icons/public-assets', f));
  if (auditDefect === 'manifest') S['/manifest.json'] = JSON.stringify({ ...JSON.parse(manifest), theme_color: '#04060D' });
  if (broken) delete S["/LICENSE"]; // defect 5
  return http.createServer((req, res) => {
    const u = new URL('http://x'+req.url); const p = u.pathname;
    if (p.startsWith('/handoff/') || p.startsWith('/handoff-report/')) { res.writeHead(leak ? 200 : 404, { 'content-type': 'text/plain' }); return res.end(leak ? 'repo-only file' : ''); } // [2b]
    if(p.includes('//')){res.writeHead(301,{location:PROD+p.replace(/\/{2,}/g,'/')+u.search});return res.end();}
    if(['/404.html','/404'].includes(p)){res.writeHead(404,{'content-type':'text/html'});return res.end('<meta name="robots" content="noindex">');}
    if (RULES.has(p)) {
      const location = new URL(RULES.get(p), PROD);
      if (!location.search) location.search = u.search;
      res.writeHead(301, { location: location.pathname + location.search + location.hash }); return res.end();
    }
    if (NEW.includes(p)) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(page(p, broken,auditDefect)); }
    if(p==='/assets/mock.012345abcdef.css'){res.writeHead(200,{'content-type':'text/css','cache-control':auditDefect==='cache'?'public, max-age=0, must-revalidate, public, max-age=31536000, immutable':'public, max-age=31536000, immutable'});return res.end('body{}');}
    if (p === '/sitemap.xml') { res.writeHead(200); return res.end(sitemapIndex()); }
    if (SITEMAPS.includes(p)) { res.writeHead(200); return res.end(sitemap(p === '/sitemap-en.xml' ? '' : p.slice(9, -4), broken)); }
    if (p === '/public-assets/og.png') { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(og); }
    if (p in S) { res.writeHead(200); return res.end(S[p]); }
    if (broken && p === '/LICENSE') { res.writeHead(404); return res.end(); }
    res.writeHead(broken ? 200 : 404, { 'content-type': 'text/html' }); // defect 6: soft 404
    res.end('<!doctype html><html lang="en"><head><meta name="robots" content="noindex"><title>Not found</title></head><body>Not found</body></html>');
  });
}
// plays http://1in8billion.live and www: every path → one 301 to https://1in8billion.live + same path
function serveHttp(broken) {
  return http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname;
    if (broken && p === '/fr/') { res.writeHead(302, { location: PROD + p }); return res.end(); } // defect 10: 302 instead of 301
    res.writeHead(301, { location: PROD + p }); res.end();
  });
}
async function run(broken, leak = false, auditDefect='') {
  const srv = serve(broken, leak,auditDefect); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const hs = serveHttp(broken); await new Promise(r => hs.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${srv.address().port}`;
  const out = await new Promise((resolve) => {
    const c = spawn(process.execPath, [path.join(here, 'check-urls.mjs'), '--base', base, '--origins-301', `http://127.0.0.1:${hs.address().port}`], { env: { ...process.env, MAX_FAIL: '1000' } });
    let o = ''; c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => resolve({ code, o }));
  });
  srv.close(); hs.close(); return out;
}
let ok = true;
const good = await run(false);
console.log(`[1] compliant mock → exit ${good.code}: ${good.o.trim().split('\n').slice(-2).join(' / ')}`);
if (good.code !== 0) { ok = false; console.log(good.o); }
const bad = await run(true);
const expect = [/\/de\/codex\/: duplicate title/, /\/de\/codex\/: <title> .* differs from seo\/meta-copy\.csv/, /\/ja\/: og:site_name/, /\/es\/: 2 <h1>/, /lastmod missing/, /\/LICENSE: /, /unknown URLs must return a real 404/, /\/en\/: there is no \/en\/ prefix/, /\/fr\/about\/: FAQ question .* not visible/, /\/ko\/privacy\/: <main> has no link to \/ko\/play\//, /\/fr\/alternatives\/1in8b\/: comparison page needs a visible review date/, /:\d+\/fr\/: expected one 301 to https:\/\/1in8billion\.live\/fr\/, got 302/, /forbidden paths answer 200/, /\/de\/terms\/: internal link to \/de\/guides\/ \(a redirect/, /\/th\/about\/: internal link to \/th\/blog\/ \(not in the frozen inventory\)/];
const lines = bad.o.split('\n').filter(l => l.startsWith(' - '));
const missed = expect.filter(re => !lines.some(l => re.test(l)));
const extra = lines.filter(l => !expect.some(re => re.test(l)));
console.log(`[2] mock with 12 defects → exit ${bad.code}, ${lines.length} failure lines, missed ${missed.length}, unexpected ${extra.length}`);
if (bad.code !== 1 || missed.length || extra.length) { ok = false; console.log(missed, extra.slice(0, 20)); }
const leak = await run(false, true);
const leakLines = leak.o.split('\n').filter(l => l.startsWith(' - '));
const leakOk = leak.code === 1 && leakLines.length === 1 && /repo-only files are served/.test(leakLines[0]);
console.log(`[2b] compliant mock serving handoff/ + handoff-report/ → exit ${leak.code}, ${leakLines.length} failure line ${leakOk ? 'as expected' : 'WRONG'}`);
if (!leakOk) { ok = false; console.log(leakLines.slice(0, 20)); }
// [3] frozen inventory, offline: a temp copy of tools/ + seo/ with (a) a page outside the reserved patterns, (b) a frozen page removed, (c) a valid reserved-pattern page added
const os = await import('node:os');
function tamper(name, edit) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'gate-')); fs.mkdirSync(path.join(d, 'tools')); fs.mkdirSync(path.join(d, 'seo'));
  fs.copyFileSync(path.join(here, 'check-urls.mjs'), path.join(d, 'tools/check-urls.mjs'));
  for (const f of fs.readdirSync(path.join(root, 'seo'))) fs.copyFileSync(path.join(root, 'seo', f), path.join(d, 'seo', f));
  const J = JSON.parse(fs.readFileSync(path.join(d, 'seo/redirects.json'), 'utf8')); const Y = JSON.parse(fs.readFileSync(path.join(d, 'seo/layout-final.json'), 'utf8'));
  let csv = fs.readFileSync(path.join(d, 'seo/meta-copy.csv'), 'utf8'); [csv] = [edit(J, Y, csv) ?? csv];
  fs.writeFileSync(path.join(d, 'seo/redirects.json'), JSON.stringify(J)); fs.writeFileSync(path.join(d, 'seo/layout-final.json'), JSON.stringify(Y)); fs.writeFileSync(path.join(d, 'seo/meta-copy.csv'), csv);
  return new Promise((resolve) => { const c = spawn(process.execPath, [path.join(d, 'tools/check-urls.mjs'), '--offline']); let o = ''; c.stdout.on('data', x => o += x); c.stderr.on('data', x => o += x); c.on('close', code => { fs.rmSync(d, { recursive: true, force: true }); resolve({ name, code, o }); }); });
}
const addPage = (J, p, csv, row) => { J.newPages.push(p); J.hreflangClusters.push({ page: 'x', alternates: { en: p, 'x-default': p } }); J.redirects.push({ from: p + 'index.html', to: p }, { from: p.slice(0, -1), to: p }); return csv.trimEnd() + '\n' + row + '\n'; };
const T = [
  [await tamper('page outside reserved patterns', (J, Y, csv) => addPage(J, '/blog/', csv, '/blog/,en,guide,Mock blog title for a self-test · 1 in 8 Billion,' + 'Mock description for the gate self-test only; it is long enough to pass the length window of the gate check.' + ',,,,')), 1, /\/blog\/: new page outside the frozen inventory/],
  [await tamper('frozen page removed', (J, Y) => { Y.frozenPages = Y.frozenPages.filter(p => p !== '/ru/about/'); }), 1, /frozenPages changed/],
  [await tamper('valid reserved page added', (J, Y, csv) => addPage(J, '/guides/how-birth-odds-work/', csv, '/guides/how-birth-odds-work/,en,guide,Mock guide title for a self-test · 1 in 8 Billion,' + 'Mock description for the gate self-test only; it is long enough to pass the length window of the gate check.' + ',,,,')), 0, /PASS/],
];
for (const [r, code, re] of T) { const good3 = r.code === code && re.test(r.o); console.log(`[3] offline, ${r.name} → exit ${r.code} ${good3 ? 'as expected' : 'WRONG'}`); if (!good3) { ok = false; console.log(r.o); } }
for(const [defect,pattern] of [['dash',/h1 contains placeholder/],['cache',/conflicting Cache-Control max-age/],['anchor',/missing or duplicated anchor/],['manifest',/manifest differs/],['rating',/aggregateRating\/review in JSON-LD/],['prompt',/missing server-rendered game prompt/]]){const r=await run(false,false,defect);const caught=r.code===1&&pattern.test(r.o);console.log(`[4] audit ${defect} defect → exit ${r.code} ${caught?'caught':'MISSED'}`);if(!caught){ok=false;console.log(r.o);}}
console.log(ok ? 'SELFTEST PASS' : 'SELFTEST FAIL'); process.exit(ok ? 0 : 1);
