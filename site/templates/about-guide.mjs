import fs from 'node:fs';
import { surfaceCopy } from './home-copy.mjs';
import { esc, prefix, clusters, releaseVersion } from '../../scripts/site-utils.mjs';

const guides = JSON.parse(fs.readFileSync('content/data/about-guides.json', 'utf8'));
const pairs = [['JPN', 'USA'], ['KOR', 'JPN'], ['IND', 'USA'], ['CHN', 'USA'], ['TWN', 'JPN'], ['NGA', 'USA']];

export function aboutNavigation(lang) {
  const g = guides[lang.prefix || 'en'];
  return `<a href="#guides">${esc(g.guide)} ↓</a><a href="#compare">${esc(g.compare)} ↓</a>`;
}

// These are landing targets for legacy URLs. Keep answers visible without scripts.
export function aboutGuide(c, lang, world) {
  const locale = lang.prefix || 'en';
  const g = guides[locale];
  const { h, ui } = surfaceCopy(locale);
  const p = prefix(lang);
  const alt = [...clusters].find(([path, cl]) => path.includes('/alternatives/') && cl[lang.hreflang] === path)?.[0];
  const names = new Intl.DisplayNames([lang.hreflang], { type: 'region' });
  const number = new Intl.NumberFormat(lang.hreflang);
  const share = new Intl.NumberFormat(lang.hreflang, { style: 'percent', minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const byId = new Map(world.countries.map(x => [x.id, x]));
  const name = x => esc(names.of(x.iso2) || x.name_en);
  const link = (url, title) => `<a href="${esc(url)}">${esc(title)} →</a>`;
  const play = link(p + '/play/', c.nav.play);
  const pace = link(p + '/#life-pace', h.pace + ' · ' + c.quick);
  const answer = (id, title, text, action = '') =>
    `<article id="${id}" class="paper-card about-topic" tabindex="-1">
      <h3>${esc(title)}</h3><p>${esc(text)}</p>${action}
    </article>`;

  function example(x) {
    return `<li data-country="${x.id}">
      ${link(p + '/play/?country=' + x.id + '&autostart=1', (names.of(x.iso2) || x.name_en) + ' · ' + c.nav.play)}
      <span>LE ${number.format(x.le)}</span>
      <span class="birth-ratio">${number.format(x.births)} ÷ ${number.format(world.totalBirths)} ≈ <strong>${share.format(x.births / world.totalBirths)}</strong></span>
    </li>`;
  }
  return `
    <section id="guides" tabindex="-1">
      <h2>${esc(g.guide)}</h2>
      <div class="about-topic-grid">
        ${answer('quick-play', c.quick, h.fastHint + ' ' + c.faq[1][1], pace + play)}
        ${answer('speed-controls', c.mode + ' · 1×–64×', g.speed, play)}
        ${answer('auto-mode', g.auto, g.autoRule, play)}
        ${answer('replay-links', c.sharing, g.replay, link(p + '/passport/', c.nav.passport))}
        ${answer('model-experiment', g.experiment, g.model)}
        ${answer('choosing-a-life-simulator', c.compare.label, c.independent, link(alt || p + '/play/', alt ? c.compare.label : c.nav.play))}
      </div>
    </section>
    <section id="compare" tabindex="-1">
      <h2>${esc(g.compare)}</h2>
      <p id="birth-share-vs-population-share">${esc(g.method)}</p>
      <p>${esc(g.fields)} <a href="https://population.un.org/wpp/">UN DESA · WPP 2024</a></p>
      <div class="about-topic-grid">
        ${pairs.map(([a, b]) => {
          const x = byId.get(a), y = byId.get(b);
          return `<article id="${x.slug}-vs-${y.slug}" class="paper-card about-topic" tabindex="-1">
            <h3>${name(x)} / ${name(y)}</h3>
            <p class="muted">${esc(g.compare)} · LE = ${esc(ui.c0004)}</p>
            <ul>${example(x)}${example(y)}</ul>
            ${link('#birth-share-vs-population-share', c.sourceYear)}
          </article>`;
        }).join('')}
      </div>
      <p class="muted">${esc(g.missing)}</p>
      <p><small>1in8billion.live v${esc(releaseVersion)}</small> · ${esc(g.corrections)} <a href="mailto:support@1in8billion.live">support@1in8billion.live</a></p>
    </section>`;
}
