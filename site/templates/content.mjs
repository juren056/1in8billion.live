import { aboutGuide, aboutNavigation } from './about-guide.mjs';
import fs from 'node:fs';
import { surfaceCopy } from './home-copy.mjs';
import { esc, prefix, brand, clusters, languages, comparisonCheckedOn } from '../../scripts/site-utils.mjs';

const world = JSON.parse(fs.readFileSync('content/data/world-countries.json', 'utf8'));
const topCountries = [...world.countries].sort((a, b) => b.births - a.births).slice(0, 42);
const sources = JSON.parse(fs.readFileSync('content/data/sources.json', 'utf8'));

export const faq = c => `<section class="content-section"><h2>${esc(c.faqTitle)}</h2>${c.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</section>`;

const countryName = (country, l) => {
  try {
    return new Intl.DisplayNames([l.hreflang], { type: 'region' }).of(country.iso2) || country.name_en;
  } catch {
    return country.name_en;
  }
};

const list = (c, l) => `<p class="muted">${esc(c.sourceYear)}</p><ul class="country-list">${topCountries.map(x => `<li><a href="${prefix(l)}/play/?country=${x.id}&autostart=1">${esc(countryName(x, l))}</a><span>${x.birthShare}% <small>LE ${x.le}</small></span></li>`).join('')}</ul><p><a href="https://population.un.org/wpp/">UN DESA · World Population Prospects 2024</a></p>`;

export function content({ type, row, c, lang, contentBreakAd = '', earlyBreakAd = '' }) {
  const p = prefix(lang);
  const play = p + '/play/';
  const isZh = (lang.prefix || '').startsWith('zh');
  const tw = lang.prefix === 'zh-tw';
  const { h, ui, homeStrings } = surfaceCopy(lang.prefix || 'en');
  const retry = `<div class="fallback-status" role="alert" hidden data-load-error>${esc(h.failure)} <button type="button" class="btn-ghost" data-retry>${esc(h.retry)}</button></div>`;
  const how = `<section class="content-section"><h2>${esc(c.how)}</h2><div class="feature-grid">${c.steps.map(([h, t]) => `<article class="paper-card"><h3>${esc(h)}</h3><p>${esc(t)}</p></article>`).join('')}</div></section>`;
  const alt = [...clusters].find(([path, cl]) => path.includes('/alternatives/') && cl[lang.hreflang] === path)?.[0];

  if (type === 'home') {
    const heroHtml = isZh
      ? `<h1 class="hero-title"><span class="accent">${tw ? '80億' : '80亿'}</span>分之一</h1>`
      : `<h1 class="hero-title"><span class="accent">1</span> in 8 Billion</h1>`;
    return `
      <div id="home-app">
        <script type="application/json" id="home-strings">${homeStrings}</script>
        <section class="hero-split">
          <div class="hero-left">
            <p class="kicker">${esc(h.independent)}</p>
            ${heroHtml}
            <p class="hero-lead">${esc(c.intro)}</p>
            <div class="hero-actions">
              <a class="btn-crimson" href="${play}?autostart=1" data-be-born>${esc(c.start)}</a>
              <a class="btn-ghost daily-home-link" href="${play}#daily">${esc(ui.c0428)}</a>
            </div>
            ${retry}
            <div class="rt-row">
              <div><span class="rt-val" data-rt-born>0</span><span class="rt-lbl">${esc(h.births)}</span></div>
              <div><span class="rt-val" data-rt-died>0</span><span class="rt-lbl">${esc(h.deaths)}</span></div>
            </div>
            <div class="theme-row">
              <span class="theme-pill">${esc(h.theme)}</span>
              <strong data-daily-theme>…</strong>
              <a class="btn-link" href="${p}/codex/">${esc(h.atlas)}</a>
            </div>
            <p class="live-ticker"><span class="pulse-dot" aria-hidden="true"></span><span data-live-birth>${esc('…')}</span></p>
            <a class="btn-link" href="#memorial-hall">${esc(c.homeArchive.featuredBtn)}</a>
            <div class="hero-presets">
              <span class="presets-lbl">${esc(h.jump)}</span>
              <a class="preset-chip" href="${play}?country=IND&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'IND'), lang))} <small>17.6%</small></a>
              <a class="preset-chip" href="${play}?country=CHN&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'CHN'), lang))} <small>6.7%</small></a>
              <a class="preset-chip" href="${play}?country=NGA&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'NGA'), lang))} <small>5.7%</small></a>
              <a class="preset-chip" href="${play}?country=USA&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'USA'), lang))} <small>2.8%</small></a>
              <a class="preset-chip" href="${play}?country=JPN&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'JPN'), lang))} <small>0.6%</small></a>
            </div>
            <div class="paper-card hero-digest">
              <div class="digest-item"><b>172</b><span>${esc(h.places)}</span></div>
              <div class="digest-item"><b>53–86</b><span>${esc(h.lifespan)}</span></div>
              <div class="digest-item"><b>6</b><span>${esc(h.cards)}</span></div>
            </div>
            <section class="paper-card hero-archive" data-archive-bar data-clarity-mask="true" data-lbl-latest="${esc(c.homeArchive.latest)}">
              <div class="archive-head">
                <span class="archive-badge">${esc(c.homeArchive.archiveTitle)}</span>
                <a class="btn-link" href="${p}/passport/">${esc(c.homeArchive.archiveBtn)}</a>
              </div>
              <p class="archive-empty" data-archive-empty>${esc(c.homeArchive.archiveEmpty)}</p>
              <div class="archive-grid" data-archive-grid hidden>
                <div><b data-arch-lives>0</b><span>${esc(c.homeArchive.metrics[0])}</span></div>
                <div><b data-arch-avg>—</b><span>${esc(c.homeArchive.metrics[1])}</span></div>
                <div><b data-arch-max>—</b><span>${esc(c.homeArchive.metrics[2])}</span></div>
                <div><b data-arch-cnt>0/172</b><span>${esc(c.homeArchive.metrics[3])}</span></div>
              </div>
              <p class="archive-latest" data-archive-latest hidden></p>
            </section>
          </div>

          <div class="hero-right">
            <div class="paper-card map-wrap">
              <canvas id="home-world-map" class="map-canvas" aria-label="${esc(c.reference.preview)}"></canvas>
              <div id="map-tooltip" class="map-tooltip" hidden></div>
            </div>
            <div class="paper-card odds-card">
              <h2 id="home-odds-title">${esc(ui.c0430)}</h2>
              <p class="muted">${esc(c.sourceYear)} · 172 ${esc(h.places)}</p>
              <div id="home-odds-list" class="odds-list"></div>
              <button class="btn-ghost" type="button" disabled data-open-all-countries>${esc(h.all)}</button>
            </div>
          </div>
        </section>

        <section class="prebirth-studio" inert aria-busy="true" aria-label="${esc(h.settings)}">
          <div class="setup-head">
            <h2>${esc(h.settings)}</h2>
            <span class="muted">${esc(h.saved)}</span>
          </div>

          <div class="setup-row-3">
            <div class="paper-card seg-box" data-opt-group="era">
              <h3>${esc(h.era)}</h3>
              <div class="seg-btns">
                <button type="button" data-val="past">${esc(h.past)}</button>
                <button type="button" data-val="now" aria-pressed="true">${esc(h.now)}</button>
                <button type="button" data-val="future">${esc(h.future)}</button>
                <button type="button" data-val="any">${esc(h.any)}</button>
              </div>
              <div id="past-year-row" style="margin-top:10px" hidden>
                <select id="past-year-select" class="opt-select" aria-label="${esc(h.birthYear)}">
                  <option value="1950">1950</option><option value="1965">1965</option><option value="1980" selected>1980</option><option value="1995">1995</option><option value="2005">2005</option><option value="2015">2015</option>
                </select>
              </div>
              <p class="seg-note" data-opt-desc="era">${esc(ui.c0444)}</p>
            </div>

            <div class="paper-card seg-box" data-opt-group="birthMode">
              <h3>${esc(h.weights)}</h3>
              <div class="seg-list">
                <button type="button" data-val="baby" aria-pressed="true">
                  <strong>${esc(h.newborns)}</strong>
                  <small>${esc(h.byBirths)}</small>
                </button>
                <button type="button" data-val="all">
                  <strong>${esc(h.population)}</strong>
                  <small>${esc(h.byPopulation)}</small>
                </button>
              </div>
            </div>

            <div class="paper-card seg-box" data-opt-group="length" id="life-pace" tabindex="-1">
              <h3>${esc(h.pace)}</h3>
              <div class="seg-list">
                <button type="button" data-val="quick">
                  <strong>${esc(c.quick)}</strong>
                  <small>${esc(h.fastHint)}</small>
                </button>
                <button type="button" data-val="30min" aria-pressed="true">
                  <strong>${esc(c.full)}</strong>
                  <small>${esc(h.normalHint)}</small>
                </button>
                <button type="button" data-val="1hr">
                  <strong>${esc(c.slow)}</strong>
                  <small>${esc(h.slowHint)}</small>
                </button>
              </div>
            </div>
          </div>

          <div class="paper-card setup-prefs">
            <div class="pref-selects">
              <label class="pref-field">
                <span>${esc(h.compare)}</span>
                <select disabled id="home-country-select" data-search="${esc(ui.c0387)}" class="opt-select"></select>
              </label>
              <label class="pref-field">
                <span>${esc(h.currency)}</span>
                <select id="currency-select" class="opt-select"></select>
              </label>
              <label class="pref-field">
                <span>${esc(h.leaning)}</span>
                <select id="auto-leaning-select" class="opt-select">
                  <option value="balanced">${esc(h.balanced)}</option>
                  <option value="cautious">${esc(h.cautious)}</option>
                  <option value="bold">${esc(h.bold)}</option>
                  <option value="family">${esc(h.family)}</option>
                </select>
              </label>
            </div>
            <div class="pref-toggles">
              <label class="toggle-pill"><input type="checkbox" id="opt-gentler" /><span>${esc(h.gentle)}</span></label>
              <label class="toggle-pill"><input type="checkbox" id="opt-autodec" checked /><span>${esc(h.pause)}</span></label>
              <label class="toggle-pill"><input type="checkbox" id="opt-classroom" /><span>${esc(h.classroom)}</span></label>
            </div>
            <div class="setup-actions">
              <span class="setup-summary" data-setup-summary></span>
              <a class="btn-crimson" href="${play}?autostart=1" data-be-born>${esc(h.begin)}</a>
            </div>
          </div>
        </section>

        ${earlyBreakAd}
        <section id="memorial-hall" class="content-section">
          <div class="section-head">
            <h2>${esc(c.homeArchive.featuredTitle)}</h2>
            <a class="btn-link" href="${p}/passport/">${esc(c.homeArchive.archiveBtn)}</a>
          </div>
          <div class="memorial-grid">
            <article class="paper-card memorial-card" data-mem-id="eth-sherif" data-mem-base="342">
              <canvas class="mem-room" data-mem-room data-variant="shop" data-wall="#f2e9d6" data-floor="#b5895a" data-accent="#8C1D35" data-pet="1"></canvas>
              <div class="mem-meta"><span>ETH · 2026–2104</span><span>${esc(h.age78)}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sherif Musa · ${esc(h.addis)}</h3>
              <p class="mem-quote">“${esc(h.shop)}”</p>
              <a class="btn-link" href="${p}/play/?country=ETH&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'ETH'), lang) + ' · ' + ui.c0399)}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="eth-sherif" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${esc(ui.c0449)}</span> <b data-mem-cnt>342</b></button>
                <span class="mem-keep-note" data-mem-note>${esc(ui.c0451.replace('{v0}', '342'))}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="eth-sherif">${esc(h.report)}</button>
              </div>
            </article>
            <article class="paper-card memorial-card" data-mem-id="chn-linmei" data-mem-base="518">
              <canvas class="mem-room" data-mem-room data-variant="study" data-wall="#dce5db" data-floor="#765338" data-accent="#1D6F63" data-night="1"></canvas>
              <div class="mem-meta"><span>CHN · 1980–2056</span><span>${esc(h.age76)}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">${esc(h.henan)}</h3>
              <p class="mem-quote">“${esc(h.study)}”</p>
              <a class="btn-link" href="${p}/play/?country=CHN&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'CHN'), lang) + ' · ' + ui.c0399)}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="chn-linmei" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${esc(ui.c0449)}</span> <b data-mem-cnt>518</b></button>
                <span class="mem-keep-note" data-mem-note>${esc(ui.c0451.replace('{v0}', '518'))}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="chn-linmei">${esc(h.report)}</button>
              </div>
            </article>
            <article class="paper-card memorial-card" data-mem-id="bra-sofia" data-mem-base="286">
              <canvas class="mem-room" data-mem-room data-variant="choir" data-wall="#dde5ee" data-floor="#c4beb2" data-accent="#C48A2B" data-pet="1"></canvas>
              <div class="mem-meta"><span>BRA · 2002–2081</span><span>${esc(h.age79)}</span></div>
              <h3 style="margin:0;font-family:var(--f-display)">Sofia Silva · ${esc(h.sao)}</h3>
              <p class="mem-quote">“${esc(h.choir)}”</p>
              <a class="btn-link" href="${p}/play/?country=BRA&autostart=1">${esc(countryName(world.countries.find(x => x.id === 'BRA'), lang) + ' · ' + ui.c0399)}</a>
              <div class="mem-foot">
                <button class="mem-keep-btn" type="button" data-mem-keep="bra-sofia" aria-pressed="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 20s-7-4.4-7-9.6A4 4 0 0 1 12 7a4 4 0 0 1 7 3.4C19 15.6 12 20 12 20z"/></svg><span>${esc(ui.c0449)}</span> <b data-mem-cnt>286</b></button>
                <span class="mem-keep-note" data-mem-note>${esc(ui.c0451.replace('{v0}', '286'))}</span>
                <button class="mem-flag-btn" type="button" data-mem-flag="bra-sofia">${esc(h.report)}</button>
              </div>
            </article>
          </div>
        </section>

        <section class="content-section">
          <div class="section-head">
            <h2>${esc(c.how)}</h2>
            <a class="btn-link" href="${p}/about/">${esc(h.method)}</a>
          </div>
          <div class="bento-3">
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge">UN WPP 2024</span><small class="muted">01</small></div>
              <h3>${esc(c.steps[0][0])}</h3>
              <p>${esc(c.steps[0][1])}</p>
            </article>
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge">WHO · World Bank</span><small class="muted">02</small></div>
              <h3>${esc(c.steps[1][0])}</h3>
              <p>${esc(c.steps[1][1])}</p>
            </article>
            <article class="paper-card bento-card">
              <div class="bento-top"><span class="bento-badge is-sim">16 · ${esc(ui.c0380)}</span><small class="muted">03</small></div>
              <h3>${esc(c.steps[2][0])}</h3>
              <p>${esc(c.steps[2][1])}</p>
            </article>
          </div>
        </section>

        <div id="all-countries-modal" class="modal-backdrop" hidden>
          <div class="modal-box modal-wide">
            <div class="modal-top"><span class="modal-badge">172 ${esc(h.places)}</span><button class="modal-skip-btn" type="button" data-close-modal>✕</button></div>
            <div class="table-wrap"><table><thead><tr><th>#</th><th>${esc(ui.c0396)}</th><th>${esc(ui.c0397)}</th><th>${esc(ui.c0398)}</th><th>GDP/PPP</th><th>U5</th></tr></thead><tbody></tbody></table></div>
          </div>
        </div>
        <aside class="life-float-dock" data-float-dock aria-label="${esc(c.start)}">
          <a class="dock-resume" href="${play}?resume=1" data-dock-resume data-clarity-mask="true" hidden>
            <span class="dock-pulse" aria-hidden="true"></span>
            <span class="dock-meta"><b data-dock-title></b><small data-dock-sub></small></span>
          </a>
          <div class="dock-idle-copy" data-dock-idle>
            <strong>${esc(h.draw)}</strong>
            <small>${esc(h.free)}</small>
          </div>
          <a class="btn-crimson dock-born" href="${play}?autostart=1" data-be-born>${esc(c.start)}</a>
        </aside>
      </div>

      ${contentBreakAd}
      <section class="content-section">
        <h2>${esc(c.faqTitle)}</h2>
        ${c.faq.map(([q, a]) => `<details class="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
        <details class="faq"><summary>${esc(h.eras)}</summary>
          <div class="era-strip" style="margin-top:12px">
            <div class="era-tile"><b>1950</b><span>${esc(h.war)}</span><small>${esc(h.rural)}</small></div>
            <div class="era-tile"><b>1980</b><span>${esc(h.industry)}</span><small>${esc(h.city)}</small></div>
            <div class="era-tile"><b>2026</b><span>${esc(h.today)}</span><small>${esc(h.income)}</small></div>
            <div class="era-tile"><b>2060</b><span>${esc(h.later)}</span><small>${esc(h.climate)}</small></div>
          </div>
        </details>
        <details class="faq"><summary>${esc(c.births)} — ${esc(h.table)}</summary>
          <p class="muted" style="margin:10px 0 8px">${esc(c.dataIntro)}</p>
          ${list(c, lang)}
        </details>
      </section>
      <p class="muted">${esc(c.independent)}${alt ? ` <a href="${alt}">${esc(c.compare.label + ' (1in8b.life / 1in8b.app) →')}</a>` : ''}</p>
    `;
  }

  if (type === 'play') {
    return `
      <div class="content-section" style="margin-top:6px">
        <h1 style="font-family:var(--f-display);margin:0">${esc(c.nav.play)} · ${esc(brand(lang))}</h1>
      </div>
      ${retry}
      <noscript><p class="notice">${esc(h.enableScript)}</p></noscript>
      <section id="game" class="screen-shell" data-clarity-mask="true" aria-live="polite">
        <div class="sim-ready paper-card">
          <h2>${esc(c.poem)}</h2>
          <p>${esc(c.free)}</p>
          <a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a>
        </div>
      </section>
    `;
  }

  if (type === 'about') {
    const records = Array.isArray(sources) ? sources : (sources.sources || []).filter(x => x.id === 'un-wpp-2024');
    return `
      <article class="content-section">
        <h1>${esc(c.nav.about)}</h1>
        <p>${esc(c.aboutIntro)}</p>
        <div class="about-jumps">
          <a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a>
          ${aboutNavigation(lang)}
        </div>
        ${how}
        ${earlyBreakAd}
        <h2>${esc(c.sources)}</h2>
        <p>${esc(c.dataIntro)}</p>
        <p>${esc(c.dataMethod)}</p>
        <div class="table-wrap"><table><thead><tr><th>${esc(c.sources)}</th><th>${esc(c.dataset)}</th></tr></thead><tbody>${records.map(x => `<tr><th><a href="${esc(x.url || x.urls?.[0] || 'https://population.un.org/wpp/')}">${esc(x.name || x.org || x.publisher || x.id)}</a></th><td>${esc((x.dataset || x.title || x.id) + ' · 2023')}</td></tr>`).join('')}</tbody></table></div>
        ${aboutGuide(c, lang, world)}
        ${list(c, lang)}
        <p>${esc(c.fiction)}</p>
        ${contentBreakAd}
        ${faq(c)}
        <p>${esc(c.independent)}${alt ? ` <a href="${alt}">${esc(c.compare.label)} →</a>` : ''}</p>
        <h2>${esc(c.contact)}</h2>
        <a href="mailto:support@1in8billion.live">support@1in8billion.live</a>
      </article>
    `;
  }

  if (['codex', 'passport'].includes(type)) {
    return `
      <article class="content-section">
        <header class="col-hero">
          <p class="kicker">${esc(type === 'codex' ? h.codex : h.passport)}</p>
          <div class="col-hero-row">
            <div>
              <h1>${esc(c.collectionTitles[type])}</h1>
              <p class="muted col-lead">${esc(c[type + 'Intro'])}</p>
            </div>
            <div class="col-hero-acts">
              <a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a>
              <a class="btn-ghost" href="${p}/${type === 'codex' ? 'passport' : 'codex'}/">${esc(type === 'codex' ? c.nav.passport : c.nav.codex)} →</a>
            </div>
          </div>
        </header>
        ${retry}
        <div id="collection" data-clarity-mask="true" aria-busy="true">
          <div class="codex-stats" aria-hidden="true">${(type === 'codex' ? ['c0379','c0380','c0381'] : ['c0404','c0406','c0408','c0409']).map(key => `<div class="kpi-tile"><div class="kpi-top">${esc(ui[key])}</div><b>—</b><div class="kpi-bar"></div></div>`).join('')}</div>
          <section class="paper-card collection-loading" aria-hidden="true"><h3>${esc(type === 'codex' ? ui.c0382 : ui.c0410)}</h3></section>
        </div>
        ${earlyBreakAd}
        ${type === 'passport' ? `
          <details class="paper-card" id="passport-transfer"
            data-failed="${esc(ui.c0425)}" data-invalid="${esc(ui.c0426)}" data-copied="${esc(ui.c0419)}"
            data-manual="${esc(h.manual)}" data-limit="${esc(h.limit)}">
            <summary style="cursor:pointer;font-weight:700">${esc(c.ux.backup)} · ${esc(c.import)} / ${esc(c.export)}</summary>
            <div style="margin-top:12px" data-clarity-mask="true">
              <p class="muted">${esc(c.ux.backupHint)}</p>
              <p class="muted">${esc(h.snapshot)}</p>
              <input hidden type="file" accept=".txt,text/plain" data-backup-file>
              <textarea id="passport-code" class="opt-select" rows="3" spellcheck="false" autocomplete="off" aria-label="${esc(c.import)}"></textarea>
              <div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">
                <button class="btn-ghost" type="button" data-export>${esc(c.export)}</button>
                <button class="btn-ghost" type="button" data-import>${esc(c.import)}</button>
                <button class="btn-ghost" type="button" data-download>${esc(h.download)}</button>
                <button class="btn-ghost" type="button" data-upload>${esc(h.upload)}</button>
                <button class="btn-ghost" type="button" data-undo hidden>${esc(h.undo)}</button>
                <button class="btn-ghost" type="button" data-reset>${esc(c.reset)}</button>
              </div>
              <dialog class="paper-card backup-dialog" aria-labelledby="backup-title">
                <h3 id="backup-title">${esc(c.ux.backup)}</h3>
                <p data-when="import">${esc(ui.c0421)}</p>
                <p data-when="reset">${esc(h.resetConfirm)}</p>
                <p data-when="undo">${esc(h.undoConfirm)}</p>
                <p class="muted">${esc(h.snapshot)}</p>
                <div class="mode">
                  <button type="button" class="btn-ghost" data-backup-cancel autofocus>${esc(ui.c0424)}</button>
                  <button type="button" class="btn-ghost" data-when="import" data-backup-mode="merge">${esc(ui.c0422)}</button>
                  <button type="button" class="btn-crimson" data-when="import" data-backup-mode="replace">${esc(ui.c0423)}</button>
                  <button type="button" class="btn-crimson" data-when="reset" data-backup-mode="reset">${esc(c.reset)}</button>
                  <button type="button" class="btn-crimson" data-when="undo" data-backup-mode="undo">${esc(h.undo)}</button>
                </div>
              </dialog>
              <p id="import-status" role="status" class="seed-status"></p>
            </div>
          </details>
        ` : ''}
      </article>
    `;
  }

  if (['privacy', 'terms'].includes(type)) {
    return `
      <article class="content-section">
        <h1>${esc(c.nav[type])}</h1>
        ${c[type + 'Text'].map(t => `<p>${esc(t)}</p>`).join('')}
        ${type === 'privacy' ? `<p><a href="https://policies.google.com/technologies/partner-sites">Google</a> · <a href="https://privacy.microsoft.com/privacystatement">Microsoft</a></p><button id="advertisingPrivacyChoice" class="btn-ghost">${esc(c.nav.privacy)}</button><script type="module" src="/advertising-privacy.js"></script>` : ''}
        <div><a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a></div>
      </article>
    `;
  }

  if (type === 'alternatives') {
    const a = c.comparison;
    const pace = [c.quick, c.full, c.slow].join(' / ') + ' · 1×–64×';
    const checked = `<time datetime="${comparisonCheckedOn}">${comparisonCheckedOn}</time>`;
    const rows = [
      [a.lifePace, a.appPace, pace],
      [a.lifeBirth, a.appBirth, a.ourBirth],
      ['UN WPP 2024 · UN IGME · World Bank · WHO · ILO', 'UN WPP 2024 · World Bank · ILO', 'UN WPP 2024 · WHO · World Bank · UNESCO'],
      [a.lifePrice, a.appPrice, a.ourPrice],
      [a.lifeLanguages, a.appLanguages, String(languages.length)],
      [a.theirAge, a.theirAge, a.ourAge],
      [a.lifeRelation, a.appRelation, a.relation]
    ];
    return `
      <article class="content-section">
        <h1>${esc(row.h1)}</h1>
        <p>${esc(c.independent)} ${esc(c.intro)}</p>
        <div><a class="btn-crimson" href="${play}?autostart=1">${esc(c.start)}</a></div>
        <h2>${esc(c.compare.label)}</h2>
        <div class="table-wrap"><table class="comparison-table"><thead><tr><th scope="col">${esc(c.compare.featureCol)}</th><th scope="col"><a href="https://1in8b.life/">1in8b.life</a></th><th scope="col"><a href="https://1in8b.app/en/">1in8b.app</a></th><th scope="col">${esc(brand(lang))}</th></tr></thead><tbody>${rows.map((r, i) => `<tr><th scope="row">${esc(a.labels[i])}</th>${r.map(v => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="muted" style="margin-top:8px">${esc(a.snapshot).replace('{date}', checked)} · <a href="https://1in8b.life/en/about/">1in8b.life</a> · <a href="https://1in8b.app/en/">1in8b.app</a></p>
        ${earlyBreakAd}
        <section id="search-guide" class="paper-card" style="margin:18px 0;padding:18px">
          <h2 style="margin-top:0">${esc(c.sharing)}</h2>
          <p>${esc(c.shareText)} ${esc(c.saveText)}</p>
          <p style="margin-bottom:0"><a href="${p}/">${esc(brand(lang))}</a> · <a href="${p}/codex/">${esc(c.nav.codex)}</a> · <a href="${p}/passport/">${esc(c.nav.passport)}</a> · <a href="${p}/about/">${esc(c.nav.about)}</a></p>
        </section>
        ${contentBreakAd}
        ${faq(c)}
        <section><h2>${esc(c.auditUI.whereQuestion)}</h2><p>${esc(c.auditUI.whereAnswer)}</p></section>
      </article>
    `;
  }

  throw Error('Unknown page type ' + type);
}
