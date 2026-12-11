// Data-driven narrative resolver (PACK from story-pack.json) with compact fallbacks.

let PACK = null;
export function setStoryPack(pack) { PACK = pack || null; }

export function locText(obj, locale) {
  if (!obj) return '';
  if (typeof obj === 'string') return obj;
  if (locale === 'zh-cn') return obj.zh || obj.tw || obj.en;
  if (locale === 'zh-tw') return obj.tw || obj.zh || obj.en;
  return obj.en || obj.zh || '';
}

const mkTx = locale => (en, zh, twStr) => (locale === 'zh-tw' ? (twStr || zh) : (locale === 'zh-cn' || locale === 'zh-tw') ? zh : en);

function interpolate(str, life, locale) {
  const cName = locale.startsWith('zh') ? (life.country.name_zh || life.country.name_en) : life.country.name_en;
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
  const tx = mkTx(locale);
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
    write_memoir: () => { life.thoughts.push({ age: life.age, text: tx('Left two notebooks of family recipes and youth stories.', '认真写了两本家常菜谱与少年旧事笔记留给后人。', '認真寫了兩本家常菜譜與少年舊事筆記留給後人。') }); },
    community_gift: () => { life.communityGift = true; }
  };
  map[fx]?.();
}

export function buildBigDecisions(life, locale, _rng) {
  const age = life.age;
  const asked = life.askedDecisions || [];
  const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);

  if (PACK?.decisions?.length) {
    const match = [...PACK.decisions].sort((a,b)=>Number(!!b.echoFromFx)-Number(!!a.echoFromFx)).find(d => {
      const storeId = d.storeId || d.id;
      return age >= d.minAge && age <= d.maxAge && !asked.includes(storeId) && checkCond(d.cond, life);
    });
    if (!match) return null;
    const storeId = match.storeId || match.id;
    const echoMeta = life.causalFlags?.[match.echoFromFx];
    return {
      id: storeId,
      echoFromFx: match.echoFromFx || null,
      echoSource: echoMeta ? {age:echoMeta.age,label:echoMeta.label} : null,
      title: interpolate(locText(match.title, locale), life, locale),
      prompt: interpolate(locText(match.prompt, locale), life, locale),
      cite: match.cite,
      input: match.input ? { label: locText(match.input.label, locale), defaultValue: locText(match.input.defaultValue, locale) } : null,
      options: match.options.map(o => {
        const delta = { ...(o.delta || {}) };
        if (delta.pppCost) { delta.netAssets = -Math.round(delta.pppCost * scale); delete delta.pppCost; }
        if (delta.pppGain) { delta.netAssets = Math.round(delta.pppGain * scale); delete delta.pppGain; }
        return {
          id: o.id,
          label: interpolate(locText(o.label, locale), life, locale),
          hint: locText(o.hint, locale),
          suit: o.suit,
          lean: o.lean,
          delta,
          effect: o.fx ? (l, r, h) => applyFx(o.fx, l, r, h, locale) : undefined
        };
      })
    };
  }
  return null;
}

export function buildMilestonePause(life, homeCountry, locale) {
  const ages = [5, 15, 30, 50, 70];
  if (!ages.includes(life.age) || life.askedPauses.includes(life.age)) return null;
  const c = life.country, h = homeCountry || c;
  const tx = mkTx(locale);
  const cName = locale.startsWith('zh') ? (c.name_zh || c.name_en) : c.name_en;
  const hName = locale.startsWith('zh') ? (h.name_zh || h.name_en) : h.name_en;
  let comparison = '';
  if (life.age === 5) {
    const u5C = ((c.u5 || 10) / 10).toFixed(1), u5H = ((h.u5 || 10) / 10).toFixed(1);
    comparison = tx(`In ${cName}, ~${u5C}% of children die before turning five; ${life.name} reached age 5 (vs ${u5H}% in ${hName}).`, `在${cName}，约 ${u5C}% 的孩子没能活过五岁；${life.name} 平安长到了五岁（${hName}为 ${u5H}%）。`, `在${cName}，約 ${u5C}% 的孩子沒能活過五歲；${life.name} 平安長到了五歲（${hName}為 ${u5H}%）。`);
  } else if (life.age === 15) {
    comparison = tx(`Expected schooling averages ${(c.eys || 11).toFixed(1)} years here vs ${(h.eys || 13).toFixed(1)} in ${hName}.`, `这里人均预期受教育年限约为 ${(c.eys || 11).toFixed(1)} 年（${hName}约为 ${(h.eys || 13).toFixed(1)} 年）。`, `這裡人均預期受教育年限約為 ${(c.eys || 11).toFixed(1)} 年（${hName}約為 ${(h.eys || 13).toFixed(1)} 年）。`);
  } else if (life.age === 30) {
    comparison = tx(`Mean GDP/PPP is $${Math.round(c.ppp || 0).toLocaleString()} vs $${Math.round(h.ppp || 0).toLocaleString()} in ${hName}.`, `${cName}人均 GDP(PPP) 约 $${Math.round(c.ppp || 0).toLocaleString()}，${hName}约 $${Math.round(h.ppp || 0).toLocaleString()}。`, `${cName}人均 GDP(PPP) 約 $${Math.round(c.ppp || 0).toLocaleString()}，${hName}約 $${Math.round(h.ppp || 0).toLocaleString()}。`);
  } else {
    comparison = tx(`Life expectancy here is ${(c.le || 70).toFixed(1)} yrs vs ${(h.le || 75).toFixed(1)} in ${hName}.`, `${cName}预期寿命 ${(c.le || 70).toFixed(1)} 岁（${hName} ${(h.le || 75).toFixed(1)} 岁）。`, `${cName}預期壽命 ${(c.le || 70).toFixed(1)} 歲（${hName} ${(h.le || 75).toFixed(1)} 歲）。`);
  }
  return {
    age: life.age,
    peerSnap: [life.peers?.find(p=>!p.alive),life.peers?.find(p=>p.alive)].filter(Boolean).map(p=>`${p.name} (${locale.startsWith('zh') ? p.country.name_zh || p.country.name_en : p.country.name_en}): ${locText(p.status,locale)}`),
    peerSnapDead: !!life.peers?.some(p=>!p.alive),
    title: tx(`${life.name}, age ${life.age}`, `${life.name} · ${life.age} 岁`, `${life.name} · ${life.age} 歲`),
    comparison,
    question: tx(`What would ${life.age}-year-old ${life.name} write down for later?`, `如果 ${life.age} 岁的 ${life.name} 能写下一句真心话，会是什么？`, `如果 ${life.age} 歲的 ${life.name} 能寫下一句真心話，會是什麼？`)
  };
}

export function generateYearlyEvent(life, locale, rng) {
  const age = life.age, c = life.country, year = life.birthYear + age;
  const tx = mkTx(locale), used = new Set(life.usedEventIds || []), gentler = !!life.options?.gentler;

  if (!gentler && (c.war || 0) > 0.25 && age >= 2 && rng() < Math.min(0.15, c.war * 0.07)) {
    return { text: tx('Curfews and sirens kept neighborhoods indoors.', '警报与宵禁让人不敢出门，日常物价紧俏。', '警報與宵禁讓人不敢出門，日常物價緊俏。'), delta: { happy: -5, health: -2 }, source: 'UN Conflict Data' };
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

  return age < 5
    ? { text: tx('Family cheered as you grew steadier.', '家人围着你看你慢慢稳步长大。', '家人圍著你看你慢慢穩步長大。'), delta: { health: 2, happy: 3 }, source: 'Early childhood' }
    : age < 62
      ? { text: tx('An honest year folded into daily work and home.', '在日常工作与烟火气中又稳稳走过了一年。', '在日常工作與煙火氣中又穩穩走過了一年。'), delta: { happy: 2, knowledge: 1 }, source: 'Daily life' }
      : { text: tx('Morning sun, warm tea, and quiet afternoons.', '上午晒太阳、喝热茶，安稳度过平淡四季。', '上午曬太陽、喝熱茶，安穩度過平淡四季。'), delta: { happy: 3 }, source: 'WHO Ageing' };
}

export function pickAroundPulse(life, rng) {
  const arr = (life.birthYear + life.age >= 2035 && PACK?.aroundPulses?.future) || (life.urban ? PACK?.aroundPulses?.urban : PACK?.aroundPulses?.rural);
  return arr?.length ? arr[Math.floor(rng() * arr.length)] : { en: 'Mild season. Local prices steady.', zh: '气候平稳，本地物价如常。', tw: '氣候平穩，本地物價如常。' };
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
  return tone==='challenge' && vars?.strip ? `${tpl}\n${vars.strip} (${vars.age} ${locale==='zh-cn'?'岁':locale==='zh-tw'?'歲':'yrs'})` : tpl;
}

export function buildDecadeStrip(life) {
  const buckets=new Map();
  for(const row of life.statHistory||[]){const decade=Math.floor(row.age/10);const b=buckets.get(decade)||[];b.push((row.health+row.happy)/2);buckets.set(decade,b);}
  return [...buckets.values()].map(b=>{const mean=b.reduce((a,v)=>a+v,0)/b.length;return mean>=68?'🟩':mean>=50?'🟨':'🟧';}).join('')+'🟥';
}
