import {tSim,tSimRaw,formatVars,localizedCountryName,textSim} from './sim-i18n.js';
import {evalCheckChance,getDominantTrack,makeRng} from './sim-director.js';
import {hashStr} from './sim-shared.js';
// Data-driven narrative resolver (PACK from story-pack.json) with compact fallbacks.

let PACK = null;
export function setStoryPack(pack) { PACK = pack || null; }

// Keep the raw source identifier in saves, including old English journals.
// Translate only at display time; institution-only acronyms need no lookup.
export function sourceLabel(source) {
  if (!source || typeof source !== 'string') return '';
  if (source.startsWith('Theme: ')) return textSim('Theme: {theme}', { theme: source.slice(7) });
  return textSim(source);
}

export function locText(obj, locale) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  if (obj.i18nKey) return tSim(obj.i18nKey, obj.vars || null, obj.en || obj.zh || '');
  const loc = String(locale || 'en').toLowerCase();
  if (obj[loc]) return obj[loc];
  if (loc === 'zh-cn') return obj.zh || obj.tw || obj.en || '';
  if (loc === 'zh-tw') return obj.tw || obj.zh || obj.en || '';
  return textSim(obj.en || obj.zh || '', obj.vars);
}


function interpolate(str, life, locale) {
  const cName = localizedCountryName(life.country, locale);
  return String(str || '')
    .replaceAll('{name}', life.name || '')
    .replaceAll('{country}', cName)
    .replaceAll('{quintile}', String(life.quintile || 3))
    .replaceAll('{hobby}', locText(life.hobby, locale))
    .replaceAll('{spouse}', life.spouse?.name || '')
    .replaceAll('{friend}', life.friends?.[0]?.name || '');
}

export function checkCond(cond, life) {
  if (!cond) return true;
  if (cond.startsWith('!')) return !checkCond(cond.slice(1), life);
  if (cond.startsWith('fx:')) return !!life.causalFlags?.[cond.slice(3)];
  const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
  const lowSchool = (life.country.eys || 12) < 9 && life.quintile <= 2;
  const flags = {
    lowSchool,
    canEmigrate: !life.emigrated && (life.country.ppp || 0) < 12000 && life.stats.knowledge >= 50 && life.stats.netAssets >= Math.round(900 * scale),
    missedSchool: !!life.missedSchool,
    debtLeft: (life.arcs?.debtLeft || 0) > 0,
    spouse: !!life.spouse,
    spouseNoChild: !!life.spouse && !life.children?.length,
    edu0: life.education === 0,
    parentAlive: !!(life.mother?.alive || life.father?.alive)
  };
  return cond.startsWith('!') ? !flags[cond.slice(1)] : !!flags[cond];
}

function applyFx(fx, life, rng, h, locale) {
  if (!fx) return;
  h.recordFx?.(life, fx);
  const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
  const map = {
    edu1_in: () => { life.education = Math.max(life.education, 1); life.inSchool = true; },
    edu1_out: () => { life.education = Math.max(life.education, 1); },
    miss_school: () => { life.inSchool = false; life.missedSchool = true; },
    beg_school: () => { life.education = 1; life.inSchool = true; life.missedSchool = false; },
    self_edu1: () => { life.education = 1; },
    adopt_pet: () => h.adoptPet(life),
    hobby1: () => { life.hobby.level = Math.min(10, life.hobby.level + 1); },
    hobby2: () => { life.hobby.level = Math.min(10, life.hobby.level + 2); },
    friend12: () => { if (life.friends?.[0]) life.friends[0].closeness = Math.min(98, life.friends[0].closeness + 12); },
    edu2_in: () => { life.education = Math.max(life.education, 2); life.inSchool = true; },
    trade2: () => { life.education = Math.max(life.education, 2); life.inSchool = false; life.jobTier = 2; },
    hobby2_edu2: () => { life.hobby.level = Math.min(10, life.hobby.level + 2); life.education = Math.max(life.education, 2); },
    uni_check_debt: () => {
      const canUni = life.stats.knowledge >= 45 || (life.country.ter || 20) > 35;
      life.education = 3; life.inSchool = true; h.addBadge(life, 'scholar');
      if (!canUni) life.arcs.debtLeft = Math.round(900 * scale);
    },
    migrate: () => { life.urban = true; life.migrated = true; life.inSchool = false; life.jobTier = Math.max(life.jobTier, 2); },
    work_local: () => { life.inSchool = false; life.jobTier = Math.max(life.jobTier, 2); },
    inc10: () => { life.incomeMul *= 1.1; },
    inc18: () => { life.incomeMul *= 1.18; },
    marry: () => h.marry(life, rng),
    add_child: () => h.addChild(life, rng),
    redeem_edu: () => { life.education = 2; life.incomeMul *= 1.25; },
    venture: () => { life.businessOwner = true; life.arcs.ventureStep = 1; life.incomeMul *= 1.35; h.addBadge(life, 'entrepreneur'); },
    emigrate: () => { if(!h.emigrate?.(life,rng))delete life.causalFlags?.emigrate; },
    venture_expand: () => { life.incomeMul *= 1.28; life.arcs.ventureStep = 3; },
    venture_steady: () => { life.stats.health = Math.min(100,life.stats.health+5); },
    friend_helped: () => { if(life.friends?.[0])life.friends[0].closeness=98; },
    retire: () => { life.retired = true; },
    write_memoir: () => { life.thoughts.push({ age: life.age, text: tSim('ui.c0263',null) }); },
    community_gift: () => { life.communityGift = true; }
  };
  map[fx]?.();
}

function matchesStorylet(d, life) {
  const age = life.age;
  const year = life.birthYear + age;
  const c = life.country;
  if (d.minAge !== undefined && age < d.minAge) return false;
  if (d.maxAge !== undefined && age > d.maxAge) return false;
  if (d.minYear !== undefined && year < d.minYear) return false;
  if (d.maxYear !== undefined && year > d.maxYear) return false;
  if (d.urbanOnly && !life.urban) return false;
  if (d.ruralOnly && life.urban) return false;
  if (d.jobOnly && !life.job) return false;
  if (d.quintileMin !== undefined && life.quintile < d.quintileMin) return false;
  if (d.quintileMax !== undefined && life.quintile > d.quintileMax) return false;
  if (d.pppMin !== undefined && (c.ppp || 0) < d.pppMin) return false;
  if (d.pppMax !== undefined && (c.ppp || 0) > d.pppMax) return false;
  if (d.minNet !== undefined && (c.net || 0) < d.minNet) return false;
  if (d.cond && !checkCond(d.cond, life)) return false;
  if (d.statMin) {
    for (const [k, v] of Object.entries(d.statMin)) {
      if ((life.stats?.[k] ?? 0) < v) return false;
    }
  }
  if (d.statMax) {
    for (const [k, v] of Object.entries(d.statMax)) {
      if ((life.stats?.[k] ?? 0) > v) return false;
    }
  }
  if (d.trackMin) {
    for (const [k, v] of Object.entries(d.trackMin)) {
      if ((life.tracks?.[k] ?? 0) < v) return false;
    }
  }
  return true;
}

function checkOptionLock(opt, life) {
  if (opt.reqStats) {
    for (const [k, v] of Object.entries(opt.reqStats)) {
      const cur = Math.round(life.stats?.[k] ?? 0);
      if (cur < v) {
        return {
          locked: true,
          lockReason: tSim('ui.lockStat', {
            stat: tSim(`ui.stat_${k}`, null, k),
            req: v,
            cur
          }, `Requires ${k} >= ${v} (${cur})`)
        };
      }
    }
  }
  if (opt.reqHobbyLv && (life.hobby?.level ?? 1) < opt.reqHobbyLv) {
    return {
      locked: true,
      lockReason: tSim('ui.lockHobby', {
        hobby: locText(life.hobby),
        req: opt.reqHobbyLv,
        cur: life.hobby?.level ?? 1
      }, `Requires Hobby Lv.${opt.reqHobbyLv}`)
    };
  }
  if (opt.reqTrack) {
    for (const [k, v] of Object.entries(opt.reqTrack)) {
      const cur = life.tracks?.[k] ?? 0;
      if (cur < v) {
        return {
          locked: true,
          lockReason: tSim('ui.lockTrack', {
            track: tSim(`data.tracks.${k}`, null, k),
            req: v
          }, `Requires ${k} track`)
        };
      }
    }
  }
  return { locked: false, lockReason: '' };
}

function scaleDelta(rawDelta, scale) {
  const delta = { ...(rawDelta || {}) };
  if (delta.pppCost) { delta.netAssets = (delta.netAssets || 0) - Math.round(delta.pppCost * scale); delete delta.pppCost; }
  if (delta.pppGain) { delta.netAssets = (delta.netAssets || 0) + Math.round(delta.pppGain * scale); delete delta.pppGain; }
  return delta;
}

export function buildBigDecisions(life, locale, _rng, restoreCard = null) {
  if (!PACK?.decisions?.length) return null;
  const asked = life.askedDecisions || [];
  const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
  const dominant = getDominantTrack(life);
  const dirRng = makeRng(hashStr(`${life.seed}:${life.age}:director`));

  // 1) 优先检查延迟队列（storyQueue）中到期的定向续集
  let chosen = null;
  let matchedQueue = null;
  const dueQueue = (life.storyQueue || []).filter(q => life.age >= q.minAge && life.age <= q.maxAge);
  if (restoreCard) {
    chosen = PACK.decisions.find(d => d.id === restoreCard.cardId && (d.storeId || d.id) === restoreCard.id);
    if (!chosen || asked.includes(restoreCard.id)) return null;
    matchedQueue = dueQueue.find(q => q.id === chosen.id) || null;
  }
  for (const q of dueQueue) {
    if (chosen) break;
    const card = PACK.decisions.find(d => d.id === q.id && !asked.includes(d.storeId || d.id));
    if (card && matchesStorylet(card, life)) {
      chosen = card;
      matchedQueue = q;
      break;
    }
  }

  // 2) 若无队列命中，从动态池筛选并加权抽取
  if (!chosen) {
    const candidates = PACK.decisions.filter(d => {
      if (d.queueOnly) return false;
      const sid = d.storeId || d.id;
      return !asked.includes(sid) && matchesStorylet(d, life);
    });
    if (!candidates.length) return null;

    const scored = candidates.map(d => {
      let w = Number(d.weight ?? 10);
      if (d.echoFromFx) w *= 4.0;
      if (d.crisis) w *= 3.2;
      if (d.track && d.track === dominant) w *= 2.2;
      if (d.urbanOnly || d.ruralOnly || d.quintileMin || d.quintileMax || d.minYear || d.maxYear) w *= 1.6;
      return { card: d, w };
    });

    const totalW = scored.reduce((s, x) => s + x.w, 0);
    let r = dirRng() * totalW;
    chosen = scored[0].card;
    for (const item of scored) {
      r -= item.w;
      if (r <= 0) { chosen = item.card; break; }
    }
  }

  const storeId = chosen.storeId || chosen.id;
  const locDec = tSimRaw(`decisions.${chosen.id}`) || {};
  const echoMeta = matchedQueue
    ? { age: matchedQueue.sourceAge, label: matchedQueue.sourceLabel }
    : (chosen.echoFromFx && life.causalFlags?.[chosen.echoFromFx]
      ? { age: life.causalFlags[chosen.echoFromFx].age, label: life.causalFlags[chosen.echoFromFx].label }
      : null);

  return {
    id: storeId,
    cardId: chosen.id,
    track: chosen.track || null,
    crisis: !!chosen.crisis,
    echoFromFx: chosen.echoFromFx || null,
    echoSource: echoMeta,
    queueItem: matchedQueue,
    title: interpolate(locDec.title || locText(chosen.title, locale), life, locale),
    prompt: interpolate(locDec.prompt || locText(chosen.prompt, locale), life, locale),
    cite: chosen.cite,
    input: chosen.input ? {
      label: locDec.inputLabel || locText(chosen.input.label, locale),
      defaultValue: locDec.inputDefault || locText(chosen.input.defaultValue, locale)
    } : null,
    options: chosen.options.map((o, idx) => {
      const locOpt = locDec.options?.[idx] || {};
      const lockInfo = checkOptionLock(o, life);
      const chancePct = o.check ? Math.round(evalCheckChance(o.check, life) * 100) : null;
      const buildBranch = (br, keyName) => br ? {
        delta: scaleDelta(br.delta, scale),
        tracks: br.tracks || null,
        queue: br.queue || null,
        effect: br.fx ? (l, r, h) => applyFx(br.fx, l, r, h, locale) : undefined,
        text: interpolate(locOpt[keyName] || locText(br.text, locale) || '', life, locale)
      } : null;

      return {
        id: o.id,
        label: interpolate(locOpt.label || locText(o.label, locale), life, locale),
        hint: locOpt.hint || locText(o.hint, locale),
        suit: o.suit,
        lean: o.lean,
        locked: lockInfo.locked,
        lockReason: lockInfo.lockReason,
        unlockedSpecial: !lockInfo.locked && !!(o.reqStats || o.reqHobbyLv || o.reqTrack),
        check: o.check || null,
        chancePct,
        tracks: o.tracks || null,
        queue: o.queue || null,
        delta: scaleDelta(o.delta, scale),
        effect: o.fx ? (l, r, h) => applyFx(o.fx, l, r, h, locale) : undefined,
        onSuccess: buildBranch(o.onSuccess, 'successText'),
        onFail: buildBranch(o.onFail, 'failText')
      };
    })
  };
}

export function buildMilestonePause(life, homeCountry, locale) {
  const ages = [5, 15, 30, 50, 70];
  if (!ages.includes(life.age) || life.askedPauses.includes(life.age)) return null;
  const c = life.country, h = homeCountry || c;
  const cName = localizedCountryName(c, locale);
  const hName = localizedCountryName(h, locale);
  let comparison = '';
  if (life.age === 5) {
    const u5C = ((c.u5 || 10) / 10).toFixed(1), u5H = ((h.u5 || 10) / 10).toFixed(1);
    comparison = tSim('ui.c0264',{v0:(cName),v1:(u5C),v2:(life.name),v3:(u5H),v4:(hName)});
  } else if (life.age === 15) {
    comparison = tSim('ui.c0265',{v0:((c.eys || 11).toFixed(1)),v1:((h.eys || 13).toFixed(1)),v2:(hName)});
  } else if (life.age === 30) {
    comparison = tSim('ui.c0266',{v0:(Math.round(c.ppp || 0).toLocaleString()),v1:(Math.round(h.ppp || 0).toLocaleString()),v2:(hName)});
  } else {
    comparison = tSim('ui.c0267',{v0:((c.le || 70).toFixed(1)),v1:((h.le || 75).toFixed(1)),v2:(hName)});
  }
  return {
    age: life.age,
    peerSnap: [life.peers?.find(p=>!p.alive),life.peers?.find(p=>p.alive)].filter(Boolean).map(p=>`${p.name} (${localizedCountryName(p.country,locale)}): ${locText(p.status,locale)}`),
    peerSnapDead: !!life.peers?.some(p=>!p.alive),
    title: tSim('ui.c0268',{v0:(life.name),v1:(life.age)}),
    comparison,
    question: tSim('ui.c0269',{v0:(life.age),v1:(life.name)})
  };
}

// Only recurring scenes can return. The main story pack remains once per life.
// Stable keys keep the simulation identical when switching language mid-life.
const QUIET_SCENES = [
  { key: 'c0271', min: 1, max: 4 },
  { key: 'paperBoat', min: 5, max: 17 },
  { key: 'rainyMelody', min: 5 },
  { key: 'newRecipe', min: 18 },
  { key: 'oldLetter', min: 55 },
  { key: 'c0272', min: 18, max: 61 },
  { key: 'c0273', min: 62 }
];

export function generateYearlyEvent(life, locale, rng) {
  const age = life.age, c = life.country, year = life.birthYear + age;
  const used = new Set(life.usedEventIds ??= []), gentler = !!life.options?.gentler;
  const lastSeen = life.recurringEventAges ??= {};
  const available = key => lastSeen[key] == null || age - lastSeen[key] >= 30;

  if (!gentler && (c.war || 0) > 0.25 && age >= 2 && available('c0270') && rng() < Math.min(0.15, c.war * 0.07)) {
    lastSeen.c0270 = age;
    return { text: tSim('ui.c0270',null), delta: { happy: -5, health: -2 }, source: 'UN Conflict Data' };
  }

  if (PACK?.historical) {
    const h = PACK.historical.find(x => !used.has(x.id) && (!x.minYear || year >= x.minYear) && (!x.maxYear || year <= x.maxYear) && (!x.minAge || age >= x.minAge) && (!x.countryIds || x.countryIds.includes(life.rawCountryId)));
    if (h && (year === 1991 || year === 2008 || year === 2020 || rng() < 0.35)) {
      life.usedEventIds.push(h.id);
      return { text: interpolate(locText(h, locale), life, locale), delta: h.delta, source: h.source };
    }
  }

  if (PACK?.events?.length) {
    const pool = PACK.events.filter(ev => !used.has(ev.id) &&
      (ev.minAge === undefined || age >= ev.minAge) && (ev.maxAge === undefined || age <= ev.maxAge) &&
      (ev.minYear === undefined || year >= ev.minYear) && (ev.maxYear === undefined || year <= ev.maxYear) &&
      (!ev.urbanOnly || life.urban) && (!ev.ruralOnly || !life.urban) &&
      (!ev.inSchoolOnly || life.inSchool) && (!ev.jobOnly || life.job) &&
      (!ev.spouseOnly || life.spouse?.alive) && (!ev.childOnly || life.children?.length) &&
      (!ev.migratedOnly || life.migrated) && (ev.quintileMin === undefined || life.quintile >= ev.quintileMin) &&
      (ev.quintileMax === undefined || life.quintile <= ev.quintileMax) && (ev.minNet === undefined || (c.net || 0) >= ev.minNet) &&
      (!ev.theme || life.dailyTheme?.id === ev.theme) && !(gentler && ev.gentlerSafe === false));
    if (pool.length) {
      const ev = pool[Math.floor(rng() * pool.length)];
      life.usedEventIds.push(ev.id);
      const delta = { ...(ev.delta || {}) };
      if (delta.incomePct) { delta.netAssets = Math.round((life.annualIncome || 1200) * delta.incomePct); delete delta.incomePct; }
      return { text: interpolate(locText(ev, locale), life, locale), delta, hobbyBoost: ev.hobbyBoost, source: ev.source };
    }
  }

  const eligible = QUIET_SCENES.filter(({key, min, max}) => age >= min && (max == null || age <= max) && available(key));
  if (!eligible.length) return null;
  const fresh = eligible.filter(({key}) => lastSeen[key] == null);
  const pool = fresh.length ? fresh : eligible;
  const {key} = pool[Math.floor(rng() * pool.length)];
  lastSeen[key] = age;
  return {
    text: tSim(`ui.${key}`),
    delta: age < 5 ? { health: 2, happy: 3 } : age < 62 ? { happy: 2, knowledge: 1 } : { happy: 3 },
    source: age < 5 ? 'Early childhood' : age < 62 ? 'Daily life' : 'WHO Ageing'
  };
}

export function pickAroundPulse(life, rng) {
  const arr = (life.birthYear + life.age >= 2035 && PACK?.aroundPulses?.future) || (life.urban ? PACK?.aroundPulses?.urban : PACK?.aroundPulses?.rural);
  return arr?.length ? arr[Math.floor(rng() * arr.length)] : {i18nKey:'data.c0274', en: 'Mild season. Local prices steady.', zh: '气候平稳，本地物价如常。', tw: '氣候平穩，本地物價如常。' };
}

export function getFuneralText(life, locale) {
  const entry = PACK?.funerals?.[life.religion?.code || 'N'] || PACK?.funerals?.N;
  return entry ? locText(entry, locale) : '';
}

export function getThemeMoment(themeId, locale) {
  return PACK?.themeMoments?.[themeId] ? locText(PACK.themeMoments[themeId], locale) : '';
}

export function getShareCaption(tone, vars, locale) {
  let tpl = PACK?.captions?.[tone] ? locText(PACK.captions[tone], locale) : '{name} · {cName} ({age}) {url}';
  for (const [k, v] of Object.entries(vars || {})) tpl = tpl.replaceAll(`{${k}}`, String(v ?? ''));
  return tone==='challenge' && vars?.strip ? `${tpl}\n${vars.strip} (${tSim('ui.shareAge',{age:vars.age},'{age} yrs')})` : tpl;
}

export function buildDecadeStrip(life) {
  const buckets=new Map();
  for(const row of life.statHistory||[]){const decade=Math.floor(row.age/10);const b=buckets.get(decade)||[];b.push((row.health+row.happy)/2);buckets.set(decade,b);}
  return [...buckets.values()].map(b=>{const mean=b.reduce((a,v)=>a+v,0)/b.length;return mean>=68?'🟩':mean>=50?'🟨':'🟧';}).join('')+'🟥';
}
