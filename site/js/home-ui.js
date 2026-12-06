import { CURRENCIES, getDailyTheme, countryDisplayName, readArchive, saveArchive, drawWorldMap, drawMiniRoom } from './sim-shared.js';

export function mountHome(config) {
  const root = document.querySelector('#home-app');
  if (!root) return;
  const locale = config.locale || 'en';
  const isZh = locale === 'zh-cn' || locale === 'zh-tw';
  const tw = locale === 'zh-tw';
  const tx = (en, zh, twStr) => (tw ? (twStr || zh) : isZh ? zh : en);

  const archive = readArchive();
  const savedOpts = archive.settings?.simOptions || {};
  const state = {
    era: savedOpts.era || 'now',
    pastYear: savedOpts.pastYear || 1980,
    birthMode: savedOpts.birthMode || 'baby',
    length: savedOpts.length || '30min',
    currency: savedOpts.currency || (locale === 'zh-cn' ? 'CNY' : locale === 'zh-tw' ? 'TWD' : locale === 'ja' ? 'JPY' : 'USD'),
    homeCountryId: savedOpts.homeCountryId || '',
    gentler: !!savedOpts.gentler,
    classroom: !!savedOpts.classroom || new URLSearchParams(location.search).get('edu') === '1',
    autoShowDecisions: savedOpts.autoShowDecisions !== false,
    autoLeaning: savedOpts.autoLeaning || 'balanced'
  };

  let countries = [];
  let pulse = 0;
  let tickerTimer = null;
  let mapTimer = null;
  let hoveredCountry = null;

  const theme = getDailyTheme();
  const themeLabel = tw ? theme.tw : isZh ? theme.zh : theme.en;
  const themeBadge = document.querySelector('[data-daily-theme]');
  if (themeBadge) themeBadge.textContent = themeLabel;

  const archiveBar = document.querySelector('[data-archive-bar]');
  if (archiveBar && archive.lives.length) {
    const ages = archive.lives.map(l => l.age || 0);
    const avg = (ages.reduce((a, b) => a + b, 0) / ages.length).toFixed(1);
    const max = Math.max(...ages);
    const uniq = new Set(archive.lives.map(l => l.countryId)).size;
    const setTxt = (sel, v) => { const el = archiveBar.querySelector(sel); if (el) el.textContent = v; };
    setTxt('[data-arch-lives]', String(archive.lives.length));
    setTxt('[data-arch-avg]', avg);
    setTxt('[data-arch-max]', String(max));
    setTxt('[data-arch-cnt]', `${uniq}/172`);
    archiveBar.querySelector('[data-archive-empty]')?.setAttribute('hidden', '');
    archiveBar.querySelector('[data-archive-grid]')?.removeAttribute('hidden');
    const last = archive.lives.at(-1);
    const ltEl = archiveBar.querySelector('[data-archive-latest]');
    if (last && ltEl) {
      const cLbl = isZh ? (last.countryNameZh || last.countryNameEn) : last.countryNameEn;
      ltEl.textContent = `${archiveBar.dataset.lblLatest || 'Latest'}: ${last.name} · ${cLbl} (${last.age})`;
      ltEl.hidden = false;
    }
  }

  // Render 3 curated Memorial Hall room canvases
  document.querySelectorAll('[data-mem-room]').forEach(cv => {
    drawMiniRoom(cv, {
      variant: cv.dataset.variant,
      wall: cv.dataset.wall,
      floor: cv.dataset.floor,
      accent: cv.dataset.accent,
      pet: cv.dataset.pet === '1',
      night: cv.dataset.night === '1'
    });
  });

  const openedAt = Date.now();
  const bornEl = document.querySelector('[data-rt-born]');
  const diedEl = document.querySelector('[data-rt-died]');
  const tickEl = document.querySelector('[data-live-birth]');
  const mapCanvas = document.querySelector('#home-world-map');
  const mapTip = document.querySelector('#map-tooltip');
  const oddsList = document.querySelector('#home-odds-list');
  const oddsTitle = document.querySelector('#home-odds-title');

  function updateCounters() {
    const sec = Math.max(0, (Date.now() - openedAt) / 1000);
    if (bornEl) bornEl.textContent = Math.floor(sec * 4.3).toLocaleString();
    if (diedEl) diedEl.textContent = Math.floor(sec * 1.8).toLocaleString();
  }

  function renderOddsCard() {
    if (!countries.length || !oddsList) return;
    const key = state.birthMode === 'all' ? 'pop' : 'births';
    const sorted = [...countries].sort((a, b) => (b[key] || 0) - (a[key] || 0));
    const total = sorted.reduce((s, c) => s + (c[key] || 0), 0) || 1;
    const top9 = sorted.slice(0, 9);
    const topPct = top9.reduce((s, c) => s + (c[key] / total) * 100, 0);
    const restPct = Math.max(0, 100 - topPct);
    const maxPct = (top9[0][key] / total) * 100;

    if (oddsTitle) {
      oddsTitle.textContent = state.birthMode === 'all'
        ? tx('If you were one of the 8 billion alive now', '如果你是此刻活着的 80 亿人之一', '如果你是此刻活著的 80 億人之一')
        : tx('If you were a baby born right now', '如果你是此刻刚出生的婴儿', '如果你是此刻剛出生的嬰兒');
    }

    oddsList.innerHTML = top9.map(c => {
      const pct = (c[key] / total) * 100;
      const w = Math.max(4, (pct / Math.max(maxPct, restPct)) * 100);
      return `<div class="odds-row">
        <span class="odds-name">${countryDisplayName(c, locale)}</span>
        <span class="odds-bar"><i style="width:${w.toFixed(1)}%"></i></span>
        <span class="odds-pct">${pct.toFixed(1)}%</span>
      </div>`;
    }).join('') + `<div class="odds-row is-rest">
      <span class="odds-name">${tx('163 other countries & territories', '其余 163 个国家与地区', '其餘 163 個國家與地區')}</span>
      <span class="odds-bar"><i style="width:${Math.max(10, (restPct / Math.max(maxPct, restPct)) * 100).toFixed(1)}%"></i></span>
      <span class="odds-pct">${restPct.toFixed(1)}%</span>
    </div>`;
  }

  function stepTicker() {
    if (!countries.length || document.hidden) return;
    const weights = countries.map(c => c.births || 1);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let chosen = countries[0];
    for (const c of countries) { r -= (c.births || 1); if (r <= 0) { chosen = c; break; } }
    if (tickEl) {
      const cName = countryDisplayName(chosen, locale);
      tickEl.textContent = isZh
        ? `刚刚 · 有一个新生命在 ${cName} 诞生`
        : `just now · Someone was born in ${cName}`;
    }
    if (mapCanvas && !hoveredCountry) {
      pulse++;
      drawWorldMap(mapCanvas, countries, { mode: state.birthMode, highlightId: chosen.id, pulse });
    }
  }

  // Interactive world map hover & click
  if (mapCanvas) {
    const findNearest = e => {
      if (!countries.length) return null;
      const rect = mapCanvas.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 560;
      const y = ((e.clientY - rect.top) / rect.height) * 260;
      let best = null, bestD = 18;
      for (const c of countries) {
        const cx = ((c.lon + 180) / 360) * 560;
        const cy = ((84 - c.lat) / 150) * 260;
        const d = Math.hypot(x - cx, y - cy);
        if (d < bestD) { bestD = d; best = { c, cx, cy, rect }; }
      }
      return best;
    };
    mapCanvas.addEventListener('mousemove', e => {
      const hit = findNearest(e);
      if (!hit) {
        hoveredCountry = null;
        if (mapTip) mapTip.hidden = true;
        return;
      }
      hoveredCountry = hit.c;
      drawWorldMap(mapCanvas, countries, { mode: state.birthMode, highlightId: hit.c.id, pulse: 2 });
      if (mapTip) {
        mapTip.hidden = false;
        mapTip.style.left = `${(hit.cx / 560) * 100}%`;
        mapTip.style.top = `${(hit.cy / 260) * 100}%`;
        mapTip.textContent = `${countryDisplayName(hit.c, locale)} · ${hit.c.birthShare}% · LE ${hit.c.le}`;
      }
    });
    mapCanvas.addEventListener('mouseleave', () => { hoveredCountry = null; if (mapTip) mapTip.hidden = true; });
    mapCanvas.addEventListener('click', e => {
      const hit = findNearest(e);
      if (hit) {
        persistOpts();
        location.href = `${config.prefix}/play/?country=${hit.c.id}&autostart=1`;
      }
    });
  }

  function persistOpts() {
    const a = readArchive();
    a.settings = a.settings || {};
    a.settings.simOptions = state;
    saveArchive(a);
  }

  root.querySelectorAll('[data-opt-group]').forEach(group => {
    const key = group.dataset.optGroup;
    const btns = group.querySelectorAll('button[data-val]');
    const sync = () => {
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.val === state[key])));
      const pastRow = document.querySelector('#past-year-row');
      if (pastRow) pastRow.hidden = state.era !== 'past';
      if (key === 'era') {
        const eraDesc = document.querySelector('[data-opt-desc="era"]');
        if (eraDesc) {
          const map = {
            past: tx('Historical life tables, fertility & incomes from your selected past decade.', '沿用所选过去年代的真实寿命、生育率与经济结构。', '沿用所選過去年代的真實壽命、生育率與經濟結構。'),
            now: tx('2026 baseline using the latest UN & World Bank tables.', '以当下 2026 年的联合国人口与经济基线作为起点。', '以當下 2026 年的聯合國人口與經濟基線作為起點。'),
            future: tx('Projected higher longevity alongside climate & automation shifts.', '按本世纪中期人口老化、气候与科技变迁情景推演。', '按本世紀中期人口老化、氣候與科技變遷情景推演。'),
            any: tx('Draws randomly across past, present, and future eras each run.', '每次点击“立即出生”都会在过去、当代与未来之间随机落点。', '每次點擊「立即出生」都會在過去、當代與未來之間隨機落點。')
          };
          eraDesc.textContent = map[state.era] || map.now;
        }
      }
    };
    sync();
    btns.forEach(b => b.addEventListener('click', () => {
      state[key] = b.dataset.val;
      sync();
      persistOpts();
      if (key === 'birthMode') {
        renderOddsCard();
        if (mapCanvas && countries.length) drawWorldMap(mapCanvas, countries, { mode: state.birthMode });
      }
    }));
  });

  const pastYearEl = document.querySelector('#past-year-select');
  if (pastYearEl) {
    pastYearEl.value = String(state.pastYear);
    pastYearEl.addEventListener('change', () => { state.pastYear = Number(pastYearEl.value); persistOpts(); });
  }

  const curEl = document.querySelector('#currency-select');
  if (curEl) {
    curEl.innerHTML = Object.values(CURRENCIES).map(c => `<option value="${c.code}">${c.name}</option>`).join('');
    curEl.value = state.currency;
    curEl.addEventListener('change', () => { state.currency = curEl.value; persistOpts(); });
  }

  const leaningEl = document.querySelector('#auto-leaning-select');
  if (leaningEl) {
    leaningEl.value = state.autoLeaning;
    leaningEl.addEventListener('change', () => { state.autoLeaning = leaningEl.value; persistOpts(); });
  }

  [['#opt-gentler', 'gentler'], ['#opt-classroom', 'classroom'], ['#opt-autodec', 'autoShowDecisions']].forEach(([sel, key]) => {
    const el = document.querySelector(sel);
    if (!el) return;
    el.checked = !!state[key];
    el.addEventListener('change', () => { state[key] = el.checked; persistOpts(); });
  });

  const homeCountrySel = document.querySelector('#home-country-select');
  function populateHomeCountries() {
    if (!homeCountrySel || !countries.length) return;
    const sorted = [...countries].sort((a, b) => countryDisplayName(a, locale).localeCompare(countryDisplayName(b, locale)));
    homeCountrySel.innerHTML = `<option value="">${tx("I'd rather not say", '暂不指定', '暫不指定')}</option>` +
      sorted.map(c => `<option value="${c.id}">${countryDisplayName(c, locale)}</option>`).join('');
    if (!state.homeCountryId) {
      const nav = (navigator.language || '').toLowerCase();
      const map = { 'zh-cn': 'CHN', 'zh-tw': 'TWN', 'en-us': 'USA', 'en-gb': 'GBR', ja: 'JPN', ko: 'KOR', fr: 'FRA', de: 'DEU', es: 'ESP', pt: 'BRA', ru: 'RUS', th: 'THA' };
      state.homeCountryId = map[nav] || map[nav.split('-')[0]] || 'USA';
    }
    homeCountrySel.value = state.homeCountryId;
    homeCountrySel.addEventListener('change', () => { state.homeCountryId = homeCountrySel.value; persistOpts(); });
  }

  document.querySelectorAll('[data-be-born]').forEach(btn => {
    btn.addEventListener('click', () => {
      persistOpts();
      location.href = `${config.prefix}/play/?autostart=1`;
    });
  });

  fetch(config.assets.countries).then(r => r.json()).then(d => {
    countries = d.countries || [];
    populateHomeCountries();
    renderOddsCard();
    if (mapCanvas) drawWorldMap(mapCanvas, countries, { mode: state.birthMode });
    stepTicker();
  }).catch(() => {});

  updateCounters();
  tickerTimer = setInterval(updateCounters, 1000);
  mapTimer = setInterval(stepTicker, 2400);

  const allBtn = document.querySelector('[data-open-all-countries]');
  const allModal = document.querySelector('#all-countries-modal');
  if (allBtn && allModal) {
    allBtn.addEventListener('click', () => {
      const tbody = allModal.querySelector('tbody');
      if (tbody && countries.length) {
        const sorted = [...countries].sort((a, b) => b.births - a.births);
        tbody.innerHTML = sorted.map((c, i) => `<tr>
          <td>${i + 1}</td>
          <td><a href="${config.prefix}/play/?country=${c.id}&autostart=1">${countryDisplayName(c, locale)}</a></td>
          <td>${c.birthShare}%</td>
          <td>${c.le}</td>
          <td>$${Math.round(c.ppp || 0).toLocaleString()}</td>
          <td>${((c.u5 || 0) / 10).toFixed(1)}%</td>
        </tr>`).join('');
      }
      allModal.hidden = false;
    });
    allModal.querySelector('[data-close-modal]')?.addEventListener('click', () => { allModal.hidden = true; });
  }

  window.addEventListener('beforeunload', () => {
    clearInterval(tickerTimer);
    clearInterval(mapTimer);
  }, { once: true });
}
