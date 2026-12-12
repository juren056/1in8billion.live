import fs from 'node:fs';
import assert from 'node:assert/strict';
import { routes, meta, clusters, origin, esc } from './site-utils.mjs';

assert.equal(routes.newPages.length, 85);
assert.equal(routes.redirects.length, 843);
assert.equal(fs.readFileSync('content/redirects.json', 'utf8'), fs.readFileSync('handoff/seo/redirects.json', 'utf8'));

const titles = new Set();
for (const p of routes.newPages) {
  const html = fs.readFileSync('dist' + p + 'index.html', 'utf8');
  const m = meta.get(p);
  const title = m.title.trim();
  assert(title && [...title].length <= 55, p + ' title length');
  assert(!titles.has(title), p + ' duplicate title');
  titles.add(title);
  assert(!title.endsWith(' | 1in8billion.live'), p + ' redundant domain suffix');
  assert(title.toLowerCase().includes(m.primary_keyword.toLowerCase()), p + ' title keyword');
  assert(html.includes(`<title>${esc(m.title)}</title>`), p + ' title');
  assert(html.includes(`name="description" content="${esc(m.description)}"`), p + ' description');
  assert(html.includes(`<html lang="${m.lang}"`), p + ' language');
  assert.equal((html.match(/<h1\b/g) || []).length, 1, p + ' h1');
  assert.equal((html.match(/<main\b/g) || []).length, 1, p + ' main');
  assert(html.includes(`rel="canonical" href="${origin + p}"`), p + ' canonical');
  for (const [lang, target] of Object.entries(clusters.get(p))) {
    assert(html.includes(`hreflang="${lang}" href="${origin + target}"`), p + ' hreflang ' + lang);
  }
  assert(!html.includes('content="noindex"'));
  assert(html.includes('z10y02dkut'));
  assert(html.includes('google-adsense-account'));
  assert(html.includes('/analytics-config.js'));
}

assert(!fs.existsSync('dist/handoff'));
assert(!fs.existsSync('dist/handoff-report'));
assert(fs.readFileSync('dist/404.html', 'utf8').includes('content="noindex"'));
console.log('SEO passed: 85 frozen pages, exact supplied meta, reciprocal hreflang, 843 redirects and no repo-only files.');

const sitemapRoutes = [];
const sitemapIndex = fs.readFileSync('dist/sitemap.xml', 'utf8');
for (const [, url] of sitemapIndex.matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const u = new URL(url);
  assert.equal(u.origin, origin);
  const xml = fs.readFileSync('dist' + u.pathname, 'utf8');
  for (const [, loc] of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const pth = new URL(loc).pathname;
    assert.equal(loc, origin + pth);
    assert(routes.newPages.includes(pth), 'Unexpected sitemap URL ' + loc);
    sitemapRoutes.push(pth);
    const entry = xml.match(new RegExp('<url><loc>' + loc.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '<\\/loc>([\\s\\S]*?)<\\/url>'))?.[1];
    assert(entry !== undefined, pth + ' sitemap entry');
    for (const [lang, target] of Object.entries(clusters.get(pth))) {
      assert(entry.includes(`hreflang="${lang}" href="${origin + target}"`), pth + ' sitemap alternate ' + lang);
    }
  }
}
assert.deepEqual(sitemapRoutes.sort(), [...routes.newPages].sort(), 'Sitemaps must cover every canonical exactly once');

for (const p of routes.newPages) {
  const html = fs.readFileSync('dist' + p + 'index.html', 'utf8');
  for (const pattern of [/<title\b[^>]*>/g, /<meta\b[^>]*name="description"[^>]*>/g, /<link\b[^>]*rel="canonical"[^>]*>/g, /<meta\b[^>]*name="robots"[^>]*>/g]) {
    assert.equal([...html.matchAll(pattern)].length, 1, p + ' duplicate/missing ' + pattern);
  }
  assert(Buffer.byteLength(html.slice(0, html.indexOf('<meta charset="utf-8">'))) < 1024, p + ' late charset');
  assert(html.includes('name="viewport"'), p + ' viewport');
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, ids.length, p + ' duplicate IDs');
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
  assert(schemas.length, p + ' schema');
  for (const schema of schemas) {
    assert.equal(schema['@context'], 'https://schema.org');
    if (schema['@type'] === 'BreadcrumbList') assert.equal(schema.itemListElement.at(-1).item, origin + p);
  }
  for (const [, target] of html.matchAll(/(?:href|src)="(\/[^"?#]*)(?:[?#][^"]*)?"/g)) {
    assert(fs.existsSync('dist' + target) || fs.existsSync('dist' + target + 'index.html'), p + ' missing resource ' + target);
  }
  for (const [, tag] of html.matchAll(/(<img\b[^>]*>)/g)) {
    assert(/\balt="[^"]*"/.test(tag), p + ' image alt');
    assert(/\bwidth="\d+"/.test(tag) && /\bheight="\d+"/.test(tag), p + ' image dimensions');
  }
  if (meta.get(p).page === 'about') {
    const cfg = JSON.parse(html.match(/<script id="page-config" type="application\/json">(.*?)<\/script>/s)[1]);
    assert(html.includes('<p>' + esc(cfg.copy.dataIntro) + '</p>'), p + ' visible conditional odds explanation');
  }
}
console.log('Strict SEO passed: all sitemap entries/alternates, unique metadata/IDs, JSON-LD, resources, dimensions and source accuracy.');
