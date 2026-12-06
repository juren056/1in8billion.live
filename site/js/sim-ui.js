import {
  CURRENCIES, INVEST_OPTIONS, WAYS_OF_LIVING, SPEND_ACTIONS,
  FOCUS_OPTIONS, APTITUDE_KEYS
} from './sim-data.js';
import {
  createNewLife, stepYear, resolveDecision, pickAutoOptionIndex,
  performSpendAction, countryDisplayName, fiveYearDelta,
  serializeLifeSummary, readArchive, saveArchive, finishLife, makeRng, setStoryPack
} from './sim-engine.js';
import { locText, buildBigDecisions, buildMilestonePause, getShareCaption } from './sim-events.js';
import { setArtPack, drawPortrait, drawScene, describeScene, drawFuneral, drawRoom, drawVillage, renderShareCard } from './sim-art.js';
import {
  drawWorldMap, renderLifeMapHtml, renderSurvivalCurveSvg,
  renderSparklineSvg, renderGrainRadarSvg, renderFinancialChartsHtml
} from './sim-charts.js';

export async function mountGame(config) {
  const host = document.querySelector('#game');
  if (!host) return;
  const locale = config.locale || 'en';
  const isZh = locale === 'zh-cn' || locale === 'zh-tw';
  const tw = locale === 'zh-tw';
  const tx = (en, zh, twStr) => (tw ? (twStr || zh) : isZh ? zh : en);
  const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

  const [res, spPack] = await Promise.all([
    fetch(config.assets.countries),
    config.assets.storyPack ? fetch(config.assets.storyPack).then(r => r.json()).catch(() => null) : Promise.resolve(null)
  ]);
  const { countries } = await res.json();
  if (spPack) { setStoryPack(spPack); setArtPack(spPack); }

  const archive = readArchive();
  const savedOpts = archive.settings?.simOptions || {};
  const params = new URLSearchParams(location.search);

  let life = null;
  let phase = 'ready'; // ready | roll | birth | play | slideshow | end
  let speed = 1;
  let paused = false;
  let autoMode = false;
  let artStyle = archive.settings?.artStyle || 'pixel';
  let rightTab = 'family';
  let tickTimer = null;
  let autoTimer = null;
  let pendingDecision = null;
  let pendingPause = null;
  let expandedLogIndices = new Set();
  let villageState = { gather: false, lantern: false };
  let cardFlipped = false;
  let slideStep = 0;
  let shareTpl = 'card';
  let shareFmt = '4:5';
  let shareTone = 'story';

  const lengthMsMap = { quick: 1800, '30min': 4000, '1hr': 6500 };
  const baseTickMs = () => lengthMsMap[savedOpts.length] || 4000;

  function fmtMoney(usdVal) {
    const cur = CURRENCIES[savedOpts.currency] || CURRENCIES.USD;
    const v = Math.round((usdVal || 0) * cur.rate);
    const sign = v < 0 ? '-' : '';
    return `${sign}${cur.symbol}${Math.abs(v).toLocaleString()}`;
  }

  function homeCountry() {
    if (!savedOpts.homeCountryId) return null;
    return countries.find(c => c.id === savedOpts.homeCountryId) || null;
  }

  function snd(cue, opts) {
    try {
      if (window.Snd) window.Snd.play(cue, opts);
      else window.ThisOneLifeAudio?.ready?.().then(s => s?.play(cue, opts));
    } catch {}
  }

  function musicPhase(name, opts) {
    try {
      if (window.Snd) window.Snd.music(name, opts);
      else window.ThisOneLifeAudio?.ready?.().then(s => s?.music(name, opts));
    } catch {}
  }

  function stopLoop() {
    clearInterval(tickTimer);
    clearTimeout(autoTimer);
    tickTimer = null;
    autoTimer = null;
  }

  function startLoop() {
    stopLoop();
    if (phase !== 'play' || paused || !life || life.died || pendingDecision || pendingPause) return;
    const ms = Math.max(90, Math.round(baseTickMs() / speed));
    tickTimer = setInterval(runOneYear, ms);
  }

  function persistCompletedLife() {
    if (!life || !life.died) return;
    const a = readArchive();
    const summary = serializeLifeSummary(life);
    const idx = a.lives.findIndex(x => x.id === summary.id);
    if (idx >= 0) a.lives[idx] = summary;
    else a.lives.push(summary);
    const uniqRegions = new Set(a.lives.map(l => l.region));
    if (uniqRegions.size >= 5) summary.badges.push('five_continents');
    saveArchive(a);
    document.querySelectorAll('[data-passport-count]').forEach(n => { n.textContent = String(a.lives.length); });
  }

  function beginNewLife({ skipRoll = false } = {}) {
    stopLoop();
    pendingDecision = null;
    pendingPause = null;
    expandedLogIndices = new Set();
    cardFlipped = false;
    const forced = params.get('country');
    const seedCode = params.get('seed');
    life = createNewLife({
      countries,
      options: { ...savedOpts, forcedCountryId: forced },
      seedCode,
      locale
    });

    const soft = document.documentElement.dataset.soft === '1' || skipRoll;
    if (soft) {
      phase = 'birth';
      render();
      return;
    }

    phase = 'roll';
    musicPhase('countdown');
    render();
    let step = 0;
    const rollIv = setInterval(() => {
      step++;
      snd('tick');
      const sample = countries[Math.floor(Math.random() * countries.length)];
      const el = host.querySelector('[data-roll-country]');
      const odds = host.querySelector('[data-roll-odds]');
      const cv = host.querySelector('#roll-map');
      if (el) el.textContent = countryDisplayName(sample, locale);
      if (odds) odds.textContent = `${tx('Odds', '出生概率', '出生機率')}: ${sample.birthShare}%`;
      if (cv) drawWorldMap(cv, countries, { mode: life.birthMode, highlightId: sample.id, pulse: step });
      if (step >= 10) {
        clearInterval(rollIv);
        phase = 'birth';
        snd('reveal');
        render();
      }
    }, 110);
  }

  function runOneYear() {
    if (!life || life.died || paused || pendingDecision || pendingPause) return;
    const resYear = stepYear(life, locale);
    if (resYear.died) {
      stopLoop();
      persistCompletedLife();
      slideStep = 0;
      phase = document.documentElement.dataset.soft === '1' ? 'end' : 'slideshow';
      snd('death');
      musicPhase('ending');
      render();
      return;
    }

    window.Snd?.setIntensity(Math.max(0.1, Math.min(0.95, (life.age || 0) / 80)));

    if (resYear.decision) {
      if (autoMode && !life.options.autoShowDecisions) {
        const idx = pickAutoOptionIndex(resYear.decision, life.options.autoLeaning);
        resolveDecision(life, resYear.decision, idx, locale, true);
      } else {
        pendingDecision = resYear.decision;
        stopLoop();
        snd('crisis');
        musicPhase('crisis');
        if (autoMode && life.options.autoShowDecisions) {
          const autoIdx = pickAutoOptionIndex(pendingDecision, life.options.autoLeaning);
          const autoDelay = speed >= 32 ? 350 : speed >= 8 ? 900 : 1800;
          autoTimer = setTimeout(() => {
            if (pendingDecision) chooseDecisionOption(autoIdx, true);
          }, autoDelay);
        }
      }
    } else if (resYear.pause && life.options.autoShowDecisions && !autoMode && !life.options.skipPauses) {
      pendingPause = resYear.pause;
      snd('page');
      stopLoop();
    }
    renderPlayBody();
  }

  function skipToNextDecision() {
    if (!life || life.died) return;
    stopLoop();
    for (let guard = 0; guard < 25 && !life.died; guard++) {
      const r = stepYear(life, locale);
      if (r.died) {
        persistCompletedLife();
        slideStep = 0;
        phase = 'slideshow';
        snd('death');
        musicPhase('ending');
        render();
        return;
      }
      if (r.decision) {
        pendingDecision = r.decision;
        snd('crisis');
        musicPhase('crisis');
        break;
      }
      if (r.pause && !autoMode && !life.options.skipPauses) {
        pendingPause = r.pause;
        snd('page');
        break;
      }
    }
    renderPlayBody();
  }

  function chooseDecisionOption(idx, isAuto = false) {
    if (!pendingDecision) return;
    clearTimeout(autoTimer);
    const inputText = host.querySelector('#dec-input')?.value || '';
    resolveDecision(life, pendingDecision, idx, locale, isAuto, inputText);
    pendingDecision = null;
    snd('commit');
    musicPhase('life', { intensity: Math.max(0.15, Math.min(0.95, (life.age || 0) / 80)) });
    renderPlayBody();
    startLoop();
  }

  function render() {
    host.dataset.phase = phase;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (phase === 'ready') {
      host.innerHTML = `
        <div class="sim-ready paper-card">
          <p class="kicker">${tx('172 COUNTRIES · REAL DEMOGRAPHICS', '172 个国家与地区 · 真实统计数据', '172 個國家與地區 · 真實統計資料')}</p>
          <h2>${tx('Ready to be born?', '准备好降生了吗？', '準備好降生了嗎？')}</h2>
          <p>${tx('Your birthplace, family income, and peers are drawn by real UN population & birth probabilities.', '你的出生地、家庭收入与同秒同伴，将按真实的联合国人口与出生概率抽取。', '你的出生地、家庭收入與同秒同伴，將按真實的聯合國人口與出生機率抽取。')}</p>
          <button class="btn-crimson" data-act="roll">${tx('Be born', '立即出生')}</button>
        </div>
      `;
      return;
    }

    if (phase === 'roll') {
      host.innerHTML = `
        <div class="sim-roll paper-card">
          <p class="kicker">${tx('CHOOSING YOUR BIRTHPLACE', '正在抽取你的出生地')}</p>
          <h2 class="roll-country" data-roll-country>...</h2>
          <p class="roll-odds" data-roll-odds>${tx('Sampling 172 countries...', '正在按真实出生权重抽样...', '正在按真實出生權重抽樣...')}</p>
          <canvas id="roll-map" class="roll-map"></canvas>
        </div>
      `;
      return;
    }

    if (phase === 'birth') {
      const cName = countryDisplayName(life.country, locale);
      const home = homeCountry();
      const homeName = home ? countryDisplayName(home, locale) : '';
      const qDots = '●'.repeat(life.quintile) + '○'.repeat(5 - life.quintile);
      const shareUrl = `${location.origin}${config.prefix}/play/?seed=${encodeURIComponent(life.seedCode)}`;

      host.innerHTML = `
        <div class="birth-sheet">
          <div class="birth-card paper-card">
            <div class="passport-band">
              <span>${tx('BIRTH REGISTRATION', '出生登记档案', '出生登記檔案')} · ${life.rawCountryId}</span>
              <span>${life.birthYear}</span>
            </div>
            <div class="birth-head">
              <canvas id="birth-portrait" class="portrait-box"></canvas>
              <div>
                <h2>${esc(life.name)}</h2>
                <p class="birth-loc">${esc(cName)} · ${life.urban ? tx('City', '城市') : tx('Countryside', '乡村', '鄉村')} · ${life.birthMonth}/${life.birthYear}</p>
                <p class="birth-meta">${life.sex === 'M' ? tx('Male', '男') : tx('Female', '女')} · ${esc(locText(life.religion, locale))} · ${tx('Income', '家境')} ${qDots}</p>
              </div>
            </div>
            <div class="birth-grid">
              <div><small>${tx('Mother', '母亲', '母親')}</small><b>${esc(life.mother.name)} (${life.mother.age})</b><span>${esc(locText(life.mother.job, locale))}</span></div>
              <div><small>${tx('Father', '父亲', '父親')}</small><b>${esc(life.father.name)} (${life.father.age})</b><span>${esc(locText(life.father.job, locale))}</span></div>
              <div><small>${tx('Life expectancy', '预期寿命', '預期壽命')}</small><b>${life.country.le} ${tx('yrs', '岁', '歲')}</b><span>GDP/PPP $${Math.round(life.country.ppp).toLocaleString()}</span></div>
              <div><small>${tx('Birth odds', '出生概率', '出生機率')}</small><b>${life.country.birthShare}%</b><span>${tx('Under-5 mort.', '五岁前死亡率', '五歲前死亡率')} ${((life.country.u5 || 0) / 10).toFixed(1)}%</span></div>
            </div>
            ${home ? `
              <div class="birth-compare">
                <h4>${tx('Born here vs. your actual country', '出生地对比你所在的国家', '出生地對比你所在的國家')}</h4>
                <table>
                  <thead><tr><th></th><th>${esc(cName)}</th><th>${esc(homeName)}</th></tr></thead>
                  <tbody>
                    <tr><td>${tx('Life expectancy', '预期寿命', '預期壽命')}</td><td>${life.country.le}</td><td>${home.le}</td></tr>
                    <tr><td>${tx('Under-5 mortality', '5岁前死亡率', '5歲前死亡率')}</td><td>${((life.country.u5 || 0) / 10).toFixed(1)}%</td><td>${((home.u5 || 0) / 10).toFixed(1)}%</td></tr>
                    <tr><td>${tx('Expected schooling', '预期受教育年限', '預期受教育年限')}</td><td>${life.country.eys}</td><td>${home.eys}</td></tr>
                    <tr><td>GDP (PPP)</td><td>$${Math.round(life.country.ppp).toLocaleString()}</td><td>$${Math.round(home.ppp).toLocaleString()}</td></tr>
                  </tbody>
                </table>
              </div>
            ` : ''}
            <div class="birth-peers">
              <h4>${tx('4 babies born in the exact same second', '同一秒降生的 4 位同行者')}</h4>
              <ul>${life.peers.map(p => `<li><b>${esc(p.name)}</b> · ${esc(countryDisplayName(p.country, locale))} (${p.sex})</li>`).join('')}</ul>
            </div>
            <div class="birth-actions">
              <button class="btn-crimson" data-act="begin-life">${tx('Begin this life', '开启这一生', '開啟這一生')}</button>
              <button class="btn-ghost" data-act="dl-birth">${tx('Share birth card', '保存出生卡', '儲存出生卡')}</button>
              <button class="btn-ghost" data-act="copy-seed" data-url="${esc(shareUrl)}">${tx('Copy same-start link', '复制同起点分享链接', '複製同起點分享連結')}</button>
              <button class="btn-ghost" data-act="roll">${tx('Re-roll', '重新投胎')}</button>
            </div>
            <p class="seed-status" data-seed-msg></p>
          </div>
        </div>
      `;
      drawPortrait(host.querySelector('#birth-portrait'), life, artStyle);
      return;
    }

    if (phase === 'play') {
      renderPlayShell();
      renderPlayBody();
      startLoop();
      return;
    }

    if (phase === 'slideshow') {
      const quote = life.thoughts.at(-1)?.text || (life.bookmarks.at(-1)?.text || '');
      const rel = locText(life.cause?.labels, locale);
      const cName = countryDisplayName(life.country, locale);
      const highlights = [...life.thoughts.map(t => `✎ ${t.age}: ${t.text}`), ...life.bookmarks.map(b => `★ ${b.age}: ${b.text}`)].slice(0, 3);
      if (!highlights.length) highlights.push(...life.log.filter(l => l.kind === 'decision' || l.kind === 'milestone').slice(-3).map(l => `${l.age}: ${l.text}`));
      const slideHtml = slideStep === 0 ? `
        <p class="kicker">${tx('CHAPTER OVERVIEW', '人生终章 · 旅程总览', '人生終章 · 旅程總覽')} · 1 / 3</p>
        <h2>${esc(life.name)} · ${life.birthYear}–${life.deathYear}</h2>
        <p class="slide-cause">${esc(cName)} · ${tx('Lived', '享年')} <b>${life.age}</b> ${tx('years', '岁', '歲')} · ${esc(rel)}</p>
        <p class="muted">${tx('Outlived', '超过了该国同性别出生者的', '超過了該國同性別出生者的')} <b>${100 - life.survivalPct}%</b> · ${esc(locText(life.grain, locale))}</p>
        <div class="modal-foot">
          <button class="btn-crimson" data-act="slide-next">${tx('Next: Highlights →', '下一页：高光片段 →', '下一頁：高光片段 →')}</button>
          <button class="btn-ghost" data-act="to-record">${tx('Skip to record', '直达档案', '直達檔案')}</button>
        </div>` : slideStep === 1 ? `
        <p class="kicker">${tx('CARRIED MEMORIES', '携带着的记忆与印记', '攜帶著的記憶與印記')} · 2 / 3</p>
        <h2>${esc(life.name)} · ${tx('Remembered moments', '那些留在时间里的事', '那些留在時間裡的事')}</h2>
        <ul class="rel-list slide-list">
          ${highlights.map(h => `<li>${esc(h)}</li>`).join('')}
        </ul>
        <p class="muted">${tx('Estate left behind', '身后留下的净资产', '身後留下的淨資產')}: <b>${fmtMoney(life.inheritance?.estate || life.stats.netAssets)}</b></p>
        <div class="modal-foot">
          <button class="btn-ghost" data-act="slide-prev">← ${tx('Back', '上一页', '上一頁')}</button>
          <button class="btn-crimson" data-act="slide-next">${tx('Next: Farewell →', '下一页：告别仪式 →', '下一頁：告別儀式 →')}</button>
        </div>` : `
        <p class="kicker">${tx('THE LAST MOMENTS', '最后的告别', '最後的告別')} · 3 / 3</p>
        <h2>${esc(life.name)} · ${life.birthYear}–${life.deathYear}</h2>
        <canvas id="funeral-canvas" class="funeral-canvas"></canvas>
        ${life.funeralText ? `<p class="slide-funeral-note">${esc(life.funeralText)}</p>` : ''}
        ${quote ? `<blockquote class="slide-quote">“${esc(quote)}”</blockquote>` : ''}
        <div class="modal-foot">
          <button class="btn-ghost" data-act="slide-prev">← ${tx('Back', '上一页', '上一頁')}</button>
          <button class="btn-crimson" data-act="to-record">${tx('See the record of death', '查看人生档案与墓志铭', '查看人生檔案與墓誌銘')}</button>
        </div>`;
      host.innerHTML = `
        <div class="death-slideshow">
          <div class="slide-bars" aria-hidden="true">${[0, 1, 2].map(i => `<span class="${i <= slideStep ? 'active' : ''}"></span>`).join('')}</div>
          <div class="slide-inner">${slideHtml}</div>
        </div>
      `;
      if (slideStep === 2) drawFuneral(host.querySelector('#funeral-canvas'), life, artStyle);
      return;
    }

    if (phase === 'end') {
      renderEndScreen();
    }
  }

  function renderPlayShell() {
    const speeds = [1, 2, 4, 8, 16, 32, 64];
    host.innerHTML = `
      <div class="sim-topbar">
        <div class="sim-top-left">
          <span class="sim-brand"><b>1</b> in 8B</span>
          <span class="sim-age-badge" data-top-age></span>
        </div>
        <div class="sim-top-controls">
          <button class="ctl-btn" data-act="toggle-pause" data-pause-btn title="Space">${paused ? '▶' : '⏸'}</button>
          <div class="speed-pills">
            ${speeds.map(s => `<button class="sp-btn${speed === s ? ' active' : ''}" data-speed="${s}">${s}×</button>`).join('')}
          </div>
          <button class="ctl-btn" data-act="next-dec" title="N">${tx('Next decision »', '跳至下个抉择 »', '跳至下個抉擇 »')}</button>
          <button class="ctl-btn${autoMode ? ' active' : ''}" data-act="toggle-auto">${tx('Auto', '自动', '自動')}</button>
          <select class="ctl-select" data-art-style aria-label="Art style">
            <option value="pixel"${artStyle === 'pixel' ? ' selected' : ''}>Pixel</option>
            <option value="watercolor"${artStyle === 'watercolor' ? ' selected' : ''}>Watercolor</option>
            <option value="ink"${artStyle === 'ink' ? ' selected' : ''}>Ink</option>
          </select>
          <button class="ctl-btn" data-act="open-thought">✎ ${tx('Thought', '感想')}</button>
          <button class="ctl-btn" data-act="exit-life">${tx('Exit', '结束', '結束')}</button>
        </div>
        <div class="walk-wrap" aria-hidden="true">
          <div class="walk-track"><div class="walk-fill" data-walk-fill></div></div>
          <span class="walk-walker" data-walk-walker></span>
          <div class="walk-ticks"><span>0</span><span>18</span><span>40</span><span>65</span><span data-walk-le>LE</span></div>
        </div>
      </div>

      <div class="sim-dashboard">
        <aside class="col-left">
          <section class="paper-card id-card" data-id-card></section>
          <section class="paper-card stats-card" data-stats-card></section>
          <section class="paper-card money-card" data-money-card></section>
        </aside>
        <section class="col-center">
          <section class="paper-card scene-card">
            <canvas id="scene-canvas" class="scene-canvas"></canvas>
            <div class="scene-caption" data-scene-cap></div>
          </section>
          <section class="paper-card focus-card" data-focus-card></section>
          <section class="paper-card log-card" data-log-card></section>
        </section>
        <aside class="col-right">
          <div class="right-tabs" role="tablist">
            <button role="tab" data-rtab="family" aria-selected="true">${tx('Family', '家人')}</button>
            <button role="tab" data-rtab="peers" aria-selected="false">${tx('Peers', '同秒者')}</button>
            <button role="tab" data-rtab="country" aria-selected="false">${tx('Country', '国情', '國情')}</button>
            <button role="tab" data-rtab="map" aria-selected="false">${tx('Life map', '轨迹', '軌跡')}</button>
          </div>
          <section class="paper-card right-panel" data-right-panel></section>
        </aside>
      </div>
      <div class="sim-modal-layer" data-modal-layer></div>
    `;
  }

  function renderPlayBody() {
    if (phase !== 'play' || !life) return;
    const cName = countryDisplayName(life.country, locale);
    const curYear = life.birthYear + life.age;

    const topAge = host.querySelector('[data-top-age]');
    if (topAge) topAge.textContent = `${tx('Age', '年龄', '年齡')} ${life.age} · ${curYear} · ${life.name}`;
    const pauseBtn = host.querySelector('[data-pause-btn]');
    if (pauseBtn) pauseBtn.textContent = paused ? '▶' : '⏸';
    const walkPct = `${Math.min(100, (life.age / Math.max(60, life.country.le)) * 100).toFixed(1)}%`;
    const walkFill = host.querySelector('[data-walk-fill]');
    if (walkFill) walkFill.style.width = walkPct;
    const walker = host.querySelector('[data-walk-walker]');
    if (walker) walker.style.left = walkPct;
    const walkLe = host.querySelector('[data-walk-le]');
    if (walkLe) walkLe.textContent = `${tx('LE', '预期', '預期')} ${Math.round(life.country.le)}`;

    // Left: Identity Card
    const idCard = host.querySelector('[data-id-card]');
    if (idCard) {
      const eduLabels = [tx('Not in school yet', '尚未入学', '尚未入學'), tx('Primary school', '小学', '小學'), tx('Secondary school', '中学', '中學'), tx('University', '大学', '大學')];
      const mrz = `I<${life.rawCountryId}${life.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)}<<<<<<<<<${String(life.birthYear).slice(2)}0${life.age}`;
      idCard.innerHTML = `
        <div class="passport-band"><span>${tx('IDENTITY RECORD', '身份档案', '身份檔案')} · ${life.rawCountryId}</span><span>${curYear}</span></div>
        <div class="id-main">
          <canvas id="play-portrait" class="portrait-sm"></canvas>
          <div>
            <h3>${esc(life.name)}</h3>
            <p>${esc(cName)} · ${life.urban ? tx('City', '城市') : tx('Rural', '乡村', '鄉村')}</p>
            <p>${esc(locText(life.religion, locale))}</p>
          </div>
        </div>
        <dl class="id-list">
          <div><dt>${tx('Education', '学历', '學歷')}</dt><dd>${eduLabels[life.education] || eduLabels[0]}</dd></div>
          <div><dt>${tx('Job', '职业', '職業')}</dt><dd>${life.retired ? tx('Retired', '已退休') : life.job ? esc(locText(life.job, locale)) : tx('Too young', '年幼')}</dd></div>
          <div><dt>${tx('Temperament', '性格')}</dt><dd>${life.temperamentSettled ? `${esc(locText(life.temperament, locale))} (${life.temperament.mbti})` : tx('Forming...', '养成中...', '養成中...')}</dd></div>
          <div><dt>${tx('Hobby', '兴趣', '興趣')}</dt><dd>${esc(locText(life.hobby, locale))} Lv.${life.hobby.level}</dd></div>
        </dl>
        <div class="belongings-row">
          ${[
            life.age >= 6 && life.education >= 1 && life.age < 23 ? tx('School satchel', '书包与课本', '書包與課本') : null,
            curYear >= 2008 && life.country.net >= 25 && life.age >= 13 ? tx('Smartphone', '随身手机', '隨身手機') : null,
            life.businessOwner ? tx('Own workshop', '自有小店') : null,
            life.stats.netAssets >= 12000 ? tx('Savings nest egg', '家庭积蓄', '家庭積蓄') : life.age >= 9 && life.stats.netAssets >= 200 ? tx('Used bicycle', '二手单车', '二手單車') : null,
            life.hobby.level >= 2 ? tx('Craft kit', '爱好工具箱', '愛好工具箱') : null,
            life.pet?.alive ? `🐾 ${life.pet.name}` : null,
            life.age >= 56 ? tx('Reading glasses', '老花镜', '老花鏡') : null
          ].filter(Boolean).slice(0, 4).map(b => `<span class="belong-pill">${esc(b)}</span>`).join('')}
        </div>
        <p class="mrz-code">${esc(mrz)}</p>
      `;
      drawPortrait(idCard.querySelector('#play-portrait'), life, artStyle);
    }

    // Left: 4 Status Bars + 5-year sparklines
    const statsCard = host.querySelector('[data-stats-card]');
    if (statsCard) {
      const bars = [
        { k: 'health', label: tx('Health', '健康'), col: '#2E8B57' },
        { k: 'happy', label: tx('Happiness', '幸福'), col: '#C48A2B' },
        { k: 'knowledge', label: tx('Knowledge', '知识', '知識'), col: '#1D6F63' },
        { k: 'social', label: tx('Relationships', '人际', '人際'), col: '#8C1D35' }
      ];
      statsCard.innerHTML = `
        <div class="card-h"><h4>${tx('Status (0–100)', '四维状态 (0–100)', '四維狀態 (0–100)')}</h4></div>
        ${bars.map(b => {
          const val = life.stats[b.k];
          const d5 = fiveYearDelta(life, b.k);
          const spark = renderSparklineSvg(life.statHistory.map(h => h[b.k]), b.col);
          return `<div class="stat-row">
            <div class="stat-top"><span>${b.label}</span><b>${val}</b><small class="${d5 >= 0 ? 'pos' : 'neg'}">${d5 >= 0 ? '+' : ''}${d5} (5y)</small>${spark}</div>
            <div class="stat-bar"><i style="width:${val}%;background:${b.col}"></i></div>
          </div>`;
        }).join('')}
        <details class="stat-help"><summary>${tx('What do these mean?', '这些数值代表什么？', '這些數值代表什麼？')}</summary><p>${tx('Higher values improve life opportunities and longevity odds rather than guaranteeing outcomes.', '数值越高会提升健康、收入与际遇的概率，而非绝对决定命运。', '數值越高會提升健康、收入與際遇的機率，而非絕對決定命運。')}</p></details>
      `;
    }

    // Left: Money Card
    const moneyCard = host.querySelector('[data-money-card]');
    if (moneyCard) {
      const inv = INVEST_OPTIONS.find(i => i.id === life.investStrategy) || INVEST_OPTIONS[0];
      const rank = life.statHistory.at(-1)?.worldRank;
      moneyCard.innerHTML = `
        <div class="money-grid">
          <div><small>${tx('Net worth', '净资产', '淨資產')}</small><b>${fmtMoney(life.stats.netAssets)}</b></div>
          <div><small>${tx('Yearly income', '年收入')}</small><b>${life.annualIncome ? fmtMoney(life.annualIncome) : '—'}</b></div>
        </div>
        ${life.annualIncome ? `<p class="muted">${tx('World rank', '全球分位')}: Top ${Math.max(1, 100 - (rank || 50))}% · ${tx('Budget ~45% food/housing', '约45%用于食宿', '約45%用於食宿')}</p>` : ''}
        <p class="muted">${tx('Strategy', '理财', '理財')}: ${esc(locText(inv, locale))}</p>
      `;
    }

    // Center: Scene Canvas & Narrative Sync
    drawScene(host.querySelector('#scene-canvas'), life, artStyle);
    const sceneCap = host.querySelector('[data-scene-cap]');
    if (sceneCap) {
      const sm = describeScene(life, locale);
      const latest = life.log.at(-1);
      const headline = latest && latest.age === life.age ? latest.text : '';
      sceneCap.innerHTML = `<div class="scene-head"><span class="scene-tag">${sm.icon} ${esc(sm.label)}</span>${headline ? `<span class="scene-headline">${esc(headline)}</span>` : ''}</div><span class="scene-ambient">${esc(cName)} · ${esc(locText(life.aroundYou, locale))}</span>`;
    }

    // Center: This Year's Focus + Spend & Invest button
    const focusCard = host.querySelector('[data-focus-card]');
    if (focusCard) {
      const avail = FOCUS_OPTIONS.filter(f => life.age >= f.minAge && life.age <= f.maxAge);
      const curF = FOCUS_OPTIONS.find(f => f.id === life.focus) || avail[0];
      const fMap = { health: tx('Health', '健康'), happy: tx('Happy', '幸福'), knowledge: tx('Knowledge', '知识', '知識'), social: tx('Social', '人际', '人際') };
      const fHint = curF ? [
        ...Object.entries(curF.delta || {}).map(([k, v]) => `${fMap[k] || k} ${v > 0 ? `+${v}` : v}`),
        curF.incomeMul ? tx('Income +16%', '收入 +16%') : '',
        curF.saveBoost ? tx('Savings +15%', '储蓄率 +15%', '儲蓄率 +15%') : '',
        curF.hobby ? tx('Hobby XP ↑', '兴趣经验 ↑', '興趣經驗 ↑') : ''
      ].filter(Boolean).join(' · ') : '';
      focusCard.innerHTML = `
        <div class="card-h">
          <h4>${tx("This year's focus", '今年的年度重心', '今年的年度重心')}</h4>
          <button class="btn-teal-sm" data-act="open-spend">${tx('Spend & invest', '消费与投资', '消費與投資')}</button>
        </div>
        <div class="focus-chips">
          ${life.age < 5
            ? `<p class="muted">${tx('Early childhood — cared for by family. Focus choices unlock at age 5.', '幼年期由家人照料，5 岁起可自主分配年度重心。', '幼年期由家人照料，5 歲起可自主分配年度重心。')}</p>`
            : avail.map(f => `<button class="chip${life.focus === f.id ? ' active' : ''}" data-focus="${f.id}">${esc(locText(f, locale))}</button>`).join('')
          }
        </div>
        ${life.age >= 5 && fHint ? `<p class="focus-hint">${esc(fHint)} / ${tx('yr', '年')}</p>` : ''}
      `;
    }

    // Center: Life Record (newest first + expandable deltas/unchosen + star bookmark)
    const logCard = host.querySelector('[data-log-card]');
    if (logCard) {
      const items = [...life.log].map((entry, idx) => ({ entry, idx })).reverse();
      logCard.innerHTML = `
        <div class="card-h"><h4>${tx('Life record', '人生纪事', '人生紀事')}</h4><small>${tx('Tap line for details · ☆ to keep', '点击展开详情 · ☆ 收藏瞬间', '點擊展開詳情 · ☆ 收藏瞬間')}</small></div>
        <div class="log-list">
          ${items.map(({ entry, idx }) => {
            const isExp = expandedLogIndices.has(idx);
            const isStar = life.bookmarks.some(b => b.idx === idx);
            const deltaStr = entry.deltas
              ? Object.entries(entry.deltas).filter(([, v]) => v).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${Math.round(v)}`).join(' · ')
              : '';
            return `<div class="log-item kind-${entry.kind}">
              <div class="log-main" data-toggle-log="${idx}">
                <span class="log-age">${entry.age}</span>
                <span class="log-txt">${esc(entry.text)}</span>
                <button class="star-btn${isStar ? ' starred' : ''}" data-star="${idx}" aria-label="Bookmark">${isStar ? '★' : '☆'}</button>
              </div>
              ${isExp ? `<div class="log-detail">
                ${deltaStr ? `<p>${esc(deltaStr)}</p>` : ''}
                ${entry.source ? `<span class="cite-pill">${esc(entry.source)}</span>` : ''}
                ${entry.unchosen?.length ? `<p class="unchosen">${tx('Other paths:', '未选的分支：', '未選的分支：')} ${esc(entry.unchosen.join(' / '))}</p>` : ''}
              </div>` : ''}
            </div>`;
          }).join('')}
        </div>
      `;
    }

    // Right Column Tabs
    host.querySelectorAll('[data-rtab]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.rtab === rightTab)));
    const rPanel = host.querySelector('[data-right-panel]');
    if (rPanel) {
      if (rightTab === 'family') {
        const bond = (base, alive) => Math.max(18, Math.min(98, Math.round((alive ? base : 22) + (life.stats.social - 50) * 0.45)));
        const bar = pct => `<div class="rel-close" aria-hidden="true"><i style="width:${pct}%"></i></div>`;
        rPanel.innerHTML = `
          <h4>${tx('Family & close circle', '家人与亲友', '家人與親友')}</h4>
          <ul class="rel-list">
            <li><b>${esc(life.mother.name)}</b> · ${tx('Mother', '母亲', '母親')} (${life.mother.alive ? `${life.mother.age}` : tx('passed', '已故')})${bar(bond(84, life.mother.alive))}</li>
            <li><b>${esc(life.father.name)}</b> · ${tx('Father', '父亲', '父親')} (${life.father.alive ? `${life.father.age}` : tx('passed', '已故')})${bar(bond(76, life.father.alive))}</li>
            ${life.spouse ? `<li><b>${esc(life.spouse.name)}</b> · ${tx('Partner', '伴侣', '伴侶')} (${life.spouse.alive ? life.spouse.age : tx('passed', '已故')})${bar(bond(88, life.spouse.alive))}</li>` : ''}
            ${life.children.map(ch => `<li><b>${esc(ch.name)}</b> · ${tx('Child', '子女')} (${ch.age})${bar(bond(90, true))}</li>`).join('')}
            ${life.siblings.map(sb => `<li><b>${esc(sb.name)}</b> · ${tx('Sibling', '兄姐')} (${sb.age + life.age})${bar(bond(68, true))}</li>`).join('')}
            ${life.friends?.[0] ? `<li><b>${esc(life.friends[0].name)}</b> · ${tx('Friend', '挚友', '摯友')}${bar(life.friends[0].closeness || 68)}</li>` : ''}
            ${life.pet ? `<li><b>${esc(life.pet.name)}</b> · ${tx('Companion', '宠物', '寵物')} (${life.pet.alive ? `${life.pet.age}` : tx('passed', '已故')})${bar(life.pet.alive ? 94 : 25)}</li>` : ''}
          </ul>
        `;
      } else if (rightTab === 'peers') {
        rPanel.innerHTML = `
          <h4>${tx('Born in the same second', '同一秒出生的人')}</h4>
          <ul class="peer-list">
            ${life.peers.map(p => `<li>
              <div class="peer-top"><b>${esc(p.name)}</b><span>${esc(countryDisplayName(p.country, locale))}</span></div>
              <p class="${p.alive ? '' : 'muted'}">${esc(locText(p.status, locale))}</p>
            </li>`).join('')}
          </ul>
        `;
      } else if (rightTab === 'country') {
        const c = life.country;
        rPanel.innerHTML = `
          <h4>${esc(cName)} (${curYear}) · <small class="muted">${tx('vs World avg', '对比全球均值', '對比全球均值')}</small></h4>
          <dl class="country-dl">
            <div><dt>${tx('Life expectancy', '预期寿命', '預期壽命')}</dt><dd>${c.le} <small class="muted">/ 73.4</small></dd></div>
            <div><dt>GDP/PPP</dt><dd>$${Math.round(c.ppp).toLocaleString()} <small class="muted">/ $20.6k</small></dd></div>
            <div><dt>${tx('Urbanization', '城镇化率', '城鎮化率')}</dt><dd>${c.urb}% <small class="muted">/ 57%</small></dd></div>
            <div><dt>${tx('Internet access', '互联网普及率', '網際網路普及率')}</dt><dd>${c.net}% <small class="muted">/ 67%</small></dd></div>
            <div><dt>${tx('Schooling years', '预期受教育年限', '預期受教育年限')}</dt><dd>${c.eys} <small class="muted">/ 12.8</small></dd></div>
            <div><dt>${tx('Road deaths / 100k', '交通死亡/10万', '交通死亡/10萬')}</dt><dd>${c.road} <small class="muted">/ 15</small></dd></div>
          </dl>
          <p class="cite-pill">UN WPP 2024 · WHO · World Bank</p>
        `;
      } else {
        rPanel.innerHTML = `
          <h4>${tx('Life map & survival odds', '人生幸福轨迹与存活率', '人生幸福軌跡與存活率')}</h4>
          ${renderLifeMapHtml(life, locale)}
          ${renderSurvivalCurveSvg(life.country, life.sex, life.age, locale)}
        `;
      }
    }

    // Modal Layer (Decision or Milestone Pause)
    const modalLayer = host.querySelector('[data-modal-layer]');
    if (modalLayer) {
      if (pendingDecision) {
        modalLayer.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-box">
              <div class="modal-top"><span>${tx('A big decision', '重要抉择', '重要抉擇')} · ${tx('Age', '年龄', '年齡')} ${life.age}</span><button class="btn-link" data-act="defer-dec">${tx('Put aside', '先跳过', '先跳過')}</button></div>
              <h3>${esc(pendingDecision.title)}</h3>
              <p>${esc(pendingDecision.prompt)}</p>
              ${pendingDecision.input ? `<div class="dec-input-wrap"><label for="dec-input">${esc(pendingDecision.input.label)}</label><input id="dec-input" type="text" value="${esc(pendingDecision.input.defaultValue)}" maxlength="20" /></div>` : ''}
              <div class="dec-opts">
                ${pendingDecision.options.map((o, i) => {
                  const suits = o.suit?.includes(life.temperament.id);
                  return `<button class="dec-btn" data-dec-idx="${i}">
                    <span class="dec-num">${i + 1}</span>
                    <div><b>${esc(o.label)}</b><small>${esc(o.hint)}${suits ? ` · <em>${tx('Suits you', '契合你的性格')}</em>` : ''}</small></div>
                  </button>`;
                }).join('')}
              </div>
              <div class="modal-foot">
                <span class="cite-pill">${esc(pendingDecision.cite)}</span>
                <button class="btn-link" data-act="auto-forever">${tx('Let Auto decide from now on', '此后交给自动模式', '此後交給自動模式')}</button>
              </div>
            </div>
          </div>
        `;
      } else if (pendingPause) {
        modalLayer.innerHTML = `
          <div class="modal-backdrop">
            <div class="modal-box">
              <div class="modal-top"><span>${tx('A pause', '驻足片刻', '駐足片刻')}</span></div>
              <h3>${esc(pendingPause.title)}</h3>
              <p class="pause-cmp">${esc(pendingPause.comparison)}</p>
              <label for="pause-thought-box">${esc(pendingPause.question)}</label>
              <textarea id="pause-thought-box" rows="3" placeholder="${tx('Optional — stays in your life record...', '选填，将收录进这一生的回忆...', '選填，將收錄進這一生的回憶...')}"></textarea>
              <div class="modal-foot">
                <button class="btn-crimson" data-act="save-pause">${tx('Write & continue', '写下并继续', '寫下並繼續')}</button>
                <button class="btn-ghost" data-act="skip-pause">${tx('Skip', '略过', '略過')}</button>
                <button class="btn-link" data-act="no-more-pauses">${tx("Don't show pauses again", '不再弹出停顿', '不再彈出停頓')}</button>
              </div>
            </div>
          </div>
        `;
      } else {
        modalLayer.innerHTML = '';
      }
    }
  }

  function openSpendModal() {
    if (!life || life.died) return;
    paused = true;
    stopLoop();
    const modalLayer = host.querySelector('[data-modal-layer]');
    if (!modalLayer) return;
    const availActions = SPEND_ACTIONS.filter(a => life.age >= a.minAge && (!a.maxAge || life.age <= a.maxAge));
    const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);

    modalLayer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box modal-wide">
          <div class="modal-top"><span>${tx('Spend & invest', '消费与投资', '消費與投資')} · ${tx('Savings', '可用储蓄', '可用儲蓄')}: <b>${fmtMoney(life.stats.netAssets)}</b></span><button class="btn-ghost" data-act="close-modal">${tx('Done', '完成')}</button></div>
          <h4>${tx('One-off actions', '当下行动', '當下行動')}</h4>
          <div class="spend-grid">
            ${availActions.map(a => {
              const cost = Math.round(a.baseCost * scale);
              return `<button class="spend-item" data-spend="${a.id}"><b>${esc(locText(a, locale))}</b><small>${fmtMoney(cost)}</small></button>`;
            }).join('')}
          </div>
          <h4>${tx('Investment strategy (yearly)', '闲钱理财策略（每年复利）', '閒錢理財策略（每年複利）')}</h4>
          <div class="invest-grid">
            ${INVEST_OPTIONS.map(o => `<button class="chip${life.investStrategy === o.id ? ' active' : ''}" data-invest="${o.id}">${esc(locText(o, locale))} (${(o.realReturn * 100).toFixed(1)}%)</button>`).join('')}
          </div>
          <h4>${tx('Ways of living', '长期生活方式', '長期生活方式')}</h4>
          <div class="invest-grid">
            ${WAYS_OF_LIVING.map(w => `<button class="chip${life.lifestyles.includes(w.id) ? ' active' : ''}" data-way="${w.id}">${esc(locText(w, locale))}</button>`).join('')}
          </div>
          <p class="seed-status" data-spend-msg></p>
        </div>
      </div>
    `;
  }

  function openThoughtModal() {
    if (!life || life.died) return;
    paused = true;
    stopLoop();
    const modalLayer = host.querySelector('[data-modal-layer]');
    if (!modalLayer) return;
    modalLayer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-box">
          <div class="modal-top"><span>✎ ${tx('Write a thought', '记下一段此刻的感想', '記下一段此刻的感想')} · ${tx('Age', '年龄', '年齡')} ${life.age}</span></div>
          <textarea id="thought-input" rows="3" placeholder="${tx('Write a reflection for this moment...', '写下此刻的想法，结局时将重现...', '寫下此刻的想法，結局時將重現...')}"></textarea>
          <div class="modal-foot">
            <button class="btn-crimson" data-act="save-thought">${tx('Save thought', '保存感想', '儲存感想')}</button>
            <button class="btn-ghost" data-act="close-modal">${tx('Cancel', '取消')}</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderEndScreen() {
    const cName = countryDisplayName(life.country, locale);
    const grainName = locText(life.grain, locale);
    const causeName = locText(life.cause?.labels, locale);
    const shareUrl = `${location.origin}${config.prefix}/play/?seed=${encodeURIComponent(life.seedCode)}`;
    const lives = readArchive().lives;

    const buildCaption = tone => getShareCaption(tone, {
      pct: life.country?.birthShare || '0.1',
      age: life.age,
      name: life.name,
      cName,
      job: life.job ? locText(life.job, locale) : tx('a quiet citizen', '平凡之人'),
      grain: grainName,
      birthYear: life.birthYear,
      deathYear: life.deathYear,
      outlived: 100 - life.survivalPct,
      serialId: life.serialId,
      url: shareUrl
    }, locale);
    const defaultQuote = life.thoughts.at(-1)?.text || life.bookmarks.at(-1)?.text || '';

    host.innerHTML = `
      <div class="record-death">
        <div class="rec-header paper-card">
          <div>
            <p class="kicker">${tx('RECORD OF DEATH', '人生终章档案', '人生終章檔案')} · ${esc(life.serialId)}</p>
            <h2>${esc(life.name)} · ${life.birthYear}–${life.deathYear}</h2>
            <p>${esc(cName)} · ${tx('Lived', '享年')} <b>${life.age}</b> ${tx('years', '岁', '歲')} · ${esc(causeName)} (${life.cause?.regionSharePct}% ${tx('regional share', '地区占比', '地區佔比')})</p>
            <p class="muted">${tx('Outlived', '超过了该国同性别出生者的', '超過了該國同性別出生者的')} <b>${100 - life.survivalPct}%</b></p>
          </div>
          <div class="flippable-card${cardFlipped ? ' is-flipped' : ''}" data-act="flip-card" tabindex="0" role="button" aria-label="Flip life card">
            <div class="fc-face fc-front" style="border-top:6px solid ${life.grain.color}">
              <small>${esc(life.serialId)}</small>
              <canvas id="end-portrait" class="portrait-box"></canvas>
              <strong>${esc(grainName)}</strong>
              <span>${esc(life.name)} (${life.age})</span>
            </div>
            <div class="fc-face fc-back">
              <small>${tx('KEY MOMENTS', '人生节点', '人生節點')}</small>
              <p>${esc(life.thoughts[0]?.text || life.bookmarks[0]?.text || life.log.at(-2)?.text || '')}</p>
              <span>${tx('Tap to flip back', '点击翻回正面', '點擊翻回正面')}</span>
            </div>
          </div>
        </div>

        <section class="paper-card bio-card">
          <p class="kicker">${tx('AUTO-GENERATED BIOGRAPHY', '人物小传', '人物小傳')}</p>
          <p>${esc(tx(
            `${life.name} was born in ${life.birthYear} in ${life.urban ? 'a city' : 'the countryside'} of ${cName} (income tier ${life.quintile}/5). Through ${life.spouse ? `a shared life with ${life.spouse.name}` : 'quiet independence'}${life.children.length ? ` and raising ${life.children.length} child(ren)` : ''}, ${life.businessOwner ? 'running a modest enterprise' : life.job ? `working as ${locText(life.job, locale)}` : 'tending to daily duties'}, they carried ${locText(life.hobby, locale)} (Lv.${life.hobby.level}) to a resting place marked by “${grainName}”.`,
            `${life.name}于 ${life.birthYear} 年降生在${cName}的一处${life.urban ? '城市' : '乡村'}家庭（第 ${life.quintile}/5 收入阶层）。这一生里，${life.job ? `主要从事${locText(life.job, locale)}` : '在岁月里安身立命'}${life.businessOwner ? '并尝试过自主创业' : ''}，${life.spouse ? `曾与 ${life.spouse.name} 相伴` : '独自走过漫长四季'}${life.children.length ? `、养育了 ${life.children.length} 个孩子` : ''}；业余常伴的是${locText(life.hobby, locale)}（Lv.${life.hobby.level}），最终以“${grainName}”的底色在 ${life.deathYear} 年谢幕。`,
            `${life.name}於 ${life.birthYear} 年降生在${cName}的一處${life.urban ? '城市' : '鄉村'}家庭（第 ${life.quintile}/5 收入階層）。這一生裡，${life.job ? `主要從事${locText(life.job, locale)}` : '在歲月裡安身立命'}${life.businessOwner ? '並嘗試過自主創業' : ''}，${life.spouse ? `曾與 ${life.spouse.name} 相伴` : '獨自走過漫長四季'}${life.children.length ? `、養育了 ${life.children.length} 個孩子` : ''}；業餘常伴的是${locText(life.hobby, locale)}（Lv.${life.hobby.level}），最終以「${grainName}」的底色在 ${life.deathYear} 年謝幕。`
          ))}</p>
          ${life.funeralText ? `<p class="bio-note">${esc(life.funeralText)}</p>` : ''}
          ${life.dailyTheme ? `<p class="bio-note">${tx(`Today's theme (${locText(life.dailyTheme, locale)}) touched ${life.themeYears || 0} years of this life.`, `今日主题「${locText(life.dailyTheme, locale)}」在这段人生中伴随了约 ${life.themeYears || 0} 年。`, `今日主題「${locText(life.dailyTheme, locale)}」在這段人生中伴隨了約 ${life.themeYears || 0} 年。`)}</p>` : ''}
        </section>

        <div class="rec-grid">
          <section class="paper-card">
            <h3>${tx('The color & grain of this life', '这一生的纹理与底色', '這一生的紋理與底色')}</h3>
            <div class="grain-wrap">
              ${renderGrainRadarSvg(life.grain.axes, life.grain.color, locale)}
              <div>
                <p class="grain-badge" style="background:${life.grain.color}">${esc(grainName)}</p>
                <p>${tx('Your choices across family, work, roots and change shaped this pattern.', '你在亲情、工作、迁徙与改变之间的抉择，构成了这道生命纹理。', '你在親情、工作、遷徙與改變之間的抉擇，構成了這道生命紋理。')}</p>
              </div>
            </div>
          </section>

          <section class="paper-card">
            <h3>${tx('Eight innate aptitudes & hobbies', '八项天赋分位与兴趣', '八項天賦分位與興趣')}</h3>
            <div class="apt-grid">
              ${APTITUDE_KEYS.map(a => `<div class="apt-row"><span>${esc(locText(a, locale))}</span><div class="stat-bar"><i style="width:${life.aptitudes[a.id]}%;background:var(--c-teal)"></i></div><b>${life.aptitudes[a.id]}%</b></div>`).join('')}
            </div>
            <p class="muted">${esc(locText(life.hobby, locale))} · Lv.${life.hobby.level}</p>
          </section>
        </div>

        <section class="paper-card">
          <h3>${tx('Happiness, income & estate inheritance', '幸福条码、收入分位与遗产分配', '幸福條碼、收入分位與遺產分配')}</h3>
          ${renderFinancialChartsHtml(life.statHistory, locale)}
          <p class="inherit-line">${tx('Final net worth', '最终净资产', '最終淨資產')}: <b>${fmtMoney(life.inheritance.estate)}</b> · ${tx('Spouse', '配偶')}: ${fmtMoney(life.inheritance.spouseAmount)} · ${tx('Per child', '每位子女')}: ${fmtMoney(life.inheritance.perChildAmount)}</p>
          <details class="stat-help rec-gap">
            <summary>${tx('See the numbers (5-year intervals)', '查看 5 年间隔详细数据', '查看 5 年間隔詳細數據')}</summary>
            <div class="table-wrap rec-gap"><table><thead><tr><th>${tx('Age', '年龄', '年齡')}</th><th>${tx('Health', '健康')}</th><th>${tx('Happiness', '幸福')}</th><th>${tx('World rank', '全球分位')}</th><th>${tx('Net worth', '净资产', '淨資產')}</th></tr></thead><tbody>
              ${life.statHistory.filter((h, i) => h.age % 5 === 0 || i === life.statHistory.length - 1).map(h => `<tr><td>${h.age}</td><td>${h.health}</td><td>${h.happy}</td><td>${h.worldRank}%</td><td>${fmtMoney(h.netAssets)}</td></tr>`).join('')}
            </tbody></table></div>
          </details>
        </section>

        <div class="rec-grid">
          <section class="paper-card">
            <h3>${tx('Born in the same second', '同秒同行者的结局', '同秒同行者的結局')}</h3>
            <ul class="peer-list">
              ${life.peers.map(p => `<li><div class="peer-top"><b>${esc(p.name)}</b><span>${esc(countryDisplayName(p.country, locale))}</span></div><p class="muted">${esc(locText(p.status, locale))}</p></li>`).join('')}
            </ul>
          </section>
          <section class="paper-card">
            <h3>${tx("The children's lives & memories", '子女去向与珍藏瞬间', '子女去向與珍藏瞬間')}</h3>
            ${life.children.length ? `<ul class="rel-list share-tight">${life.children.map(ch => `<li><b>${esc(ch.name)}</b> · ${esc(locText(ch.outcome, locale) || '')}</li>`).join('')}</ul>` : `<p class="muted">${tx('No children in this life.', '这一生没有子女。', '這一生沒有子女。')}</p>`}
            ${life.bookmarks.length || life.thoughts.length ? `<ul class="rel-list">${life.thoughts.map(t => `<li>✎ Age ${t.age}: “${esc(t.text)}”</li>`).join('')}${life.bookmarks.slice(0, 4).map(b => `<li>★ Age ${b.age}: ${esc(b.text)}</li>`).join('')}</ul>` : ''}
          </section>
        </div>

        <section class="paper-card share-studio">
          <h3>${tx('Share this life across platforms', '分享这一生 · 全平台纪念卡与配文', '分享這一生 · 全平台紀念卡與配文')}</h3>
          <div class="share-controls">
            ${[
              ['card', tx('Life card', '生命主卡')],
              ['strip', tx('Contact sheet', '回忆相纸', '回憶相紙')],
              ['peers', tx('Same second', '同秒同行者')],
              ['quote', tx('One line', '金句留白')],
              ['graph', tx('Happiness graph', '幸福曲线', '幸福曲線')],
              ['signature', tx('Black & gold', '黑金墓志铭', '黑金墓誌銘')]
            ].map(([id, label]) => `<button class="chip${shareTpl === id ? ' active' : ''}" data-share-tpl="${id}">${esc(label)}</button>`).join('')}
          </div>
          <div class="share-layout">
            <div class="share-stage">
              <div class="share-controls share-tight">
                ${[['4:5', '4:5 ' + tx('Card', '竖卡', '豎卡')], ['1:1', '1:1 ' + tx('Square', '小红书方图', '方圖')], ['9:16', '9:16 Story']].map(([f, lbl]) => `<button class="chip${shareFmt === f ? ' active' : ''}" data-share-fmt="${f}">${lbl}</button>`).join('')}
              </div>
              <canvas id="share-preview" class="share-preview"></canvas>
            </div>
            <div class="share-panel">
              <div>
                <p class="share-sub">${tx('Custom line printed on image (live)', '卡片专属签名留白（实时印在海报上）', '卡片專屬簽名留白（即時印在海報上）')}</p>
                <input id="share-custom-quote" class="share-input" maxlength="90" value="${esc(defaultQuote)}" placeholder="${tx('Write one sentence to leave on this card...', '写下最想印在这张图上的一句话...', '寫下最想印在這張圖上的一句話...')}" />
              </div>
              <div>
                <p class="share-sub">${tx('Ready-to-post caption (tap tone)', '打动人心的社媒配文（切换文案风格）', '打動人心的社媒配文（切換文案風格）')}</p>
                <div class="share-controls share-tight">
                  ${[['story', tx('Storytelling', '故事共鸣', '故事共鳴')], ['odds', tx('Real odds', '概率反差', '機率反差')], ['challenge', tx('Invite friends', '同起点挑战', '同起點挑戰')]].map(([t, l]) => `<button class="chip${shareTone === t ? ' active' : ''}" data-share-tone="${t}">${l}</button>`).join('')}
                </div>
                <textarea id="share-post-text" class="share-textarea" rows="3">${esc(buildCaption(shareTone))}</textarea>
              </div>
              <div class="share-btns">
                <button class="btn-crimson" data-act="native-share">${tx('Share image & text', '系统一键图文分享', '系統一鍵圖文分享')}</button>
                <button class="btn-teal-sm" data-act="copy-img">${tx('Copy image', '复制高清图', '複製高清圖')}</button>
                <button class="btn-ghost" data-act="dl-share">${tx('Download PNG', '保存 PNG', '儲存 PNG')}</button>
              </div>
              <div class="plat-grid">
                <a class="plat-btn" data-plat="x" target="_blank" rel="noopener">𝕏 X / Twitter</a>
                <a class="plat-btn" data-plat="weibo" target="_blank" rel="noopener">${tx('Weibo', '微博')}</a>
                <a class="plat-btn" data-plat="threads" target="_blank" rel="noopener">Threads</a>
                <a class="plat-btn" data-plat="fb" target="_blank" rel="noopener">Facebook</a>
                <button class="plat-btn" data-act="copy-xhs">${tx('Xiaohongshu / WeChat Pack', '小红书 / 朋友圈一键备图+配文', '小紅書 / 朋友圈一鍵備圖+配文')}</button>
                <button class="plat-btn" data-act="copy-seed" data-url="${esc(shareUrl)}">${tx('Copy same-start link', '复制同起点链接', '複製同起點連結')}</button>
              </div>
              <p class="seed-status" data-seed-msg></p>
            </div>
          </div>
        </section>

        <div class="rec-grid">
          <section class="paper-card">
            <h3>${tx('House of Past Lives', '前世小屋')}</h3>
            <canvas id="room-canvas" class="room-canvas"></canvas>
            <div class="room-btns">
              <button class="chip" data-room="wall">${tx('Wallpaper', '换墙纸', '換壁紙')}</button>
              <button class="chip" data-room="floor">${tx('Floor', '换地板', '換地板')}</button>
              <button class="chip" data-room="pet">${tx('Pet', '宠物', '寵物')}</button>
              <button class="chip" data-room="plant">${tx('Plant', '绿植', '綠植')}</button>
              <button class="chip" data-room="window">${tx('Day / night', '昼夜', '晝夜')}</button>
            </div>
          </section>
          <section class="paper-card">
            <h3>${tx('Village of Past Lives', '前世村落')}</h3>
            <canvas id="village-canvas" class="village-canvas"></canvas>
            <div class="room-btns">
              <button class="chip" data-act="v-gather">${tx('Gather', '聚到广场', '聚到廣場')}</button>
              <button class="chip" data-act="v-lantern">${tx('Send up a lantern', '放一盏灯', '放一盞燈')}</button>
              <button class="chip" data-act="v-photo">${tx('Village photo', '保存村庄合影', '儲存村莊合影')}</button>
            </div>
          </section>
        </div>

        <div class="end-cta-bar">
          <button class="btn-crimson" data-act="roll">${tx('Be born again', '再次投胎')}</button>
          <a class="btn-ghost" href="${config.prefix}/passport/">${tx('Life Passport · Save', '人生护照 · 个人存档', '人生護照 · 個人存檔')}</a>
          <a class="btn-ghost" href="${config.prefix}/">${tx('← First screen', '← 返回首页', '← 返回首頁')}</a>
        </div>
      </div>
    `;

    drawPortrait(host.querySelector('#end-portrait'), life, artStyle);
    const shareCv = host.querySelector('#share-preview');
    const qInput = host.querySelector('#share-custom-quote');
    const postBox = host.querySelector('#share-post-text');
    const syncLinks = () => {
      const txt = encodeURIComponent(postBox?.value || '');
      const u = encodeURIComponent(shareUrl);
      const setH = (s, url) => { const el = host.querySelector(`[data-plat="${s}"]`); if (el) el.href = url; };
      setH('x', `https://twitter.com/intent/tweet?text=${txt}`);
      setH('threads', `https://www.threads.net/intent/post?text=${txt}`);
      setH('weibo', `https://service.weibo.com/share/share.php?url=${u}&title=${txt}`);
      setH('fb', `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${txt}`);
    };
    const drawShare = () => { renderShareCard(shareCv, life, shareTpl, shareFmt, locale, qInput?.value || ''); syncLinks(); };
    drawShare();
    qInput?.addEventListener('input', drawShare);
    postBox?.addEventListener('input', syncLinks);
    host._shareCaptionFn = buildCaption;
    host._drawShareFn = drawShare;

    life.room = life.room || { wall: 'warm', floor: 'oak', window: 'day', pet: false, plant: true, easel: life.hobby.id === 'drawing' };
    drawRoom(host.querySelector('#room-canvas'), life.room, life);
    drawVillage(host.querySelector('#village-canvas'), lives, villageState);
  }

  // Unified Event Delegation
  host.addEventListener('click', async e => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    const sp = e.target.closest('[data-speed]')?.dataset.speed;
    const foc = e.target.closest('[data-focus]')?.dataset.focus;
    const rtab = e.target.closest('[data-rtab]')?.dataset.rtab;
    const decIdx = e.target.closest('[data-dec-idx]')?.dataset.decIdx;
    const starIdx = e.target.closest('[data-star]')?.dataset.star;
    const logIdx = e.target.closest('[data-toggle-log]')?.dataset.toggleLog;
    const spendId = e.target.closest('[data-spend]')?.dataset.spend;
    const invId = e.target.closest('[data-invest]')?.dataset.invest;
    const wayId = e.target.closest('[data-way]')?.dataset.way;
    const roomProp = e.target.closest('[data-room]')?.dataset.room;
    const pickToggle = (attr, setter) => {
      const val = e.target.closest(`[data-${attr}]`)?.dataset[attr.replace(/-([a-z])/g, (_, c) => c.toUpperCase())];
      if (!val) return false;
      setter(val);
      host.querySelectorAll(`[data-${attr}]`).forEach(b => b.classList.toggle('active', b.getAttribute(`data-${attr}`) === val));
      host._drawShareFn?.();
      return true;
    };
    if (pickToggle('share-tpl', v => { shareTpl = v; })) return;
    if (pickToggle('share-fmt', v => { shareFmt = v; })) return;
    if (pickToggle('share-tone', v => { shareTone = v; const box = host.querySelector('#share-post-text'); if (box && host._shareCaptionFn) box.value = host._shareCaptionFn(shareTone); })) return;

    if (starIdx !== undefined) {
      e.stopPropagation();
      const idx = Number(starIdx);
      const exists = life.bookmarks.findIndex(b => b.idx === idx);
      if (exists >= 0) life.bookmarks.splice(exists, 1);
      else if (life.log[idx]) { life.bookmarks.push({ idx, age: life.log[idx].age, text: life.log[idx].text }); snd('star'); }
      renderPlayBody();
      return;
    }
    if (logIdx !== undefined) {
      const idx = Number(logIdx);
      if (expandedLogIndices.has(idx)) expandedLogIndices.delete(idx);
      else expandedLogIndices.add(idx);
      snd('ui');
      renderPlayBody();
      return;
    }
    if (sp) { speed = Number(sp); host.querySelectorAll('.sp-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === speed)); snd('ui'); startLoop(); return; }
    if (foc) { life.focus = foc; snd('ui'); renderPlayBody(); return; }
    if (rtab) { rightTab = rtab; snd('ui'); renderPlayBody(); return; }
    if (decIdx !== undefined) { chooseDecisionOption(Number(decIdx)); return; }

    if (spendId) {
      const r = performSpendAction(life, spendId, locale);
      const msg = host.querySelector('[data-spend-msg]');
      if (!r.ok && msg) msg.textContent = r.reason;
      else openSpendModal();
      return;
    }
    if (invId) { life.investStrategy = invId; openSpendModal(); return; }
    if (wayId) {
      const i = life.lifestyles.indexOf(wayId);
      if (i >= 0) life.lifestyles.splice(i, 1); else life.lifestyles.push(wayId);
      life.smoker = life.lifestyles.includes('smoking');
      openSpendModal();
      return;
    }
    if (roomProp) {
      life.room = life.room || { wall: 'warm', floor: 'oak', window: 'day', pet: false, plant: true };
      if (roomProp === 'wall') life.room.wall = { warm: 'sage', sage: 'slate', slate: 'dusk', dusk: 'warm' }[life.room.wall] || 'sage';
      if (roomProp === 'floor') life.room.floor = { oak: 'walnut', walnut: 'tile', tile: 'oak' }[life.room.floor] || 'walnut';
      if (roomProp === 'pet') life.room.pet = !life.room.pet;
      if (roomProp === 'plant') life.room.plant = !life.room.plant;
      if (roomProp === 'window') life.room.window = life.room.window === 'day' ? 'night' : 'day';
      persistCompletedLife();
      drawRoom(host.querySelector('#room-canvas'), life.room, life);
      return;
    }

    if (!act) return;
    if (act === 'roll') beginNewLife();
    else if (act === 'begin-life') { phase = 'play'; paused = false; snd('chime'); musicPhase('life', { intensity: 0.1 }); render(); }
    else if (act === 'toggle-pause') { paused = !paused; snd('ui'); renderPlayBody(); if (paused) stopLoop(); else startLoop(); }
    else if (act === 'next-dec') { snd('ui'); skipToNextDecision(); }
    else if (act === 'toggle-auto') { autoMode = !autoMode; snd('ui'); host.querySelector('[data-act="toggle-auto"]')?.classList.toggle('active', autoMode); if (autoMode && pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'open-spend') { snd('ui'); openSpendModal(); }
    else if (act === 'open-thought') { snd('ui'); openThoughtModal(); }
    else if (act === 'close-modal') { host.querySelector('[data-modal-layer]').innerHTML = ''; paused = false; renderPlayBody(); startLoop(); }
    else if (act === 'save-thought') {
      const txt = host.querySelector('#thought-input')?.value?.trim();
      if (txt) { life.thoughts.push({ age: life.age, text: txt }); life.log.push({ age: life.age, year: life.birthYear + life.age, kind: 'thought', text: `✎ ${txt}`, deltas: null, source: 'Journal' }); }
      host.querySelector('[data-modal-layer]').innerHTML = ''; paused = false; renderPlayBody(); startLoop();
    }
    else if (act === 'defer-dec') { life.askedDecisions.push(pendingDecision.id); pendingDecision = null; renderPlayBody(); startLoop(); }
    else if (act === 'auto-forever') { autoMode = true; life.options.autoShowDecisions = false; if (pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'save-pause') {
      const txt = host.querySelector('#pause-thought-box')?.value?.trim();
      if (txt) life.thoughts.push({ age: life.age, text: txt });
      life.askedPauses.push(pendingPause.age);
      pendingPause = null;
      renderPlayBody();
      startLoop();
    }
    else if (act === 'skip-pause') { life.askedPauses.push(pendingPause.age); pendingPause = null; renderPlayBody(); startLoop(); }
    else if (act === 'no-more-pauses') { life.options.skipPauses = true; life.askedPauses.push(pendingPause.age); pendingPause = null; renderPlayBody(); startLoop(); }
    else if (act === 'dl-birth') { const cv = document.createElement('canvas'); renderShareCard(cv, life, 'card', '4:5', locale); const a = document.createElement('a'); a.download = `${life.rawCountryId}-${life.birthYear}-birth.png`; a.href = cv.toDataURL('image/png'); a.click(); }
    else if (act === 'exit-life') { finishLife(life, makeRng(life.seed + life.age), locale); stopLoop(); persistCompletedLife(); slideStep = 0; phase = 'slideshow'; snd('death'); musicPhase('ending'); render(); }
    else if (act === 'slide-next') { slideStep = Math.min(2, slideStep + 1); snd('page'); render(); }
    else if (act === 'slide-prev') { slideStep = Math.max(0, slideStep - 1); snd('page'); render(); }
    else if (act === 'to-record') { phase = 'end'; snd('constellation'); musicPhase('ending'); render(); }
    else if (act === 'flip-card') { cardFlipped = !cardFlipped; snd('flip'); host.querySelector('.flippable-card')?.classList.toggle('is-flipped', cardFlipped); }
    else if (act === 'dl-share') { const a = document.createElement('a'); a.download = `${life.serialId || 'life'}-${shareTpl}.png`; a.href = host.querySelector('#share-preview').toDataURL('image/png'); a.click(); }
    else if (act === 'copy-img') {
      const cv = host.querySelector('#share-preview');
      const s = host.querySelector('[data-seed-msg]');
      try {
        const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        if (s) s.textContent = tx('High-res image copied! Paste (Ctrl+V) into WeChat, Discord or X.', '高清海报已复制到剪贴板，可直接 Ctrl+V 粘贴发到微信、QQ 或社区！', '高畫質海報已複製到剪貼簿，可直接貼到微信、LINE 或社群！');
      } catch {
        const a = document.createElement('a'); a.download = `${life.serialId || 'life'}.png`; a.href = cv.toDataURL('image/png'); a.click();
        if (s) s.textContent = tx('Downloaded PNG image cleanly.', '当前浏览器限制剪贴板写入，已直接为你保存高清 PNG！', '已直接為你儲存高畫質 PNG！');
      }
    }
    else if (act === 'native-share') {
      const cv = host.querySelector('#share-preview');
      const txt = host.querySelector('#share-post-text')?.value || '';
      const s = host.querySelector('[data-seed-msg]');
      try {
        const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
        const file = new File([blob], `${life.serialId || 'life'}.png`, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: life.name, text: txt });
        else if (navigator.share) await navigator.share({ title: life.name, text: txt });
        else throw Error('unsupported');
      } catch {
        try { await navigator.clipboard.writeText(txt); } catch {}
        if (s) s.textContent = tx('Caption copied! Use Copy Image or platform buttons alongside.', '已为你复制配文；可用右侧复制图片或平台按钮直接发布。', '已為你複製配文；可用複製圖片或平台按鈕直接發佈。');
      }
    }
    else if (act === 'copy-xhs') {
      const cv = host.querySelector('#share-preview');
      const txt = host.querySelector('#share-post-text')?.value || '';
      try { await navigator.clipboard.writeText(txt); } catch {}
      const a = document.createElement('a'); a.download = `${life.serialId || 'life'}-${shareFmt.replace(':', 'x')}.png`; a.href = cv.toDataURL('image/png'); a.click();
      const s = host.querySelector('[data-seed-msg]');
      if (s) s.textContent = tx('Caption copied & PNG downloaded — ready for Xiaohongshu or Moments!', '已复制小红书/朋友圈配文并保存高清海报，打开 App 选图粘贴文字即可发帖！', '已複製小紅書/貼文配文並儲存海報，打開 App 選圖貼上即可發佈！');
    }
    else if (act === 'v-gather') { villageState.gather = !villageState.gather; snd('chime'); drawVillage(host.querySelector('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-lantern') { villageState.lantern = !villageState.lantern; snd('star'); drawVillage(host.querySelector('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-photo') { const a = document.createElement('a'); a.download = 'village-of-past-lives.png'; a.href = host.querySelector('#village-canvas').toDataURL('image/png'); a.click(); }
    else if (act === 'copy-seed') {
      const url = e.target.closest('[data-url]').dataset.url;
      try { await navigator.clipboard.writeText(url); } catch {}
      const s = host.querySelector('[data-seed-msg]');
      if (s) s.textContent = tx('Copied! Friends opening this link share the exact birth start.', '已复制同起点链接，分享给朋友试试！', '已複製同起點連結，分享給朋友試試！');
    }
  });

  host.addEventListener('change', e => {
    if (e.target.matches('[data-art-style]')) {
      artStyle = e.target.value;
      const a = readArchive();
      a.settings = a.settings || {};
      a.settings.artStyle = artStyle;
      saveArchive(a);
      renderPlayBody();
    }
  });

  window.addEventListener('keydown', e => {
    if (phase !== 'play' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); paused = !paused; renderPlayBody(); if (paused) stopLoop(); else startLoop(); }
    else if (e.key.toLowerCase() === 'n') skipToNextDecision();
    else if (pendingDecision && ['1', '2', '3'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (pendingDecision.options[idx]) chooseDecisionOption(idx);
    }
  });

  if (params.get('autostart') === '1' || params.has('seed') || params.has('country')) {
    beginNewLife({ skipRoll: document.documentElement.dataset.soft === '1' });
  } else {
    render();
  }
}
