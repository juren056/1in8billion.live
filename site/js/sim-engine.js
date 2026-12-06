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

export function makeRng(seed) {
  let a = (Number(seed) >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function encodeSeed({ seed, countryIndex, era, year, birthMode }) {
  const eMap = { now: 'n', past: 'p', future: 'f', any: 'a' };
  const m = birthMode === 'all' ? 'a' : 'b';
  return `S2.${(seed >>> 0).toString(36)}.${countryIndex.toString(36)}.${eMap[era] || 'n'}${Number(year || 2026).toString(36)}.${m}`;
}

export function parseSeed(code) {
  if (!code || typeof code !== 'string' || !code.startsWith('S2.')) return null;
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
  perinatal: { en: 'Perinatal complications', zh: '围产期并发症', tw: '圍產期併發症' },
  congenital: { en: 'Congenital condition', zh: '先天性疾病', tw: '先天性疾病' },
  infection: { en: 'Infectious disease', zh: '感染性疾病', tw: '感染性疾病' },
  accident: { en: 'Road / accidental injury', zh: '意外与交通事故', tw: '意外與交通事故' },
  malaria: { en: 'Malaria', zh: '疟疾', tw: '瘧疾' },
  cancer: { en: 'Cancer', zh: '恶性肿瘤', tw: '惡性腫瘤' },
  heart: { en: 'Ischaemic heart disease', zh: '心血管疾病', tw: '心血管疾病' },
  stroke: { en: 'Stroke', zh: '脑卒中', tw: '腦中風' },
  respiratory: { en: 'Chronic respiratory disease (COPD)', zh: '慢性呼吸系统疾病', tw: '慢性呼吸系統疾病' },
  diabetes: { en: 'Diabetes & kidney complications', zh: '糖尿病及肾脏并发症', tw: '糖尿病及腎臟併發症' },
  conflict: { en: 'Conflict & violence', zh: '冲突与暴力', tw: '衝突與暴力' },
  old_age: { en: 'Natural frailty in old age', zh: '高龄自然衰竭', tw: '高齡自然衰竭' }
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
    C: { code: 'C', en: 'Christianity', zh: '基督教', tw: '基督教' },
    M: { code: 'M', en: 'Islam', zh: '伊斯兰教', tw: '伊斯蘭教' },
    H: { code: 'H', en: 'Hinduism', zh: '印度教', tw: '印度教' },
    B: { code: 'B', en: 'Buddhism', zh: '佛教', tw: '佛教' },
    N: { code: 'N', en: 'No religion / secular', zh: '无宗教信仰', tw: '無宗教信仰' },
    O: { code: 'O', en: 'Local / folk traditions', zh: '传统民俗信仰', tw: '傳統民俗信仰' }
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
  const rng = makeRng(seed);

  const era = parsed ? parsed.era : (options.era || 'now');
  const birthMode = parsed ? parsed.birthMode : (options.birthMode || 'baby');
  let birthYear = parsed ? parsed.year : 2026;
  if (!parsed) {
    if (era === 'past') birthYear = Number(options.pastYear || 1980);
    else if (era === 'future') birthYear = 2050 + Math.floor(rng() * 31);
    else if (era === 'any') birthYear = 1950 + Math.floor(rng() * 130);
    else birthYear = 2026;
  }

  let countryIndex = parsed ? Math.min(countries.length - 1, Math.max(0, parsed.countryIndex)) : -1;
  if (countryIndex < 0 && options.forcedCountryId) {
    countryIndex = countries.findIndex(c => c.id === options.forcedCountryId || c.slug === options.forcedCountryId);
  }
  if (countryIndex < 0) countryIndex = chooseCountryIndex(countries, birthMode, rng);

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
      status: { en: 'early childhood', zh: '幼年期', tw: '幼年期' },
      job: null
    });
  }

  const baseHealth = Math.round(62 + quintile * 3 + (country.le - 65) * 0.25 + (rng() * 12 - 6));
  const life = {
    version: 2,
    id: `${rawCountry.id}-${birthYear}-${seed.toString(36).slice(0, 5)}`,
    seed,
    seedCode: encodeSeed({ seed, countryIndex, era, year: birthYear, birthMode }),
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
    aroundYou: { en: 'Mild season. Local prices steady.', zh: '气候平稳，本地物价如常。', tw: '氣候平穩，本地物價如常。' },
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
    dailyTheme: getDailyTheme(),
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

  return life;
}

function formatBirthSummary(life, locale) {
  const cName = countryDisplayName(life.country, locale);
  const place = life.urban
    ? (locale === 'zh-cn' ? '城市家庭' : locale === 'zh-tw' ? '城市家庭' : 'an urban home')
    : (locale === 'zh-cn' ? '乡村家庭' : locale === 'zh-tw' ? '鄉村家庭' : 'a rural village');
  if (locale === 'zh-cn') {
    return `${life.birthYear} 年 ${life.birthMonth} 月，你出生在${cName}的${place}（收入五分位 ${life.quintile}/5），家里有父母和 ${life.siblings.length} 个兄姐。`;
  }
  if (locale === 'zh-tw') {
    return `${life.birthYear} 年 ${life.birthMonth} 月，你出生在${cName}的${place}（收入五分位 ${life.quintile}/5），家裡有父母和 ${life.siblings.length} 位兄姐。`;
  }
  return `Born in ${life.birthMonth}/${life.birthYear} in ${place} in ${cName} (income quintile ${life.quintile}/5), joining parents and ${life.siblings.length} older sibling(s).`;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Math.round(v)));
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
  for (const p of life.peers) {
    if (!p.alive) continue;
    if (rng() < pDie(age, p.country, p.sex, 65, false)) {
      p.alive = false;
      p.deathAge = age;
      p.cause = pickCause({ age, country: p.country, smoker: false }, rng);
      p.status = {
        en: `Passed away at ${age} (${p.cause.labels.en.toLowerCase()})`,
        zh: `${age} 岁时因「${p.cause.labels.zh}」离世`,
        tw: `${age} 歲時因「${p.cause.labels.tw}」離世`
      };
      continue;
    }
    if (age === 4) p.status = { en: 'Learning words and exploring the yard', zh: '蹒跚学步、念着最初的词', tw: '蹣跚學步、唸著最初的詞' };
    else if (age === 6) p.status = p.country.eys < 9 && rng() < 0.35
      ? { en: 'Helping around home while neighbors start school', zh: '留在家里分担零活，还没进学堂', tw: '留在家裡分擔零活，還沒進學堂' }
      : { en: 'Started primary school nearby with a worn satchel', zh: '背上旧书包在附近读起了小学', tw: '揹上舊書包在附近讀起了小學' };
    else if (age === 14) p.status = p.country.ppp > 18000
      ? { en: 'Preparing exams and spending weekends with friends', zh: '忙着备考升学，也和死党在周末闲逛', tw: '忙著備考升學，也和好友在週末閒晃' }
      : { en: 'Apprenticing and balancing study with chores', zh: '边做学徒或农活边抽空看书', tw: '邊做學徒或農活邊抽空看書' };
    else if (age === 18) p.status = rng() < 0.4
      ? { en: 'Boarded a long bus to a bigger city looking for work', zh: '坐长途车前往大城市寻一份工', tw: '搭長途車前往大城市找份工作' }
      : { en: 'Entered trade college or started local apprenticeship', zh: '进当地技校或跟着师傅学门手艺', tw: '進當地技校或跟著師傅學門手藝' };
    else if (age === 22) {
      const occ = OCCUPATIONS[Math.floor(rng() * OCCUPATIONS.length)];
      p.job = occ;
      p.status = {
        en: `Earned first steady paycheck as a ${occ.en.toLowerCase()}`,
        zh: `作为${occ.zh}站稳了脚跟、开始自己攒钱`,
        tw: `作為${occ.tw}站穩了腳跟、開始自己存錢`
      };
    } else if (age === 29 && rng() < 0.72) {
      p.status = { en: 'Settled into family life and welcomed a first child', zh: '成家并迎来第一个孩子，忙着奶粉和房租', tw: '成家並迎來第一個孩子，忙著照顧一家人' };
    } else if (age === 45) {
      p.status = { en: `Midlife routine as ${p.job ? p.job.en.toLowerCase() : 'worker'}, guiding teenage kids`, zh: `步入中年，作为${p.job ? p.job.zh : '打工人'}扛起全家开销`, tw: `步入中年，作為${p.job ? p.job.tw : '工作者'}扛起全家開銷` };
    } else if (age === 58) {
      p.status = { en: 'Sending elder children off into adulthood, pacing health', zh: '送走渐渐成年的子女，开始多注意体检和睡眠', tw: '送走漸漸成年的子女，開始多注意健檢和睡眠' };
    } else if (age === 68) {
      p.status = { en: 'Stepping back into slower mornings and porch tea', zh: '退下来过着安稳清闲的晚年，常去公园溜达', tw: '退下來過著安穩清閒的晚年，常去公園散步' };
    }
  }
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
  const tx = (en, zh, twStr) => (locale === 'zh-tw' ? (twStr || zh) : isZh ? zh : en);
  const year = life.birthYear + life.age;
  const arcs = life.arcs || (life.arcs = {});

  // Companion pet arc
  if (life.pet?.alive) {
    life.pet.age += 1;
    if (life.pet.age >= 11 && rng() < 0.28) {
      life.pet.alive = false;
      deltas.happy -= 7;
      life.log.push({ age: life.age, year, kind: 'loss', text: tx(`${life.pet.name} grew old and passed away peacefully in a sunny corner.`, `陪伴多年的小狗 ${life.pet.name} 老了，在晒太阳的角落里安安静静睡去。`, `陪伴多年的小狗 ${life.pet.name} 老了，在曬太陽的角落裡安安靜靜睡去。`), deltas: { happy: -7 }, source: 'Companion' });
    } else if (life.pet.age === 4 && rng() < 0.5) {
      deltas.happy += 2;
      life.log.push({ age: life.age, year, kind: 'life', text: tx(`${life.pet.name} still waited by the gate every evening you came home.`, `每天傍晚推门前，${life.pet.name} 总会摇着尾巴守在门廊。`, `每天傍晚推門前，${life.pet.name} 總會搖著尾巴守在門廊。`), deltas: { happy: 2 }, source: 'Companion' });
    }
  }

  // Student loan payoff arc
  if (arcs.debtLeft > 0 && life.age >= 22 && life.annualIncome > 0) {
    const pay = Math.min(arcs.debtLeft, Math.max(120, Math.round(life.annualIncome * 0.12)));
    arcs.debtLeft -= pay;
    deltas.netAssets -= pay;
    if (arcs.debtLeft <= 0) {
      deltas.happy += 6;
      life.log.push({ age: life.age, year, kind: 'milestone', text: tx('Cleared the final student loan installment and breathed free.', '终于还清了最后一笔助学贷款，夜里一身轻松地睡了个好觉。', '終於還清了最後一筆助學貸款，夜裡一身輕鬆地睡了個好覺。'), deltas: { happy: 6 }, source: 'Personal Finance' });
    }
  }

  // Small business / venture multi-year arc
  if (life.businessOwner && arcs.ventureStep >= 1 && arcs.ventureStep < 3 && rng() < 0.25) {
    arcs.ventureStep += 1;
    if (arcs.ventureStep === 2) {
      life.incomeMul *= 1.08;
      life.log.push({ age: life.age, year, kind: 'milestone', text: tx('Word of mouth filled your small shop; regulars began bringing kin.', '小铺攒下了口碑，老主顾开始领着街坊亲戚光顾。', '小鋪累積了口碑，老主顧開始領著街坊親友光顧。'), deltas: { happy: 5 }, source: 'Small Enterprise' });
    } else {
      deltas.netAssets += Math.round((life.country.ppp || 5000) * 0.25);
      life.log.push({ age: life.age, year, kind: 'milestone', text: tx('Your workshop weathered slow seasons and stood firmly on its own feet.', '挺过几季冷清后，你的营生真正站稳了脚跟、甚至能多照应人。', '挺過幾季冷清後，你的營生真正站穩了腳跟、甚至能多照應人。'), deltas: { happy: 6, social: 3 }, source: 'Small Enterprise' });
    }
  }

  // Progressive chronic health arc in later adulthood
  if (life.age >= 52 && arcs.chronicStage < 2 && (life.stats.health < 52 || life.smoker) && rng() < 0.16) {
    arcs.chronicStage += 1;
    const managed = life.focus === 'healthcare' || life.lifestyles.includes('insurance');
    if (arcs.chronicStage === 1) {
      deltas.health -= managed ? 2 : 5;
      life.log.push({ age: life.age, year, kind: 'life', text: tx('Stairs and damp mornings brought unfamiliar breathlessness that lingered for weeks.', '爬楼梯时气短比前些年明显了些，提醒你要留神心肺和作息。', '爬樓梯時氣短比前些年明顯了些，提醒你要留神心肺與作息。'), deltas: { health: managed ? -2 : -5 }, source: 'Clinical Symptom' });
    } else {
      deltas.health -= managed ? 2 : 6;
      life.log.push({ age: life.age, year, kind: 'loss', text: tx(managed ? 'A clinic check diagnosed borderline blood pressure, well controlled with routine pills.' : 'A chronic heart/lung condition forced slower afternoons and daily prescriptions.', managed ? '体检正式查出慢性血压偏高，幸好有定期随访与用药控制住了。' : '慢性心肺或血糖问题找上门来，自此抽屉里离不开每日药盒。', managed ? '健檢正式查出慢性血壓偏高，幸好有定期追蹤與用藥控制住了。' : '慢性心肺或血糖問題找上門來，自此抽屜裡離不開每日藥盒。'), deltas: { health: managed ? -2 : -6 }, source: 'WHO NCD Monitor' });
    }
  }

  // Lifelong friend update
  const fr = life.friends?.[0];
  if (fr && [19, 34, 56].includes(life.age)) {
    fr.closeness = clamp(fr.closeness + (life.focus === 'family' ? 8 : -4), 25, 98);
    if (life.age === 34) {
      life.log.push({ age: life.age, year, kind: 'life', text: tx(`Met childhood friend ${fr.name} for dinner and realized neither of you felt grown up inside.`, `和从小认识的 ${fr.name} 吃了一顿饭，感慨各自走了一圈却还像少年。`, `和從小認識的 ${fr.name} 吃了一頓飯，感慨各自走了一圈卻還像少年。`), deltas: { happy: 3, social: 4 }, source: 'Lifelong Friend' });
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
  life.rngCalls++;
  const rng = makeRng(life.seed + life.age * 7919 + life.rngCalls);
  life.age += 1;
  const age = life.age;
  const c = life.country;
  const deltas = { health: 0, happy: 0, knowledge: 0, social: 0, netAssets: 0 };

  // Age family & check elder parents mortality
  for (const parent of [life.mother, life.father]) {
    if (parent.alive) {
      parent.age += 1;
      if (parent.age > 50 && rng() < pDie(parent.age, c, parent === life.mother ? 'F' : 'M', 60, false)) {
        parent.alive = false;
        const who = parent === life.mother
          ? (locale === 'zh-cn' ? '母亲' : locale === 'zh-tw' ? '母親' : 'Your mother')
          : (locale === 'zh-cn' ? '父亲' : locale === 'zh-tw' ? '父親' : 'Your father');
        life.log.push({
          age,
          year: life.birthYear + age,
          kind: 'loss',
          text: locale.startsWith('zh') ? `${who} ${parent.name} 离世了，享年 ${parent.age} 岁。` : `${who}, ${parent.name}, passed away at age ${parent.age}.`,
          deltas: { happy: -8 },
          source: 'Family'
        });
        deltas.happy -= 8;
      }
    }
  }
  if (life.spouse?.alive) {
    life.spouse.age += 1;
    if (life.spouse.age > 55 && rng() < pDie(life.spouse.age, c, life.spouse.sex, 65, false)) {
      life.spouse.alive = false;
      deltas.happy -= 12;
      life.log.push({
        age,
        year: life.birthYear + age,
        kind: 'loss',
        text: locale.startsWith('zh') ? `伴侣 ${life.spouse.name} 离世，家里一下子空了下来。` : `Your partner ${life.spouse.name} passed away at age ${life.spouse.age}.`,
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
    life.job = pool[Math.floor(rng() * pool.length)] || OCCUPATIONS[1];
    life.jobTier = tier;
  }
  if (age >= 63 && !life.retired && life.job) {
    life.retired = true;
    life.log.push({
      age,
      year: life.birthYear + age,
      kind: 'milestone',
      text: locale === 'zh-cn' ? '你告别了长期的工作，进入退休生活。' : locale === 'zh-tw' ? '你告別了長期的工作，進入退休生活。' : 'You stepped back from full-time work and entered retirement.',
      deltas: { happy: 4, health: 2 },
      source: 'ILO'
    });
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
  if (focusDef.delta) {
    for (const [k, v] of Object.entries(focusDef.delta)) deltas[k] = (deltas[k] || 0) + v;
  }
  if (focusDef.hobby && rng() < 0.35 && life.hobby.level < 10) life.hobby.level += 1;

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
    const ret = inv.realReturn + (rng() - 0.5) * 2 * inv.vol;
    deltas.netAssets += Math.round(life.stats.netAssets * ret);
  }

  // Natural aging health drift
  if (age > 55) deltas.health -= 0.7 + (age - 55) * 0.05;
  if (age >= 18 && !life.belongings.includes('phone') && (c.net || 30) > 25 && rng() < 0.25) {
    life.belongings.push('phone');
  }

  // Natural parenthood chance if married
  if (life.spouse?.alive && age >= 23 && age <= 41 && life.children.length < 3 && rng() < 0.14) {
    const cSex = rng() < 0.5 ? 'M' : 'F';
    const child = { name: randomPersonName(c, cSex, rng, locale), sex: cSex, age: 0, alive: true };
    life.children.push(child);
    deltas.happy += 7;
    deltas.social += 4;
    life.log.push({
      age,
      year: life.birthYear + age,
      kind: 'milestone',
      text: locale.startsWith('zh') ? `迎来了孩子 ${child.name}。` : `Your child ${child.name} was born.`,
      deltas: { happy: 7, social: 4 },
      source: 'Family'
    });
  }
  if (life.children.some(ch => ch.age >= 26) && age >= 54 && rng() < 0.08 && life.grandchildren < 6) {
    life.grandchildren += 1;
    life.badges.add('grandparent');
  }

  life.aroundYou = pickAroundPulse(life, rng);
  advanceArcs(life, rng, locale, deltas);

  // Step 4 same-second peers
  stepPeers(life, rng, locale);

  // Mortality check
  const deathProb = pDie(age, c, life.sex, life.stats.health, life.smoker);
  if (rng() < deathProb) {
    finishLife(life, rng, locale);
    return { died: true, pause: null, decision: null };
  }

  // Contextual yearly event (~55% chance when no major milestone logged this year)
  const hadMajor = life.log.some(e => e.age === age);
  if (!hadMajor && (age <= 4 || rng() < 0.58)) {
    const evt = generateYearlyEvent(life, locale, rng);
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
  life.stats.happy = clamp(life.stats.happy + deltas.happy, 5, 100);
  life.stats.knowledge = clamp(life.stats.knowledge + deltas.knowledge, 5, 100);
  life.stats.social = clamp(life.stats.social + deltas.social, 5, 100);
  life.stats.netAssets = Math.round(life.stats.netAssets + deltas.netAssets);

  if (life.hobby.level >= 7) life.badges.add('hobby_master');
  if (age >= 95) life.badges.add('centenarian');
  recordSnapshot(life);

  const decision = buildBigDecisions(life, locale, rng);
  const pause = decision ? null : buildMilestonePause(life, homeCountry, locale);
  return { died: false, decision, pause };
}

export function resolveDecision(life, decision, optionIndex, locale = 'en', autoChosen = false, inputText = '') {
  const opt = decision.options[optionIndex] || decision.options[0];
  life.askedDecisions.push(decision.id);
  const rng = makeRng(life.seed + life.age * 3571);
  if (opt.effect) {
    opt.effect(life, rng, {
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
      }
    });
  }
  for (const [k, v] of Object.entries(opt.delta || {})) {
    if (k === 'netAssets') life.stats.netAssets = Math.round(life.stats.netAssets + v);
    else life.stats[k] = clamp(life.stats[k] + v, 5, 100);
  }
  const suited = opt.suit?.includes(life.temperament.id);
  const fitNote = life.temperamentSettled && opt.suit
    ? (locale.startsWith('zh')
      ? (suited ? '（顺应了你的本心）' : '（虽不合性子，仍迈出了这一步）')
      : (suited ? ' · Suited who you are.' : ' · Against your nature, yet chosen.'))
    : '';
  life.decisions.push({
    id: decision.id,
    age: life.age,
    title: decision.title,
    chosenLabel: opt.label,
    allOptions: decision.options.map(o => o.label),
    suited,
    autoChosen
  });
  life.log.push({
    age: life.age,
    year: life.birthYear + life.age,
    kind: 'decision',
    text: `${decision.title}: ${opt.label}${fitNote}`,
    deltas: opt.delta,
    unchosen: decision.options.filter((_, idx) => idx !== optionIndex).map(o => o.label),
    suited,
    source: decision.cite
  });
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
    return { ok: false, reason: locale.startsWith('zh') ? '储蓄不足，暂无法负担这项支出。' : 'Not enough savings for this expense yet.' };
  }
  life.stats.netAssets -= cost;
  if (act.health) life.stats.health = clamp(life.stats.health + act.health, 5, 100);
  if (act.happy) life.stats.happy = clamp(life.stats.happy + act.happy, 5, 100);
  if (act.knowledge) life.stats.knowledge = clamp(life.stats.knowledge + act.knowledge, 5, 100);
  if (act.social) life.stats.social = clamp(life.stats.social + act.social, 5, 100);
  if (act.incomeBoost) life.incomeMul *= 1 + act.incomeBoost;
  if (act.business) { life.businessOwner = true; life.incomeMul *= 1.25; life.badges.add('entrepreneur'); }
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

export function finishLife(life, rng = makeRng(life.seed + life.age), locale = 'en') {
  life.died = true;
  life.deathYear = life.birthYear + life.age;
  life.cause = pickCause(life, rng);
  const lt = lifeTable(life.country, life.sex);
  life.survivalPct = Math.round((lt.l[Math.min(110, life.age)] || 0) * 100);

  // Compute 16 Grains & 4 axes (0..100)
  const togetherVsWork = clamp(50 + (life.stats.social - 55) * 0.7 - (life.businessOwner ? 15 : 0), 10, 90);
  const rootsVsWind = clamp(50 + (life.migrated ? 28 : -16) + (life.temperament.id === 'bold' ? 14 : -6), 10, 90);
  const stillnessVsWaves = clamp(50 + (life.decisions.length * 4) - (life.hobby.level * 2), 10, 90);
  const todayVsTomorrow = clamp(50 + (life.stats.knowledge - 50) * 0.5 + (life.stats.netAssets > 5000 ? 12 : -8), 10, 90);
  const code = [togetherVsWork, rootsVsWind, stillnessVsWaves, todayVsTomorrow].map(v => (v >= 50 ? '1' : '0')).join('');
  life.grain = {
    ...(SIXTEEN_GRAINS.find(g => g.code === code) || SIXTEEN_GRAINS[0]),
    axes: [togetherVsWork, rootsVsWind, stillnessVsWaves, todayVsTomorrow]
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
      ch.outcome = { en: `Still growing up (age ${ch.age})`, zh: `正在成长中（${ch.age} 岁）`, tw: `正在成長中（${ch.age} 歲）` };
    } else {
      const occ = OCCUPATIONS[Math.floor(rng() * OCCUPATIONS.length)];
      const moved = rng() < 0.25;
      ch.outcome = {
        en: `${occ.en}${moved ? ' · moved to a nearby city' : ''}`,
        zh: `${occ.zh}${moved ? ' · 搬到了邻近城市' : ''}`,
        tw: `${occ.tw}${moved ? ' · 搬到了鄰近城市' : ''}`
      };
    }
  }
  if (life.thoughts.length > 0) life.badges.add('thoughtful');
  life.funeralText = getFuneralText(life, locale);
  life.log.push({
    age: life.age,
    year: life.deathYear,
    kind: 'death',
    text: locale.startsWith('zh')
      ? `${life.name} 在 ${life.age} 岁时因「${locText(life.cause.labels, locale)}」离世。`
      : `${life.name} passed away at age ${life.age} (${life.cause.labels.en}).`,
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
    badges: [...(life.badges || [])],
    pet: life.pet,
    themeYears: life.themeYears || 0,
    dailyTheme: life.dailyTheme,
    funeralText: life.funeralText || '',
    room: life.room || { wall: 'warm', floor: 'oak', window: 'city', pet: false, plant: true, easel: life.hobby?.id === 'drawing' }
  };
}


