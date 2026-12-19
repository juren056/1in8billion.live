import fs from 'node:fs';
import { esc, prefix, clusters, releaseVersion } from '../../scripts/site-utils.mjs';

const guides = JSON.parse(fs.readFileSync('content/data/about-guides.json', 'utf8'));
const pairs = [['JPN', 'USA'], ['KOR', 'JPN'], ['IND', 'USA'], ['CHN', 'USA'], ['TWN', 'JPN'], ['NGA', 'USA']];

// Anchor targets for the old guide and country-pair topics. Redirects stay unchanged.
export function aboutGuide(c, lang, world) {
  const g = guides[lang.prefix || 'en'];
  const p = prefix(lang);
  const alt = [...clusters].find(([path, cl]) => path.includes('/alternatives/') && cl[lang.hreflang] === path)?.[0];
  const names = new Intl.DisplayNames([lang.hreflang], { type: 'region' });
  const number = new Intl.NumberFormat(lang.hreflang);
  const share = new Intl.NumberFormat(lang.hreflang, { style: 'percent', minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const byId = new Map(world.countries.map(x => [x.id, x]));
  const name = x => esc(names.of(x.iso2) || x.name_en);
  const link = (url, title) => `<a href="${esc(url)}">${esc(title)} →</a>`;
  const detail = (id, title, text, action = '') =>
    `<details class="faq" id="${id}"><summary>${esc(title)}</summary><p>${esc(text)}</p>${action}</details>`;

  function example(x) {
    return `<li data-country="${x.id}">${link(p + '/play/?country=' + x.id + '&autostart=1', names.of(x.iso2) || x.name_en)}
      <span>${number.format(x.births)} ÷ ${number.format(world.totalBirths)} ≈ <strong>${share.format(x.births / world.totalBirths)}</strong></span>
      · LE ${number.format(x.le)}</li>`;
  }
  return `
    <section id="guides">
      <h2>${esc(g.guide)}</h2>
      ${detail('quick-play', c.quick, c.faq[1][1], link(p + '/', c.start))}
      ${detail('speed-controls', c.mode, g.speed)}
      ${detail('auto-mode', g.auto, g.autoRule)}
      ${detail('replay-links', c.sharing, g.replay, link(p + '/passport/', c.nav.passport))}
      ${detail('model-experiment', g.experiment, g.model)}
      ${detail('choosing-a-life-simulator', c.compare.label, c.independent, link(alt || p + '/play/', alt ? c.compare.label : c.nav.play))}
    </section>
    <section id="compare">
      <h2>${esc(g.compare)}</h2>
      <p id="birth-share-vs-population-share">${esc(g.method)}</p>
      <p>${esc(g.fields)} <a href="https://population.un.org/wpp/">UN DESA · WPP 2024</a></p>
      ${pairs.map(([a, b], i) => {
        const x = byId.get(a), y = byId.get(b);
        return `<details class="faq" id="${x.slug}-vs-${y.slug}"${i === 0 ? ' open' : ''}>
          <summary>${name(x)} / ${name(y)}</summary>
          <ul>${example(x)}${example(y)}</ul>
        </details>`;
      }).join('')}
      <p class="muted">${esc(g.missing)}</p>
      <p><small>1in8billion.live v${esc(releaseVersion)}</small> · ${esc(g.corrections)} <a href="mailto:support@1in8billion.live">support@1in8billion.live</a></p>
    </section>`;
}
