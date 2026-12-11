import { CURRENCIES, getDailyTheme, countryDisplayName, readArchive, saveArchive, drawWorldMap } from './sim-shared.js';
import { enhanceSelects } from './cselect.js';

function drawMiniRoom(canvas, { variant = 'shop', wall = '#f0e6d2', floor = '#b5895a', accent = '#8C1D35', pet = false, night = false } = {}) {
  if (!canvas) return;
  const W = 320, H = 160;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const rc = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };

  // Wall, baseboard & floor planks
  rc(0, 0, W, 112, wall);
  rc(0, 108, W, 4, 'rgba(0,0,0,0.08)');
  rc(0, 112, W, 48, floor);
  for (let y = 124; y < H; y += 12) rc(0, y, W, 1, 'rgba(0,0,0,0.08)');

  const drawChar = (cx, cy, skin, hair, outfit, glasses = false) => {
    rc(cx - 6, cy - 30, 12, 12, skin);
    rc(cx - 7, cy - 32, 14, 5, hair);
    if (variant === 'choir') { rc(cx - 8, cy - 28, 3, 12, hair); rc(cx + 5, cy - 28, 3, 12, hair); }
    rc(cx - 3, cy - 25, 2, 2, '#1f2328');
    rc(cx + 2, cy - 25, 2, 2, '#1f2328');
    if (glasses) { rc(cx - 4, cy - 26, 4, 3, 'rgba(220,240,245,0.45)'); rc(cx + 1, cy - 26, 4, 3, 'rgba(220,240,245,0.45)'); }
    rc(cx - 6, cy - 18, 12, 18, outfit);
    rc(cx - 9, cy - 16, 3, 10, outfit);
    rc(cx + 6, cy - 16, 3, 10, outfit);
    rc(cx - 5, cy, 4, 10, '#2c3645');
    rc(cx + 1, cy, 4, 10, '#2c3645');
  };

  if (variant === 'study') {
    // CHN night study: starry night window, glowing desk lamp, books & teacup
    rc(198, 18, 86, 58, '#6a5340');
    rc(203, 23, 76, 48, '#17233a');
    rc(212, 30, 2, 2, '#f8e6a0'); rc(258, 28, 2, 2, '#f8e6a0'); rc(236, 42, 2, 2, '#f8e6a0');
    rc(252, 32, 8, 8, '#f5d782'); rc(255, 31, 6, 7, '#17233a');
    rc(203, 55, 76, 16, '#0f1829');
    rc(240, 23, 2, 48, '#e8e0cf'); rc(203, 47, 76, 2, '#e8e0cf');
    // Hanging ink scroll & calendar on left
    rc(32, 18, 34, 52, '#624f3e');
    rc(36, 22, 26, 44, '#f5efe2');
    rc(42, 30, 14, 20, accent);
    rc(84, 24, 22, 26, '#f6efe4');
    rc(84, 24, 22, 7, '#b43b3b');
    // Study desk & warm lamp glow
    ctx.fillStyle = 'rgba(245, 208, 110, 0.16)';
    ctx.beginPath(); ctx.moveTo(126, 76); ctx.lineTo(94, 108); ctx.lineTo(166, 108); ctx.fill();
    rc(86, 94, 88, 6, '#5e432c'); rc(92, 100, 5, 24, '#4e3724'); rc(163, 100, 5, 24, '#4e3724');
    rc(120, 74, 16, 10, '#e6b85c'); rc(127, 84, 3, 10, '#444');
    rc(96, 86, 18, 4, '#2E5A88'); rc(98, 82, 14, 4, '#8C1D35'); // stacked books
    rc(144, 86, 8, 8, '#ebe6dc'); // tea mug
    // Bamboo plant on right
    rc(282, 104, 18, 18, '#a65e40'); rc(287, 74, 3, 30, '#4a7a4d'); rc(293, 80, 3, 24, '#5a8f5d');
    rc(282, 76, 16, 8, '#6da36f');
    drawChar(148, 114, '#e7c19e', '#d3cec4', accent, true);
  } else if (variant === 'choir') {
    // BRA coastal balcony/living room: sunny palm window, guitar, pendant lamp, patterned rug
    rc(22, 16, 106, 72, '#806954');
    rc(27, 21, 96, 62, '#99d5e8');
    rc(27, 68, 96, 15, '#3b8da3'); // coastal sea
    rc(96, 42, 4, 41, '#7a593d'); rc(86, 36, 22, 6, '#4c8c53'); rc(90, 31, 14, 6, '#5ca363'); // palm
    rc(74, 21, 3, 62, '#f8f5ee');
    // Sunlit floor beam + patterned rug
    rc(46, 126, 146, 24, '#e6b85c');
    rc(54, 130, 130, 16, '#2a6b7c');
    rc(62, 134, 114, 8, '#f0d88b');
    // Pendant lamp & framed sheet music
    rc(212, 0, 2, 24, '#444'); rc(202, 24, 22, 10, '#e3a842');
    rc(154, 22, 34, 40, '#6a5543'); rc(158, 26, 26, 32, '#f9f5eb');
    rc(162, 34, 18, 2, '#555'); rc(162, 40, 14, 2, '#555'); rc(162, 46, 16, 2, '#555');
    // Acoustic guitar leaning right & lush plants
    rc(274, 70, 6, 24, '#6e492c'); rc(268, 92, 18, 24, '#c47b3b'); rc(274, 98, 6, 6, '#3e2918');
    rc(236, 102, 18, 18, '#b86c4e'); rc(230, 82, 30, 20, '#448255');
    drawChar(194, 114, '#c68d65', '#422d1f', accent, false);
    if (pet) { rc(88, 122, 16, 10, '#e3b27d'); rc(100, 116, 7, 7, '#e3b27d'); rc(100, 113, 2, 3, '#c8925a'); rc(105, 113, 2, 3, '#c8925a'); }
  } else {
    // ETH cozy shopkeeper room: highland acacia window, woven crimson rug, coffee pot & bookshelf
    rc(20, 18, 78, 56, '#765f4b');
    rc(25, 23, 68, 46, '#9ed0db');
    rc(25, 53, 68, 16, '#96af78'); // highland hills
    rc(66, 40, 4, 22, '#694e36'); rc(54, 34, 26, 7, '#58824c'); // acacia outside
    rc(58, 23, 3, 46, '#f8f5ee'); rc(25, 45, 68, 3, '#f8f5ee');
    // Woven rug
    rc(64, 126, 166, 24, '#8C1D35');
    rc(72, 130, 150, 16, '#d6a456');
    rc(80, 134, 134, 8, '#1D6F63');
    // Coffee table + Ethiopian jebena clay pot + lamp
    rc(104, 96, 66, 6, '#7e5838'); rc(110, 102, 4, 20, '#6a482c'); rc(160, 102, 4, 20, '#6a482c');
    rc(126, 82, 10, 14, '#7c3f2e'); rc(129, 76, 4, 6, '#7c3f2e'); // clay pot
    rc(150, 82, 12, 10, '#f2d080'); rc(155, 92, 2, 4, '#555');
    // Tall bookshelf on right
    rc(248, 34, 52, 82, '#735035');
    rc(252, 40, 44, 18, '#543a25'); rc(252, 64, 44, 18, '#543a25'); rc(252, 88, 44, 18, '#543a25');
    rc(256, 44, 7, 14, '#8C1D35'); rc(265, 46, 6, 12, '#1D6F63'); rc(273, 45, 8, 13, '#C48A2B');
    rc(258, 68, 9, 14, '#2E5A88'); rc(270, 70, 12, 12, '#4e835c');
    // Wall art
    rc(136, 24, 34, 28, '#66513f'); rc(140, 28, 26, 20, accent);
    drawChar(198, 114, '#8a5d41', '#1f1b18', accent, false);
    if (pet) { rc(76, 118, 16, 9, '#c89b6d'); rc(88, 112, 7, 7, '#c89b6d'); }
  }
}

export function mountHome(config) {
  const root = document.querySelector('#home-app');
  if (!root) return;
  const locale = config.locale || 'en';
  const isZh = locale === 'zh-cn' || locale === 'zh-tw';
  const tw = locale === 'zh-tw';
  const tx = (en, zh, twStr) => (tw ? (twStr || zh) : isZh ? zh : en);

  const archive = readArchive();
  // Keep Home lightweight: UTC date formatting does not import the simulation engine.
  const dailyLink=document.createElement('a');dailyLink.className='btn-ghost daily-home-link';
  const updateDailyLink=()=>{const day=new Date().toISOString().slice(0,10).replaceAll('-','');dailyLink.href=`${config.prefix}/play/?seed=D1.${day}`;dailyLink.textContent=readArchive().dailyRecords?.[day]?tx('Checked in today · Practice','今日已打卡 · 练习','今日已打卡 · 練習'):tx('Today’s global same start','今日全球同局','今日全球同局');};
  updateDailyLink();document.querySelector('[data-be-born]')?.insertAdjacentElement('afterend',dailyLink);
  dailyLink.addEventListener('pointerenter',updateDailyLink);dailyLink.addEventListener('focus',updateDailyLink);dailyLink.addEventListener('click',updateDailyLink);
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

  const sumEl = root.querySelector('[data-setup-summary]');
  function renderSetupSummary() {
    if (!sumEl) return;
    const eraLbl = { past: String(state.pastYear || 1980), now: '2026', future: tx('Future', '未来世界', '未來世界'), any: tx('Any era', '随机年代', '隨機年代') }[state.era] || '2026';
    const poolLbl = state.birthMode === 'all' ? tx('8B alive pool', '全球 80 亿现存', '全球 80 億現存') : tx('Newborn pool', '此刻新生儿', '此刻新生兒');
    const paceLbl = { quick: tx('Quick', '快速'), '30min': tx('Standard', '标准', '標準'), '1hr': tx('Slow', '慢读', '慢讀') }[state.length] || tx('Standard', '标准', '標準');
    const cObj = countries.find(c => c.id === state.homeCountryId);
    const homeLbl = cObj ? countryDisplayName(cObj, locale) : '';
    const tags = [eraLbl, poolLbl, paceLbl, (CURRENCIES[state.currency] || CURRENCIES.USD).name];
    if (homeLbl) tags.push(`${tx('vs', '对比', '對比')} ${homeLbl}`);
    if (state.gentler) tags.push(tx('Gentler', '温和', '溫和'));
    if (state.classroom) tags.push(tx('Classroom', '课堂模式', '課堂模式'));
    sumEl.textContent = tags.join(' · ');
  }

  function persistOpts() {
    const a = readArchive();
    a.settings = a.settings || {};
    a.settings.simOptions = { ...state };
    saveArchive(a);
    renderSetupSummary();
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
      window.Snd?.play('ui');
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
  enhanceSelects(root);

  [['#opt-gentler', 'gentler'], ['#opt-classroom', 'classroom'], ['#opt-autodec', 'autoShowDecisions']].forEach(([sel, key]) => {
    const el = document.querySelector(sel);
    if (!el) return;
    el.checked = !!state[key];
    el.addEventListener('change', () => { state[key] = el.checked; persistOpts(); });
  });
  persistOpts();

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
    enhanceSelects(homeCountrySel.parentNode);
    persistOpts();
  }

  document.querySelectorAll('[data-be-born]').forEach(btn => {
    btn.addEventListener('click', () => {
      persistOpts();
      window.Snd?.play('wish');
      location.href = `${config.prefix}/play/?autostart=1`;
    });
  });

  // Hydrate "Remember this life" (记在心上) archival seals & gentle feedback
  const keptMap = { ...(archive.settings?.keptMemorials || {}) };
  const flaggedMap = { ...(archive.settings?.flaggedMemorials || {}) };
  root.querySelectorAll('.memorial-card[data-mem-id]').forEach(card => {
    const id = card.dataset.memId;
    const base = Number(card.dataset.memBase || 0);
    const keepBtn = card.querySelector('[data-mem-keep]');
    const noteEl = card.querySelector('[data-mem-note]');
    const flagBtn = card.querySelector('[data-mem-flag]');
    const syncKeep = () => {
      const kept = !!keptMap[id];
      const cnt = base + (kept ? 1 : 0);
      keepBtn?.setAttribute('aria-pressed', String(kept));
      const b = keepBtn?.querySelector('[data-mem-cnt]');
      if (b) b.textContent = String(cnt);
      const s = keepBtn?.querySelector('span');
      if (s) s.textContent = kept ? tx('Remembered', '已铭记', '已銘記') : tx('Remember', '记在心上', '記在心上');
      if (noteEl) {
        noteEl.textContent = kept
          ? tx(`You & ${base} travelers remembered this`, `你与 ${base} 位旅人共同铭记`, `你與 ${base} 位旅人共同銘記`)
          : tx(`${base} travelers remembered this`, `${base} 位旅人曾记在心上`, `${base} 位旅人曾記在心上`);
      }
    };
    syncKeep();
    keepBtn?.addEventListener('click', () => {
      keptMap[id] = !keptMap[id];
      const a = readArchive();
      a.settings = a.settings || {};
      a.settings.keptMemorials = keptMap;
      saveArchive(a);
      syncKeep();
      window.Snd?.play(keptMap[id] ? 'star' : 'ui');
    });
    if (flaggedMap[id] && flagBtn) {
      flagBtn.classList.add('is-flagged');
      flagBtn.textContent = tx('Noted', '已记录', '已記錄');
    }
    flagBtn?.addEventListener('click', () => {
      flaggedMap[id] = true;
      const a = readArchive();
      a.settings = a.settings || {};
      a.settings.flaggedMemorials = flaggedMap;
      saveArchive(a);
      flagBtn.classList.add('is-flagged');
      flagBtn.textContent = tx('Noted', '已记录', '已記錄');
      window.Snd?.play('ui');
    });
  });

  // Sculpted Floating Life Dock (Continue active life + Quick Be Born)
  const floatDock = root.querySelector('[data-float-dock]');
  if (floatDock) {
    const active = archive.activeLife;
    const hasActive = !!(active && !active.died && active.country);
    if (hasActive) {
      const resumeLink = floatDock.querySelector('[data-dock-resume]');
      const titleEl = floatDock.querySelector('[data-dock-title]');
      const subEl = floatDock.querySelector('[data-dock-sub]');
      const idleEl = floatDock.querySelector('[data-dock-idle]');
      const cLabel = countryDisplayName(active.country, locale);
      if (titleEl) titleEl.textContent = tx(`Continue · ${cLabel}, Age ${active.age || 0}`, `继续 · ${cLabel}，${active.age || 0} 岁`, `繼續 · ${cLabel}，${active.age || 0} 歲`);
      if (subEl) subEl.textContent = `${active.name || ''} · ${active.birthYear || ''}`;
      if (resumeLink) resumeLink.hidden = false;
      if (idleEl) idleEl.hidden = true;
      floatDock.classList.add('is-visible');
    } else {
      const syncScroll = () => floatDock.classList.toggle('is-visible', window.scrollY > 260);
      syncScroll();
      window.addEventListener('scroll', syncScroll, { passive: true });
    }
  }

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
