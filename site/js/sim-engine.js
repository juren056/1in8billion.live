import {makeRng,TRACK_IDS,getDominantTrack,evalCheckChance} from './sim-director.js';
export {makeRng,TRACK_IDS,getDominantTrack,evalCheckChance} from './sim-director.js';
import {normalizeSimLocale,tSim,textSim} from './sim-i18n.js';
import {
  INVEST_OPTIONS, WAYS_OF_LIVING, SPEND_ACTIONS,
  FOCUS_OPTIONS, TEMPERAMENTS, APTITUDE_KEYS, HOBBIES,
  SIXTEEN_GRAINS, NAME_POOLS, OCCUPATIONS
} from './sim-data.js';
import {
  buildBigDecisions, buildMilestonePause, generateYearlyEvent,
  pickAroundPulse, getFuneralText, getThemeMoment, locText, setStoryPack
} from './sim-events.js';
import { ARCHIVE_KEY, MAX_ARCHIVE_LIVES, CURRENCIES, hashStr, getDailyTheme, countryDisplayName, readArchive, saveArchive } from './sim-shared.js';
export { ARCHIVE_KEY, MAX_ARCHIVE_LIVES, hashStr, getDailyTheme, countryDisplayName, readArchive, saveArchive, setStoryPack };


export function addBadge(life, id) {
  if (!life) return;
  if (life.badges instanceof Set) { life.badges.add(id); return; }
  if (!Array.isArray(life.badges)) life.badges = ['first_life'];
  if (!life.badges.includes(id)) life.badges.push(id);
}

export function hydrateLife(life) {
  if (!life) return null;
  if (!(life.badges instanceof Set)) life.badges = new Set(Array.isArray(life.badges) ? life.badges : ['first_life']);
  // Keep the live Set API while writing a JSON array through the unchanged archive format.
  Object.defineProperty(life.badges, 'toJSON', {value() { return [...this]; }, configurable:true});
    life.tracks = {
      academic: 0, hustle: 0, craft: 0, family: 0, wander: 0, risk: 0,
      ...(life.tracks || {})
    };
    life.storyQueue = Array.isArray(life.storyQueue) ? life.storyQueue : [];
    life.activeArcTag = life.activeArcTag || getDominantTrack(life);

  life.causalFlags = life.causalFlags && typeof life.causalFlags === 'object' ? life.causalFlags : {};
  life.causalHistory = Array.isArray(life.causalHistory) ? life.causalHistory : [];
  life.arcs = {chronicStage:0, debtLeft:0, ventureStep:0, themeDone:false, ...life.arcs};
  life.generation = Number.isSafeInteger(life.generation) && life.generation > 0 ? life.generation : 1;
  if (life.isDaily) life.options.gentler = false;
  return life;
}

export const getDailyDateStr = (date = new Date()) => date.toISOString().slice(0,10).replaceAll('-','');
export const getDailySeedCode = (date = new Date()) => `D1.${getDailyDateStr(date)}`;

export function emigrateProtagonist(life, rng, countries, locale = 'en') {
  if (life.emigrated || !Array.isArray(countries)) return false;
  const destinations = countries.filter(c => (c.ppp || 0) >= 28000 && c.id !== life.rawCountryId);
  if (!destinations.length) return false;
  const destRaw = destinations[Math.floor(rng() * destinations.length)];
  life.birthCountry = {id:life.rawCountryId, iso2:life.country.iso2, name_en:life.country.name_en, name_zh:life.country.name_zh};
  life.country = eraAdjustedCountry(destRaw, life.birthYear);
  life.rawCountryId = destRaw.id; life.countryIndex = countries.indexOf(destRaw);
  life.urban = true; life.migrated = true; life.emigrated = true; life.incomeMul *= 1.15;
  addBadge(life,'border_crosser');
  const from=countryDisplayName(life.birthCountry,locale),to=countryDisplayName(life.country,locale);
  const text = tSim('locale') === normalizeSimLocale(locale)
    ? tSim('ui.migrationLog', {from, to}, '{from} → {to}')
    : `${from} → ${to}`;
  life.log.push({age:life.age,year:life.birthYear+life.age,kind:'milestone',source:'Migration',text});
  return true;
}

export function createHeirLife({parentLife, childIndex = 0, countries, locale = 'en'}) {
  const child=parentLife.children.filter(c=>c.alive)[childIndex];
  if (!child || !parentLife.died) return null;
  const generation=(parentLife.generation || 1)+1;
  // The random era selector's 2080 cutoff must not move a known family date.
  const deathYear = parentLife.birthYear + parentLife.age;
  const birthYear = deathYear - child.age;
  const heir=createNewLife({countries,options:{seed:hashStr(`${parentLife.seed}:gen${generation}:${child.name}`)>>>0,forcedCountryId:parentLife.rawCountryId,era:'past',pastYear:birthYear},locale});
  heir.name=child.name; heir.sex=child.sex; heir.birthYear=birthYear;
  heir.country=eraAdjustedCountry(countries.find(c=>c.id===parentLife.rawCountryId),birthYear);
  heir.era=birthYear<2026?'past':birthYear>2026?'future':'now';
  heir.seedCode=encodeSeed({seed:heir.seed,countryIndex:heir.countryIndex,era:heir.era,year:birthYear,birthMode:'baby'});
  heir.id=`${heir.rawCountryId}-${birthYear}-${heir.seed.toString(36)}`;
  heir.generation=generation;heir.familyLineId=parentLife.familyLineId||parentLife.id;
  const ppp=heir.country.ppp||5000,estate=parentLife.inheritance?.estate||0;
  heir.quintile=clamp(parentLife.quintile+(estate>ppp*2.5?1:estate<ppp*0.15&&parentLife.age>45?-1:0),1,5);
  // Snapshots, not references to entire lives: avoid recursive saves and duplicate descendants.
  const parent = {
    name: parentLife.name, age: parentLife.age - child.age, alive: child.age > 0,
    job: parentLife.job, closeness: 85, legacyDeathAge: parentLife.age, legacyDeathYear: deathYear
  };
  if (!parent.alive) parent.deathYear = deathYear;
  const spouse = parentLife.spouse;
  const partner = spouse ? { ...spouse } : null;
  if (spouse?.alive) {
    partner.age -= child.age;
    partner.legacyAliveThrough = deathYear;
  } else if (Number.isInteger(spouse?.deathYear) && spouse.deathYear > birthYear) {
    partner.alive = true;
    partner.age -= spouse.deathYear - birthYear;
    partner.legacyDeathAge = spouse.age;
    partner.legacyDeathYear = spouse.deathYear;
    delete partner.deathYear;
  }
  if(parentLife.sex==='F') {heir.mother=parent; if(partner)heir.father=partner;}
  else {heir.father=parent;if(partner)heir.mother=partner;}
  heir.parentSummary={id:parentLife.id,name:parentLife.name,generation:parentLife.generation||1};
  const amount=parentLife.inheritance?.perChildAmount||0;
  if(amount>0)heir.pendingInheritance={amount,unlockAge:Math.max(18,child.age),fromName:parentLife.name};
  if(generation>=3)addBadge(heir,'three_generations');
  heir.log[0].year=birthYear;heir.log[0].text=formatBirthSummary(heir,locale);
  return heir;
}

export function simulateDailyBenchmarks(countries, dailySeedCode, locale = 'en', runs = 60) {
  if (!parseSeed(dailySeedCode)?.isDaily) throw Error('A daily seed is required');
  const ages=[],assets=[];runs=Math.max(0,Math.min(200,Math.floor(runs)));
  for(let i=0;i<runs;i++){
    const life=createNewLife({countries,seedCode:dailySeedCode,locale});
    const jitterRng=makeRng(hashStr(`${dailySeedCode}:shadow:${i}`));
    for(let guard=0;guard<111&&!life.died;guard++){
      const result=stepYear(life,locale);
      if(result.decision){const choice=jitterRng()<0.28?Math.floor(jitterRng()*result.decision.options.length):pickAutoOptionIndex(result.decision,['balanced','cautious','bold','family'][i%4]);resolveDecision(life,result.decision,choice,locale,true,'',countries);}
    }
    ages.push(life.age);assets.push(life.stats.netAssets);
  }
  return {ages,assets,runs};
}

export function encodeSeed({ seed, countryIndex, era, year, birthMode }) {
  const eMap = { now: 'n', past: 'p', future: 'f', any: 'a' };
  const m = birthMode === 'all' ? 'a' : 'b';
  return `S3.${(seed >>> 0).toString(36)}.${countryIndex.toString(36)}.${eMap[era] || 'n'}${Number(year || 2026).toString(36)}.${m}`;
}

export function parseSeed(code) {
  if (typeof code === 'string' && /^D1\.\d{8}$/.test(code)) {
    const dailyDate = code.slice(3);
    const date = new Date(`${dailyDate.slice(0,4)}-${dailyDate.slice(4,6)}-${dailyDate.slice(6,8)}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || getDailyDateStr(date) !== dailyDate) return null;
    const seed = hashStr('1IN8B_DAILY_V1_' + dailyDate) >>> 0;
    const year = [1950,1965,1980,1995,2026,2060][seed % 6];
    return {seed, countryIndex:-1, era:year < 2026 ? 'past' : year > 2026 ? 'future' : 'now', year, birthMode:'baby', isDaily:true, dailyDate};
  }
  if (typeof code !== 'string' || !/^S[23]\./.test(code)) return null;
  const parts = code.trim().split('.');
  if (parts.length !== 5) return null;
  const seed = parseInt(parts[1], 36);
  const countryIndex = parseInt(parts[2], 36);
  const eraMap = { n: 'now', p: 'past', f: 'future', a: 'any' };
  const era = eraMap[parts[3][0]];
  const year = parseInt(parts[3].slice(1), 36);
  const birthMode = parts[4] === 'a' ? 'all' : 'baby';
  if (!Number.isFinite(seed) || !Number.isFinite(countryIndex) || !era || !Number.isFinite(year)) return null;
  return { seed, countryIndex, era, year, birthMode };
}



export function eraAdjustedCountry(c, birthYear) {
  const delta = birthYear - 2026;
  if (Math.abs(delta) < 2) return { ...c };
  // Historical/future demographic scaling bounded responsibly
  const leShift = delta < 0 ? Math.max(-24, delta * 0.34) : Math.min(8, delta * 0.14);
  const u5Scale = delta < 0 ? Math.min(4.2, Math.exp(-delta * 0.032)) : Math.max(0.45, Math.exp(-delta * 0.015));
  const pppScale = delta < 0 ? Math.max(0.22, Math.exp(delta * 0.022)) : Math.min(2.1, Math.exp(delta * 0.014));
  const netShift = delta < 0 ? Math.max(0, (c.net || 30) * Math.max(0, 1 + delta / 35)) : Math.min(99, (c.net || 40) + delta * 0.5);
  const urbShift = Math.max(5, Math.min(99, (c.urb || 50) + delta * 0.35));
  return {
    ...c,
    le: Number(Math.max(36, Math.min(92, (c.le || 70) + leShift)).toFixed(1)),
    im: Number(Math.max(1.2, Math.min(180, (c.im || 15) * u5Scale)).toFixed(1)),
    u5: Number(Math.max(1.8, Math.min(250, (c.u5 || 20) * u5Scale)).toFixed(1)),
    ppp: Math.round(Math.max(600, (c.ppp || 5000) * pppScale)),
    net: Math.round(netShift),
    urb: Math.round(urbShift),
    eys: Number(Math.max(2.5, Math.min(18, (c.eys || 11) + delta * 0.08)).toFixed(1))
  };
}

// Gompertz life-table solver (from legacy app.js)
const LT_CACHE = new Map();
export function lifeTable(c, sex) {
  const key = `${c.id}:${sex}:${c.le}:${c.im}:${c.u5}`;
  if (LT_CACHE.has(key)) return LT_CACHE.get(key);
  const e0 = sex === 'F' ? c.le + (c.gap || 4) * 0.49 : c.le - (c.gap || 4) * 0.51;
  const k = sex === 'F' ? 0.92 : 1.08;
  const q0 = Math.min(0.25, ((c.im || 15) / 1000) * k);
  const u5 = Math.min(0.35, Math.max(q0 + 0.0005, ((c.u5 || 10) / 1000) * k));
  const H = -Math.log((1 - u5) / Math.max(0.0001, 1 - q0));
  const qc = [0.4, 0.27, 0.19, 0.14].map(w => 1 - Math.exp(-H * w));
  const A = 0.00025 + 0.000028 * (c.u5 || 10);
  const g = Math.max(0.085, Math.min(0.112, 0.112 - 0.00016 * (c.u5 || 10)));
  const q = new Float64Array(111);
  q[0] = q0;
  for (let i = 1; i <= 4; i++) q[i] = qc[i - 1];

  let lo = Math.log(1e-9), hi = Math.log(5e-2), B = 0.0005;
  for (let i = 0; i < 45; i++) {
    const m = (lo + hi) / 2;
    const midB = Math.exp(m);
    let l = 1, e = 0;
    for (let x = 0; x <= 110; x++) {
      const qx = x < 5 ? q[x] : Math.min(1, 1 - Math.exp(-(A + midB * Math.exp(g * (x + 0.5)))));
      const d = l * qx;
      e += x === 0 ? l - 0.85 * d : l - 0.5 * d;
      l -= d;
    }
    if (e > e0) lo = m; else hi = m;
    B = midB;
  }
  const qf = new Float64Array(111);
  qf[0] = q0;
  for (let i = 1; i <= 4; i++) qf[i] = qc[i - 1];
  for (let x = 5; x <= 110; x++) {
    qf[x] = x === 110 ? 1 : Math.min(1, 1 - Math.exp(-(A + B * Math.exp(g * (x + 0.5)))));
  }
  const l = new Float64Array(112);
  l[0] = 1;
  for (let x = 0; x <= 110; x++) l[x + 1] = l[x] * (1 - qf[x]);
  const res = { q: qf, l, e0 };
  LT_CACHE.set(key, res);
  return res;
}

export function pDie(age, c, sex, health = 65, smoker = false) {
  if (age < 0) return 0;
  if (age >= 108) return 1;
  const lt = lifeTable(c, sex);
  if (age === 0) return lt.q[0];
  if (lt.l[age] === 0) return 1;
  let base = Math.max(0, Math.min(0.95, 1 - lt.l[age + 1] / lt.l[age]));
  // Modulate slightly by personal health & smoking
  if (health < 35) base *= 1.35;
  else if (health > 80) base *= 0.82;
  if (smoker && age >= 40) base *= 1.25;
  return Math.min(0.95, base);
}

const CAUSE_LABELS = {
  perinatal: {i18nKey:'data.c0228', en: 'Perinatal complications', zh: '围产期并发症', tw: '圍產期併發症' },
  congenital: {i18nKey:'data.c0229', en: 'Congenital condition', zh: '先天性疾病', tw: '先天性疾病' },
  infection: {i18nKey:'data.c0230', en: 'Infectious disease', zh: '感染性疾病', tw: '感染性疾病' },
  accident: {i18nKey:'data.c0231', en: 'Road / accidental injury', zh: '意外与交通事故', tw: '意外與交通事故' },
  malaria: {i18nKey:'data.c0232', en: 'Malaria', zh: '疟疾', tw: '瘧疾' },
  cancer: {i18nKey:'data.c0233', en: 'Cancer', zh: '恶性肿瘤', tw: '惡性腫瘤' },
  heart: {i18nKey:'data.c0234', en: 'Ischaemic heart disease', zh: '心血管疾病', tw: '心血管疾病' },
  stroke: {i18nKey:'data.c0235', en: 'Stroke', zh: '脑卒中', tw: '腦中風' },
  respiratory: {i18nKey:'data.c0236', en: 'Chronic respiratory disease (COPD)', zh: '慢性呼吸系统疾病', tw: '慢性呼吸系統疾病' },
  diabetes: {i18nKey:'data.c0237', en: 'Diabetes & kidney complications', zh: '糖尿病及肾脏并发症', tw: '糖尿病及腎臟併發症' },
  conflict: {i18nKey:'data.c0238', en: 'Conflict & violence', zh: '冲突与暴力', tw: '衝突與暴力' },
  old_age: {i18nKey:'data.c0239', en: 'Natural frailty in old age', zh: '高龄自然衰竭', tw: '高齡自然衰竭' }
};

export function pickCause(life, rng) {
  const age = life.age;
  const c = life.country;
  let w;
  if (age < 1) w = { perinatal: 50, congenital: 22, infection: 18, accident: 10 };
  else if (age < 5) w = { infection: 40, accident: 25, congenital: 15, malaria: (c.mal || 0) * 18 + 2 };
  else if (age < 18) w = { accident: 36, infection: 22, cancer: 14, conflict: (c.war || 0) * 6 + 4 };
  else if (age < 45) w = { accident: 28, heart: 18, cancer: 18, infection: 12, conflict: (c.war || 0) * 5 + (c.hom || 0) * 0.6 };
  else if (age < 70) w = { cancer: 30, heart: 28, stroke: 14, respiratory: 10, diabetes: 10, accident: 8 };
  else w = { heart: 32, cancer: 22, stroke: 16, respiratory: 12, diabetes: 9, old_age: 9 };

  if (c.road > 15 && w.accident) w.accident *= c.road / 15;
  if (life.smoker && w.cancer) { w.cancer *= 1.35; if (w.respiratory) w.respiratory *= 1.6; }
  const keys = Object.keys(w);
  const total = keys.reduce((s, k) => s + Math.max(0.01, w[k]), 0);
  let r = rng() * total;
  let chosen = keys[0];
  for (const k of keys) {
    r -= Math.max(0.01, w[k]);
    if (r <= 0) { chosen = k; break; }
  }
  const pct = Math.max(4, Math.min(48, Math.round((w[chosen] / total) * 100)));
  return { id: chosen, labels: CAUSE_LABELS[chosen], regionSharePct: pct };
}

function poolForCountry(c) {
  if (['CHN', 'TWN', 'HKG', 'MAC', 'SGP'].includes(c.id)) return 'zh';
  if (c.id === 'JPN') return 'ja';
  if (c.id === 'KOR' || c.id === 'PRK') return 'ko';
  if (['IND', 'NPL', 'LKA', 'BGD', 'BTN'].includes(c.id)) return 'in';
  if (c.region === 'mena' || ['PAK', 'AFG', 'IDN', 'MYS', 'SOM', 'SDN'].includes(c.id)) return 'ar';
  if (c.region === 'ssa') return 'af';
  if (c.region === 'lac' || ['ESP', 'PRT'].includes(c.id)) return 'es';
  if (['USA', 'GBR', 'CAN', 'AUS', 'NZL', 'IRL'].includes(c.id)) return 'en';
  return 'eu';
}

export function randomPersonName(c, sex, rng, locale) {
  const poolKey = poolForCountry(c);
  const pool = NAME_POOLS[poolKey] || NAME_POOLS.en;
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  if (poolKey === 'zh') {
    const useLatin = locale && !locale.startsWith('zh');
    if (useLatin) {
      const last = pick(pool.enLast);
      const first = pick(sex === 'F' ? pool.enF : pool.enM);
      return `${last} ${first}`;
    }
    return pick(pool.last) + pick(sex === 'F' ? pool.F : pool.M);
  }
  const first = pick(sex === 'F' ? pool.F : pool.M);
  const last = pick(pool.last);
  return `${first} ${last}`;
}

function parseReligion(c, rng) {
  const rel = c.rel || 'N100';
  const map = {
    C: {i18nKey:'data.c0240', code: 'C', en: 'Christianity', zh: '基督教', tw: '基督教' },
    M: {i18nKey:'data.c0241', code: 'M', en: 'Islam', zh: '伊斯兰教', tw: '伊斯蘭教' },
    H: {i18nKey:'data.c0242', code: 'H', en: 'Hinduism', zh: '印度教', tw: '印度教' },
    B: {i18nKey:'data.c0243', code: 'B', en: 'Buddhism', zh: '佛教', tw: '佛教' },
    N: {i18nKey:'data.c0244', code: 'N', en: 'No religion / secular', zh: '无宗教信仰', tw: '無宗教信仰' },
    O: {i18nKey:'data.c0245', code: 'O', en: 'Local / folk traditions', zh: '传统民俗信仰', tw: '傳統民俗信仰' }
  };
  const parts = [...rel.matchAll(/([A-Z])(\d+)/g)].map(m => ({ code: m[1], w: Number(m[2]) }));
  if (!parts.length) return map.N;
  const total = parts.reduce((s, p) => s + p.w, 0);
  let r = rng() * total;
  for (const p of parts) {
    r -= p.w;
    if (r <= 0) return map[p.code] || map.N;
  }
  return map[parts[0].code] || map.N;
}

export function chooseCountryIndex(countries, birthMode, rng) {
  const weights = countries.map(c => Math.max(1, birthMode === 'all' ? (c.pop || 1) : (c.births || 1)));
  const total = weights.reduce((s, w) => s + w, 0);
  let r = rng() * total;
  for (let i = 0; i < countries.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return 0;
}

export function createNewLife({ countries, options = {}, seedCode = null, locale = 'en' }) {
  const parsed = parseSeed(seedCode);
  const seed = parsed ? parsed.seed : (options.seed ?? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0));
  // D1 and old S2 links keep their original RNG sequence. In S3 a replay
  // skips era/country draws without changing anyone in the household or cohort.
  const selectionRng = makeRng(seed);
  const legacySeed = parsed && seedCode.startsWith('S2.');
  const rng = legacySeed || parsed?.isDaily ? selectionRng : makeRng(hashStr(`S3:identity:${seed >>> 0}`));
  if (parsed?.isDaily) options = { length: options.length, currency: options.currency, gentler: false, autoLeaning: 'balanced' };

  const era = parsed ? parsed.era : (options.era || 'now');
  const birthMode = parsed ? parsed.birthMode : (options.birthMode || 'baby');
  let birthYear = parsed ? parsed.year : 2026;
  if (!parsed) {
    if (era === 'past') birthYear = Number(options.pastYear || 1980);
    else if (era === 'future') birthYear = 2050 + Math.floor(selectionRng() * 31);
    else if (era === 'any') birthYear = 1950 + Math.floor(selectionRng() * 130);
    else birthYear = 2026;
  }

  let countryIndex = parsed && !parsed.isDaily ? Math.min(countries.length - 1, Math.max(0, parsed.countryIndex)) : -1;
  if (countryIndex < 0 && options.forcedCountryId) {
    countryIndex = countries.findIndex(c => c.id === options.forcedCountryId || c.slug === options.forcedCountryId);
  }
  if (countryIndex < 0) countryIndex = chooseCountryIndex(countries, birthMode, selectionRng);

  const rawCountry = countries[countryIndex];
  const country = eraAdjustedCountry(rawCountry, birthYear);
  const sex = rng() < 0.51 ? 'M' : 'F';
  const name = randomPersonName(country, sex, rng, locale);
  const birthMonth = 1 + Math.floor(rng() * 12);
  const urban = rng() * 100 < (country.urb || 50);
  const quintile = 1 + Math.floor(rng() * 5);
  const religion = parseReligion(country, rng);

  const occPool = OCCUPATIONS.filter(o => o.tiers.includes(quintile));
  const pickOcc = () => occPool[Math.floor(rng() * occPool.length)] || OCCUPATIONS[0];
  const motherAge = 20 + Math.floor(rng() * 14);
  const fatherAge = motherAge + 1 + Math.floor(rng() * 6);
  const mother = { name: randomPersonName(country, 'F', rng, locale), age: motherAge, job: pickOcc(), alive: true, closeness: 70 + Math.floor(rng() * 25) };
  const father = { name: randomPersonName(country, 'M', rng, locale), age: fatherAge, job: pickOcc(), alive: true, closeness: 62 + Math.floor(rng() * 28) };

  const siblingsCount = Math.min(5, Math.max(0, Math.round(((country.tfr || 2.1) - 1) * (0.5 + rng()))));
  const siblings = [];
  for (let i = 0; i < siblingsCount; i++) {
    const sSex = rng() < 0.5 ? 'M' : 'F';
    siblings.push({ name: randomPersonName(country, sSex, rng, locale), sex: sSex, age: 1 + Math.floor(rng() * 11), alive: true, older: true });
  }

  const hobby = HOBBIES[Math.floor(rng() * HOBBIES.length)];
  const temperament = TEMPERAMENTS[Math.floor(rng() * TEMPERAMENTS.length)];
  const aptitudes = {};
  for (const a of APTITUDE_KEYS) aptitudes[a.id] = 15 + Math.floor(rng() * 81);

  const peers = [];
  for (let i = 0; i < 4; i++) {
    const pIdx = chooseCountryIndex(countries, birthMode, rng);
    const pCountry = eraAdjustedCountry(countries[pIdx], birthYear);
    const pSex = rng() < 0.5 ? 'M' : 'F';
    peers.push({
      id: i,
      name: randomPersonName(pCountry, pSex, rng, locale),
      sex: pSex,
      country: pCountry,
      alive: true,
      deathAge: null,
      cause: null,
      status: {i18nKey:'data.c0246', en: 'early childhood', zh: '幼年期', tw: '幼年期' },
      job: null
    });
  }

  const baseHealth = Math.round(62 + quintile * 3 + (country.le - 65) * 0.25 + (rng() * 12 - 6));
  const life = {
    version: 2,
    id: `${rawCountry.id}-${birthYear}-${seed.toString(36).slice(0, 5)}`,
    seed,
    seedCode: parsed?.isDaily || legacySeed ? seedCode.trim() : encodeSeed({ seed, countryIndex, era, year: birthYear, birthMode }),
    isDaily: !!parsed?.isDaily, dailyDate: parsed?.dailyDate || null, dailyAutoUsed: false,
    tracks: { academic: 0, hustle: 0, craft: 0, family: 0, wander: 0, risk: 0 },
    storyQueue: [],
    activeArcTag: null,

    causalFlags: {}, causalHistory: [], birthCountry: null, emigrated: false,
    generation: 1, familyLineId: null, parentSummary: null, pendingInheritance: null,
    era,
    birthMode,
    birthYear,
    birthMonth,
    age: 0,
    sex,
    name,
    urban,
    quintile,
    religion,
    country: country,
    rawCountryId: rawCountry.id,
    countryIndex,
    mother,
    father,
    siblings,
    spouse: null,
    children: [],
    grandchildren: 0,
    pet: null,
    friends: [{ name: randomPersonName(country, sex, rng, locale), closeness: 68 }],
    peers,
    education: 0, // 0 none, 1 primary, 2 secondary, 3 university
    inSchool: false,
    job: null,
    jobTier: 1,
    retired: false,
    migrated: false,
    businessOwner: false,
    incomeMul: 1,
    annualIncome: 0,
    belongings: [],
    hobby: { ...hobby, level: 1 },
    temperament,
    temperamentSettled: false,
    aptitudes,
    focus: 'balance',
    investStrategy: 'savings',
    lifestyles: ['modest'],
    smoker: false,
    stats: {
      health: clamp(baseHealth, 35, 95),
      happy: clamp(55 + quintile * 3 + Math.round(rng() * 14 - 7), 30, 92),
      knowledge: clamp(12 + Math.round(rng() * 12), 5, 40),
      social: clamp(52 + siblingsCount * 3 + Math.round(rng() * 12 - 6), 30, 92),
      netAssets: 0
    },
    statHistory: [], // { age, health, happy, knowledge, social, netAssets, income, worldRank }
    aroundYou: {i18nKey:'data.c0247', en: 'Mild season. Local prices steady.', zh: '气候平稳，本地物价如常。', tw: '氣候平穩，本地物價如常。' },
    log: [],
    bookmarks: [],
    thoughts: [],
    decisions: [],
    askedDecisions: [],
    askedPauses: [],
    badges: new Set(['first_life']),
    options: {
      gentler: !!options.gentler,
      classroom: !!options.classroom,
      length: options.length || '30min',
      autoShowDecisions: options.autoShowDecisions !== false,
      autoLeaning: options.autoLeaning || 'balanced',
      currency: options.currency || 'USD',
      homeCountryId: options.homeCountryId || null
    },
    usedEventIds: [],
    arcs: { chronicStage: 0, debtLeft: 0, ventureStep: 0, themeDone: false },
    missedSchool: false,
    dailyTheme: parsed?.isDaily ? getDailyTheme(new Date(`${parsed.dailyDate.slice(0,4)}-${parsed.dailyDate.slice(4,6)}-${parsed.dailyDate.slice(6,8)}T00:00:00Z`)) : getDailyTheme(),
    themeYears: 0,
    died: false,
    cause: null,
    survivalPct: 100,
    grain: null,
    inheritance: null,
    rngCalls: 0
  };

  recordSnapshot(life);
  life.log.push({
    age: 0,
    year: birthYear,
    kind: 'birth',
    text: formatBirthSummary(life, locale),
    deltas: null,
    source: 'UN WPP 2024'
  });

  return hydrateLife(life);
}

function formatBirthSummary(life, locale) {
  const cName = countryDisplayName(life.country, locale);
  return tSim('ui.birthSummary',{month:life.birthMonth,year:life.birthYear,place:tSim(life.urban?'ui.urbanHome':'ui.ruralHome'),country:cName,tier:life.quintile,siblings:life.siblings.length});
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
}

// Routine gains taper above 55. Peaks above 80 need upkeep. Losses and explicit
// decisions retain their full weight, as does health (used by the mortality model).
function yearlyStat(current, change) {
  if (change < 0) return clamp(current + change, 5, 100);
  const gain = change * Math.min(1, (100 - current) / 45);
  const upkeep = Math.max(0, current - 80) / 10;
  return clamp(current + gain - upkeep, 5, 100);
}

function recordSnapshot(life) {
  const worldMean = 14000;
  const worldRank = life.annualIncome <= 0
    ? Math.max(5, life.quintile * 15)
    : Math.min(99, Math.max(5, Math.round(100 * (1 - Math.exp(-life.annualIncome / worldMean)))));
  life.statHistory.push({
    age: life.age,
    health: life.stats.health,
    happy: life.stats.happy,
    knowledge: life.stats.knowledge,
    social: life.stats.social,
    netAssets: life.stats.netAssets,
    income: life.annualIncome,
    worldRank
  });
}

export function fiveYearDelta(life, key) {
  const h = life.statHistory;
  if (h.length < 2) return 0;
  const back = h[Math.max(0, h.length - 6)];
  return Math.round(life.stats[key] - back[key]);
}

function stepPeers(life, rng, locale) {
  const age = life.age;
  let peerAlert = false;
  for (const p of life.peers) {
    if (!p.alive) continue;
    if (rng() < pDie(age, p.country, p.sex, 65, false)) {
      peerAlert = true;
      p.alive = false;
      p.deathAge = age;
      p.cause = pickCause({ age, country: p.country, smoker: false }, rng);
      p.status = {i18nKey:'data.c0248',vars:{v0:(age),v1:(locText(p.cause.labels,locale))},
        en: `Passed away at ${age} (${p.cause.labels.en.toLowerCase()})`,
        zh: `${age} 岁时因「${p.cause.labels.zh}」离世`,
        tw: `${age} 歲時因「${p.cause.labels.tw}」離世`
      };
      continue;
    }
    if (age === 4) p.status = {i18nKey:'data.c0249', en: 'Learning words and exploring the yard', zh: '蹒跚学步、念着最初的词', tw: '蹣跚學步、唸著最初的詞' };
    else if (age === 6) p.status = p.country.eys < 9 && rng() < 0.35
      ? {i18nKey:'data.c0250', en: 'Helping around home while neighbors start school', zh: '留在家里分担零活，还没进学堂', tw: '留在家裡分擔零活，還沒進學堂' }
      : {i18nKey:'data.c0251', en: 'Started primary school nearby with a worn satchel', zh: '背上旧书包在附近读起了小学', tw: '揹上舊書包在附近讀起了小學' };
    else if (age === 14) p.status = p.country.ppp > 18000
      ? {i18nKey:'data.c0252', en: 'Preparing exams and spending weekends with friends', zh: '忙着备考升学，也和死党在周末闲逛', tw: '忙著備考升學，也和好友在週末閒晃' }
      : {i18nKey:'data.c0253', en: 'Apprenticing and balancing study with chores', zh: '边做学徒或农活边抽空看书', tw: '邊做學徒或農活邊抽空看書' };
    else if (age === 18) p.status = rng() < 0.4
      ? {i18nKey:'data.c0254', en: 'Boarded a long bus to a bigger city looking for work', zh: '坐长途车前往大城市寻一份工', tw: '搭長途車前往大城市找份工作' }
      : {i18nKey:'data.c0255', en: 'Entered trade college or started local apprenticeship', zh: '进当地技校或跟着师傅学门手艺', tw: '進當地技校或跟著師傅學門手藝' };
    else if (age === 22) {
      peerAlert = true;
      const occ = OCCUPATIONS[Math.floor(rng() * OCCUPATIONS.length)];
      p.job = occ;
      p.status = {i18nKey:'data.c0256',vars:{v0:(locText(occ,locale))},
        en: `Earned first steady paycheck as a ${occ.en.toLowerCase()}`,
        zh: `作为${occ.zh}站稳了脚跟、开始自己攒钱`,
        tw: `作為${occ.tw}站穩了腳跟、開始自己存錢`
      };
    } else if (age === 29 && rng() < 0.72) {
      p.status = {i18nKey:'data.c0257', en: 'Settled into family life and welcomed a first child', zh: '成家并迎来第一个孩子，忙着奶粉和房租', tw: '成家並迎來第一個孩子，忙著照顧一家人' };
    } else if (age === 45) {
      p.status = {i18nKey:'data.c0258',vars:{v0:(p.job ? locText(p.job,locale) : tSim('ui.worker'))}, en: `Midlife routine as ${p.job ? p.job.en.toLowerCase() : 'worker'}, guiding teenage kids`, zh: `步入中年，作为${p.job ? p.job.zh : '打工人'}扛起全家开销`, tw: `步入中年，作為${p.job ? p.job.tw : '工作者'}扛起全家開銷` };
    } else if (age === 58) {
      p.status = {i18nKey:'data.c0259', en: 'Sending elder children off into adulthood, pacing health', zh: '送走渐渐成年的子女，开始多注意体检和睡眠', tw: '送走漸漸成年的子女，開始多注意健檢和睡眠' };
    } else if (age === 68) {
      p.status = {i18nKey:'data.c0260', en: 'Stepping back into slower mornings and porch tea', zh: '退下来过着安稳清闲的晚年，常去公园溜达', tw: '退下來過著安穩清閒的晚年，常去公園散步' };
    }
  }
  return peerAlert;
}

export function marryProtagonist(life, rng, locale) {
  if (life.spouse) return;
  const sSex = life.sex === 'M' ? 'F' : 'M';
  const occ = OCCUPATIONS[Math.floor(rng() * OCCUPATIONS.length)];
  life.spouse = {
    name: randomPersonName(life.country, sSex, rng, locale),
    sex: sSex,
    age: Math.max(18, life.age + Math.floor(rng() * 5) - 2),
    job: occ,
    alive: true,
    closeness: 82
  };
}

function advanceArcs(life, rng, locale, deltas) {
  const isZh = locale === 'zh-cn' || locale === 'zh-tw';
  const year = life.birthYear + life.age;
  const arcs = life.arcs || (life.arcs = {});

  // Companion pet arc
  if (life.pet?.alive) {
    life.pet.age += 1;
    if (life.pet.age >= 11 && rng() < 0.28) {
      life.pet.alive = false;
      deltas.happy -= 7;
      life.log.push({ age: life.age, year, kind: 'loss', text: tSim('ui.c0221',{v0:(life.pet.name)}), deltas: { happy: -7 }, source: 'Companion' });
    } else if (life.pet.age === 4 && rng() < 0.5) {
      deltas.happy += 2;
      life.log.push({ age: life.age, year, kind: 'life', text: tSim('ui.c0222',{v0:(life.pet.name)}), deltas: { happy: 2 }, source: 'Companion' });
    }
  }

  // Student loan payoff arc
  if (arcs.debtLeft > 0 && life.age >= 22 && life.annualIncome > 0) {
    const pay = Math.min(arcs.debtLeft, Math.max(120, Math.round(life.annualIncome * 0.12)));
    arcs.debtLeft -= pay;
    deltas.netAssets -= pay;
    if (arcs.debtLeft <= 0) {
      deltas.happy += 6;
      life.log.push({ age: life.age, year, kind: 'milestone', text: tSim('ui.c0223',null), deltas: { happy: 6 }, source: 'Personal Finance' });
    }
  }

  // Small business / venture multi-year arc
  if (life.businessOwner && arcs.ventureStep >= 1 && arcs.ventureStep < 3 && rng() < 0.25) {
    arcs.ventureStep += 1;
    if (arcs.ventureStep === 2) {
      life.incomeMul *= 1.08;
      life.log.push({ age: life.age, year, kind: 'milestone', text: tSim('ui.c0224',null), deltas: { happy: 5 }, source: 'Small Enterprise' });
    } else {
      deltas.netAssets += Math.round((life.country.ppp || 5000) * 0.25);
      life.log.push({ age: life.age, year, kind: 'milestone', text: tSim('ui.c0225',null), deltas: { happy: 6, social: 3 }, source: 'Small Enterprise' });
    }
  }

  // Progressive chronic health arc in later adulthood
  if (life.age >= 52 && arcs.chronicStage < 2 && (life.stats.health < 52 || life.smoker) && rng() < 0.16) {
    arcs.chronicStage += 1;
    const managed = life.focus === 'healthcare' || life.lifestyles.includes('insurance');
    if (arcs.chronicStage === 1) {
      deltas.health -= managed ? 2 : 5;
      life.log.push({ age: life.age, year, kind: 'life', text: tSim('ui.c0226',null), deltas: { health: managed ? -2 : -5 }, source: 'Clinical Symptom' });
    } else {
      deltas.health -= managed ? 2 : 6;
      life.log.push({ age: life.age, year, kind: 'loss', text: textSim(managed ? 'A clinic check diagnosed borderline blood pressure, well controlled with routine pills.' : 'A chronic heart/lung condition forced slower afternoons and daily prescriptions.'), deltas: { health: managed ? -2 : -6 }, source: 'WHO NCD Monitor' });
    }
  }

  // Lifelong friend update
  const fr = life.friends?.[0];
  if (fr && [19, 34, 56].includes(life.age)) {
    fr.closeness = clamp(fr.closeness + (life.focus === 'family' ? 8 : -4), 25, 98);
    if (life.age === 34) {
      life.log.push({ age: life.age, year, kind: 'life', text: tSim('ui.c0227',{v0:(fr.name)}), deltas: { happy: 3, social: 4 }, source: 'Lifelong Friend' });
    }
  }

  // Today's theme tracking + single authentic vignette
  const tId = life.dailyTheme?.id || 'poverty';
  const matches = (tId === 'poverty' && life.quintile <= 2) || (tId === 'education' && life.inSchool) || (tId === 'work' && !!life.job) || (tId === 'family' && (life.spouse || life.children.length)) || (tId === 'health' && life.age >= 45) || ['water', 'roads', 'kindness', 'memory'].includes(tId);
  if (matches) life.themeYears = (life.themeYears || 0) + 1;
  if (!arcs.themeDone && life.age >= 24 && life.age <= 42 && rng() < 0.22) {
    const tm = getThemeMoment(tId, locale);
    if (tm) { arcs.themeDone = true; life.log.push({ age: life.age, year, kind: 'milestone', text: tm, deltas: { happy: 2 }, source: `Theme: ${locText(life.dailyTheme, locale)}` }); }
  }
}

export function stepYear(life, locale = 'en', homeCountry = null) {
  if (life.died) return { died: true, pause: null, decision: null };
  hydrateLife(life);
  life.rngCalls = (life.rngCalls || 0) + 1;
  life.age += 1;
  const age = life.age;
  life.storyQueue = life.storyQueue.filter(q => age <= q.maxAge);
  const stream = tag => makeRng(hashStr(`${life.seed}:${age}:${tag}`));
  const rngFamily=stream('family'), rngWork=stream('work'), rngArcs=stream('arcs'), rngPeers=stream('peers'), rngDeath=stream('mortality'), rngEvent=stream('event');
  const c = life.country;
  const deltas = { health: 0, happy: 0, knowledge: 0, social: 0, netAssets: 0 };
  let inheritedThisYear = 0;

  // Age family & check elder parents mortality
  for (const parent of [life.mother, life.father]) {
    if (parent.alive) {
      parent.age += 1;
      const year = life.birthYear + age;
      // Legacy saves recorded age alone. Known dates take precedence over
      // random mortality, even for an early death before the age-50 gate.
      const died = Number.isInteger(parent.legacyDeathYear) ? year >= parent.legacyDeathYear
        : Number.isInteger(parent.legacyDeathAge) ? parent.age >= parent.legacyDeathAge
        : year > (parent.legacyAliveThrough || 0) && parent.age > 50 &&
          rngFamily() < pDie(parent.age, c, parent === life.mother ? 'F' : 'M', 60, false);
      if (died) {
        parent.alive = false;
        parent.deathYear = year;
        if (Number.isInteger(parent.legacyDeathAge)) parent.age = parent.legacyDeathAge;
        const who = parent === life.mother
          ? tSim('ui.mother')
          : tSim('ui.father');
        life.log.push({
          age,
          year: life.birthYear + age,
          kind: 'loss',
          text: tSim('ui.parentDeath',{who,name:parent.name,age:parent.age}),
          deltas: { happy: -8 },
          source: 'Family'
        });
        deltas.happy -= 8;
      }
    }
  }
  if (life.spouse?.alive) {
    life.spouse.age += 1;
    if (life.spouse.age > 55 && rngFamily() < pDie(life.spouse.age, c, life.spouse.sex, 65, false)) {
      life.spouse.alive = false;
      life.spouse.deathYear = life.birthYear + age;
      deltas.happy -= 12;
      life.log.push({
        age,
        year: life.birthYear + age,
        kind: 'loss',
        text: tSim('ui.spouseDeath',{name:life.spouse.name,age:life.spouse.age}),
        deltas: { happy: -12 },
        source: 'Family'
      });
    }
  }
  life.children.forEach(ch => { if (ch.alive) ch.age += 1; });

  // Temperament settles at age 5
  if (age === 5) life.temperamentSettled = true;

  // Auto school/work transitions
  if (age === 6 && life.education === 0 && (c.eys || 10) >= 6) {
    life.education = 1;
    life.inSchool = true;
  }
  if (age === 18 && life.inSchool && life.education < 3) life.inSchool = false;
  if (age === 22 && life.education === 3 && life.inSchool) life.inSchool = false;
  if (age >= 18 && !life.inSchool && !life.job && age < 63) {
    const tier = clamp(Math.round((life.quintile + life.education) / 2), 1, 5);
    const pool = OCCUPATIONS.filter(o => o.tiers.includes(tier) && o.id !== 'homemaker');
    life.job = pool[Math.floor(rngWork() * pool.length)] || OCCUPATIONS[1];
    life.jobTier = tier;
  }
  if (age >= 63 && !life.retired && life.job) {
    life.retired = true;
    life.log.push({
      age,
      year: life.birthYear + age,
      kind: 'milestone',
      text: tSim('ui.retired'),
      deltas: { happy: 4, health: 2 },
      source: 'ILO'
    });
  }

  if (life.pendingInheritance && age >= life.pendingInheritance.unlockAge) {
    const inheritance = life.pendingInheritance;
    life.pendingInheritance = null;
    inheritedThisYear = inheritance.amount;
    deltas.netAssets += inheritance.amount;
    life.log.push({age, year:life.birthYear+age, kind:'milestone', source:'Family Legacy', text: tSim('ui.inheritanceArrived',{name:inheritance.fromName})});
  }
  // Annual income & living cost
  const focusDef = FOCUS_OPTIONS.find(f => f.id === life.focus) || FOCUS_OPTIONS[0];
  if (age >= 18 && life.job && !life.retired) {
    const basePpp = (c.ppp || 5000) * (0.45 + life.jobTier * 0.28) * (life.education === 3 ? 1.35 : life.education === 2 ? 1.1 : 0.85);
    const focusMul = focusDef.incomeMul || 1;
    life.annualIncome = Math.round(basePpp * life.incomeMul * focusMul);
    const spouseInc = life.spouse?.alive ? Math.round(life.annualIncome * 0.45) : 0;
    const livingRatio = Math.max(0.55, Math.min(0.95, 0.84 - (focusDef.saveBoost || 0) - life.quintile * 0.02));
    const netSave = Math.round((life.annualIncome + spouseInc) * (1 - livingRatio));
    deltas.netAssets += netSave;
  } else if (life.retired) {
    life.annualIncome = Math.round((c.ppp || 5000) * 0.35);
    deltas.netAssets -= Math.round((c.ppp || 5000) * 0.06);
  }

  // Apply Focus effects
  const focusYears = life.focusYears ??= {};
  focusYears[focusDef.id] = (focusYears[focusDef.id] || 0) + 1;
  if (focusDef.delta) {
    for (const [k, v] of Object.entries(focusDef.delta)) deltas[k] = (deltas[k] || 0) + v;
  }
  if (focusDef.hobby && rngWork() < 0.35 && life.hobby.level < 10) life.hobby.level += 1;

  // Apply Ways of Living
  for (const wId of life.lifestyles) {
    const w = WAYS_OF_LIVING.find(x => x.id === wId);
    if (!w) continue;
    if (w.health) deltas.health += w.health * 0.5;
    if (w.happy) deltas.happy += w.happy * 0.5;
    if (w.social) deltas.social += w.social * 0.5;
    if (life.stats.netAssets > 200) deltas.netAssets -= Math.round(life.stats.netAssets * w.costPct * 0.4);
  }

  // Investment return
  if (life.stats.netAssets > 100) {
    const inv = INVEST_OPTIONS.find(i => i.id === life.investStrategy) || INVEST_OPTIONS[0];
    const ret = inv.realReturn + (rngWork() - 0.5) * 2 * inv.vol;
    deltas.netAssets += Math.round(life.stats.netAssets * ret);
  }

  // Natural aging health drift
  if (age > 55) deltas.health -= 0.7 + (age - 55) * 0.05;
  if (age >= 18 && !life.belongings.includes('phone') && (c.net || 30) > 25 && rngWork() < 0.25) {
    life.belongings.push('phone');
  }

  // Natural parenthood chance if married
  if (life.spouse?.alive && age >= 23 && age <= 41 && life.children.length < 3 && rngFamily() < 0.14) {
    const cSex = rngFamily() < 0.5 ? 'M' : 'F';
    const child = { name: randomPersonName(c, cSex, rngFamily, locale), sex: cSex, age: 0, alive: true };
    life.children.push(child);
    deltas.happy += 7;
    deltas.social += 4;
    life.log.push({
      age,
      year: life.birthYear + age,
      kind: 'milestone',
      text: tSim('ui.childBorn',{name:child.name}),
      deltas: { happy: 7, social: 4 },
      source: 'Family'
    });
  }
  if (life.children.some(ch => ch.age >= 26) && age >= 54 && rngFamily() < 0.08 && life.grandchildren < 6) {
    life.grandchildren += 1;
    addBadge(life, 'grandparent');
  }

  life.aroundYou = pickAroundPulse(life, rngEvent);
  advanceArcs(life, rngArcs, locale, deltas);

  // Step 4 same-second peers
  const peerAlert = stepPeers(life, rngPeers, locale);

  // Mortality check
  const deathProb = pDie(age, c, life.sex, life.stats.health, life.smoker);
  if (rngDeath() < deathProb) {
    // A transfer already unlocked this year must also appear in a fatal year's estate.
    life.stats.netAssets += inheritedThisYear;
    finishLife(life, rngDeath, locale);
    return { died: true, pause: null, decision: null, peerAlert };
  }

  // Contextual yearly event (~55% chance when no major milestone logged this year)
  const hadMajor = life.log.some(e => e.age === age);
  if (!hadMajor && (age <= 4 || rngEvent() < 0.58)) {
    const evt = generateYearlyEvent(life, locale, rngEvent);
    if (evt) {
      if (evt.hobbyBoost && life.hobby.level < 10) life.hobby.level += 1;
      for (const [k, v] of Object.entries(evt.delta || {})) deltas[k] = (deltas[k] || 0) + v;
      life.log.push({
        age,
        year: life.birthYear + age,
        kind: 'life',
        text: evt.text,
        deltas: evt.delta,
        source: evt.source
      });
    }
  }

  // Apply net deltas
  life.stats.health = clamp(life.stats.health + deltas.health, 5, 100);
  life.stats.happy = yearlyStat(life.stats.happy, deltas.happy);
  life.stats.knowledge = yearlyStat(life.stats.knowledge, deltas.knowledge);
  life.stats.social = yearlyStat(life.stats.social, deltas.social);
  life.stats.netAssets = Math.round(life.stats.netAssets + deltas.netAssets);

  if (life.hobby.level >= 7) addBadge(life, 'hobby_master');
  if (age >= 95) addBadge(life, 'centenarian');
  recordSnapshot(life);

  const decision = buildBigDecisions(life, locale, rngEvent);
  const pause = decision ? null : buildMilestonePause(life, homeCountry, locale);
  return { died: false, decision, pause, peerAlert };
}

export function resolveDecision(life, decision, optionIndex, locale = 'en', autoChosen = false, inputText = '', countries = null) {
  hydrateLife(life);
  if(life.askedDecisions.includes(decision.id))return {ok:false,alreadyResolved:true};
  let opt = decision.options[optionIndex] || decision.options[0];
  // 若玩家点击了锁定项，直接拒绝；若是自动模式误选锁定项，降级选第一个未锁定项
  if (opt.locked) {
    if (!autoChosen) return { ok: false, locked: true };
    opt = decision.options.find(o => !o.locked) || decision.options[0];
  }

  life.askedDecisions.push(decision.id);
  const rng = makeRng(hashStr(`${life.seed}:${life.age}:dec:${decision.id}`));

  // 若命中的是延迟队列里的续集，移除队列并记入因果履历
  if (decision.queueItem) {
    life.storyQueue = (life.storyQueue || []).filter(q => q.id !== decision.queueItem.id);
    life.causalHistory = life.causalHistory || [];
    life.causalHistory.push({
      sourceAge: decision.queueItem.sourceAge,
      triggerAge: life.age,
      sourceLabel: decision.queueItem.sourceLabel,
      echoTitle: decision.title,
      chosenLabel: opt.label
    });
  } else if (decision.echoFromFx && life.causalFlags?.[decision.echoFromFx]) {
    const src = life.causalFlags[decision.echoFromFx];
    life.causalHistory = life.causalHistory || [];
    life.causalHistory.push({
      sourceAge: src.age,
      triggerAge: life.age,
      sourceLabel: src.label,
      echoTitle: decision.title,
      chosenLabel: opt.label
    });
  }

  const helpers = {
    addBadge: (l, id) => addBadge(l, id),
    recordFx: (l, fxId) => {
      l.causalFlags = l.causalFlags || {};
      l.causalFlags[fxId] = { age: l.age, label: opt.label, decisionId: decision.id };
    },
    marry: (l, r) => marryProtagonist(l, r, locale),
    adoptPet: l => {
      const nm = (inputText || decision.input?.defaultValue || 'Bini').trim().slice(0, 20);
      l.pet = { name: nm, age: 1, alive: true };
    },
    addChild: (l, r) => {
      if (l.children.length < 4) {
        const cSex = r() < 0.5 ? 'M' : 'F';
        l.children.push({ name: randomPersonName(l.country, cSex, r, locale), sex: cSex, age: 0, alive: true });
      }
    },
    emigrate: (l, r) => emigrateProtagonist(l, r, countries, locale)
  };

  // 判定是否带概率检定
  let checkResult = null;
  let activeDelta = opt.delta || {};
  let activeTracks = opt.tracks || null;
  let activeQueue = opt.queue || null;
  let activeEffect = opt.effect || null;
  let outcomeText = '';

  if (opt.check) {
    const chance = evalCheckChance(opt.check, life);
    const checkRng = makeRng(hashStr(`${life.seed}:${life.age}:check:${decision.id}:${opt.id}`));
    const passed = checkRng() < chance;
    checkResult = { passed, chancePct: Math.round(chance * 100) };
    const branch = passed ? opt.onSuccess : opt.onFail;
    if (branch) {
      activeDelta = { ...activeDelta, ...(branch.delta || {}) };
      activeTracks = { ...(activeTracks || {}), ...(branch.tracks || {}) };
      activeQueue = [...(activeQueue || []), ...(branch.queue || [])];
      if (branch.effect) activeEffect = branch.effect;
      outcomeText = branch.text || '';
    }
  }

  if (activeEffect) activeEffect(life, rng, helpers);
  applyTracks(life, activeTracks);
  enqueueStorylets(life, activeQueue, opt.label, decision.id);

  for (const [k, v] of Object.entries(activeDelta)) {
    if (k === 'netAssets') life.stats.netAssets = Math.round(life.stats.netAssets + v);
    else if (life.stats[k] !== undefined) life.stats[k] = clamp(life.stats[k] + v, 5, 100);
  }

  const suited = opt.suit?.includes(life.temperament.id);
  const checkTag = checkResult
    ? (checkResult.passed ? ` [✓ ${checkResult.chancePct}%]` : ` [✕ ${checkResult.chancePct}%]`)
    : '';

  life.decisions.push({
    id: decision.id,
    optionId: opt.id,
    age: life.age,
    title: decision.title,
    chosenLabel: opt.label,
    allOptions: decision.options.map(o => o.label),
    suited,
    autoChosen,
    checkResult,
    echoFromFx: decision.echoFromFx || null
  });

  life.log.push({
    age: life.age,
    year: life.birthYear + life.age,
    kind: checkResult ? (checkResult.passed ? 'check-pass' : 'check-fail') : 'decision',
    text: `${decision.title}: ${opt.label}${checkTag}${outcomeText ? ` — ${outcomeText}` : ''}`,
    deltas: activeDelta,
    unchosen: decision.options.filter((_, idx) => idx !== optionIndex).map(o => o.label),
    suited,
    checkResult,
    source: decision.cite
  });

  return { ok: true, checkResult, outcomeText };
}

export function pickAutoOptionIndex(decision, leaning = 'balanced') {
  let bestIdx = 0;
  let bestScore = -999;
  decision.options.forEach((opt, i) => {
    const score = opt.lean?.[leaning] ?? opt.lean?.balanced ?? 1;
    if (score > bestScore) { bestScore = score; bestIdx = i; }
  });
  return bestIdx;
}

export function performSpendAction(life, actionId, locale = 'en') {
  const act = SPEND_ACTIONS.find(a => a.id === actionId);
  if (!act) return { ok: false };
  const rng = makeRng(life.seed + life.age * 991 + life.log.length);
  const scale = Math.max(0.25, (life.country.ppp || 5000) / 15000);
  const cost = Math.round(act.baseCost * scale);
  if (life.stats.netAssets < cost && cost > 200) {
    return { ok: false, reason: tSim('ui.notEnoughSavings') };
  }
  life.stats.netAssets -= cost;
  if (act.health) life.stats.health = clamp(life.stats.health + act.health, 5, 100);
  if (act.happy) life.stats.happy = clamp(life.stats.happy + act.happy, 5, 100);
  if (act.knowledge) life.stats.knowledge = clamp(life.stats.knowledge + act.knowledge, 5, 100);
  if (act.social) life.stats.social = clamp(life.stats.social + act.social, 5, 100);
  if (act.incomeBoost) life.incomeMul *= 1 + act.incomeBoost;
  if (act.business) { life.businessOwner = true; life.incomeMul *= 1.25; addBadge(life, 'entrepreneur'); }
  if (act.matchmake && !life.spouse) marryProtagonist(life, rng, locale);
  if (act.planChild && life.spouse && life.children.length < 4) {
    const cSex = rng() < 0.5 ? 'M' : 'F';
    life.children.push({ name: randomPersonName(life.country, cSex, rng, locale), sex: cSex, age: 0, alive: true });
  }
  const cur = CURRENCIES[life.options?.currency] || CURRENCIES.USD;
  life.log.push({
    age: life.age,
    year: life.birthYear + life.age,
    kind: 'spend',
    text: `${locText(act, locale)} (-${cur.symbol}${Math.round(cost * cur.rate).toLocaleString()})`,
    deltas: { netAssets: -cost, health: act.health || 0, happy: act.happy || 0, knowledge: act.knowledge || 0, social: act.social || 0 },
    source: 'Personal choice'
  });
  return { ok: true, cost };
}

function grainAxes(life) {
  const {academic = 0, hustle = 0, craft = 0, family = 0, wander = 0, risk = 0} = life.tracks || {};
  const years = (...ids) => ids.reduce((total, id) => total + (life.focusYears?.[id] || 0), 0);
  // Cap each long-term influence so a single commitment cannot outweigh
  // every later choice. Tracks already include the effects of skill checks.
  const commitment = (...ids) => Math.min(18, years(...ids) / 2);
  const work = 3 * (hustle - family) + 1.5 * craft + (life.businessOwner ? 6 : 0)
    + commitment('work') - commitment('family', 'help_home', 'service');
  const wind = (life.migrated ? 15 : -15) + 4 * wander - family
    + (life.temperament.id === 'bold' ? 6 : 0) - commitment('family', 'help_home') / 2;
  const turningPoints = life.decisions.reduce((sum, {checkResult}) =>
    sum + (checkResult ? (checkResult.passed ? 4 : 2) : 0), 0);
  const waves = 5 * risk + turningPoints - life.hobby.level
    - commitment('rest', 'hobbies') + commitment('service', 'play');
  // Compare savings to local earning power instead of a fixed USD threshold.
  const reserves = life.stats.netAssets / (life.country.ppp || 5000);
  const tomorrow = 3 * (academic - 2) + clamp((reserves - 25) / 2, -12, 12)
    + commitment('save', 'study', 'healthcare') - commitment('play', 'rest');
  return [work, wind, waves, tomorrow].map(score => clamp(50 + score, 10, 90));
}

export function finishLife(life, rng = makeRng(life.seed + life.age), locale = 'en') {
  life.died = true;
  life.deathYear = life.birthYear + life.age;
  life.cause = pickCause(life, rng);
  const lt = lifeTable(life.country, life.sex);
  life.survivalPct = Math.round((lt.l[Math.min(110, life.age)] || 0) * 100);

  const axes = grainAxes(life);
  const code = axes.map(v => (v >= 50 ? '1' : '0')).join('');
  life.grain = {
    ...(SIXTEEN_GRAINS.find(g => g.code === code) || SIXTEEN_GRAINS[0]),
    axes
  };

  // Inheritance breakdown
  const estate = Math.max(0, life.stats.netAssets);
  const livingKids = life.children.filter(c => c.alive).length;
  const spouseShare = life.spouse?.alive ? (livingKids ? 0.5 : 1) : 0;
  const kidsShare = livingKids ? (1 - spouseShare) : 0;
  const communityShare = spouseShare === 0 && kidsShare === 0 ? 1 : 0;
  life.inheritance = {
    estate,
    spouseAmount: Math.round(estate * spouseShare),
    perChildAmount: livingKids ? Math.round((estate * kidsShare) / livingKids) : 0,
    communityAmount: Math.round(estate * communityShare)
  };

  life.serialId = `${life.rawCountryId}-${life.birthYear}-${String((life.seed % 89999) + 10000)}`;
  // Generate children's adult life outcomes for Record of Death
  for (const ch of life.children) {
    if (!ch.alive) continue;
    if (ch.age < 18) {
      ch.outcome = {i18nKey:'data.c0261',vars:{v0:(ch.age)}, en: `Still growing up (age ${ch.age})`, zh: `正在成长中（${ch.age} 岁）`, tw: `正在成長中（${ch.age} 歲）` };
    } else {
      const occ = OCCUPATIONS[Math.floor(rng() * OCCUPATIONS.length)];
      const moved = rng() < 0.25;
      ch.outcome = {i18nKey:'data.c0262',vars:{v0:(locText(occ,locale)),v1:(moved ? tSim('ui.movedCity') : '')},
        en: `${occ.en}${moved ? ' · moved to a nearby city' : ''}`,
        zh: `${occ.zh}${moved ? ' · 搬到了邻近城市' : ''}`,
        tw: `${occ.tw}${moved ? ' · 搬到了鄰近城市' : ''}`
      };
    }
  }
  if (life.thoughts.length > 0) addBadge(life, 'thoughtful');
  life.funeralText = getFuneralText(life, locale);
  life.log.push({
    age: life.age,
    year: life.deathYear,
    kind: 'death',
    text: tSim('ui.deathLog',{name:life.name,age:life.age,cause:locText(life.cause.labels,locale)}),
    deltas: null,
    source: 'WHO · Regional Mortality'
  });
  recordSnapshot(life);
}

export function serializeLifeSummary(life) {
  return {
    id: life.id,
    serialId: life.serialId,
    seedCode: life.seedCode,
    name: life.name,
    sex: life.sex,
    age: life.age,
    birthYear: life.birthYear,
    deathYear: life.deathYear || life.birthYear + life.age,
    countryId: life.rawCountryId,
    countryNameEn: life.country.name_en,
    countryNameZh: life.country.name_zh,
    region: life.country.region,
    urban: life.urban,
    quintile: life.quintile,
    religion: life.religion,
    job: life.job,
    education: life.education,
    hobby: life.hobby,
    temperament: life.temperament,
    aptitudes: life.aptitudes,
    spouse: life.spouse,
    children: life.children,
    grandchildren: life.grandchildren,
    cause: life.cause,
    survivalPct: life.survivalPct,
    grain: life.grain,
    inheritance: life.inheritance,
    stats: life.stats,
    statHistory: life.statHistory,
    bookmarks: life.bookmarks,
    thoughts: life.thoughts,
    decisions: life.decisions,
    peers: life.peers,
    badges: Array.isArray(life.badges) ? [...life.badges] : life.badges instanceof Set ? [...life.badges] : [],
    causalHistory: life.causalHistory || [], birthCountry: life.birthCountry || null, emigrated: !!life.emigrated,
    generation: life.generation || 1, familyLineId: life.familyLineId || null,
    isDaily: !!life.isDaily, dailyDate: life.dailyDate || null, dailyAutoUsed: !!life.dailyAutoUsed,
    pet: life.pet,
    themeYears: life.themeYears || 0,
    dailyTheme: life.dailyTheme,
    funeralText: life.funeralText || '',
    room: life.room || { wall: 'warm', floor: 'oak', window: 'city', pet: false, plant: true, easel: life.hobby?.id === 'drawing' }
  };
}




function applyTracks(life, deltaTracks) {
  if (!deltaTracks) return;
  life.tracks = life.tracks || { academic: 0, hustle: 0, craft: 0, family: 0, wander: 0, risk: 0 };
  for (const [k, v] of Object.entries(deltaTracks)) {
    if (TRACK_IDS.includes(k)) {
      life.tracks[k] = Math.max(0, Math.min(20, (life.tracks[k] || 0) + Number(v || 0)));
    }
  }
  life.activeArcTag = getDominantTrack(life);
}

function enqueueStorylets(life, queueDefs, sourceLabel, decisionId) {
  if (!Array.isArray(queueDefs) || !queueDefs.length) return;
  life.storyQueue = life.storyQueue || [];
  for (const q of queueDefs) {
    if (!q?.id) continue;
    if (life.storyQueue.some(x => x.id === q.id)) continue;
    life.storyQueue.push({
      id: q.id,
      minAge: life.age + (q.delayMin ?? 3),
      maxAge: life.age + (q.delayMax ?? 14),
      sourceAge: life.age,
      sourceLabel,
      sourceDecisionId: decisionId,
      urgency: q.urgency ?? 100
    });
  }
}

