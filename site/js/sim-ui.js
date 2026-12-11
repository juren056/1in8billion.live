import {
  CURRENCIES, INVEST_OPTIONS, WAYS_OF_LIVING, SPEND_ACTIONS,
  FOCUS_OPTIONS, APTITUDE_KEYS
} from './sim-data.js';
import {
  hydrateLife, getDailyDateStr, getDailySeedCode, simulateDailyBenchmarks, createHeirLife,
  createNewLife, stepYear, resolveDecision, pickAutoOptionIndex,
  performSpendAction, countryDisplayName, fiveYearDelta,
  serializeLifeSummary, readArchive, saveArchive, finishLife, makeRng, setStoryPack
} from './sim-engine.js';
import { saveActiveLife } from './sim-shared.js';
import { locText, buildBigDecisions, buildMilestonePause, getShareCaption, buildDecadeStrip } from './sim-events.js';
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
  const q = s => host.querySelector(s), qa = s => host.querySelectorAll(s), isSoft = () => document.documentElement.dataset.soft === '1';
  const AGE = tx('Age', '年龄', '年齡'), LIVED = tx('Lived', '享年'), OUTLIVED = tx('Outlived', '超过了该国同性别出生者的', '超過了該國同性別出生者的');
  const LE_LBL = tx('Life expectancy', '预期寿命', '預期壽命'), NW_LBL = tx('Net worth', '净资产', '淨資產');
  const peerUl = muted => `<ul class="peer-list">${life.peers.map(p => `<li><div class="peer-top"><b>${esc(p.name)}</b><span>${esc(countryDisplayName(p.country, locale))}</span></div><p${muted || !p.alive ? ' class="muted"' : ''}>${esc(locText(p.status, locale))}</p></li>`).join('')}</ul>`;
  const modal = (cls, top, body) => { const l=q('[data-modal-layer]');if(!l)return;if(!l.firstElementChild)modalFocus=document.activeElement;l.innerHTML=body?`<div class="modal-backdrop"><div class="modal-box ${cls}" role="dialog" aria-modal="true" aria-labelledby="game-modal-heading"><div class="modal-top">${top}</div>${body}</div></div>`:'';const heading=l.querySelector('h3');if(heading){heading.id='game-modal-heading';heading.tabIndex=-1;}queueMicrotask(()=>{(heading||l.querySelector('button,input,textarea'))?.focus();}); };

  const [res, spPack] = await Promise.all([
    fetch(config.assets.countries),
    config.assets.storyPack ? fetch(config.assets.storyPack).then(r => r.json()).catch(() => null) : Promise.resolve(null)
  ]);
  const { countries } = await res.json();
  const totalPop = countries.reduce((s, c) => s + (c.pop || 0), 0) || 1;
  const shareLabel = m => m === 'all' ? tx('Pop. share', '现存人口占比', '現存人口佔比') : tx('Birth odds', '出生概率', '出生機率');
  const shareStr = (c, m) => m === 'all' ? `${((c.pop || 0) * 100 / totalPop).toFixed(1)}%` : `${c.birthShare}%`;
  const seedUrl = () => `${location.origin}${config.prefix}/play/?seed=${encodeURIComponent(life.seedCode)}`;
  if (spPack) { setStoryPack(spPack); setArtPack(spPack); }

  const initArc = readArchive();
  let savedOpts = initArc.settings?.simOptions || {};
  const params = new URLSearchParams(location.search);

  let life = null;
  let phase = 'ready'; // ready | roll | birth | play | slideshow | end
  let speed = 1;
  let paused = false;
  let autoMode = false;
  let artStyle = initArc.settings?.artStyle || 'pixel';
  let rightTab = 'family';
  let peerUnread = false, dailyBenchCache = null, dailyTimer = null, modalFocus = null;
  const track = (event, data) => { try { window.gtag?.('event',event,data); } catch {} };
  const saveCurrent = () => saveActiveLife(hydrateLife(life), locale);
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
  const baseTickMs = () => lengthMsMap[life?.options?.length || savedOpts.length] || 4000;
  const skipSlides = () => isSoft() || !!life?.options?.classroom;
  const optsLine = o => {
    const pace = { quick: tx('Quick', '快速'), '30min': tx('Standard', '标准', '標準'), '1hr': tx('Slow', '慢读', '慢讀') };
    return [
      o.era === 'past' ? (o.pastYear || 1980) : o.era === 'future' ? tx('Future', '未来', '未來') : o.era === 'any' ? tx('Any', '随机', '隨機') : '2026',
      o.birthMode === 'all' ? tx('8B alive', '全球80亿现存', '全球80億現存') : tx('Newborns', '新生儿', '新生兒'),
      pace[o.length] || pace['30min'], o.currency || 'USD',
      o.gentler ? tx('Gentler', '温和', '溫和') : '', o.classroom ? tx('Classroom', '课堂模式', '課堂模式') : ''
    ].filter(Boolean).join(' · ');
  };

  function fmtMoney(usdVal) {
    const cur = CURRENCIES[life?.options?.currency || savedOpts.currency] || CURRENCIES.USD;
    const v = Math.round((usdVal || 0) * cur.rate);
    const sign = v < 0 ? '-' : '';
    return `${sign}${cur.symbol}${Math.abs(v).toLocaleString()}`;
  }

  function homeCountry() {
    const hid = life?.options?.homeCountryId ?? savedOpts.homeCountryId;
    return hid ? (countries.find(c => c.id === hid) || null) : null;
  }

  const au = (m, a, o) => { try { if (window.Snd) window.Snd[m](a, o); else window.ThisOneLifeAudio?.ready?.().then(s => s?.[m](a, o)); } catch {} };
  const snd = (c, o) => au('play', c, o), musicPhase = (n, o) => au('music', n, o);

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
    if(life.isDaily) {
      a.dailyRecords ||= {};
      if(!life.dailyAutoUsed && !a.dailyRecords[life.dailyDate])a.dailyRecords[life.dailyDate]={age:life.age,netAssets:life.stats.netAssets,happy:life.stats.happy,grain:life.grain?.code,completedAt:Date.now()};
      if(!life.dailyCompletionTracked) {track('daily_life_complete',{date:life.dailyDate,age:life.age,auto_used:!!life.dailyAutoUsed});life.dailyCompletionTracked=true;}
    }
    const idx = a.lives.findIndex(x => x.id === summary.id);
    if (idx >= 0) a.lives[idx] = summary;
    else a.lives.push(summary);
    const uniqRegions = new Set(a.lives.map(l => l.region));
    if (uniqRegions.size >= 5) summary.badges.push('five_continents');
    delete a.activeLife;
    saveArchive(a);
    document.querySelectorAll('[data-passport-count]').forEach(n => { n.textContent = String(a.lives.length); });
  }

  const endLife = (slide) => { stopLoop(); persistCompletedLife(); slideStep = 0; phase = slide ? 'slideshow' : 'end'; snd('death'); musicPhase('ending'); render(); };
  function beginNewLife({ skipRoll = false, ignoreUrl = false, customSeed = null, heirLife = null } = {}) {
    if(ignoreUrl && (params.has('seed') || params.has('country'))) { history.replaceState(null,'',location.pathname);params.delete('seed');params.delete('country'); }
    clearInterval(dailyTimer);dailyBenchCache = null;peerUnread = false;paused = false;
    stopLoop();
    pendingDecision = null;
    pendingPause = null;
    expandedLogIndices = new Set();
    cardFlipped = false;
    const forced = params.get('country');
    const seedCode = customSeed || params.get('seed');
    savedOpts = readArchive().settings?.simOptions || {};
    life = heirLife || createNewLife({
      countries,
      options: { ...savedOpts, forcedCountryId: forced },
      seedCode,
      locale
    });

    if(life.isDaily) {autoMode=false;track('daily_life_start',{date:life.dailyDate});}
    if(heirLife) {autoMode=false;track('heir_life_start',{generation:life.generation});}
    saveCurrent();
    const soft = isSoft() || skipRoll;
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
      const el = q('[data-roll-country]');
      const odds = q('[data-roll-odds]');
      const cv = q('#roll-map');
      if (el) el.textContent = countryDisplayName(sample, locale);
      if (odds) odds.textContent = `${shareLabel(life.birthMode)}: ${shareStr(sample, life.birthMode)}`;
      if (cv) drawWorldMap(cv, countries, { mode: life.birthMode, highlightId: sample.id, pulse: step });
      if (step >= 10) {
        clearInterval(rollIv);
        phase = 'birth';
        saveCurrent();
        snd('reveal');
        render();
      }
    }, 110);
  }

  function runOneYear() {
    if (!life || life.died || paused || pendingDecision || pendingPause) return;
    const resYear = stepYear(life, locale, homeCountry());
    if(resYear.peerAlert && rightTab !== 'peers')peerUnread=true;
    if (resYear.died) return endLife(!skipSlides());
    window.Snd?.setIntensity(Math.max(0.1, Math.min(0.95, (life.age || 0) / 80)));

    if (resYear.decision) {
      if (autoMode && !life.options.autoShowDecisions) {
        const idx = pickAutoOptionIndex(resYear.decision, life.options.autoLeaning);
        const emigratedBefore=life.emigrated;
        resolveDecision(life, resYear.decision, idx, locale, true, '', countries);
        if(!emigratedBefore&&life.emigrated)track('emigrate_success',{from:life.birthCountry?.id,to:life.rawCountryId});
      } else {
        pendingDecision = resYear.decision;
        stopLoop();
        snd('crisis');
        musicPhase('crisis');
        if (autoMode && life.options.autoShowDecisions) {
          const autoIdx = pickAutoOptionIndex(pendingDecision, life.options.autoLeaning);
          autoTimer = setTimeout(() => { if (pendingDecision) chooseDecisionOption(autoIdx, true); }, speed >= 32 ? 350 : speed >= 8 ? 900 : 1800);
        }
      }
    } else if (resYear.pause && !autoMode && !life.options.skipPauses) {
      pendingPause = resYear.pause;
      snd('page');
      stopLoop();
    }
    if (life && !life.died) saveCurrent();
    renderPlayBody();
  }

  function skipToNextDecision() {
    if (!life || life.died) return;
    if (pendingDecision || pendingPause) { renderPlayBody(); return; }
    stopLoop();
    for (let guard = 0; guard < 25 && !life.died; guard++) {
      const r = stepYear(life, locale, homeCountry());
      if(r.peerAlert && rightTab !== 'peers')peerUnread=true;
      if (r.died) return endLife(!skipSlides());
      if (r.decision) { pendingDecision = r.decision; snd('crisis'); musicPhase('crisis'); break; }
      if (r.pause && !autoMode && !life.options.skipPauses) { pendingPause = r.pause; snd('page'); break; }
    }
    saveCurrent();
    renderPlayBody();
  }

  function chooseDecisionOption(idx, isAuto = false) {
    if (!pendingDecision) return;
    clearTimeout(autoTimer);
    const inputText = q('#dec-input')?.value || '';
    const emigratedBefore=life.emigrated;
    resolveDecision(life, pendingDecision, idx, locale, isAuto, inputText, countries);
    if(!emigratedBefore&&life.emigrated)track('emigrate_success',{from:life.birthCountry?.id,to:life.rawCountryId});
    pendingDecision = null;
    snd('commit');
    musicPhase('life', { intensity: Math.max(0.15, Math.min(0.95, (life.age || 0) / 80)) });
    saveCurrent();
    renderPlayBody();
    startLoop();
  }

  function render() {
    host.dataset.phase = phase;
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (phase === 'ready') {
      const archive=readArchive(),today=getDailyDateStr(), dailyDone=!!archive.dailyRecords?.[today];
      const dailyDateLabel=`${today.slice(0,4)}-${today.slice(4,6)}-${today.slice(6,8)}`;
      const savedActive = archive.activeLife;
      const canResume = !!(savedActive && !savedActive.died && savedActive.country);
      const rName = canResume ? countryDisplayName(savedActive.country, locale) : '';
      host.innerHTML = `
        <div class="sim-ready paper-card">
          <p class="kicker">${tx('172 COUNTRIES · REAL DEMOGRAPHICS', '172 个国家与地区 · 真实统计数据', '172 個國家與地區 · 真實統計資料')}</p>
          <h2>${tx('Ready to be born?', '准备好降生了吗？', '準備好降生了嗎？')}</h2>
          <p>${tx('Your birthplace, family income, and peers are drawn by real UN population & birth probabilities.', '你的出生地、家庭收入与同秒同伴，将按真实的联合国人口与出生概率抽取。', '你的出生地、家庭收入與同秒同伴，將按真實的聯合國人口與出生機率抽取。')}</p>
          <p class="setup-pill-bar">${esc(optsLine(savedOpts))}</p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            ${canResume ? `<button class="btn-ghost" data-act="resume-life">${tx(`Continue · ${rName}, Age ${savedActive.age || 0}`, `继续 · ${rName}，${savedActive.age || 0} 岁`, `繼續 · ${rName}，${savedActive.age || 0} 歲`)}</button>` : ''}
            <button class="btn-crimson" data-act="roll">${tx('Be born', '立即出生')}</button>
            <button class="btn-ghost" data-act="start-daily">${dailyDone?tx('Today’s same start · Practice','今日同局（重玩练习）','今日同局（重玩練習）'):tx('Today’s global same start','今日全球同局','今日全球同局')} · ${dailyDateLabel}</button>
          </div>
          <p class="muted daily-rules">${tx('Same starting life for everyone. Only your first manually completed life counts.','所有人从相同起点出发，每日只记录首次手动完局。','所有人從相同起點出發，每日只記錄首次手動完局。')}</p>
          <p class="muted">${tx('Days completed','已打卡','已打卡')} ${Object.keys(archive.dailyRecords||{}).length} · ${tx('UTC reset in','距 UTC 刷新','距 UTC 更新')} <span data-daily-countdown></span></p>
          ${dailyDone?`<p class="muted">${tx('Today’s official result is saved; practice will not replace it.','今日正式成绩已记录，重玩不覆盖。','今日正式成績已記錄，重玩不覆蓋。')}</p>`:''}
        </div>
      `;
      const updateDaily = () => {const node=q('[data-daily-countdown]');if(!node)return;if(getDailyDateStr()!==today){render();return;}const seconds=Math.ceil((Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z')+86400000-Date.now())/1000);node.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');};
      clearInterval(dailyTimer);updateDaily();dailyTimer=setInterval(updateDaily,1000);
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
      const shareUrl = seedUrl();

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
            <div class="birth-grid">${[
              [tx('Mother', '母亲', '母親'), `${esc(life.mother.name)} (${life.mother.age})`, esc(locText(life.mother.job, locale))],
              [tx('Father', '父亲', '父親'), `${esc(life.father.name)} (${life.father.age})`, esc(locText(life.father.job, locale))],
              [LE_LBL, `${life.country.le} ${tx('yrs', '岁', '歲')}`, `GDP/PPP $${Math.round(life.country.ppp).toLocaleString()}`],
              [shareLabel(life.birthMode), shareStr(life.country, life.birthMode), `${tx('Under-5 mort.', '五岁前死亡率', '五歲前死亡率')} ${((life.country.u5 || 0) / 10).toFixed(1)}%`]
            ].map(([s, b, sp]) => `<div><small>${s}</small><b>${b}</b><span>${sp}</span></div>`).join('')}</div>
            <p class="setup-pill-bar">${esc(optsLine({ ...life.options, era: life.era, pastYear: life.birthYear, birthMode: life.birthMode }))}</p>
            ${home ? `<div class="birth-compare"><h4>${tx('Born here vs. your actual country', '出生地对比你所在的国家', '出生地對比你所在的國家')}</h4><table><thead><tr><th></th><th>${esc(cName)}</th><th>${esc(homeName)}</th></tr></thead><tbody>${[
              [LE_LBL, life.country.le, home.le],
              [tx('Under-5 mortality', '5岁前死亡率', '5歲前死亡率'), ((life.country.u5 || 0) / 10).toFixed(1) + '%', ((home.u5 || 0) / 10).toFixed(1) + '%'],
              [tx('Expected schooling', '预期受教育年限', '預期受教育年限'), life.country.eys, home.eys],
              ['GDP (PPP)', '$' + Math.round(life.country.ppp).toLocaleString(), '$' + Math.round(home.ppp).toLocaleString()]
            ].map(([k, a, b]) => `<tr><td>${k}</td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>` : ''}
            <div class="birth-peers">
              <h4>${tx('4 babies born in the exact same second', '同一秒降生的 4 位同行者')}</h4>
              <ul>${life.peers.map(p => `<li><b>${esc(p.name)}</b> · ${esc(countryDisplayName(p.country, locale))} (${p.sex})</li>`).join('')}</ul>
            </div>
            <div class="birth-actions">${[
              ['btn-crimson', 'begin-life', tx('Begin this life', '开启这一生', '開啟這一生')],
              ['btn-ghost', 'dl-birth', tx('Share birth card', '保存出生卡', '儲存出生卡')],
              ['btn-ghost', 'copy-seed', tx('Copy same-start link', '复制同起点分享链接', '複製同起點分享連結'), shareUrl],
              ['btn-ghost', 'roll', tx('Re-roll', '重新投胎')]
            ].map(([c, a, l, u]) => `<button class="${c}" data-act="${a}"${u ? ` data-url="${esc(u)}"` : ''}>${l}</button>`).join('')}</div>
            <p class="seed-status" data-seed-msg></p>
          </div>
        </div>
      `;
      drawPortrait(q('#birth-portrait'), life, artStyle);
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
      const bk = tx('Back', '上一页', '上一頁');
      const sData = [
        [tx('CHAPTER OVERVIEW', '人生终章 · 旅程总览', '人生終章 · 旅程總覽') + ' · 1 / 3', `${esc(life.name)} · ${life.birthYear}–${life.deathYear}`,
          `<p class="slide-cause">${esc(cName)} · ${LIVED} <b>${life.age}</b> ${tx('years', '岁', '歲')} · ${esc(rel)}</p><p class="muted">${OUTLIVED} <b>${100 - life.survivalPct}%</b> · ${esc(locText(life.grain, locale))}</p>`,
          `<button class="btn-crimson" data-act="slide-next">${tx('Next: Highlights →', '下一页：高光片段 →', '下一頁：高光片段 →')}</button><button class="btn-ghost" data-act="to-record">${tx('Skip to record', '直达档案', '直達檔案')}</button>`],
        [tx('CARRIED MEMORIES', '携带着的记忆与印记', '攜帶著的記憶與印記') + ' · 2 / 3', `${esc(life.name)} · ${tx('Remembered moments', '那些留在时间里的事', '那些留在時間裡的事')}`,
          `<ul class="rel-list slide-list">${highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul><p class="muted">${tx('Estate left behind', '身后留下的净资产', '身後留下的淨資產')}: <b>${fmtMoney(life.inheritance?.estate || life.stats.netAssets)}</b></p>`,
          `<button class="btn-ghost" data-act="slide-prev">← ${bk}</button><button class="btn-crimson" data-act="slide-next">${tx('Next: Farewell →', '下一页：告别仪式 →', '下一頁：告別儀式 →')}</button>`],
        [tx('THE LAST MOMENTS', '最后的告别', '最後的告別') + ' · 3 / 3', `${esc(life.name)} · ${life.birthYear}–${life.deathYear}`,
          `<canvas id="funeral-canvas" class="funeral-canvas"></canvas>${life.funeralText ? `<p class="slide-funeral-note">${esc(life.funeralText)}</p>` : ''}${quote ? `<blockquote class="slide-quote">“${esc(quote)}”</blockquote>` : ''}`,
          `<button class="btn-ghost" data-act="slide-prev">← ${bk}</button><button class="btn-crimson" data-act="to-record">${tx('See the record of death', '查看人生档案与墓志铭', '查看人生檔案與墓誌銘')}</button>`]
      ][slideStep];
      host.innerHTML = `<div class="death-slideshow"><div class="slide-bars" aria-hidden="true">${[0, 1, 2].map(i => `<span class="${i <= slideStep ? 'active' : ''}"></span>`).join('')}</div><div class="slide-inner"><p class="kicker">${sData[0]}</p><h2>${sData[1]}</h2>${sData[2]}<div class="modal-foot">${sData[3]}</div></div></div>`;
      if (slideStep === 2) drawFuneral(q('#funeral-canvas'), life, artStyle);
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
          <div class="cselect is-sm" data-cs>${(() => {
            const st = ['Pixel', 'Watercolor', 'Ink'];
            return `<select class="ctl-select" data-art-style aria-label="Art style">${st.map(n => `<option value="${n.toLowerCase()}"${artStyle === n.toLowerCase() ? ' selected' : ''}>${n}</option>`).join('')}</select>` +
              `<button type="button" class="cselect-btn" data-act="toggle-cs"><span class="cselect-val">${st.find(n => n.toLowerCase() === artStyle) || 'Pixel'}</span><i class="cselect-chev" aria-hidden="true"></i></button>` +
              `<div class="cselect-menu" role="listbox" hidden>${st.map(n => `<button type="button" class="cselect-opt${artStyle === n.toLowerCase() ? ' is-sel' : ''}" data-cs-val="${n.toLowerCase()}">${n}</button>`).join('')}</div>`;
          })()}</div>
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
          <div class="right-tabs" role="tablist">${[['family', tx('Family', '家人')], ['peers', tx('Peers', '同秒者')], ['country', tx('Country', '国情', '國情')], ['map', tx('Life map', '轨迹', '軌跡')]].map(([k, l], i) => `<button role="tab" data-rtab="${k}" aria-selected="${k === rightTab}">${l}${k==='peers'&&peerUnread?'<i class="tab-dot" aria-hidden="true"></i>':''}</button>`).join('')}</div>
          <section class="paper-card right-panel" data-right-panel></section>
        </aside>
      </div>
      <div class="sim-modal-layer" data-modal-layer></div>
    `;
    const cs = q('[data-cs]');
    if (cs) cs._close = () => { cs.classList.remove('is-open'); cs.lastElementChild.hidden = true; };
  }

  function renderPlayBody() {
    if (phase !== 'play' || !life) return;
    const cName = countryDisplayName(life.country, locale);
    const curYear = life.birthYear + life.age;

    const topAge = q('[data-top-age]');
    if (topAge) topAge.textContent = `${AGE} ${life.age} · ${curYear} · ${life.name}`;
    const pauseBtn = q('[data-pause-btn]');
    if (pauseBtn) pauseBtn.textContent = paused ? '▶' : '⏸';
    const walkPct = `${Math.min(100, (life.age / Math.max(60, life.country.le)) * 100).toFixed(1)}%`;
    const walkFill = q('[data-walk-fill]');
    if (walkFill) walkFill.style.width = walkPct;
    const walker = q('[data-walk-walker]');
    if (walker) walker.style.left = walkPct;
    const walkLe = q('[data-walk-le]');
    if (walkLe) walkLe.textContent = `${tx('LE', '预期', '預期')} ${Math.round(life.country.le)}`;

    // Left: Identity Card
    const idCard = q('[data-id-card]');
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
            <div class="identity-tags">${life.emigrated&&life.birthCountry?`<span>${esc(countryDisplayName(life.birthCountry,locale))} → ${esc(cName)}</span>`:''}${(life.generation||1)>1?`<span>${tx(`Gen ${life.generation}`,`第 ${life.generation} 代`,`第 ${life.generation} 代`)}</span>`:''}</div>
            <p>${esc(locText(life.religion, locale))}</p>
          </div>
        </div>
        <dl class="id-list">${[
          [tx('Education', '学历', '學歷'), eduLabels[life.education] || eduLabels[0]],
          [tx('Job', '职业', '職業'), life.retired ? tx('Retired', '已退休') : life.job ? esc(locText(life.job, locale)) : tx('Too young', '年幼')],
          [tx('Temperament', '性格'), life.temperamentSettled ? `${esc(locText(life.temperament, locale))} (${life.temperament.mbti})` : tx('Forming...', '养成中...', '養成中...')],
          [tx('Hobby', '兴趣', '興趣'), `${esc(locText(life.hobby, locale))} Lv.${life.hobby.level}`]
        ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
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
    const statsCard = q('[data-stats-card]');
    if (statsCard) {
      const bars = [['health', tx('Health', '健康'), '#2E8B57'], ['happy', tx('Happiness', '幸福'), '#C48A2B'], ['knowledge', tx('Knowledge', '知识', '知識'), '#1D6F63'], ['social', tx('Relationships', '人际', '人際'), '#8C1D35']];
      statsCard.innerHTML = `<div class="card-h"><h4>${tx('Status (0–100)', '四维状态 (0–100)', '四維狀態 (0–100)')}</h4></div>${bars.map(([k, lbl, col]) => {
        const val = life.stats[k], d5 = fiveYearDelta(life, k);
        return `<div class="stat-row"><div class="stat-top"><span>${lbl}</span><b>${val}</b><small class="${d5 >= 0 ? 'pos' : 'neg'}">${d5 >= 0 ? '+' : ''}${d5} (5y)</small>${renderSparklineSvg(life.statHistory.map(h => h[k]), col)}</div><div class="stat-bar"><i style="width:${val}%;background:${col}"></i></div></div>`;
      }).join('')}<details class="stat-help"><summary>${tx('What do these mean?', '这些数值代表什么？', '這些數值代表什麼？')}</summary><p>${tx('Higher values improve life opportunities and longevity odds rather than guaranteeing outcomes.', '数值越高会提升健康、收入与际遇的概率，而非绝对决定命运。', '數值越高會提升健康、收入與際遇的機率，而非絕對決定命運。')}</p></details>`;
    }

    // Left: Money Card
    const moneyCard = q('[data-money-card]');
    if (moneyCard) {
      const inv = INVEST_OPTIONS.find(i => i.id === life.investStrategy) || INVEST_OPTIONS[0];
      const rank = life.statHistory.at(-1)?.worldRank;
      moneyCard.innerHTML = `
        <div class="money-grid">
          <div><small>${NW_LBL}</small><b>${fmtMoney(life.stats.netAssets)}</b></div>
          <div><small>${tx('Yearly income', '年收入')}</small><b>${life.annualIncome ? fmtMoney(life.annualIncome) : '—'}</b></div>
        </div>
        ${life.annualIncome ? `<p class="muted">${tx('World rank', '全球分位')}: Top ${Math.max(1, 100 - (rank || 50))}% · ${tx('Budget ~45% food/housing', '约45%用于食宿', '約45%用於食宿')}</p>` : ''}
        <p class="muted">${tx('Strategy', '理财', '理財')}: ${esc(locText(inv, locale))}</p>
      `;
    }

    // Center: Scene Canvas & Narrative Sync
    drawScene(q('#scene-canvas'), life, artStyle);
    const sceneCap = q('[data-scene-cap]');
    if (sceneCap) {
      const sm = describeScene(life, locale);
      const latest = life.log.at(-1);
      const headline = latest && latest.age === life.age ? latest.text : '';
      sceneCap.innerHTML = `<div class="scene-head"><span class="scene-tag">${sm.icon} ${esc(sm.label)}</span>${headline ? `<span class="scene-headline">${esc(headline)}</span>` : ''}</div><span class="scene-ambient">${esc(cName)} · ${esc(locText(life.aroundYou, locale))}</span>`;
    }

    // Center: This Year's Focus + Spend & Invest button
    const focusCard = q('[data-focus-card]');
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
          <h4>${tx("This year's focus", '今年的年度重心')}</h4>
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
    const logCard = q('[data-log-card]');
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
    qa('[data-rtab]').forEach(b => {b.setAttribute('aria-selected',String(b.dataset.rtab===rightTab));b.querySelector('.tab-dot')?.remove();if(b.dataset.rtab==='peers'&&peerUnread)b.insertAdjacentHTML('beforeend','<i class="tab-dot" aria-hidden="true"></i>');});
    const rPanel = q('[data-right-panel]');
    if (rPanel) {
      if (rightTab === 'family') {
        const bond = (b, ok) => Math.max(18, Math.min(98, Math.round((ok ? b : 22) + (life.stats.social - 50) * 0.45)));
        const pLbl = tx('passed', '已故'), rRows = [
          [life.mother.name, tx('Mother', '母亲', '母親'), life.mother.alive ? life.mother.age : pLbl, bond(84, life.mother.alive)],
          [life.father.name, tx('Father', '父亲', '父親'), life.father.alive ? life.father.age : pLbl, bond(76, life.father.alive)],
          ...(life.spouse ? [[life.spouse.name, tx('Partner', '伴侣', '伴侶'), life.spouse.alive ? life.spouse.age : pLbl, bond(88, life.spouse.alive)]] : []),
          ...life.children.map(ch => [ch.name, tx('Child', '子女'), ch.age, bond(90, true)]),
          ...life.siblings.map(sb => [sb.name, tx('Sibling', '兄姐'), sb.age + life.age, bond(68, true)]),
          ...(life.friends?.[0] ? [[life.friends[0].name, tx('Friend', '挚友', '摯友'), '', life.friends[0].closeness || 68]] : []),
          ...(life.pet ? [[life.pet.name, tx('Companion', '宠物', '寵物'), life.pet.alive ? life.pet.age : pLbl, life.pet.alive ? 94 : 25]] : [])
        ];
        rPanel.innerHTML = `<h4>${tx('Family & close circle', '家人与亲友', '家人與親友')}</h4><ul class="rel-list">${rRows.map(([n, role, ag, pct]) => `<li><b>${esc(n)}</b> · ${role}${ag !== '' ? ` (${ag})` : ''}<div class="rel-close" aria-hidden="true"><i style="width:${pct}%"></i></div></li>`).join('')}</ul>`;
      } else if (rightTab === 'peers') {
        rPanel.innerHTML = `<h4>${tx('Born in the same second', '同一秒出生的人')}</h4>${peerUl(false)}`;
      } else if (rightTab === 'country') {
        const c = life.country;
        rPanel.innerHTML = `<h4>${esc(cName)} (${curYear}) · <small class="muted">${tx('vs World avg', '对比全球均值', '對比全球均值')}</small></h4><dl class="country-dl">${[
          [LE_LBL, c.le, '73.4'],
          ['GDP/PPP', '$' + Math.round(c.ppp).toLocaleString(), '$20.6k'],
          [tx('Urbanization', '城镇化率', '城鎮化率'), c.urb + '%', '57%'],
          [tx('Internet access', '互联网普及率', '網際網路普及率'), c.net + '%', '67%'],
          [tx('Schooling years', '预期受教育年限', '預期受教育年限'), c.eys, '12.8'],
          [tx('Road deaths / 100k', '交通死亡/10万', '交通死亡/10萬'), c.road, '15']
        ].map(([k, v, avg]) => `<div><dt>${k}</dt><dd>${v} <small class="muted">/ ${avg}</small></dd></div>`).join('')}</dl><p class="cite-pill">UN WPP 2024 · WHO · World Bank</p>`;
      } else {
        rPanel.innerHTML = `
          <h4>${tx('Life map & survival odds', '人生幸福轨迹与存活率', '人生幸福軌跡與存活率')}</h4>
          ${renderLifeMapHtml(life, locale)}
          ${renderSurvivalCurveSvg(life.country, life.sex, life.age, locale)}
        `;
      }
    }

    // Modal Layer (Decision or Milestone Pause)
    if (pendingDecision) {
      modal('', `<span class="modal-badge">${tx('A big decision', '重要抉择', '重要抉擇')} · ${AGE} ${life.age}</span><button class="modal-skip-btn" data-act="defer-dec">${tx('Put aside', '先跳过', '先跳過')}</button>`,
        `${pendingDecision.echoSource?`<p class="echo-banner">${esc(tx(`⏳ Life echo · ${life.age-pendingDecision.echoSource.age} years ago (age ${pendingDecision.echoSource.age})`,`⏳ 命运回响 · 源于 ${life.age-pendingDecision.echoSource.age} 年前（${pendingDecision.echoSource.age} 岁）`,`⏳ 命運回響 · 源於 ${life.age-pendingDecision.echoSource.age} 年前（${pendingDecision.echoSource.age} 歲）`))}<br>「${esc(pendingDecision.echoSource.label)}」</p>`:''}<h3 class="modal-title">${esc(pendingDecision.title)}</h3><p class="modal-lead">${esc(pendingDecision.prompt)}</p>${pendingDecision.input ? `<div class="dec-input-wrap"><label for="dec-input">${esc(pendingDecision.input.label)}</label><input id="dec-input" type="text" value="${esc(pendingDecision.input.defaultValue)}" maxlength="20" /></div>` : ''}<div class="dec-opts">${pendingDecision.options.map((o, i) => {
          const suits = o.suit?.includes(life.temperament.id), parts = (o.hint || '').split('·').map(s => s.trim()).filter(Boolean);
          return `<button class="dec-btn" data-dec-idx="${i}"><span class="dec-num">${i + 1}</span><div class="dec-body"><b>${esc(o.label)}</b><div class="dec-tags">${parts.map(t => `<span class="dec-tag">${esc(t)}</span>`).join('')}${suits ? `<span class="dec-tag is-suit">★ ${tx('Suits you', '契合你的性格')}</span>` : ''}</div></div><span class="dec-arrow" aria-hidden="true">→</span></button>`;
        }).join('')}</div><div class="modal-foot"><span class="cite-pill">${esc(pendingDecision.cite)}</span><button class="btn-link" data-act="auto-forever">${tx('Let Auto decide from now on', '此后交给自动模式', '此後交給自動模式')}</button></div>`);
    } else if (pendingPause) {
      modal('is-pause', `<span class="modal-badge">${tx('A pause', '驻足片刻', '駐足片刻')} · ${AGE} ${life.age}</span><button class="modal-skip-btn" data-act="skip-pause">${tx('Skip', '略过', '略過')}</button>`,
        `<h3 class="modal-title">${esc(pendingPause.title)}</h3><p class="pause-cmp">${esc(pendingPause.comparison)}</p>${pendingPause.peerSnap?.length?`<div class="pause-peers"><p>${tx('Two people born alongside you, on different paths.','同秒出生的两个人，走到了不同的地方。','同秒出生的兩個人，走到了不同的地方。')}</p><ul>${pendingPause.peerSnap.map((text,i)=>`<li${i===0&&pendingPause.peerSnapDead?' class="peer-departed"':''}>${esc(text)}</li>`).join('')}</ul></div>`:''}<label for="pause-thought-box" style="font-size:13px;font-weight:600">${esc(pendingPause.question)}</label><textarea id="pause-thought-box" rows="3" placeholder="${tx('Optional — stays in your life record...', '选填，将收录进这一生的回忆...', '選填，將收錄進這一生的回憶...')}"></textarea><div class="modal-foot"><button class="btn-crimson" data-act="save-pause">${tx('Write & continue', '写下并继续', '寫下並繼續')}</button><button class="btn-link" data-act="no-more-pauses">${tx("Don't show pauses again", '不再弹出停顿', '不再彈出停頓')}</button></div>`);
    } else modal();
  }

  const openModal = (cls, top, body) => { if (!life || life.died) return; paused = true; stopLoop(); modal(cls, top, body); };

  function openSpendModal() {
    if (!life || life.died) return;
    const avail = SPEND_ACTIONS.filter(a => life.age >= a.minAge && (!a.maxAge || life.age <= a.maxAge));
    const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
    openModal('modal-wide is-spend',
      `<span class="modal-badge">${tx('Spend & invest', '消费与投资', '消費與投資')} · <b>${fmtMoney(life.stats.netAssets)}</b></span><button class="modal-skip-btn" data-act="close-modal">${tx('Done', '完成')}</button>`,
      `${avail.length ? `<h4 class="modal-subh">${tx('One-off actions', '当下行动', '當下行動')}</h4><div class="spend-grid">${avail.map(a => `<button class="spend-item" data-spend="${a.id}"><b>${esc(locText(a, locale))}</b><small>${fmtMoney(Math.round(a.baseCost * scale))}</small></button>`).join('')}</div>` : ''}
      <h4 class="modal-subh">${tx('Investment strategy (yearly)', '闲钱理财策略（每年复利）', '閒錢理財策略（每年複利）')}</h4>
      <div class="invest-grid">${INVEST_OPTIONS.map(o => `<button class="chip${life.investStrategy === o.id ? ' active' : ''}" data-invest="${o.id}">${esc(locText(o, locale))} (${(o.realReturn * 100).toFixed(1)}%)</button>`).join('')}</div>
      <h4 class="modal-subh">${tx('Ways of living', '长期生活方式', '長期生活方式')}</h4>
      <div class="invest-grid">${WAYS_OF_LIVING.map(w => `<button class="chip${life.lifestyles.includes(w.id) ? ' active' : ''}" data-way="${w.id}">${esc(locText(w, locale))}</button>`).join('')}</div>
      <p class="seed-status" data-spend-msg></p>`);
  }

  function openThoughtModal() {
    openModal('is-pause',
      `<span class="modal-badge">✎ ${tx('Write a thought', '记下一段此刻的感想', '記下一段此刻的感想')} · ${AGE} ${life.age}</span><button class="modal-skip-btn" data-act="close-modal">✕</button>`,
      `<textarea id="thought-input" rows="3" placeholder="${tx('Write a reflection for this moment...', '写下此刻的想法，结局时将重现...', '寫下此刻的想法，結局時將重現...')}"></textarea>
      <div class="modal-foot"><button class="btn-crimson" data-act="save-thought">${tx('Save thought', '保存感想', '儲存感想')}</button><button class="btn-ghost" data-act="close-modal">${tx('Cancel', '取消')}</button></div>`);
  }


  function openHeirModal(){
    modal('is-heir',`<h3>${tx('Continue the family','选择子女','選擇子女')}</h3><button class="btn-link" data-act="close-heir">${tx('Close','关闭','關閉')}</button>`,
      `<p>${tx('Choose a living child to continue. Time moves forward; inherited savings arrive in adulthood.','选一位在世子女延续家族，年代将自然顺延，父母留下的积蓄会在成年后到账。','選一位在世子女延續家族，年代將自然順延，父母留下的積蓄會在成年後到帳。')}</p><div class="heir-choices">${life.children.filter(c=>c.alive).map((c,i)=>`<button class="heir-choice" data-heir-idx="${i}"><span><b>${esc(c.name)}</b><small>${c.sex==='F'?tx('Female','女','女'):tx('Male','男','男')} · ${c.age} ${AGE} · ${tx('Expected inheritance','预计遗产','預計遺產')} ${fmtMoney(life.inheritance?.perChildAmount||0)}</small></span><span aria-hidden="true">→</span></button>`).join('')}</div>`);
  }

  function renderEndScreen() {
    const cName = countryDisplayName(life.country, locale);
    const grainName = locText(life.grain, locale);
    const causeName = locText(life.cause?.labels, locale);
    const shareUrl = seedUrl();
    const lives = readArchive().lives;

    const buildCaption = tone => getShareCaption(tone, {
      strip: buildDecadeStrip(life),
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

    if(life.isDaily)dailyBenchCache ||= simulateDailyBenchmarks(countries,life.seedCode,locale,60);
    const lifespanPct=dailyBenchCache?Math.round(100*dailyBenchCache.ages.filter(a=>a<life.age).length/dailyBenchCache.runs):0;
    const assetTop=dailyBenchCache?Math.max(1,Math.round(100*dailyBenchCache.assets.filter(a=>a>=life.stats.netAssets).length/dailyBenchCache.runs)):0;
    host.innerHTML = `
      <div data-modal-layer></div><div class="record-death">
        <div class="rec-header paper-card">
          <div>
            <p class="kicker">${tx('RECORD OF DEATH', '人生终章档案', '人生終章檔案')} · ${esc(life.serialId)}</p>
            <h2>${esc(life.name)} · ${life.birthYear}–${life.deathYear}</h2>
            <p>${esc(cName)} · ${LIVED} <b>${life.age}</b> ${tx('years', '岁', '歲')} · ${esc(causeName)} (${life.cause?.regionSharePct}% ${tx('regional share', '地区占比', '地區佔比')})</p>
            <p class="muted">${OUTLIVED} <b>${100 - life.survivalPct}%</b></p>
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

        ${life.isDaily?`<section class="paper-card daily-bench-card"><div class="daily-bench-head"><h3>${tx('Today’s parallel possibilities','今日平行可能','今日平行可能')}</h3>${life.dailyAutoUsed?`<span class="practice-tag">${tx('Auto-play · not an official check-in','自动托管 · 不计入正式打卡','自動託管 · 不計入正式打卡')}</span>`:''}</div><p>${tx('Compared with 60 local simulations of this same start, not real players.','与相同起点的 60 局本地模拟比较，不是真实玩家排名。','與相同起點的 60 局本地模擬比較，不是真實玩家排名。')}</p><div class="daily-bench-grid"><div><p>${tx('Lifespan exceeded','寿命超过','壽命超過')} ${lifespanPct}%</p><progress max="100" value="${lifespanPct}" aria-label="${tx('Lifespan percentile','寿命百分位','壽命百分位')}"></progress></div><div><p>${tx('Net assets in the top','净资产位列前','淨資產位列前')} ${assetTop}%</p><progress max="100" value="${100-assetTop}" aria-label="${tx('Asset percentile','资产百分位','資產百分位')}"></progress></div></div></section>`:''}
        <section class="paper-card bio-card">
          <p class="kicker">${tx('AUTO-GENERATED BIOGRAPHY', '人物小传', '人物小傳')}</p>
          <p>${esc((() => {
            const pTxt = life.urban ? tx('a city', '城市') : tx('the countryside', '乡村', '鄉村'), jTxt = life.job ? locText(life.job, locale) : '';
            if (!isZh) return `${life.name} was born in ${life.birthYear} in ${pTxt} of ${cName} (tier ${life.quintile}/5), ${life.spouse ? `sharing life with ${life.spouse.name}` : 'walking independently'}${life.children.length ? ` with ${life.children.length} child(ren)` : ''}, ${life.businessOwner ? 'running a small enterprise' : jTxt ? `working as ${jTxt}` : 'tending daily life'}, carrying ${locText(life.hobby, locale)} Lv.${life.hobby.level} to rest with “${grainName}”.`;
            const s = (a, b) => (tw ? b : a);
            return `${life.name}${s('于', '於')} ${life.birthYear} 年生${s('于', '於')}${cName}${pTxt}（${s('第', '第')} ${life.quintile}/5 ${s('阶层', '階層')}），${jTxt ? s('从业于', '從業於') + jTxt : s('平实过活', '平實過活')}${life.businessOwner ? s('并曾创业', '並曾創業') : ''}，${life.spouse ? `${s('与', '與')} ${life.spouse.name} 相伴` : s('独自前行', '獨自前行')}${life.children.length ? `${s('，育有', '，育有')} ${life.children.length} 名子女` : ''}，${s('常伴', '常伴')}${locText(life.hobby, locale)} Lv.${life.hobby.level}，${s('于', '於')} ${life.deathYear} 年${s('带着', '帶著')}「${grainName}」${s('谢幕', '謝幕')}。`;
          })())}</p>
          ${life.funeralText ? `<p class="bio-note">${esc(life.funeralText)}</p>` : ''}
          ${life.dailyTheme ? `<p class="bio-note">${tx(`Today's theme (${locText(life.dailyTheme, locale)}) touched ${life.themeYears || 0} years of this life.`, `今日主题「${locText(life.dailyTheme, locale)}」在这段人生中伴随了约 ${life.themeYears || 0} 年。`, `今日主題「${locText(life.dailyTheme, locale)}」在這段人生中伴隨了約 ${life.themeYears || 0} 年。`)}</p>` : ''}
          ${life.causalHistory?.length?`<div class="echo-section"><h3>${tx('Life Echoes','人生回旋镖','人生迴旋鏢')}</h3><p>${tx('Earlier choices returned in later years.','从前的选择，在后来有了回响。','從前的選擇，在後來有了回響。')}</p><ul class="echo-summary">${life.causalHistory.map(e=>`<li><b>${esc(tx(`${e.sourceAge}: choice → ${e.triggerAge}: echo`,`${e.sourceAge} 岁选择 → ${e.triggerAge} 岁回响`,`${e.sourceAge} 歲選擇 → ${e.triggerAge} 歲回響`))}</b> · ${esc(e.sourceLabel)} → ${esc(e.chosenLabel)}</li>`).join('')}</ul></div>`:''}
        </section>

        <div class="rec-grid">${[
          [tx('The color & grain of this life', '这一生的纹理与底色', '這一生的紋理與底色'), `<div class="grain-wrap">${renderGrainRadarSvg(life.grain.axes, life.grain.color, locale)}<div><p class="grain-badge" style="background:${life.grain.color}">${esc(grainName)}</p><p>${tx('Your choices across family, work, roots and change shaped this pattern.', '你在亲情、工作、迁徙与改变之间的抉择，构成了这道生命纹理。', '你在親情、工作、遷徙與改變之間的抉擇，構成了這道生命紋理。')}</p></div></div>`],
          [tx('Eight innate aptitudes & hobbies', '八项天赋分位与兴趣', '八項天賦分位與興趣'), `<div class="apt-grid">${APTITUDE_KEYS.map(a => `<div class="apt-row"><span>${esc(locText(a, locale))}</span><div class="stat-bar"><i style="width:${life.aptitudes[a.id]}%;background:var(--c-teal)"></i></div><b>${life.aptitudes[a.id]}%</b></div>`).join('')}</div><p class="muted">${esc(locText(life.hobby, locale))} · Lv.${life.hobby.level}</p>`]
        ].map(([h, b]) => `<section class="paper-card"><h3>${h}</h3>${b}</section>`).join('')}</div>

        <section class="paper-card">
          <h3>${tx('Happiness, income & estate inheritance', '幸福条码、收入分位与遗产分配', '幸福條碼、收入分位與遺產分配')}</h3>
          ${renderFinancialChartsHtml(life.statHistory, locale)}
          <p class="inherit-line">${tx('Final net worth', '最终净资产', '最終淨資產')}: <b>${fmtMoney(life.inheritance.estate)}</b> · ${tx('Spouse', '配偶')}: ${fmtMoney(life.inheritance.spouseAmount)} · ${tx('Per child', '每位子女')}: ${fmtMoney(life.inheritance.perChildAmount)}</p>
          <details class="stat-help rec-gap">
            <summary>${tx('See the numbers (5-year intervals)', '查看 5 年间隔详细数据', '查看 5 年間隔詳細數據')}</summary>
            <div class="table-wrap rec-gap"><table><thead><tr><th>${AGE}</th><th>${tx('Health', '健康')}</th><th>${tx('Happiness', '幸福')}</th><th>${tx('World rank', '全球分位')}</th><th>${NW_LBL}</th></tr></thead><tbody>
              ${life.statHistory.filter((h, i) => h.age % 5 === 0 || i === life.statHistory.length - 1).map(h => `<tr><td>${h.age}</td><td>${h.health}</td><td>${h.happy}</td><td>${h.worldRank}%</td><td>${fmtMoney(h.netAssets)}</td></tr>`).join('')}
            </tbody></table></div>
          </details>
        </section>

      <div class="rec-grid">${[
        [tx('Born in the same second', '同秒同行者的结局', '同秒同行者的結局'), peerUl(true)],
        [tx("The children's lives & memories", '子女去向与珍藏瞬间', '子女去向與珍藏瞬間'), `${life.children.length ? `<ul class="rel-list share-tight">${life.children.map(ch => `<li><b>${esc(ch.name)}</b> · ${esc(locText(ch.outcome, locale) || '')}</li>`).join('')}</ul>` : `<p class="muted">${tx('No children in this life.', '这一生没有子女。', '這一生沒有子女。')}</p>`}${life.bookmarks.length || life.thoughts.length ? `<ul class="rel-list">${life.thoughts.map(t => `<li>✎ ${AGE} ${t.age}: “${esc(t.text)}”</li>`).join('')}${life.bookmarks.slice(0, 4).map(b => `<li>★ ${AGE} ${b.age}: ${esc(b.text)}</li>`).join('')}</ul>` : ''}`]
      ].map(([h, b]) => `<section class="paper-card"><h3>${h}</h3>${b}</section>`).join('')}</div>

        <section class="paper-card share-studio">
          <h3>${tx('Share this life across platforms', '分享这一生 · 全平台纪念卡与配文', '分享這一生 · 全平台紀念卡與配文')}</h3>
          ${(() => {
            const ch = (k, cur, arr) => arr.map(([v, l]) => `<button class="chip${cur === v ? ' active' : ''}" data-${k}="${v}">${esc(l)}</button>`).join('');
            return `<div class="share-controls">${ch('share-tpl', shareTpl, [
              ['card', tx('Life card', '生命主卡')], ['strip', tx('Contact sheet', '回忆相纸', '回憶相紙')],
              ['peers', tx('Same second', '同秒同行者')], ['quote', tx('One line', '金句留白')],
              ['graph', tx('Happiness graph', '幸福曲线', '幸福曲線')], ['signature', tx('Black & gold', '黑金墓志铭', '黑金墓誌銘')]
            ])}</div>
            <div class="share-layout">
              <div class="share-stage">
                <div class="share-controls share-tight">${ch('share-fmt', shareFmt, [['4:5', '4:5 ' + tx('Card', '竖卡', '豎卡')], ['1:1', '1:1 ' + tx('Square', '小红书方图', '方圖')], ['9:16', '9:16 Story']])}</div>
                <canvas id="share-preview" class="share-preview"></canvas>
              </div>
              <div class="share-panel">
                <div><p class="share-sub">${tx('Custom line printed on image (live)', '卡片专属签名留白（实时印在海报上）', '卡片專屬簽名留白（即時印在海報上）')}</p><input id="share-custom-quote" class="share-input" maxlength="90" value="${esc(defaultQuote)}" placeholder="${tx('Write one sentence to leave on this card...', '写下最想印在这张图上的一句话...', '寫下最想印在這張圖上的一句話...')}" /></div>
                <div>
                  <p class="share-sub">${tx('Ready-to-post caption (tap tone)', '打动人心的社媒配文（切换文案风格）', '打動人心的社媒配文（切換文案風格）')}</p>
                  <div class="share-controls share-tight">${ch('share-tone', shareTone, [['story', tx('Storytelling', '故事共鸣', '故事共鳴')], ['odds', tx('Real odds', '概率反差', '機率反差')], ['challenge', tx('Invite friends', '同起点挑战', '同起點挑戰')]])}</div>
                  <textarea id="share-post-text" class="share-textarea" rows="3">${esc(buildCaption(shareTone))}</textarea>
                </div>
                <div class="share-btns">${[['btn-crimson', 'native-share', tx('Share image & text', '系统一键图文分享', '系統一鍵圖文分享')], ['btn-teal-sm', 'copy-img', tx('Copy image', '复制高清图', '複製高清圖')], ['btn-ghost', 'dl-share', tx('Download PNG', '保存 PNG', '儲存 PNG')]].map(([c, a, l]) => `<button class="${c}" data-act="${a}">${l}</button>`).join('')}</div>
                <div class="plat-grid">${[['x', '𝕏 X / Twitter'], ['weibo', tx('Weibo', '微博')], ['threads', 'Threads'], ['fb', 'Facebook']].map(([p, l]) => `<a class="plat-btn" data-plat="${p}" target="_blank" rel="noopener">${l}</a>`).join('')}<button class="plat-btn" data-act="copy-xhs">${tx('Xiaohongshu / WeChat Pack', '小红书 / 朋友圈一键备图+配文', '小紅書 / 朋友圈一鍵備圖+配文')}</button><button class="plat-btn" data-act="copy-seed" data-url="${esc(shareUrl)}">${tx('Copy same-start link', '复制同起点链接', '複製同起點連結')}</button></div>
                <p class="seed-status" data-seed-msg></p>
              </div>
            </div>`;
          })()}
        </section>

        <div class="rec-grid">
          <section class="paper-card">
            <h3>${tx('House of Past Lives', '前世小屋')}</h3>
            <canvas id="room-canvas" class="room-canvas"></canvas>
            <div class="room-btns">${[['wall', 'Wallpaper', '换墙纸', '換壁紙'], ['floor', 'Floor', '换地板', '換地板'], ['pet', 'Pet', '宠物', '寵物'], ['plant', 'Plant', '绿植', '綠植'], ['window', 'Day / night', '昼夜', '晝夜']].map(([k, en, zh, twS]) => `<button class="chip" data-room="${k}">${tx(en, zh, twS)}</button>`).join('')}</div>
          </section>
          <section class="paper-card">
            <h3>${tx('Village of Past Lives', '前世村落')}</h3>
            <canvas id="village-canvas" class="village-canvas"></canvas>
            <div class="room-btns">${[['v-gather', 'Gather', '聚到广场', '聚到廣場'], ['v-lantern', 'Send up a lantern', '放一盏灯', '放一盞燈'], ['v-photo', 'Village photo', '保存村庄合影', '儲存村莊合影']].map(([a, en, zh, twS]) => `<button class="chip" data-act="${a}">${tx(en, zh, twS)}</button>`).join('')}</div>
          </section>
        </div>

        <div class="end-cta-bar">
          ${life.children.some(c=>c.alive)?`<button class="btn-ghost" data-act="open-heir">${tx(`Continue as a child · Gen ${(life.generation||1)+1}`,`作为子女延续家族（第 ${(life.generation||1)+1} 代）`,`作為子女延續家族（第 ${(life.generation||1)+1} 代）`)}</button>`:''}
          <button class="btn-crimson" data-act="roll">${tx('Be born again', '再次投胎')}</button>
          <a class="btn-ghost" href="${config.prefix}/passport/">${tx('Life Passport · Save', '人生护照 · 个人存档', '人生護照 · 個人存檔')}</a>
          <a class="btn-ghost" href="${config.prefix}/">${tx('← First screen', '← 返回首页', '← 返回首頁')}</a>
        </div>
      </div>
    `;

    drawPortrait(q('#end-portrait'), life, artStyle);
    const shareCv = q('#share-preview');
    const qInput = q('#share-custom-quote');
    const postBox = q('#share-post-text');
    const syncLinks = () => {
      const txt = encodeURIComponent(postBox?.value || ''), u = encodeURIComponent(shareUrl);
      const map = { x: `https://twitter.com/intent/tweet?text=${txt}`, threads: `https://www.threads.net/intent/post?text=${txt}`, weibo: `https://service.weibo.com/share/share.php?url=${u}&title=${txt}`, fb: `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${txt}` };
      Object.entries(map).forEach(([s, url]) => { const el = q(`[data-plat="${s}"]`); if (el) el.href = url; });
    };
    const drawShare = () => { renderShareCard(shareCv, life, shareTpl, shareFmt, locale, qInput?.value || ''); syncLinks(); };
    drawShare();
    qInput?.addEventListener('input', drawShare);
    postBox?.addEventListener('input', syncLinks);
    host._shareCaptionFn = buildCaption;
    host._drawShareFn = drawShare;

    life.room = life.room || { wall: 'warm', floor: 'oak', window: 'day', pet: false, plant: true, easel: life.hobby.id === 'drawing' };
    drawRoom(q('#room-canvas'), life.room, life);
    drawVillage(q('#village-canvas'), lives, villageState);
  }

  // Unified Event Delegation
  host.addEventListener('click', async e => {
    const csVal = e.target.closest('[data-cs-val]')?.dataset.csVal;
    if (csVal) {
      const sel = q('[data-art-style]');
      if (sel) { sel.value = csVal; sel.dispatchEvent(new Event('change', { bubbles: true })); }
      q('[data-cs]')?._close?.();
      snd('ui');
      return;
    }
    const heirIdx=e.target.closest('[data-heir-idx]')?.dataset.heirIdx;
    if(heirIdx!==undefined){const heirLife=createHeirLife({parentLife:life,childIndex:Number(heirIdx),countries,locale});if(heirLife)beginNewLife({heirLife,skipRoll:true,ignoreUrl:true});return;}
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
      qa(`[data-${attr}]`).forEach(b => b.classList.toggle('active', b.getAttribute(`data-${attr}`) === val));
      host._drawShareFn?.();
      return true;
    };
    if (pickToggle('share-tpl', v => { shareTpl = v; })) return;
    if (pickToggle('share-fmt', v => { shareFmt = v; })) return;
    if (pickToggle('share-tone', v => { shareTone = v; const box = q('#share-post-text'); if (box && host._shareCaptionFn) box.value = host._shareCaptionFn(shareTone); })) return;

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
    if (sp) { speed = Number(sp); qa('.sp-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === speed)); snd('ui'); startLoop(); return; }
    if (foc) { life.focus = foc; snd('ui'); renderPlayBody(); return; }
    if (rtab) { if(rtab==='peers')peerUnread=false;rightTab = rtab; snd('ui'); renderPlayBody(); return; }
    if (decIdx !== undefined) { chooseDecisionOption(Number(decIdx)); return; }

    if (spendId) {
      const r = performSpendAction(life, spendId, locale);
      const msg = q('[data-spend-msg]');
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
      drawRoom(q('#room-canvas'), life.room, life);
      return;
    }

    const resumeM = () => { q('[data-modal-layer]').innerHTML = ''; paused = false; renderPlayBody(); startLoop(); };
    if (!act) return;
    if (act === 'toggle-cs') { const cs = q('[data-cs]'), m = cs?.lastElementChild; if (m) { const on = cs.classList.toggle('is-open'); m.hidden = !on; } return; }
    if (act === 'roll') beginNewLife({ignoreUrl:true});
    else if(act==='start-daily'){autoMode=false;beginNewLife({customSeed:getDailySeedCode(),ignoreUrl:true});}
    else if(act==='open-heir')openHeirModal();
    else if(act==='close-heir'){q('[data-modal-layer]').innerHTML='';modalFocus?.focus();}
    else if (act === 'resume-life') {
      const saved = readArchive().activeLife;
      if (saved && !saved.died) { life = hydrateLife(saved);autoMode=false;peerUnread=false;dailyBenchCache=null; phase = 'play'; paused = false; snd('chime'); musicPhase('life', { intensity: Math.max(0.1, Math.min(0.95, (life.age || 0) / 80)) }); render(); }
    }
    else if (act === 'begin-life') { phase = 'play'; paused = false; saveCurrent(); snd('chime'); musicPhase('life', { intensity: 0.1 }); render(); }
    else if (act === 'toggle-pause') { paused = !paused; snd('ui'); renderPlayBody(); if (paused) stopLoop(); else startLoop(); }
    else if (act === 'next-dec') { snd('ui'); skipToNextDecision(); }
    else if (act === 'toggle-auto') { autoMode = !autoMode;if(autoMode&&life.isDaily){life.dailyAutoUsed=true;saveCurrent();} snd('ui'); q('[data-act="toggle-auto"]')?.classList.toggle('active', autoMode); if (autoMode && pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'open-spend') { snd('ui'); openSpendModal(); }
    else if (act === 'open-thought') { snd('ui'); openThoughtModal(); }
    else if (act === 'close-modal') resumeM();
    else if (act === 'save-thought') {
      const txt = q('#thought-input')?.value?.trim();
      if (txt) { life.thoughts.push({ age: life.age, text: txt }); life.log.push({ age: life.age, year: life.birthYear + life.age, kind: 'thought', text: `✎ ${txt}`, deltas: null, source: 'Journal' }); }
      resumeM();
    }
    else if (act === 'defer-dec') { life.askedDecisions.push(pendingDecision.id); pendingDecision = null; resumeM(); }
    else if (act === 'auto-forever') { autoMode = true;if(life.isDaily){life.dailyAutoUsed=true;saveCurrent();} life.options.autoShowDecisions = false; if (pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'save-pause') {
      const txt = q('#pause-thought-box')?.value?.trim();
      if (txt) life.thoughts.push({ age: life.age, text: txt });
      life.askedPauses.push(pendingPause.age); pendingPause = null; resumeM();
    }
    else if (act === 'skip-pause' || act === 'no-more-pauses') { if (act === 'no-more-pauses') life.options.skipPauses = true; life.askedPauses.push(pendingPause.age); pendingPause = null; resumeM(); }
    const dl = (f, cv) => { const a = document.createElement('a'); a.download = f; a.href = cv.toDataURL('image/png'); a.click(); };
    const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
    const msg = m => { const s = q('[data-seed-msg]'); if (s) s.textContent = m; };
    const cp = async t => { try { await navigator.clipboard.writeText(t); } catch {} };
    if (act === 'dl-birth') { const cv = document.createElement('canvas'); renderShareCard(cv, life, 'card', '4:5', locale); dl(`${life.rawCountryId}-${life.birthYear}-birth.png`, cv); }
    else if (act === 'exit-life') { finishLife(life, makeRng(life.seed + life.age), locale); endLife(!skipSlides()); }
    else if (act === 'slide-next') { slideStep = Math.min(2, slideStep + 1); snd('page'); render(); }
    else if (act === 'slide-prev') { slideStep = Math.max(0, slideStep - 1); snd('page'); render(); }
    else if (act === 'to-record') { phase = 'end'; snd('constellation'); musicPhase('ending'); render(); }
    else if (act === 'flip-card') { cardFlipped = !cardFlipped; snd('flip'); q('.flippable-card')?.classList.toggle('is-flipped', cardFlipped); }
    else if (act === 'dl-share') { dl(`${life.serialId || 'life'}-${shareTpl}.png`, q('#share-preview')); }
    else if (act === 'copy-img') {
      const cv = q('#share-preview');
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob(cv) })]);
        msg(tx('Image copied to clipboard!', '高清海报已复制到剪贴板！', '高畫質海報已複製到剪貼簿！'));
      } catch {
        dl(`${life.serialId || 'life'}.png`, cv);
        msg(tx('Saved PNG image.', '已为你保存高清 PNG 海报！', '已為你儲存高畫質 PNG 海報！'));
      }
    }
    else if (act === 'native-share') {
      const cv = q('#share-preview'), txt = q('#share-post-text')?.value || '';
      try {
        const file = new File([await blob(cv)], `${life.serialId || 'life'}.png`, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: life.name, text: txt });
        else if (navigator.share) await navigator.share({ title: life.name, text: txt });
        else throw Error('unsupported');
      } catch {
        await cp(txt);
        msg(tx('Caption copied! Tap Copy Image or share buttons.', '已复制配文，可配合存图或右侧按钮发布。', '已複製配文，可配合存圖或按鈕發佈。'));
      }
    }
    else if (act === 'copy-xhs') {
      const cv = q('#share-preview'), txt = q('#share-post-text')?.value || '';
      await cp(txt);
      dl(`${life.serialId || 'life'}-${shareFmt.replace(':', 'x')}.png`, cv);
      msg(tx('Caption copied & PNG downloaded!', '已复制配文并保存高清海报！', '已複製配文並儲存海報！'));
    }
    else if (act === 'v-gather') { villageState.gather = !villageState.gather; snd('chime'); drawVillage(q('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-lantern') { villageState.lantern = !villageState.lantern; snd('star'); drawVillage(q('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-photo') { dl('village-of-past-lives.png', q('#village-canvas')); }
    else if (act === 'copy-seed') {
      await cp(e.target.closest('[data-url]').dataset.url);
      msg(tx('Same-start link copied!', '已复制同起点链接！', '已複製同起點連結！'));
    }
  });

  host.addEventListener('change', e => {
    if (e.target.matches('[data-art-style]')) {
      artStyle = e.target.value;
      const cs = q('[data-cs]');
      if (cs) {
        const lbl = cs.querySelector('.cselect-val');
        if (lbl) lbl.textContent = e.target.selectedOptions[0]?.textContent || artStyle;
        cs.querySelectorAll('.cselect-opt').forEach(b => b.classList.toggle('is-sel', b.dataset.csVal === artStyle));
      }
      const a = readArchive();
      a.settings = a.settings || {};
      a.settings.artStyle = artStyle;
      saveArchive(a);
      renderPlayBody();
    }
  });

  window.addEventListener('keydown', e => {
    const dialog=q('[role="dialog"]');
    if(dialog&&e.key==='Tab'){const focusables=[...dialog.querySelectorAll('button,a[href],input,textarea,[tabindex="0"]')];const first=focusables[0],last=focusables.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.querySelector('h3'))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}
    if(dialog&&e.key==='Escape'){e.preventDefault();q('[data-modal-layer]').innerHTML='';if(pendingDecision||pendingPause){paused=true;q('[data-act="toggle-pause"]')?.classList.add('active');}else paused=false;modalFocus?.focus();if(!paused)startLoop();return;}
    if (phase !== 'play' || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
    if (e.key === ' ') { e.preventDefault(); paused = !paused; renderPlayBody(); if (paused) stopLoop(); else startLoop(); }
    else if (e.key.toLowerCase() === 'n') skipToNextDecision();
    else if (pendingDecision && ['1', '2', '3'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (pendingDecision.options[idx]) chooseDecisionOption(idx);
    }
  });

  if (params.get('resume') === '1') {
    const saved = readArchive().activeLife;
    if (saved && !saved.died) {
      life = hydrateLife(saved);autoMode=false;peerUnread=false;dailyBenchCache=null;
      phase = 'play';
      paused = false;
      render();
      return;
    }
  }
  if (params.get('autostart') === '1' || params.has('seed') || params.has('country')) {
    beginNewLife({ skipRoll: isSoft() });
  } else {
    render();
  }
}
