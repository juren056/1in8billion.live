import { esc, origin, clusters, languages, prefix, brand, comparisonCheckedOn } from '../../scripts/site-utils.mjs';
import { clarityTag } from '../../scripts/clarity.mjs';

export const icon = name => `<svg class="icon" aria-hidden="true" focusable="false"><use href="#i-${name}"></use></svg>`;

export function page({ route, row, lang, c, body, advertising = '', assets, sprite, noindex = false }) {
  const p = prefix(lang);
  const cl = clusters.get(route) || {};
  const alternates = Object.entries(cl).map(([k, v]) => `<link rel="alternate" hreflang="${k}" href="${origin + v}">`).join('');
  const localeFor = k => languages.find(l => l.hreflang === k)?.ogLocale;
  const type = row.page;
  const b = brand(lang);
  const title = row.title;
  const description = row.description;
  const shortTitle = c.nav[type] || row.h1 || c.notFound || 'Page not found';

  const schema = [];
  if (type === 'home') {
    schema.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: b, alternateName: '1in8billion.live', url: origin + '/', inLanguage: lang.hreflang });
  } else if (type !== 'error') {
    schema.push({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: b, item: origin + p + '/' }, { '@type': 'ListItem', position: 2, name: shortTitle, item: origin + route }] });
  }
  if (['home', 'play'].includes(type)) {
    schema.push({
      '@context': 'https://schema.org',
      '@type': ['VideoGame', 'WebApplication'],
      name: b,
      alternateName: ['1in8billion.live', '1 in 8 Billion'].filter(name => name !== b),
      description,
      url: origin + route,
      image: origin + '/public-assets/og.png',
      inLanguage: lang.hreflang,
      gamePlatform: 'Web browser',
      applicationCategory: 'GameApplication',
      operatingSystem: 'Any',
      genre: 'Life simulation',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      publisher: { '@type': 'Organization', name: '1in8billion.live', url: origin + '/' }
    });
  }
  if (type === 'alternatives') {
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name: c.auditUI.whereQuestion, acceptedAnswer: { '@type': 'Answer', text: c.auditUI.whereAnswer } }] });
  }
  if (['home', 'about'].includes(type)) {
    schema.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: c.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) });
  }

  const alt = [...clusters].find(([path, clMap]) => path.includes('/alternatives/') && clMap[lang.hreflang] === path)?.[0];
  const nav = ['play', 'codex', 'passport', 'about'].map(k => `<a href="${p}/${k}/" ${type === k ? 'aria-current="page"' : ''}>${icon(k === 'play' ? 'play' : k === 'about' ? 'about' : k)}<span>${esc(c.nav[k])}</span>${k === 'passport' ? `<b class="nav-count" data-passport-count>0</b>` : ''}</a>`).join('');
  const entry = type === 'play' ? assets.game : ['codex', 'passport'].includes(type) ? assets.collection : null;
  const data = type === 'play' ? [assets.countries, assets.storyPack, assets.storyLocale] : [];
  const hints = [
    entry && `<link rel="modulepreload" href="${esc(entry)}">`,
    ...data.filter(Boolean).map(url => `<link rel="preload" as="fetch" href="${esc(url)}" crossorigin>`)
  ].filter(Boolean).join('');
  // The simulator loads its own locale pack. Keep legacy game dictionaries out of every HTML response.
  const clientCopy = { dataIntro: c.dataIntro, controlState: c.controlState, ux: c.ux, quick: c.quick, full: c.full, slow: c.slow, nav: c.nav, auditUI: c.auditUI };
  if (type === 'alternatives') clientCopy.comparison = { ...c.comparison, snapshot: c.comparison.snapshot.replace('{date}', comparisonCheckedOn) };
  const languageLinks = languages.map(l => [l.hreflang, cl[l.hreflang] || prefix(l) + '/']).map(([k, v]) => `<a lang="${k}" ${type === 'error' ? '' : `hreflang="${k}"`} href="${v}" ${k === lang.hreflang ? 'aria-current="true"' : ''}>${esc(c.languageNames[k] || k)}</a>`).join('');
  const brandHtml = b.startsWith('1 ') ? `<span class="brand-num">1</span><span>${esc(b.slice(2))}</span>` : `<span>${esc(b)}</span>`;

  const softDescMap = {
    'zh-cn': '柔和模式：减弱动画与闪烁、过滤战争/沉重事件，并将音乐与音效设为静音（点击切换）',
    'zh-tw': '柔和模式：減弱動畫與閃爍、過濾戰爭與沉重事件，並將音樂與音效設為靜音（點擊切換）',
    en: 'Soft mode: reduces animations, filters heavy/war scenes, and mutes sound. Click to toggle.'
  };
  const softDesc = softDescMap[lang.prefix || 'en'] || c.soft;
  return `<!doctype html><html lang="${lang.hreflang}" data-locale="${lang.prefix || 'en'}" data-page="${type}" data-theme="light" data-soft="0"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${noindex ? 'noindex' : 'index,follow'}">${type === 'error' ? '' : `<link rel="canonical" href="${origin + route}">${alternates}`}<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${origin + route}"><meta property="og:site_name" content="${esc(b)}"><meta property="og:locale" content="${lang.ogLocale}">${Object.keys(cl).filter(k => k !== 'x-default' && k !== lang.hreflang).map(k => `<meta property="og:locale:alternate" content="${localeFor(k)}">`).join('')}<meta property="og:image" content="${origin}/public-assets/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(b + ' · 1in8billion.live')}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${origin}/public-assets/og.png"><meta name="theme-color" content="#F7F5F0"><meta name="google-adsense-account" content="ca-pub-2031710024449901"><link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="96x96" href="/public-assets/icon-96.png"><link rel="icon" type="image/png" sizes="32x32" href="/public-assets/icon-32.png"><link rel="apple-touch-icon" sizes="180x180" href="/public-assets/apple-touch-icon.png"><link rel="manifest" href="/manifest.json"><link rel="stylesheet" href="${assets.css}">${hints}<script type="module" src="${assets.shell}"></script><script async src="/analytics-config.js"></script>${clarityTag('z10y02dkut')}${schema.map(s => `<script type="application/ld+json">${JSON.stringify(s).replaceAll('<', '\\u003c')}</script>`).join('')}</head><body><a class="skip" href="#main">${esc(c.skip)}</a><div hidden>${sprite}</div><header class="bar"><a class="brand" href="${p}/">${brandHtml}</a><nav class="primary-nav" aria-label="${esc(c.navigation)}">${nav}</nav><div class="bar-r util-dock"><button class="util-btn" data-theme-toggle data-light="${esc(c.ux.light)}" data-dark="${esc(c.ux.dark)}" aria-pressed="false">${icon('ending')}<span data-theme-state>${esc(c.ux.light)}</span></button><span class="soft-wrap"><button class="util-btn" data-soft aria-label="${esc(c.soft)}" aria-describedby="soft-tip" title="${esc(softDesc)}" aria-pressed="false">${icon('soft')}<span>${esc(c.reference.soft)}</span> <span data-soft-state>${esc(c.controlState.off)}</span></button><span class="soft-tip" id="soft-tip" role="tooltip">${esc(softDesc)}</span></span><details class="volume-tools languages"><summary aria-label="${esc(c.reference.sound + ': ' + c.music + ' / ' + c.sound)}">${icon('sound')}<span>${esc(c.reference.sound)}</span> <span data-sound-state>${esc(c.controlState.on)}</span></summary><div class="vol-pop"><div class="vol-channel"><button class="vol-toggle" type="button" data-audio="music" aria-label="${esc(c.music)}" aria-pressed="true">${icon('music')}<span>${esc(c.music)}</span><span class="vol-badge" data-audio-state>${esc(c.controlState.on)}</span></button><label class="vol-slider-row"><span class="visually-hidden">${esc(c.music)}</span><input type="range" min="0" max="100" value="50" data-volume="music"><b class="vol-pct" data-vol-pct="music">50%</b></label></div><div class="vol-channel"><button class="vol-toggle" type="button" data-audio="sfx" aria-label="${esc(c.sound)}" aria-pressed="true">${icon('sound')}<span>${esc(c.sound)}</span><span class="vol-badge" data-audio-state>${esc(c.controlState.on)}</span></button><label class="vol-slider-row"><span class="visually-hidden">${esc(c.sound)}</span><input type="range" min="0" max="100" value="80" data-volume="sfx"><b class="vol-pct" data-vol-pct="sfx">80%</b></label></div></div></details><details class="languages locale-switch"><summary aria-label="${esc(lang.hreflang + ' · ' + c.auditUI.language)}">${icon('language')}<span>${lang.hreflang}</span></summary><div class="language-window"><p>${esc(c.auditUI.language)}</p>${languageLinks}</div></details><details class="languages site-menu"><summary aria-label="${esc(c.auditUI.menu)}">${icon('settings')}<span class="visually-hidden">${esc(c.auditUI.menu)}</span></summary><div><nav aria-label="${esc(c.navigation)}">${nav}</nav></div></details></div></header><main id="main"><p class="notice" data-classroom hidden>${esc(c.education)}</p>${body}${type !== 'home' ? `<nav class="breadcrumb" aria-label="${esc(c.navigation)}"><a href="${p}/">${esc(b)}</a><span aria-hidden="true"> / </span><span>${esc(shortTitle)}</span></nav>` : ''}</main>${advertising}<footer><span>1in8billion.live</span>${['play', 'codex', 'passport'].map(k => `<a href="${p}/${k}/">${esc(c.nav[k])}</a>`).join('')}${alt ? `<a href="${alt}">${esc(c.compare.label)}</a>` : ''}<a href="${p}/privacy/">${esc(c.nav.privacy)}</a><a href="${p}/terms/">${esc(c.nav.terms)}</a><a href="${p}/about/">${esc(c.nav.about)}</a><a href="/LICENSE">MIT</a></footer><script id="page-config" type="application/json">${JSON.stringify({ locale: lang.prefix || 'en', prefix: p, brand: b, copy: clientCopy, assets }).replaceAll('<', '\\u003c')}</script></body></html>`;
}
