import fs from 'node:fs';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { routes } from './site-utils.mjs';

let worstJs = 0, worstCss = 0, worstFirstLoad = 0, homeInitial = 0;
const documentType = html => html.match(/data-page="([^"]+)"/)[1];

for (const p of routes.newPages) {
  const html = fs.readFileSync('dist' + p + 'index.html', 'utf8');
  const cfg = JSON.parse(html.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);
  const type = documentType(html);
  const js = new Set([cfg.assets.shell, cfg.assets.sound]);
  if (type === 'home' && cfg.assets.home) js.add(cfg.assets.home);
  if (type === 'play' && cfg.assets.game) js.add(cfg.assets.game);
  if (['codex', 'passport'].includes(type) && cfg.assets.collection) js.add(cfg.assets.collection);

  const visit = f => {
    for (const m of fs.readFileSync('dist' + f, 'utf8').matchAll(/['"](\/assets\/[^'"]+\.js)['"]/g)) {
      if (!js.has(m[1])) { js.add(m[1]); visit(m[1]); }
    }
  };
  for (const f of [...js]) visit(f);

  const jsBytes = [...js].reduce((s, f) => s + gzipSync(fs.readFileSync('dist' + f)).length, 0);
  const cssBytes = gzipSync(fs.readFileSync('dist' + cfg.assets.css)).length;
  const htmlBytes = gzipSync(Buffer.from(html)).length;
  // Annual simulator now includes daily local benchmarks, causal echoes and heir play.
  // Keep every other route and the separate Home-initial ceiling unchanged.
  assert(jsBytes <= (type === 'play' ? 85000 : 75000), p + ' JS budget ' + jsBytes);
  assert(cssBytes <= 30000, p + ' CSS budget ' + cssBytes);
  assert(htmlBytes <= 50000, p + ' HTML budget ' + htmlBytes);

  const reused = ['advertising-privacy.js', 'content-ads-bootstrap.js', 'content-ads.js', 'content-ads-copy.js', 'play-ads-layout.js', 'analytics-config.js', 'analytics-url.js']
    .reduce((n, f) => n + gzipSync(fs.readFileSync('dist/' + f)).length, 0);
  const docs = ['manifest.json', 'favicon.ico', 'public-assets/icon-96.png', 'public-assets/icon-32.png', 'public-assets/apple-touch-icon.png']
    .reduce((n, f) => n + fs.statSync('dist/' + f).size, 0);
  const dataFiles = ['home', 'play', 'codex', 'passport'].includes(type)
    ? [cfg.assets.countries, cfg.assets.storyLocale, cfg.assets.storyLocaleFallback,
       ...(['play', 'codex', 'passport'].includes(type) ? [cfg.assets.storyPack] : [])]
    : [];
  const dataBytes = [...new Set(dataFiles.filter(Boolean))]
    .reduce((sum, file) => sum + gzipSync(fs.readFileSync('dist' + file)).length, 0);

  const first = htmlBytes + cssBytes + jsBytes + reused + docs + dataBytes;
  assert(first <= 500000, p + ' first-load budget ' + first);
  worstFirstLoad = Math.max(first, worstFirstLoad);
  if (type === 'home') {
    const initial = [...js].filter(f => f !== cfg.assets.sound).reduce((n, f) => n + gzipSync(fs.readFileSync('dist' + f)).length, 0);
    assert(initial <= 18000, p + ' initial home JS target ' + initial);
    homeInitial = Math.max(homeInitial, initial);
  }
  worstJs = Math.max(worstJs, jsBytes);
  worstCss = Math.max(worstCss, cssBytes);
}

for (const f of fs.readdirSync('dist/assets')) {
  assert(!/\.(mp3|wav|ogg|m4a|woff2?)$/.test(f), 'No audio or font downloads');
}
console.log(`Asset budgets passed for 85 pages: worst JS ${worstJs}B gzip, CSS ${worstCss}B gzip; home initial JS ${homeInitial}B gzip; conservative first load ${worstFirstLoad}B.`);
