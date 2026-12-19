// Read-only. Start Wrangler locally first, or use --live after deploying this version.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { csv, origin, routes } from '../scripts/site-utils.mjs';

const live = process.argv.includes('--live');
const base = live ? origin : new URL(process.argv[2] || 'http://127.0.0.1:8787').origin;
if (!live) assert.match(base, /^http:\/\/(localhost|127\.0\.0\.1):\d+$/);
const mappings = csv('handoff/seo/intent-proposals.csv');
const migrated = new Map();
for (const { legacy_url: source, proposed_destination: target } of mappings) {
  for (const path of [source, source.slice(0,-1), source + 'index.html']) migrated.set(path, target);
}
assert.equal(migrated.size, 258);
const targetPages = new Map();
const rows = [], errors = [];
const request = async path => {
  const res = await fetch(base + path, {
    redirect: 'manual', signal: AbortSignal.timeout(18000),
    headers: { 'user-agent': '1in8billion-Redirect-Check/1.0' }
  });
  if (res.status === 429) throw Error('Server is rate limiting requests');
  return res;
};
async function loadPage(path) {
  const res = await request(path);
  const body = await res.text();
  assert.equal(res.status, 200, path + ' must resolve in one hop');
  if (path.endsWith('/about/')) {
    assert.match(res.headers.get('content-type'), /text\/html/);
    assert(!/noindex|nofollow/i.test(res.headers.get('x-robots-tag') || ''));
    assert(body.includes('rel="canonical" href="' + origin + path + '"'));
    assert(body.includes('name="robots" content="index,follow"'));
  }
  return body;
}
async function check({from,to}) {
  const t = migrated.get(from) || to;
  const res = await request(from);
  const loc = res.headers.get('location');
  await res.arrayBuffer();
  rows.push({from, status:res.status, location:loc});
  assert.equal(res.status, 301);
  assert(loc && new URL(loc,base).href === base+t, String(loc)+' vs '+t);
  const url = new URL(t,base);
  const path = url.pathname+url.search;
  if (!targetPages.has(path)) targetPages.set(path, loadPage(path));
  const body = await targetPages.get(path);
  if (url.hash) {
    const id = url.hash.slice(1);
    assert.equal(body.split('id="'+id+'"').length, 2, 'Missing or duplicated anchor');
    const tag = id === 'guides' ? 'section' : 'article';
    const topic = body.split('id="'+id+'"')[1].split('</'+tag+'>')[0];
    assert(/<p[ >]/.test(topic) && !topic.includes('<details'), 'Answer must be visible in the original HTML');
    if (id.includes('-vs-')) {
      const codes = [...topic.matchAll(/data-country="([A-Z]{3})"/g)].map(m=>m[1]);
      assert.equal(new Set(codes).size,2);
      for (const code of codes) assert(topic.includes('href="'+path.replace(/about\/$/,'play/')+'?country='+code+'&amp;autostart=1"'));
    }
  }
}
const work = live ? routes.redirects.filter(x=>migrated.has(x.from)) : routes.redirects;
assert.equal(work.length,live?258:843);
let index = 0;
await Promise.all(Array.from({length:live?2:5},async () => {
  while (index < work.length) {
    const r = work[index++];
    try { await check(r); }
    catch (e) {
      errors.push([r.from,e.message.slice(0,180)]);
      if (e.message.includes('rate limiting')) index = work.length;
    }
    if (live) await new Promise(resolve=>setTimeout(resolve,250));
  }
}));
const summary = {base, checked:rows.length, migrated:rows.filter(r=>migrated.has(r.from)).length,
  targets:targetPages.size, errors:errors.length};
if (process.env.INTENT_REPORT) fs.writeFileSync(process.env.INTENT_REPORT,JSON.stringify({
  checkedAt:new Date().toISOString(), summary, errors, rows:rows.sort((a,b)=>a.from.localeCompare(b.from))
},null,2));
console.log(JSON.stringify({summary,firstErrors:errors.slice(0,4)}));
if(errors.length || rows.length !== work.length)process.exitCode=1;
