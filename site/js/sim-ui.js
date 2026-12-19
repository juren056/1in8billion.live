import {tSim,tSimRaw,textSim,loadSimLocalePack,fetchSimJson} from './sim-i18n.js';
import {
  CURRENCIES, INVEST_OPTIONS, WAYS_OF_LIVING, SPEND_ACTIONS,
  FOCUS_OPTIONS, APTITUDE_KEYS
} from './sim-data.js';
import {
  hydrateLife, getDailyDateStr, getDailySeedCode, simulateDailyBenchmarks, createHeirLife,
  createNewLife, stepYear, resolveDecision, pickAutoOptionIndex,
  performSpendAction, countryDisplayName, fiveYearDelta,
  serializeLifeSummary, readArchive, saveArchive, setStoryPack
} from './sim-engine.js';
import { sameRevision, restorePrompt, checkpoint, switchRun, recordDailyResult, benchmarkRank, validateGameData, sharedFragment, sharedResult } from './sim-session.js';
import { sourceLabel, locText, getShareCaption, buildDecadeStrip } from './sim-events.js';
import { setArtPack, drawPortrait, drawScene, describeScene, drawFuneral, drawRoom, drawVillage, renderShareCard } from './sim-art.js';
import {
  drawWorldMap, renderLifeMapHtml, renderSurvivalCurveSvg,
  renderSparklineSvg, renderGrainRadarSvg, renderFinancialChartsHtml
} from './sim-charts.js';

export async function mountGame(config) {
  const host = document.querySelector('#game');
  if (!host) return;
  const [{countries}, spPack] = await Promise.all([
    fetchSimJson(config.assets.countries),
    fetchSimJson(config.assets.storyPack),
    loadSimLocalePack(config)
  ]);
  validateGameData(countries, spPack);
  const locale = config.locale || 'en';
  const esc = s => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const q = s => host.querySelector(s), qa = s => host.querySelectorAll(s), isSoft = () => document.documentElement.dataset.soft === '1';
  const AGE = tSim('ui.c0001',null), LIVED = tSim('ui.c0002',null), OUTLIVED = tSim('ui.c0003',null);
  const LE_LBL = tSim('ui.c0004',null), NW_LBL = tSim('ui.c0005',null);
  const peerUl = muted => `<ul class="peer-list">${life.peers.map(p => `<li><div class="peer-top"><b>${esc(p.name)}</b><span>${esc(countryDisplayName(p.country, locale))}</span></div><p${muted || !p.alive ? ' class="muted"' : ''}>${esc(locText(p.status, locale))}</p></li>`).join('')}</ul>`;
  const modal = (cls, top, body) => { const l=q('[data-modal-layer]');if(!l)return;if(!l.firstElementChild)modalFocus=document.activeElement;l.innerHTML=body?`<div class="modal-backdrop"><div class="modal-box ${cls}" role="dialog" aria-modal="true" aria-labelledby="game-modal-heading"><div class="modal-top">${top}</div>${body}</div></div>`:'';const heading=l.querySelector('h3');if(heading){heading.id='game-modal-heading';heading.tabIndex=-1;}queueMicrotask(()=>{(heading||l.querySelector('button,input,textarea'))?.focus();}); };


  const totalPop = countries.reduce((s, c) => s + (c.pop || 0), 0) || 1;
  const shareLabel = m => m === 'all' ? tSim('ui.c0006',null) : tSim('ui.c0007',null);
  const shareStr = (c, m) => m === 'all' ? `${((c.pop || 0) * 100 / totalPop).toFixed(1)}%` : `${c.birthShare}%`;
  const seedUrl = () => `${location.origin}${config.prefix}/play/?seed=${encodeURIComponent(life.seedCode)}${sharedFragment(life, spPack)}`;
  if (spPack) { setStoryPack(spPack); setArtPack(spPack); }

  const initArc = readArchive();
  let savedOpts = initArc.settings?.simOptions || {};
  const params = new URLSearchParams(location.search);

  let life = null;
  let phase = 'ready'; // ready | roll | birth | play | slideshow | end
  let speed = 1;
  let paused = false;
  let pauseBeforeModal = null;
  let autoMode = false;
  let artStyle = initArc.settings?.artStyle || 'pixel';
  let rightTab = 'family';
  let peerUnread = false, dailyBenchCache = null, dailyTimer = null, modalFocus = null;
  const track = (event, data) => { try { window.gtag?.('event',event,data); } catch {} };
  let tickTimer = null;
  let autoTimer = null;
  let pendingDecision = null;
  let pendingPause = null;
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
    const pace = { quick: tSim('ui.c0008',null), '30min': tSim('ui.c0009',null), '1hr': tSim('ui.c0010',null) };
    return [
      o.era === 'past' ? (o.pastYear || 1980) : o.era === 'future' ? tSim('ui.c0011',null) : o.era === 'any' ? tSim('ui.c0012',null) : '2026',
      o.birthMode === 'all' ? tSim('ui.c0013',null) : tSim('ui.c0014',null),
      pace[o.length] || pace['30min'], o.currency || 'USD',
      o.gentler ? tSim('ui.c0015',null) : '', o.classroom ? tSim('ui.c0016',null) : ''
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

  function storageError(retry) {
    stopLoop();
    if (document.querySelector('[data-save-error]')) return false;
    const box = document.createElement('dialog');
    box.className = 'paper-card';
    box.dataset.saveError = '';
    box.setAttribute('aria-labelledby', 'save-error-text');
    box.innerHTML = `<p id="save-error-text">${esc(tSim('ui.saveFailed'))}</p>
      <button class="btn-crimson">${tSim('ui.retrySave')}</button>
      <button class="btn-ghost">${tSim('ui.cancelExit')}</button>`;
    document.body.append(box);
    const dismiss = () => {
      box.remove();
      paused = true;
      if (phase === 'play' && life && !life.died) render();
      if (phase !== 'end') {
        const button = document.createElement('button');
        button.className = 'btn-ghost';
        button.textContent = tSim('ui.saveFailed') + ' ' + tSim('ui.retrySave');
        button.onclick = () => { button.remove(); retry(); };
        host.prepend(button);
      }
    };
    box.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
    box.querySelector('button').onclick = () => { box.remove(); retry(); };
    box.lastElementChild.onclick = dismiss;
    box.showModal();
    return false;
  }

  function saveCurrent() {
    const state = {phase, paused, speed, decision:pendingDecision, pause:pendingPause};
    return checkpoint(hydrateLife(life), state) || storageError(() => {
      if (saveCurrent()) render();
    });
  }

  function resumeLife(saved) {
    if (!saved?.country || saved.died) return render();
    stopLoop();
    clearInterval(dailyTimer);
    life = hydrateLife(saved);
    const resumeUrl = params.get('seed') === life.seedCode ? location.href : location.pathname + '?resume=1';
    history.replaceState({simRun:life.runId}, '', resumeUrl);
    const state = life.checkpoint || {};
    phase = state.phase === 'birth' ? 'birth' : 'play';
    speed = [1,2,4,8,16,32,64].includes(state.speed) ? state.speed : 1;
    paused = !!state.paused;
    try {
      ({decision:pendingDecision, pause:pendingPause} = restorePrompt(life, homeCountry(), locale));
    } catch {
      phase = 'ready'; render();
      return storageError(() => location.reload());
    }
    autoMode = peerUnread = false;
    pauseBeforeModal = null;
    dailyBenchCache = null;
    track('life_resume', {daily:!!life.isDaily});
    render();
  }

  function restoreParked(index) {
    const archive = readArchive(), next = archive.parkedLives?.[index];
    if (!next || (archive.activeLife && !confirm(tSim('ui.switchGame')))) return;
    if (!switchRun(archive, next, index)) return storageError(() => restoreParked(index));
    resumeLife(next);
  }

  function persistCompletedLife() {
    if (!life?.died) return false;
    const a = readArchive();
    if (life.completed) {
      const record = a.lives.find(x => x.id === life.id);
      if (!record) return false;
      record.room = life.room;
      return saveArchive(a);
    }
    if (!sameRevision(a.activeLife, life)) return false;
    const official = recordDailyResult(a, life);
    const summary = serializeLifeSummary(life);
    if (life.runId) summary.runId = life.runId;
    if (a.lives.some(x => x.id === summary.id)) summary.id += '-' + life.runId;
    a.lives.push(summary);
    if (new Set(a.lives.map(l => l.region)).size >= 5) summary.badges.push('five_continents');
    delete a.activeLife;
    if (!saveArchive(a)) return false;
    life.id = summary.id;
    life.completed = true;
    const result = {age:life.age, auto_used:!!life.autoUsed || !!life.dailyAutoUsed};
    track('life_end', {...result, daily:!!life.isDaily, heir_available:life.children.some(c=>c.alive)});
    if (life.isDaily) {
      life.dailyPractice = !official;
      track('daily_life_complete', {...result, date:life.dailyDate, official});
    }
    document.querySelectorAll('[data-passport-count]').forEach(n => { n.textContent = String(a.lives.length); });
    return true;
  }

  function endLife(slide) {
    stopLoop();
    if (!persistCompletedLife()) {
      storageError(() => endLife(slide));
      if (!life.completed) {
        phase = 'end';
        render();
        host.insertAdjacentHTML('afterbegin', `<button class="btn-ghost" data-act="retry-end">${esc(tSim('ui.saveFailed'))} ${esc(tSim('ui.retrySave'))}</button>`);
      }
      return;
    }
    slideStep = 0;
    phase = slide ? 'slideshow' : 'end';
    snd('death'); musicPhase('ending'); render();
  }

  function leaveGame(discard) {
    if (discard) {
      if (!confirm(tSim('ui.confirmExit'))) return;
      const archive = readArchive();
      if (!sameRevision(archive.activeLife, life)) return storageError(() => leaveGame(true));
      delete archive.activeLife;
      if (!saveArchive(archive)) return storageError(() => leaveGame(true));
    } else if (!saveCurrent()) return;
    track(discard ? 'life_abandon' : 'life_suspend', {daily:!!life.isDaily});
    location.assign(location.pathname);
  }

  function beginNewLife({ skipRoll = false, ignoreUrl = false, customSeed = null, heirLife = null } = {}) {
    const archive = readArchive();
    const retry = () => beginNewLife({skipRoll, ignoreUrl, customSeed, heirLife});
    if (archive.readFailed) { if (!host.dataset.phase) render(); return storageError(retry); }
    const forced = ignoreUrl ? null : params.get('country');
    const seedCode = customSeed || (!ignoreUrl && params.get('seed')) || null;
    const current = archive.activeLife;
    const matches = item => seedCode && item?.seedCode === seedCode;
    if (matches(current)) return resumeLife(current);
    const parked = archive.parkedLives?.findIndex(matches) ?? -1;
    if (current && !current.died && !confirm(tSim('ui.switchGame'))) return resumeLife(current);
    if (parked >= 0) {
      const saved = archive.parkedLives[parked];
      if (!switchRun(archive, saved, parked)) return storageError(retry);
      return resumeLife(saved);
    }
    savedOpts = archive.settings?.simOptions || {};
    const next = heirLife || createNewLife({
      countries, options: { ...savedOpts, forcedCountryId: forced }, seedCode, locale
    });
    next.runId = crypto.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2);
    next.checkpoint = {phase:'birth'};
    next.dailyPractice = !!(next.isDaily && archive.dailyRecords?.[next.dailyDate]);
    next.fromShare = !!(seedCode && !next.isDaily && seedCode === next.seedCode);
    const compare = sharedResult(location.hash, spPack);
    if (compare && seedCode === next.seedCode) {
      next.sharedResult = compare;
      next.fromShare = true;
    }
    if (!switchRun(archive, next)) { if (!host.dataset.phase) render(); return storageError(retry); }
    const replay = phase === 'end' || phase === 'birth';
    life = next;
    phase = 'birth';
    history.replaceState({simRun:life.runId}, '', ignoreUrl ? location.pathname : location.href);
    clearInterval(dailyTimer);
    dailyBenchCache = null;
    peerUnread = paused = autoMode = false;
    pauseBeforeModal = null;
    speed = 1;
    stopLoop();
    pendingDecision = pendingPause = null;
    cardFlipped = false;
    if (replay && !heirLife) track('replay_start',{daily:!!life.isDaily,practice:!!life.dailyPractice});
    if (life.fromShare) track('share_open',{});
    if (life.isDaily) track('daily_life_start',{date:life.dailyDate,practice:life.dailyPractice});
    if (heirLife) track('heir_life_start',{generation:life.generation});
    track('birth_ready',{daily:!!life.isDaily,shared:life.fromShare});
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
        snd('reveal');
        render();
      }
    }, 110);
  }

  function advanceYear() {
    const result = stepYear(life, locale, homeCountry());
    if (life.age === 18 || life.age === 60) track('milestone', {age:life.age, auto:autoMode});
    return result;
  }

  function runOneYear() {
    if (!life || life.died || paused || pendingDecision || pendingPause) return;
    const resYear = advanceYear();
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
    if (life && !life.died && !saveCurrent()) return;
    renderPlayBody();
  }

  function skipToNextDecision() {
    if (!life || life.died) return;
    if (pendingDecision || pendingPause) { renderPlayBody(); return; }
    stopLoop();
    for (let guard = 0; guard < 25 && !life.died; guard++) {
      const r = advanceYear();
      if(r.peerAlert && rightTab !== 'peers')peerUnread=true;
      if (r.died) return endLife(!skipSlides());
      if (r.decision) { pendingDecision = r.decision; snd('crisis'); musicPhase('crisis'); break; }
      if (r.pause && !autoMode && !life.options.skipPauses) { pendingPause = r.pause; snd('page'); break; }
    }
    if (!saveCurrent()) return;
    renderPlayBody();
  }

  let toastTimer;
  function toast(text) {
    let node = host.querySelector('[data-sim-toast]');
    if (!node) {node = document.createElement('p');node.dataset.simToast = '';node.className = 'sim-toast';node.setAttribute('role','status');host.append(node);}
    node.textContent = text;clearTimeout(toastTimer);toastTimer = setTimeout(() => node.remove(), 4500);
  }
  function chooseDecisionOption(idx, isAuto = false) {
    if (!pendingDecision) return;
    clearTimeout(autoTimer);
    const inputText = q('#dec-input')?.value || '';
    const emigratedBefore=life.emigrated;
    const result = resolveDecision(life, pendingDecision, idx, locale, isAuto, inputText, countries);
    if (!result.ok) return;
    if (!isAuto && !life.manualChoiceMade) {
      life.manualChoiceMade = true;
      track('first_manual_choice',{daily:!!life.isDaily, shared:!!life.fromShare});
    }
    paused = false;
    if (result.checkResult) toast(tSim(result.checkResult.passed ? 'ui.checkPassToast' : 'ui.checkFailToast', {pct:result.checkResult.chancePct}));
    if(!emigratedBefore&&life.emigrated)track('emigrate_success',{from:life.birthCountry?.id,to:life.rawCountryId});
    pendingDecision = null;
    snd('commit');
    musicPhase('life', { intensity: Math.max(0.15, Math.min(0.95, (life.age || 0) / 80)) });
    if (!saveCurrent()) return;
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
          <p class="kicker">${tSim('ui.c0017',null)}</p>
          <h2>${tSim('ui.c0018',null)}</h2>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <button class="btn-crimson" data-act="roll">${tSim('ui.c0021',null)}</button>
            <button class="btn-ghost" data-act="start-daily">${dailyDone?tSim('ui.c0022',null):tSim('ui.c0023',null)} · ${dailyDateLabel}</button>
            ${canResume ? `<button class="btn-ghost" data-act="resume-life">${esc(tSim('ui.c0020',{v0:rName,v1:savedActive.age || 0}))}</button>` : ''}
            ${(archive.parkedLives || []).map((item,i)=>`<button class="btn-ghost" data-act="restore-parked" data-index="${i}">${esc(tSim('ui.c0020',{v0:countryDisplayName(item.country,locale),v1:item.age || 0}))} · ${esc(item.dailyDate || item.birthYear)}</button>`).join('')}
          </div>
          <p class="setup-pill-bar">${esc(optsLine(savedOpts))}</p>
          <p>${tSim('ui.c0019',null)}</p>
          <p class="muted daily-rules">${tSim('ui.c0024',null)}</p>
          <p class="muted">${tSim('ui.c0025',null)} ${Object.keys(archive.dailyRecords||{}).length} · ${tSim('ui.c0026',null)} <span data-daily-countdown></span></p>
          ${dailyDone?`<p class="muted">${tSim('ui.c0027',null)}</p>`:''}
        </div>
      `;
      const updateDaily = () => {const node=q('[data-daily-countdown]');if(!node)return;if(getDailyDateStr()!==today){render();return;}const seconds=Math.ceil((Date.parse(new Date().toISOString().slice(0,10)+'T00:00:00Z')+86400000-Date.now())/1000);node.textContent=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':');};
      clearInterval(dailyTimer);updateDaily();dailyTimer=setInterval(updateDaily,1000);
      return;
    }

    if (phase === 'roll') {
      host.innerHTML = `
        <div class="sim-roll paper-card">
          <p class="kicker">${tSim('ui.c0028',null)}</p>
          <h2 class="roll-country" data-roll-country>...</h2>
          <p class="roll-odds" data-roll-odds>${tSim('ui.c0029',null)}</p>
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
              <span>${tSim('ui.c0030',null)} · ${life.rawCountryId}</span>
              <span>${life.birthYear}</span>
            </div>
            <button class="btn-crimson birth-continue" data-act="begin-early">${tSim('ui.birthContinue')} →</button>
            <div class="birth-head">
              <canvas id="birth-portrait" class="portrait-box"></canvas>
              <div>
                <h2>${esc(life.name)}</h2>
                <p class="birth-loc">${esc(cName)} · ${life.urban ? tSim('ui.c0031',null) : tSim('ui.c0032',null)} · ${life.birthMonth}/${life.birthYear}</p>
                <p class="birth-meta">${life.sex === 'M' ? tSim('ui.c0033',null) : tSim('ui.c0034',null)} · ${esc(locText(life.religion, locale))} · ${tSim('ui.c0035',null)} ${qDots}</p>
              </div>
            </div>
            <div class="birth-grid">${[
              [tSim('ui.c0036',null), `${esc(life.mother.name)} (${life.mother.age})`, esc(locText(life.mother.job, locale))],
              [tSim('ui.c0037',null), `${esc(life.father.name)} (${life.father.age})`, esc(locText(life.father.job, locale))],
              [LE_LBL, `${life.country.le} ${tSim('ui.c0038',null)}`, `GDP/PPP $${Math.round(life.country.ppp).toLocaleString()}`],
              [shareLabel(life.birthMode), shareStr(life.country, life.birthMode), `${tSim('ui.c0039',null)} ${((life.country.u5 || 0) / 10).toFixed(1)}%`]
            ].map(([s, b, sp]) => `<div><small>${s}</small><b>${b}</b><span>${sp}</span></div>`).join('')}</div>
            <p class="setup-pill-bar">${esc(optsLine({ ...life.options, era: life.era, pastYear: life.birthYear, birthMode: life.birthMode }))}</p>
            ${home ? `<div class="birth-compare"><h4>${tSim('ui.c0040',null)}</h4><table><thead><tr><th></th><th>${esc(cName)}</th><th>${esc(homeName)}</th></tr></thead><tbody>${[
              [LE_LBL, life.country.le, home.le],
              [tSim('ui.c0041',null), ((life.country.u5 || 0) / 10).toFixed(1) + '%', ((home.u5 || 0) / 10).toFixed(1) + '%'],
              [tSim('ui.c0042',null), life.country.eys, home.eys],
              ['GDP (PPP)', '$' + Math.round(life.country.ppp).toLocaleString(), '$' + Math.round(home.ppp).toLocaleString()]
            ].map(([k, a, b]) => `<tr><td>${k}</td><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table></div>` : ''}
            <div class="birth-peers">
              <h4>${tSim('ui.c0043',null)}</h4>
              <ul>${life.peers.map(p => `<li><b>${esc(p.name)}</b> · ${esc(countryDisplayName(p.country, locale))} (${p.sex})</li>`).join('')}</ul>
            </div>
            <div class="birth-actions">${[
              ['btn-crimson', 'begin-life', tSim('ui.c0044',null)],
              ['btn-ghost', 'dl-birth', tSim('ui.c0045',null)],
              ['btn-ghost', 'copy-seed', tSim('ui.c0046',null), shareUrl],
              ['btn-ghost', 'roll', tSim('ui.c0047',null)]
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
      const bk = tSim('ui.c0048',null);
      const sData = [
        [tSim('ui.c0049',null) + ' · 1 / 3', `${esc(life.name)} · ${life.birthYear}–${life.deathYear}`,
          `<p class="slide-cause">${esc(cName)} · ${LIVED} <b>${life.age}</b> ${tSim('ui.c0050',null)} · ${esc(rel)}</p><p class="muted">${OUTLIVED} <b>${100 - life.survivalPct}%</b> · ${esc(locText(life.grain, locale))}</p>`,
          `<button class="btn-crimson" data-act="slide-next">${tSim('ui.c0051',null)}</button><button class="btn-ghost" data-act="to-record">${tSim('ui.c0052',null)}</button>`],
        [tSim('ui.c0053',null) + ' · 2 / 3', `${esc(life.name)} · ${tSim('ui.c0054',null)}`,
          `<ul class="rel-list slide-list">${highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul><p class="muted">${tSim('ui.c0055',null)}: <b>${fmtMoney(life.inheritance?.estate || life.stats.netAssets)}</b></p>`,
          `<button class="btn-ghost" data-act="slide-prev">← ${bk}</button><button class="btn-crimson" data-act="slide-next">${tSim('ui.c0056',null)}</button>`],
        [tSim('ui.c0057',null) + ' · 3 / 3', `${esc(life.name)} · ${life.birthYear}–${life.deathYear}`,
          `<canvas id="funeral-canvas" class="funeral-canvas"></canvas>${life.funeralText ? `<p class="slide-funeral-note">${esc(life.funeralText)}</p>` : ''}${quote ? `<blockquote class="slide-quote">“${esc(quote)}”</blockquote>` : ''}`,
          `<button class="btn-ghost" data-act="slide-prev">← ${bk}</button><button class="btn-crimson" data-act="to-record">${tSim('ui.c0058',null)}</button>`]
      ][slideStep];
      host.innerHTML = `<div class="death-slideshow"><div class="slide-bars" aria-hidden="true">${[0, 1, 2].map(i => `<span class="${i <= slideStep ? 'active' : ''}"></span>`).join('')}</div><div class="slide-inner"><p class="kicker">${sData[0]}</p><h2>${sData[1]}</h2>${sData[2]}<div class="modal-foot">${sData[3]}</div></div></div>`;
      if (slideStep === 2) drawFuneral(q('#funeral-canvas'), life, artStyle);
      return;
    }

    if (phase === 'end') {
      renderEndScreen();
    }
  }

  // Only emphasize phrases from the translated story pack, never a player's journal.
  const highlights = tSimRaw('logHighlights') || {};
  function logItem(entry, idx) {
    const {kind, age, source, unchosen} = entry;
    const text = String(entry.text ?? '');
    const choice = kind === 'decision' || entry.checkResult;
    const changes = Object.entries(entry.deltas || {}).filter(([,v]) => Number.isFinite(v) && Math.round(v));
    const setback = kind === 'life' && changes.length && changes.every(([,v]) => v < 0);
    let phrase;
    if (choice) phrase = text.split(': ')[0];
    else if (kind === 'life') {
      const event = spPack.events.find(e => e.source === source && highlights[e.id] && text.includes(highlights[e.id]));
      phrase = event ? highlights[event.id] : tSim('ui.conflictFocus');
    }
    const at = phrase ? text.indexOf(phrase) : -1;
    const story = at < 0 ? esc(text) : esc(text.slice(0,at)) + '<strong>' + esc(phrase) + '</strong>' + esc(text.slice(at + phrase.length));
    const starred = life.bookmarks.some(b => b.idx === idx);
    return `<li class="log-item kind-${esc(kind)}${setback ? ' setback' : ''}">
      <details>
        <summary class="log-main" data-toggle-log="${idx}">
          <span class="log-age">${esc(age)} <small>${tSim('ui.c0038')}</small></span>
          <span class="log-txt">${story}</span>
          ${changes.length ? `<span class="log-changes">${changes.map(([key,v]) => {
            const amount = key === 'netAssets' ? fmtMoney(Math.abs(v)) : Math.abs(Math.round(v));
            return `<span class="${v > 0 ? 'gain' : 'cost'}">${esc(tSim('ui.stat_'+key,null,key))} <b>${v > 0 ? '+' : '−'}${esc(amount)}</b></span>`;
          }).join('')}</span>` : ''}
        </summary>
        <div class="log-detail">
          ${unchosen?.length ? `<p>${tSim('ui.c0114')} ${esc(unchosen.join(' / '))}</p>` : ''}
          ${source ? `<span class="log-source">${esc(sourceLabel(source))}</span>` : ''}
        </div>
      </details>
      <button type="button" class="star-btn" data-star="${idx}" aria-pressed="${starred}" aria-label="${esc(tSim('ui.bookmark') + ' · ' + tSim('ui.ageTitle',{age}) + ' · ' + text)}">
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2.8 2.85 5.87 6.48.93-4.68 4.55 1.1 6.44L12 17.53l-5.75 3.06 1.1-6.44L2.67 9.6l6.48-.93Z"/></svg>
      </button>
    </li>`;
  }

  function updateLog() {
    const list = q('.log-list');
    // Log indexes are permanent. Prepend only new records to retain focus and open details.
    const count = list.childElementCount;
    if (count === life.log.length) return;
    const anchor = (list.scrollTop > 1 || list.contains(document.activeElement)) && list.firstElementChild;
    const top = anchor && anchor.getBoundingClientRect().top;
    list.insertAdjacentHTML('afterbegin', life.log.slice(count).map((e,i) => logItem(e,count+i)).reverse().join(''));
    if (anchor) list.scrollTop += anchor.getBoundingClientRect().top - top;
    else if (count && speed < 8) list.firstElementChild.classList.add('log-new');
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
          <button class="ctl-btn" data-act="next-dec" title="N">${tSim('ui.c0059',null)}</button>
          <button class="ctl-btn${autoMode ? ' active' : ''}" data-act="toggle-auto">${tSim('ui.c0060',null)}</button>
          <div class="cselect is-sm" data-cs>${(() => {
            const st = ['Pixel', 'Watercolor', 'Ink'];
            return `<select class="ctl-select" data-art-style aria-label="${esc(tSim('ui.artStyle'))}">${st.map(n => `<option value="${n.toLowerCase()}"${artStyle === n.toLowerCase() ? ' selected' : ''}>${esc(tSim('ui.style_'+n.toLowerCase(),null,n))}</option>`).join('')}</select>` +
              `<button type="button" class="cselect-btn" data-act="toggle-cs"><span class="cselect-val">${esc(tSim('ui.style_'+artStyle,null,st[0]))}</span><i class="cselect-chev" aria-hidden="true"></i></button>` +
              `<div class="cselect-menu" role="listbox" hidden>${st.map(n => `<button type="button" class="cselect-opt${artStyle === n.toLowerCase() ? ' is-sel' : ''}" data-cs-val="${n.toLowerCase()}">${esc(tSim('ui.style_'+n.toLowerCase(),null,n))}</button>`).join('')}</div>`;
          })()}</div>
          <button class="ctl-btn" data-act="open-thought">✎ ${tSim('ui.c0061',null)}</button>
          <button class="ctl-btn" data-act="exit-life">${tSim('ui.c0062',null)}</button>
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
          <section class="paper-card log-card" data-log-card aria-labelledby="log-title">
            <div class="card-h"><h3 id="log-title"><svg aria-hidden="true"><use href="#i-codex"/></svg>${tSim('ui.c0112')}</h3><small>${tSim('ui.c0113')}</small></div>
            <ol class="log-list" role="list"></ol>
          </section>
        </section>
        <aside class="col-right">
          <div class="right-tabs" role="tablist">${[['family', tSim('ui.c0063',null)], ['peers', tSim('ui.c0064',null)], ['country', tSim('ui.c0065',null)], ['map', tSim('ui.c0066',null)]].map(([k, l], i) => `<button role="tab" data-rtab="${k}" aria-selected="${k === rightTab}">${l}${k==='peers'&&peerUnread?'<i class="tab-dot" aria-hidden="true"></i>':''}</button>`).join('')}</div>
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
    if (walkLe) walkLe.textContent = `${tSim('ui.c0067',null)} ${Math.round(life.country.le)}`;

    // Left: Identity Card
    const idCard = q('[data-id-card]');
    if (idCard) {
      const eduLabels = [tSim('ui.c0068',null), tSim('ui.c0069',null), tSim('ui.c0070',null), tSim('ui.c0071',null)];
      const mrz = `I<${life.rawCountryId}${life.name.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10)}<<<<<<<<<${String(life.birthYear).slice(2)}0${life.age}`;
      idCard.innerHTML = `
        <div class="passport-band"><span>${tSim('ui.c0072',null)} · ${life.rawCountryId}</span><span>${curYear}</span></div>
        <div class="id-main">
          <canvas id="play-portrait" class="portrait-sm"></canvas>
          <div>
            <h3>${esc(life.name)}</h3>${life.activeArcTag ? `<span class="track-pill">${esc(tSim('ui.trackBadge', { track: tSim(`data.tracks.${life.activeArcTag}`) }))}</span>` : ''}

            <p>${esc(cName)} · ${life.urban ? tSim('ui.c0073',null) : tSim('ui.c0074',null)}</p>
            <div class="identity-tags">${life.emigrated&&life.birthCountry?`<span>${esc(countryDisplayName(life.birthCountry,locale))} → ${esc(cName)}</span>`:''}${(life.generation||1)>1?`<span>${tSim('ui.c0075',{v0:(life.generation)})}</span>`:''}</div>
            <p>${esc(locText(life.religion, locale))}</p>
          </div>
        </div>
        <dl class="id-list">${[
          [tSim('ui.c0076',null), eduLabels[life.education] || eduLabels[0]],
          [tSim('ui.c0077',null), life.retired ? tSim('ui.c0078',null) : life.job ? esc(locText(life.job, locale)) : tSim('ui.c0079',null)],
          [tSim('ui.c0080',null), life.temperamentSettled ? `${esc(locText(life.temperament, locale))} (${life.temperament.mbti})` : tSim('ui.c0081',null)],
          [tSim('ui.c0082',null), `${esc(locText(life.hobby, locale))} Lv.${life.hobby.level}`]
        ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="belongings-row">
          ${[
            life.age >= 6 && life.education >= 1 && life.age < 23 ? tSim('ui.c0083',null) : null,
            curYear >= 2008 && life.country.net >= 25 && life.age >= 13 ? tSim('ui.c0084',null) : null,
            life.businessOwner ? tSim('ui.c0085',null) : null,
            life.stats.netAssets >= 12000 ? tSim('ui.c0086',null) : life.age >= 9 && life.stats.netAssets >= 200 ? tSim('ui.c0087',null) : null,
            life.hobby.level >= 2 ? tSim('ui.c0088',null) : null,
            life.pet?.alive ? `🐾 ${life.pet.name}` : null,
            life.age >= 56 ? tSim('ui.c0089',null) : null
          ].filter(Boolean).slice(0, 4).map(b => `<span class="belong-pill">${esc(b)}</span>`).join('')}
        </div>
        <p class="mrz-code">${esc(mrz)}</p>
      `;
      drawPortrait(idCard.querySelector('#play-portrait'), life, artStyle);
    }

    // Left: 4 Status Bars + 5-year sparklines
    const statsCard = q('[data-stats-card]');
    if (statsCard) {
      const bars = [['health', tSim('ui.c0090',null), '#2E8B57'], ['happy', tSim('ui.c0091',null), '#C48A2B'], ['knowledge', tSim('ui.c0092',null), '#1D6F63'], ['social', tSim('ui.c0093',null), '#8C1D35']];
      statsCard.innerHTML = `<div class="card-h"><h4>${tSim('ui.c0094',null)}</h4></div>${bars.map(([k, lbl, col]) => {
        const val = life.stats[k], d5 = fiveYearDelta(life, k);
        return `<div class="stat-row"><div class="stat-top"><span>${lbl}</span><b>${val}</b><small class="${d5 >= 0 ? 'pos' : 'neg'}">${d5 >= 0 ? '+' : ''}${d5} (5y)</small>${renderSparklineSvg(life.statHistory.map(h => h[k]), col)}</div><div class="stat-bar"><i style="width:${val}%;background:${col}"></i></div></div>`;
      }).join('')}<details class="stat-help"><summary>${tSim('ui.c0095',null)}</summary><p>${tSim('ui.c0096',null)}</p></details>`;
    }

    // Left: Money Card
    const moneyCard = q('[data-money-card]');
    if (moneyCard) {
      const inv = INVEST_OPTIONS.find(i => i.id === life.investStrategy) || INVEST_OPTIONS[0];
      const rank = life.statHistory.at(-1)?.worldRank;
      moneyCard.innerHTML = `
        <div class="money-grid">
          <div><small>${NW_LBL}</small><b>${fmtMoney(life.stats.netAssets)}</b></div>
          <div><small>${tSim('ui.c0097',null)}</small><b>${life.annualIncome ? fmtMoney(life.annualIncome) : '—'}</b></div>
        </div>
        ${life.annualIncome ? `<p class="muted">${tSim('ui.c0098',null)}: ${tSim('ui.topPercent',{pct:Math.max(1,100-(rank||50))})} · ${tSim('ui.c0099',null)}</p>` : ''}
        <p class="muted">${tSim('ui.c0100',null)}: ${esc(locText(inv, locale))}</p>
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
      const fMap = { health: tSim('ui.c0101',null), happy: tSim('ui.c0102',null), knowledge: tSim('ui.c0103',null), social: tSim('ui.c0104',null) };
      const fHint = curF ? [
        ...Object.entries(curF.delta || {}).map(([k, v]) => `${fMap[k] || k} ${v > 0 ? `+${v}` : v}`),
        curF.incomeMul ? tSim('ui.c0105',null) : '',
        curF.saveBoost ? tSim('ui.c0106',null) : '',
        curF.hobby ? tSim('ui.c0107',null) : ''
      ].filter(Boolean).join(' · ') : '';
      focusCard.innerHTML = `
        <div class="card-h">
          <h4>${tSim('ui.c0108',null)}</h4>
          <button class="btn-teal-sm" data-act="open-spend">${tSim('ui.c0109',null)}</button>
        </div>
        <div class="focus-chips">
          ${life.age < 5
            ? `<p class="muted">${tSim('ui.c0110',null)}</p>`
            : avail.map(f => `<button class="chip${life.focus === f.id ? ' active' : ''}" data-focus="${f.id}">${esc(locText(f, locale))}</button>`).join('')
          }
        </div>
        ${life.age >= 5 && fHint ? `<p class="focus-hint">${esc(fHint)} / ${tSim('ui.c0111',null)}</p>` : ''}
      `;
    }

    updateLog();

    // Right Column Tabs
    qa('[data-rtab]').forEach(b => {b.setAttribute('aria-selected',String(b.dataset.rtab===rightTab));b.querySelector('.tab-dot')?.remove();if(b.dataset.rtab==='peers'&&peerUnread)b.insertAdjacentHTML('beforeend','<i class="tab-dot" aria-hidden="true"></i>');});
    const rPanel = q('[data-right-panel]');
    if (rPanel) {
      if (rightTab === 'family') {
        const bond = (b, ok) => Math.max(18, Math.min(98, Math.round((ok ? b : 22) + (life.stats.social - 50) * 0.45)));
        const pLbl = tSim('ui.c0115',null), rRows = [
          [life.mother.name, tSim('ui.c0116',null), life.mother.alive ? life.mother.age : pLbl, bond(84, life.mother.alive)],
          [life.father.name, tSim('ui.c0117',null), life.father.alive ? life.father.age : pLbl, bond(76, life.father.alive)],
          ...(life.spouse ? [[life.spouse.name, tSim('ui.c0118',null), life.spouse.alive ? life.spouse.age : pLbl, bond(88, life.spouse.alive)]] : []),
          ...life.children.map(ch => [ch.name, tSim('ui.c0119',null), ch.age, bond(90, true)]),
          ...life.siblings.map(sb => [sb.name, tSim('ui.c0120',null), sb.age + life.age, bond(68, true)]),
          ...(life.friends?.[0] ? [[life.friends[0].name, tSim('ui.c0121',null), '', life.friends[0].closeness || 68]] : []),
          ...(life.pet ? [[life.pet.name, tSim('ui.c0122',null), life.pet.alive ? life.pet.age : pLbl, life.pet.alive ? 94 : 25]] : [])
        ];
        rPanel.innerHTML = `<h4>${tSim('ui.c0123',null)}</h4><ul class="rel-list">${rRows.map(([n, role, ag, pct]) => `<li><b>${esc(n)}</b> · ${role}${ag !== '' ? ` (${ag})` : ''}<div class="rel-close" aria-hidden="true"><i style="width:${pct}%"></i></div></li>`).join('')}</ul>`;
      } else if (rightTab === 'peers') {
        rPanel.innerHTML = `<h4>${tSim('ui.c0124',null)}</h4>${peerUl(false)}`;
      } else if (rightTab === 'country') {
        const c = life.country;
        rPanel.innerHTML = `<h4>${esc(cName)} (${curYear}) · <small class="muted">${tSim('ui.c0125',null)}</small></h4><dl class="country-dl">${[
          [LE_LBL, c.le, '73.4'],
          ['GDP/PPP', '$' + Math.round(c.ppp).toLocaleString(), '$20.6k'],
          [tSim('ui.c0126',null), c.urb + '%', '57%'],
          [tSim('ui.c0127',null), c.net + '%', '67%'],
          [tSim('ui.c0128',null), c.eys, '12.8'],
          [tSim('ui.c0129',null), c.road, '15']
        ].map(([k, v, avg]) => `<div><dt>${k}</dt><dd>${v} <small class="muted">/ ${avg}</small></dd></div>`).join('')}</dl><p class="cite-pill">UN WPP 2024 · WHO · World Bank</p>`;
      } else {
        rPanel.innerHTML = `
          <h4>${tSim('ui.c0130',null)}</h4>
          ${renderLifeMapHtml(life, locale)}
          ${renderSurvivalCurveSvg(life.country, life.sex, life.age, locale)}
        `;
      }
    }

    // Modal Layer (Decision or Milestone Pause)
    if (pendingDecision) {
      const badgeTxt = pendingDecision.crisis
  ? `${tSim('ui.crisisBadge')} · ${AGE} ${life.age}`
  : `${tSim('ui.bigDecision')} · ${AGE} ${life.age}`;

const optsHtml = pendingDecision.options.map((o, i) => {
  const suits = o.suit?.includes(life.temperament.id);
  const parts = (o.hint || '').split('·').map(s => s.trim()).filter(Boolean);
  return `<button class="dec-btn${o.locked ? ' is-locked' : ''}${o.unlockedSpecial ? ' is-unlocked' : ''}" data-dec-idx="${i}" ${o.locked ? 'disabled aria-disabled="true"' : ''}>
    <span class="dec-num">${i + 1}</span>
    <div class="dec-body">
      <b>${esc(o.label)}</b>
      <div class="dec-tags">
        ${o.locked ? `<span class="dec-tag is-lock">🔒 ${esc(o.lockReason)}</span>` : ''}
        ${o.unlockedSpecial ? `<span class="dec-tag is-special">${esc(tSim('ui.unlockedSpecial'))}</span>` : ''}
        ${o.chancePct !== null ? `<span class="dec-tag is-check">🎯 ${esc(tSim('ui.checkChance', { pct: o.chancePct }))}</span>` : ''}
        ${parts.map(p => `<span class="dec-tag">${esc(p)}</span>`).join('')}
        ${suits && !o.locked ? `<span class="dec-tag is-suit">★ ${esc(tSim('ui.suitsYou'))}</span>` : ''}
      </div>
    </div>
    <span class="dec-arrow" aria-hidden="true">${o.locked ? '—' : '→'}</span>
  </button>`;
}).join('');

      modal('', `<span class="modal-badge">${esc(badgeTxt)}</span><button class="modal-skip-btn" data-act="defer-dec">${tSim('ui.c0131',null)}</button>`,
        `${pendingDecision.echoSource?`<p class="echo-banner">${esc(tSim('ui.c0132',{v0:(life.age-pendingDecision.echoSource.age),v1:(pendingDecision.echoSource.age)}))}<br>「${esc(pendingDecision.echoSource.label)}」</p>`:''}<h3 class="modal-title">${esc(pendingDecision.title)}</h3><p class="modal-lead">${esc(pendingDecision.prompt)}</p>${pendingDecision.input ? `<div class="dec-input-wrap"><label for="dec-input">${esc(pendingDecision.input.label)}</label><input id="dec-input" type="text" value="${esc(pendingDecision.input.defaultValue)}" maxlength="20" /></div>` : ''}<div class="dec-opts">${optsHtml}</div><div class="modal-foot"><span class="cite-pill">${esc(sourceLabel(pendingDecision.cite))}</span><button class="btn-link" data-act="auto-forever">${tSim('ui.c0133',null)}</button></div>`);
    } else if (pendingPause) {
      modal('is-pause', `<span class="modal-badge">${tSim('ui.c0134',null)} · ${AGE} ${life.age}</span><button class="modal-skip-btn" data-act="skip-pause">${tSim('ui.c0135',null)}</button>`,
        `<h3 class="modal-title">${esc(pendingPause.title)}</h3><p class="pause-cmp">${esc(pendingPause.comparison)}</p>${pendingPause.peerSnap?.length?`<div class="pause-peers"><p>${tSim('ui.c0136',null)}</p><ul>${pendingPause.peerSnap.map((text,i)=>`<li${i===0&&pendingPause.peerSnapDead?' class="peer-departed"':''}>${esc(text)}</li>`).join('')}</ul></div>`:''}<label for="pause-thought-box" style="font-size:13px;font-weight:600">${esc(pendingPause.question)}</label><textarea id="pause-thought-box" rows="3" placeholder="${tSim('ui.c0137',null)}"></textarea><div class="modal-foot"><button class="btn-crimson" data-act="save-pause">${tSim('ui.c0138',null)}</button><button class="btn-link" data-act="no-more-pauses">${tSim('ui.c0139',null)}</button></div>`);
    } else modal();
  }

  function openModal(cls, top, body) {
    if (!life || life.died) return;
    pauseBeforeModal ??= paused;
    paused = true;
    stopLoop();
    modal(cls, top, body);
  }

  function openSpendModal() {
    if (!life || life.died) return;
    const avail = SPEND_ACTIONS.filter(a => life.age >= a.minAge && (!a.maxAge || life.age <= a.maxAge));
    const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
    openModal('modal-wide is-spend',
      `<span class="modal-badge">${tSim('ui.c0140',null)} · <b>${fmtMoney(life.stats.netAssets)}</b></span><button class="modal-skip-btn" data-act="close-modal">${tSim('ui.c0141',null)}</button>`,
      `${avail.length ? `<h4 class="modal-subh">${tSim('ui.c0142',null)}</h4><div class="spend-grid">${avail.map(a => `<button class="spend-item" data-spend="${a.id}"><b>${esc(locText(a, locale))}</b><small>${fmtMoney(Math.round(a.baseCost * scale))}</small></button>`).join('')}</div>` : ''}
      <h4 class="modal-subh">${tSim('ui.c0143',null)}</h4>
      <div class="invest-grid">${INVEST_OPTIONS.map(o => `<button class="chip${life.investStrategy === o.id ? ' active' : ''}" data-invest="${o.id}">${esc(locText(o, locale))} (${(o.realReturn * 100).toFixed(1)}%)</button>`).join('')}</div>
      <h4 class="modal-subh">${tSim('ui.c0144',null)}</h4>
      <div class="invest-grid">${WAYS_OF_LIVING.map(w => `<button class="chip${life.lifestyles.includes(w.id) ? ' active' : ''}" data-way="${w.id}">${esc(locText(w, locale))}</button>`).join('')}</div>
      <p class="seed-status" data-spend-msg></p>`);
  }

  function openThoughtModal() {
    openModal('is-pause',
      `<span class="modal-badge">✎ ${tSim('ui.c0145',null)} · ${AGE} ${life.age}</span><button class="modal-skip-btn" data-act="close-modal">✕</button>`,
      `<textarea id="thought-input" rows="3" placeholder="${tSim('ui.c0146',null)}"></textarea>
      <div class="modal-foot"><button class="btn-crimson" data-act="save-thought">${tSim('ui.c0147',null)}</button><button class="btn-ghost" data-act="close-modal">${tSim('ui.c0148',null)}</button></div>`);
  }


  function openHeirModal(){
    modal('is-heir',`<h3>${tSim('ui.c0149',null)}</h3><button class="btn-link" data-act="close-heir">${tSim('ui.c0150',null)}</button>`,
      `<p>${tSim('ui.c0151',null)}</p><div class="heir-choices">${life.children.filter(c=>c.alive).map((c,i)=>`<button class="heir-choice" data-heir-idx="${i}"><span><b>${esc(c.name)}</b><small>${c.sex==='F'?tSim('ui.c0152',null):tSim('ui.c0153',null)} · ${c.age} ${AGE} · ${tSim('ui.c0154',null)} ${fmtMoney(life.inheritance?.perChildAmount||0)}</small></span><span aria-hidden="true">→</span></button>`).join('')}</div>`);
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
      job: life.job ? locText(life.job, locale) : tSim('ui.c0155',null),
      grain: grainName,
      birthYear: life.birthYear,
      deathYear: life.deathYear,
      outlived: 100 - life.survivalPct,
      serialId: life.serialId,
      url: shareUrl
    }, locale);
    const defaultQuote = life.thoughts.at(-1)?.text || life.bookmarks.at(-1)?.text || '';

    if(life.isDaily)dailyBenchCache ||= simulateDailyBenchmarks(countries,life.seedCode,locale,60);
    const choices = (life.sharedResult?.choices || []).map(other => {
      const own = life.decisions.find(d => d.id === other.id && d.optionId !== other.optionId);
      if (!own) return '';
      const card = spPack.decisions.find(c => (c.storeId || c.id) === other.id &&
        c.options.some(o => o.id === own.optionId) && c.options.some(o => o.id === other.optionId));
      if (!card) return '';
      const index = card.options.findIndex(o => o.id === other.optionId);
      const previous = tSim('decisions.'+card.id+'.options.'+index+'.label',null,'');
      return `<p>${AGE} ${own.age} · ${esc(previous)} → ${esc(own.chosenLabel)}</p>`;
    }).join('');
    const rankMarkup = (values, value, key) => {
      const r = benchmarkRank(values, value);
      if (!r) return '';
      const label = tSim('ui.'+key);
      const range = r.ties ? `${r.low}–${r.high}% · ${tSim('ui.tied')} ${r.ties}/${r.total}` : `${r.midpoint}%`;
      return `<div><p>${label} ${range}</p><progress max="100" value="${r.midpoint}" aria-label="${esc(label)}" aria-valuetext="${esc(range)}"></progress></div>`;
    };
    host.innerHTML = `
      <div data-modal-layer></div><div class="record-death">
        <div class="rec-header paper-card">
          <div>
            <p class="kicker">${tSim('ui.c0156',null)} · ${esc(life.serialId)}</p>
            <h2>${esc(life.name)} · ${life.birthYear}–${life.deathYear}</h2>
            <p>${esc(cName)} · ${LIVED} <b>${life.age}</b> ${tSim('ui.c0157',null)} · ${esc(causeName)} (${life.cause?.regionSharePct}% ${tSim('ui.c0158',null)})</p>
            <p class="muted">${OUTLIVED} <b>${100 - life.survivalPct}%</b></p>
          </div>
          <div class="flippable-card${cardFlipped ? ' is-flipped' : ''}" data-act="flip-card" tabindex="0" role="button" aria-label="${esc(tSim('ui.flipCard'))}">
            <div class="fc-face fc-front" style="border-top:6px solid ${life.grain.color}">
              <small>${esc(life.serialId)}</small>
              <canvas id="end-portrait" class="portrait-box"></canvas>
              <strong>${esc(grainName)}</strong>
              <span>${esc(life.name)} (${life.age})</span>
            </div>
            <div class="fc-face fc-back">
              <small>${tSim('ui.c0159',null)}</small>
              <p>${esc(life.thoughts[0]?.text || life.bookmarks[0]?.text || life.log.at(-2)?.text || '')}</p>
              <span>${tSim('ui.c0160',null)}</span>
            </div>
          </div>
        </div>

        ${life.sharedResult ? `<section class="paper-card"><h3>${tSim('ui.sharedCompare')}</h3>
          <p>${AGE} ${life.age-life.sharedResult.age > 0 ? '+' : ''}${life.age-life.sharedResult.age} · ${NW_LBL} ${fmtMoney(life.stats.netAssets-life.sharedResult.assets)}</p>${choices}</section>` : ''}
        ${life.isDaily?`<section class="paper-card daily-bench-card"><div class="daily-bench-head"><h3>${tSim('ui.c0161',null)}</h3>
          ${life.dailyAutoUsed||life.dailyPractice?`<span class="practice-tag">${tSim(life.dailyAutoUsed?'ui.c0162':'ui.c0027')}</span>`:''}</div>
          <p>${tSim('ui.c0163',null)}</p><div class="daily-bench-grid">
            ${rankMarkup(dailyBenchCache.ages,life.age,'c0165')}
            ${rankMarkup(dailyBenchCache.assets,life.stats.netAssets,'c0167')}
          </div></section>`:''}
        <section class="paper-card bio-card">
          <p class="kicker">${tSim('ui.c0168',null)}</p>
          <p>${esc((() => {
            const pTxt = life.urban ? tSim('ui.c0169',null) : tSim('ui.c0170',null), jTxt = life.job ? locText(life.job, locale) : '';
            return tSim('ui.biography',{name:life.name,year:life.birthYear,place:pTxt,country:cName,tier:life.quintile,partner:life.spouse?tSim('ui.partnerBio',{name:life.spouse.name}):tSim('ui.independentBio'),children:life.children.length,job:life.businessOwner?tSim('ui.enterpriseBio'):jTxt||tSim('ui.dailyWork'),hobby:locText(life.hobby,locale),level:life.hobby.level,deathYear:life.deathYear,grain:grainName});
          })())}</p>
          ${life.funeralText ? `<p class="bio-note">${esc(life.funeralText)}</p>` : ''}
          ${life.dailyTheme ? `<p class="bio-note">${tSim('ui.c0171',{v0:(locText(life.dailyTheme, locale)),v1:(life.themeYears || 0)})}</p>` : ''}
          ${life.causalHistory?.length?`<div class="echo-section"><h3>${tSim('ui.c0172',null)}</h3><p>${tSim('ui.c0173',null)}</p><ul class="echo-summary">${life.causalHistory.map(e=>`<li><b>${esc(tSim('ui.c0174',{v0:(e.sourceAge),v1:(e.triggerAge)}))}</b> · ${esc(e.sourceLabel)} → ${esc(e.chosenLabel)}</li>`).join('')}</ul></div>`:''}
        </section>

        <div class="rec-grid">${[
          [tSim('ui.c0175',null), `<div class="grain-wrap">${renderGrainRadarSvg(life.grain.axes, life.grain.color, locale)}<div><p class="grain-badge" style="background:${life.grain.color}">${esc(grainName)}</p><p>${tSim('ui.c0176',null)}</p></div></div>`],
          [tSim('ui.c0177',null), `<div class="apt-grid">${APTITUDE_KEYS.map(a => `<div class="apt-row"><span>${esc(locText(a, locale))}</span><div class="stat-bar"><i style="width:${life.aptitudes[a.id]}%;background:var(--c-teal)"></i></div><b>${life.aptitudes[a.id]}%</b></div>`).join('')}</div><p class="muted">${esc(locText(life.hobby, locale))} · Lv.${life.hobby.level}</p>`]
        ].map(([h, b]) => `<section class="paper-card"><h3>${h}</h3>${b}</section>`).join('')}</div>

        <section class="paper-card">
          <h3>${tSim('ui.c0178',null)}</h3>
          ${renderFinancialChartsHtml(life.statHistory, locale)}
          <p class="inherit-line">${tSim('ui.c0179',null)}: <b>${fmtMoney(life.inheritance.estate)}</b> · ${tSim('ui.c0180',null)}: ${fmtMoney(life.inheritance.spouseAmount)} · ${tSim('ui.c0181',null)}: ${fmtMoney(life.inheritance.perChildAmount)}</p>
          <details class="stat-help rec-gap">
            <summary>${tSim('ui.c0182',null)}</summary>
            <div class="table-wrap rec-gap"><table><thead><tr><th>${AGE}</th><th>${tSim('ui.c0183',null)}</th><th>${tSim('ui.c0184',null)}</th><th>${tSim('ui.c0185',null)}</th><th>${NW_LBL}</th></tr></thead><tbody>
              ${life.statHistory.filter((h, i) => h.age % 5 === 0 || i === life.statHistory.length - 1).map(h => `<tr><td>${h.age}</td><td>${h.health}</td><td>${h.happy}</td><td>${h.worldRank}%</td><td>${fmtMoney(h.netAssets)}</td></tr>`).join('')}
            </tbody></table></div>
          </details>
        </section>

      <div class="rec-grid">${[
        [tSim('ui.c0186',null), peerUl(true)],
        [tSim('ui.c0187',null), `${life.children.length ? `<ul class="rel-list share-tight">${life.children.map(ch => `<li><b>${esc(ch.name)}</b> · ${esc(locText(ch.outcome, locale) || '')}</li>`).join('')}</ul>` : `<p class="muted">${tSim('ui.c0188',null)}</p>`}${life.bookmarks.length || life.thoughts.length ? `<ul class="rel-list">${life.thoughts.map(t => `<li>✎ ${AGE} ${t.age}: “${esc(t.text)}”</li>`).join('')}${life.bookmarks.slice(0, 4).map(b => `<li>★ ${AGE} ${b.age}: ${esc(b.text)}</li>`).join('')}</ul>` : ''}`]
      ].map(([h, b]) => `<section class="paper-card"><h3>${h}</h3>${b}</section>`).join('')}</div>

        <section class="paper-card share-studio">
          <h3>${tSim('ui.c0189',null)}</h3>
          ${(() => {
            const ch = (k, cur, arr) => arr.map(([v, l]) => `<button class="chip${cur === v ? ' active' : ''}" data-${k}="${v}">${esc(l)}</button>`).join('');
            return `<div class="share-controls">${ch('share-tpl', shareTpl, [
              ['card', tSim('ui.c0190',null)], ['strip', tSim('ui.c0191',null)],
              ['peers', tSim('ui.c0192',null)], ['quote', tSim('ui.c0193',null)],
              ['graph', tSim('ui.c0194',null)], ['signature', tSim('ui.c0195',null)]
            ])}</div>
            <div class="share-layout">
              <div class="share-stage">
                <div class="share-controls share-tight">${ch('share-fmt', shareFmt, [['4:5', '4:5 ' + tSim('ui.c0196',null)], ['1:1', '1:1 ' + tSim('ui.c0197',null)], ['9:16', tSim('ui.storyFormat')]])}</div>
                <canvas id="share-preview" class="share-preview"></canvas>
              </div>
              <div class="share-panel">
                <div><p class="share-sub">${tSim('ui.c0198',null)}</p><input id="share-custom-quote" class="share-input" maxlength="90" value="${esc(defaultQuote)}" placeholder="${tSim('ui.c0199',null)}" /></div>
                <div>
                  <p class="share-sub">${tSim('ui.c0200',null)}</p>
                  <div class="share-controls share-tight">${ch('share-tone', shareTone, [['story', tSim('ui.c0201',null)], ['odds', tSim('ui.c0202',null)], ['challenge', tSim('ui.c0203',null)]])}</div>
                  <textarea id="share-post-text" class="share-textarea" rows="3">${esc(buildCaption(shareTone))}</textarea>
                </div>
                <div class="share-btns">${[['btn-crimson', 'native-share', tSim('ui.c0204',null)], ['btn-teal-sm', 'copy-img', tSim('ui.c0205',null)], ['btn-ghost', 'dl-share', tSim('ui.c0206',null)]].map(([c, a, l]) => `<button class="${c}" data-act="${a}">${l}</button>`).join('')}</div>
                <div class="plat-grid">${[['x', '𝕏 X / Twitter'], ['weibo', tSim('ui.c0207',null)], ['threads', 'Threads'], ['fb', 'Facebook']].map(([p, l]) => `<button class="plat-btn" type="button" data-plat="${p}">${l}</button>`).join('')}<button class="plat-btn" data-act="copy-xhs">${tSim('ui.c0208',null)}</button><button class="plat-btn" data-act="copy-seed" data-url="${esc(shareUrl)}">${tSim('ui.c0209',null)}</button></div>
                <p class="seed-status" data-seed-msg></p>
              </div>
            </div>`;
          })()}
        </section>

        <div class="rec-grid">
          <section class="paper-card">
            <h3>${tSim('ui.c0210',null)}</h3>
            <canvas id="room-canvas" class="room-canvas"></canvas>
            <div class="room-btns">${[['wall', 'Wallpaper', '换墙纸', '換壁紙'], ['floor', 'Floor', '换地板', '換地板'], ['pet', 'Pet', '宠物', '寵物'], ['plant', 'Plant', '绿植', '綠植'], ['window', 'Day / night', '昼夜', '晝夜']].map(([k, en, zh, twS]) => `<button class="chip" data-room="${k}">${textSim(en)}</button>`).join('')}</div>
          </section>
          <section class="paper-card">
            <h3>${tSim('ui.c0211',null)}</h3>
            <canvas id="village-canvas" class="village-canvas"></canvas>
            <div class="room-btns">${[['v-gather', 'Gather', '聚到广场', '聚到廣場'], ['v-lantern', 'Send up a lantern', '放一盏灯', '放一盞燈'], ['v-photo', 'Village photo', '保存村庄合影', '儲存村莊合影']].map(([a, en, zh, twS]) => `<button class="chip" data-act="${a}">${textSim(en)}</button>`).join('')}</div>
          </section>
        </div>

        <div class="end-cta-bar">
          ${life.children.some(c=>c.alive)?`<button class="btn-ghost" data-act="open-heir">${tSim('ui.c0212',{v0:((life.generation||1)+1)})}</button>`:''}
          <button class="btn-crimson" data-act="roll">${tSim('ui.c0213',null)}</button>
          <a class="btn-ghost" href="${config.prefix}/passport/">${tSim('ui.c0214',null)}</a>
          <a class="btn-ghost" href="${config.prefix}/">${tSim('ui.c0215',null)}</a>
        </div>
      </div>
    `;

    drawPortrait(q('#end-portrait'), life, artStyle);
    const shareCv = q('#share-preview');
    const qInput = q('#share-custom-quote');
    const postBox = q('#share-post-text');
    // Keep personal captions and share URLs out of automatic outbound-link analytics.
    for (const button of qa('[data-plat]')) button.addEventListener('click', () => {
      const txt = encodeURIComponent(postBox?.value || ''), u = encodeURIComponent(shareUrl);
      const map = { x: `https://twitter.com/intent/tweet?text=${txt}`, threads: `https://www.threads.net/intent/post?text=${txt}`, weibo: `https://service.weibo.com/share/share.php?url=${u}&title=${txt}`, fb: `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${txt}` };
      const method = button.dataset.plat;
      window.open(map[method], '_blank', 'noopener,noreferrer');
      track('share_action',{method,outcome:'opened'});
    });
    const drawShare = () => renderShareCard(shareCv, life, shareTpl, shareFmt, locale, qInput?.value || '');
    drawShare();
    qInput?.addEventListener('input', drawShare);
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
      e.target.closest('[data-star]').setAttribute('aria-pressed', String(exists < 0));
      saveCurrent();
      return;
    }
    if (logIdx !== undefined) { snd('ui'); return; }
    if (sp) { speed = Number(sp); if(!saveCurrent())return; qa('.sp-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.speed) === speed)); snd('ui'); startLoop(); return; }
    if (foc) { life.focus = foc; saveCurrent(); snd('ui'); renderPlayBody(); return; }
    if (rtab) { if(rtab==='peers')peerUnread=false;rightTab = rtab; snd('ui'); renderPlayBody(); return; }
    if (decIdx !== undefined) { chooseDecisionOption(Number(decIdx)); return; }

    if (spendId) {
      const r = performSpendAction(life, spendId, locale);
      const msg = q('[data-spend-msg]');
      if (!r.ok && msg) msg.textContent = r.reason;
      else if (saveCurrent()) openSpendModal();
      return;
    }
    if (invId) { life.investStrategy = invId; if (saveCurrent()) openSpendModal(); return; }
    if (wayId) {
      const i = life.lifestyles.indexOf(wayId);
      if (i >= 0) life.lifestyles.splice(i, 1); else life.lifestyles.push(wayId);
      life.smoker = life.lifestyles.includes('smoking');
      if (saveCurrent()) openSpendModal();
      return;
    }
    if (roomProp) {
      life.room = life.room || { wall: 'warm', floor: 'oak', window: 'day', pet: false, plant: true };
      if (roomProp === 'wall') life.room.wall = { warm: 'sage', sage: 'slate', slate: 'dusk', dusk: 'warm' }[life.room.wall] || 'sage';
      if (roomProp === 'floor') life.room.floor = { oak: 'walnut', walnut: 'tile', tile: 'oak' }[life.room.floor] || 'walnut';
      if (roomProp === 'pet') life.room.pet = !life.room.pet;
      if (roomProp === 'plant') life.room.plant = !life.room.plant;
      if (roomProp === 'window') life.room.window = life.room.window === 'day' ? 'night' : 'day';
      if (!persistCompletedLife()) storageError(() => persistCompletedLife());
      drawRoom(q('#room-canvas'), life.room, life);
      return;
    }

    const resumeM = () => {
      q('[data-modal-layer]').replaceChildren();
      paused = pauseBeforeModal ?? false;
      pauseBeforeModal = null;
      if (!saveCurrent()) return;
      renderPlayBody();
      startLoop();
    };
    if (!act) return;
    if (act === 'toggle-cs') { const cs = q('[data-cs]'), m = cs?.lastElementChild; if (m) { const on = cs.classList.toggle('is-open'); m.hidden = !on; } return; }
    if (act === 'roll' || act === 'start-daily') track('start_click',{daily:act==='start-daily',source:'play'});
    if (act === 'roll') beginNewLife({ignoreUrl:true});
    else if(act==='start-daily'){autoMode=false;beginNewLife({customSeed:getDailySeedCode(),ignoreUrl:true});}
    else if(act==='open-heir')openHeirModal();
    else if(act==='close-heir'){q('[data-modal-layer]').innerHTML='';modalFocus?.focus();}
    else if (act === 'resume-life') resumeLife(readArchive().activeLife);
    else if (act === 'restore-parked') restoreParked(Number(e.target.closest('[data-index]').dataset.index));
    else if (act === 'retry-end') endLife(false);
    else if (act === 'begin-life' || act === 'begin-early') {
      phase = 'play'; paused = false;
      if (!saveCurrent()) return;
      snd('chime'); musicPhase('life', { intensity: 0.1 }); render();
    }
    else if (act === 'toggle-pause') {
      paused = !paused;
      snd('ui'); if (!saveCurrent()) return;
      renderPlayBody(); if (paused) stopLoop(); else startLoop();
    }
    else if (act === 'next-dec') { snd('ui'); skipToNextDecision(); }
    else if (act === 'toggle-auto') { autoMode = !autoMode;if(autoMode){life.autoUsed=true;if(life.isDaily)life.dailyAutoUsed=true;if(!saveCurrent())return;} snd('ui'); q('[data-act="toggle-auto"]')?.classList.toggle('active', autoMode); if (autoMode && pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'open-spend') { snd('ui'); openSpendModal(); }
    else if (act === 'open-thought') { snd('ui'); openThoughtModal(); }
    else if (act === 'close-modal') resumeM();
    else if (act === 'save-thought') {
      const txt = q('#thought-input')?.value?.trim();
      if (txt) { life.thoughts.push({ age: life.age, text: txt }); life.log.push({ age: life.age, year: life.birthYear + life.age, kind: 'thought', text: `✎ ${txt}`, deltas: null, source: 'Journal' }); }
      resumeM();
    }
    else if (act === 'defer-dec' && pendingDecision) { life.askedDecisions.push(pendingDecision.id); pendingDecision = null; resumeM(); }
    else if (act === 'auto-forever') { autoMode = life.autoUsed = true;if(life.isDaily)life.dailyAutoUsed=true; life.options.autoShowDecisions = false; if(!saveCurrent()) return; if (pendingDecision) chooseDecisionOption(pickAutoOptionIndex(pendingDecision, life.options.autoLeaning), true); }
    else if (act === 'save-pause' && pendingPause) {
      const txt = q('#pause-thought-box')?.value?.trim();
      if (txt) life.thoughts.push({ age: life.age, text: txt });
      life.askedPauses.push(pendingPause.age); pendingPause = null; resumeM();
    }
    else if (pendingPause && (act === 'skip-pause' || act === 'no-more-pauses')) { if (act === 'no-more-pauses') life.options.skipPauses = true; life.askedPauses.push(pendingPause.age); pendingPause = null; resumeM(); }
    const dl = (f, cv) => { const a = document.createElement('a'); a.download = f; a.href = cv.toDataURL('image/png'); a.click(); };
    const blob = cv => new Promise(r => cv.toBlob(r, 'image/png'));
    const msg = m => { const s = q('[data-seed-msg]'); if (s) s.textContent = m; };
    const cp = async (text, success, method) => {
      try { await navigator.clipboard.writeText(text); }
      catch {
        track('share_action',{method,outcome:'manual_copy'});
        const status = q('[data-seed-msg]');
        if (!status) return;
        const box = document.createElement('textarea');
        box.readOnly = true; box.value = text;
        box.className = 'opt-select';
        box.setAttribute('aria-label', tSim('ui.manualCopy'));
        status.replaceChildren(tSim('ui.manualCopy'),box);
        box.focus(); box.select();
        return;
      }
      msg(tSim('ui.' + success));
      track('share_action',{method,outcome:'copied'});
    };
    if (act === 'dl-birth') { const cv = document.createElement('canvas'); renderShareCard(cv, life, 'card', '4:5', locale); dl(`${life.rawCountryId}-${life.birthYear}-birth.png`, cv); }
    else if (act === 'exit-life') {
      openModal('', '', `<h3 class="modal-title">${tSim('ui.exitTitle')}</h3>
        <div class="modal-foot">
          <button class="btn-crimson" data-act="suspend">${tSim('ui.suspend')}</button>
          <button class="btn-ghost" data-act="abandon">${tSim('ui.giveUp')}</button>
          <button class="btn-link" data-act="close-modal">${tSim('ui.cancelExit')}</button>
        </div>`);
    }
    else if (act === 'suspend' || act === 'abandon') leaveGame(act === 'abandon');
    else if (act === 'slide-next') { slideStep = Math.min(2, slideStep + 1); snd('page'); render(); }
    else if (act === 'slide-prev') { slideStep = Math.max(0, slideStep - 1); snd('page'); render(); }
    else if (act === 'to-record') { phase = 'end'; snd('constellation'); musicPhase('ending'); render(); }
    else if (act === 'flip-card') { cardFlipped = !cardFlipped; snd('flip'); q('.flippable-card')?.classList.toggle('is-flipped', cardFlipped); }
    else if (act === 'dl-share') { dl(`${life.serialId || 'life'}-${shareTpl}.png`, q('#share-preview')); }
    else if (act === 'copy-img') {
      const cv = q('#share-preview');
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': await blob(cv) })]);
        msg(tSim('ui.c0216',null)); track('share_action',{method:'image',outcome:'copied'});
      } catch {
        dl(`${life.serialId || 'life'}.png`, cv);
        msg(tSim('ui.c0217',null));
      }
    }
    else if (act === 'native-share') {
      const cv = q('#share-preview'), txt = q('#share-post-text')?.value || '';
      try {
        const file = new File([await blob(cv)], `${life.serialId || 'life'}.png`, { type: 'image/png' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: life.name, text: txt });
        else if (navigator.share) await navigator.share({ title: life.name, text: txt });
        else throw Error('unsupported');
        track('share_action',{method:'native',outcome:'shared'});
      } catch (error) {
        if (error.name === 'AbortError') track('share_action',{method:'native',outcome:'cancelled'});
        else await cp(txt,'c0218','caption');
      }
    }
    else if (act === 'copy-xhs') {
      const cv = q('#share-preview'), txt = q('#share-post-text')?.value || '';
      await cp(txt,'c0219','post');
      dl(`${life.serialId || 'life'}-${shareFmt.replace(':', 'x')}.png`, cv);
    }
    else if (act === 'v-gather') { villageState.gather = !villageState.gather; snd('chime'); drawVillage(q('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-lantern') { villageState.lantern = !villageState.lantern; snd('star'); drawVillage(q('#village-canvas'), readArchive().lives, villageState); }
    else if (act === 'v-photo') { dl('village-of-past-lives.png', q('#village-canvas')); }
    else if (act === 'copy-seed') {
      await cp(e.target.closest('[data-url]').dataset.url,'c0220','link');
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
      function saveStyle() {
        const a = readArchive();
        a.settings ||= {};
        a.settings.artStyle = artStyle;
        if (!saveArchive(a)) return storageError(saveStyle);
        renderPlayBody();
        startLoop();
      }
      saveStyle();
    }
  });

  window.addEventListener('keydown', e => {
    if (document.querySelector('[data-save-error]') || e.defaultPrevented || e.isComposing) return;
    const dialog=q('[role="dialog"]');
    if(dialog&&e.key==='Tab'){const focusables=[...dialog.querySelectorAll('button:not(:disabled),a[href],input,textarea,[tabindex="0"]')];const first=focusables[0],last=focusables.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialog.querySelector('h3'))){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}return;}
    if (dialog && e.key === 'Escape') {
      e.preventDefault();
      stopLoop();
      q('[data-modal-layer]').replaceChildren();
      paused = !!(pendingDecision || pendingPause || pauseBeforeModal);
      pauseBeforeModal = null;
      if (phase === 'play') {
        if (q('[data-pause-btn]')) q('[data-pause-btn]').textContent = paused ? '▶' : '⏸';
        if (!saveCurrent()) return;
        if (!paused) startLoop();
      }
      (paused ? q('[data-pause-btn]') : modalFocus)?.focus();
      return;
    }
    const focus = document.activeElement;
    if (phase !== 'play' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
        focus?.matches('input, textarea, select') || focus?.isContentEditable) return;
    if (dialog) {
      if (pendingDecision && dialog.contains(focus) && /^[1-9]$/.test(e.key)) {
        const button = dialog.querySelector(`[data-dec-idx="${Number(e.key)-1}"]:not(:disabled)`);
        if (button?.getClientRects().length && getComputedStyle(button).visibility === 'visible') {
          e.preventDefault();
          button.click();
        }
      }
      return;
    }
    if (e.key === ' ' && !focus?.closest('button,a,summary')) { e.preventDefault(); q('[data-pause-btn]')?.click(); }
    else if (e.key.toLowerCase() === 'n') skipToNextDecision();
  });

  if (initArc.activeLife && (params.get('resume') === '1' ||
      (history.state?.simRun && history.state.simRun === initArc.activeLife.runId))) return resumeLife(initArc.activeLife);
  if (location.hash === '#daily') return beginNewLife({customSeed:getDailySeedCode(),ignoreUrl:true});
  if (params.get('autostart') === '1' || params.has('seed') || params.has('country')) {
    beginNewLife({ skipRoll: isSoft() });
  } else {
    render();
  }
}
