import fs from 'node:fs';

const raw = JSON.parse(fs.readFileSync('data/countries.json', 'utf8'));
const wcSrc = fs.readFileSync('data/world-coords.js', 'utf8');
const coords = {};
for (const m of wcSrc.matchAll(/([A-Z]{3,4}):\s*\[(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)\]/g)) {
  coords[m[1]] = [Number(m[2]), Number(m[3])];
}

// Fill aliases & 15 missing coords: [lon, lat]
Object.assign(coords, {
  MAC: coords.MACO || [113.54, 22.19],
  SLB: coords.SOL || [160.16, -9.65],
  BEN: [2.32, 9.31],
  BDI: [29.92, -3.37],
  GIN: [-9.70, 9.95],
  LSO: [28.23, -29.61],
  MWI: [34.30, -13.25],
  RWA: [29.87, -1.94],
  TGO: [0.82, 8.62],
  ZMB: [27.85, -13.13],
  MDA: [28.37, 47.41],
  XKX: [20.90, 42.60],
  TTO: [-61.22, 10.69],
  SWZ: [31.47, -26.52],
  CPV: [-23.51, 14.92]
});

const ISO3_TO_ISO2 = {
  AFG:'AF',DZA:'DZ',AGO:'AO',ARG:'AR',AUS:'AU',AUT:'AT',AZE:'AZ',BGD:'BD',BLR:'BY',BEL:'BE',
  BEN:'BJ',BOL:'BO',BWA:'BW',BRA:'BR',BGR:'BG',BFA:'BF',BDI:'BI',KHM:'KH',CMR:'CM',CAN:'CA',
  CAF:'CF',TCD:'TD',CHL:'CL',CHN:'CN',COL:'CO',COG:'CG',CRI:'CR',CIV:'CI',CUB:'CU',CZE:'CZ',
  COD:'CD',DNK:'DK',DOM:'DO',ECU:'EC',EGY:'EG',SLV:'SV',GNQ:'GQ',ERI:'ER',ETH:'ET',FIN:'FI',
  FRA:'FR',GAB:'GA',GMB:'GM',GEO:'GE',DEU:'DE',GHA:'GH',GRC:'GR',GTM:'GT',GIN:'GN',GNB:'GW',
  HTI:'HT',HND:'HN',HUN:'HU',IND:'IN',IDN:'ID',IRN:'IR',IRQ:'IQ',IRL:'IE',ISR:'IL',ITA:'IT',
  JAM:'JM',JPN:'JP',JOR:'JO',KAZ:'KZ',KEN:'KE',KWT:'KW',KGZ:'KG',LAO:'LA',LBN:'LB',LSO:'LS',
  LBR:'LR',LBY:'LY',MDG:'MG',MWI:'MW',MYS:'MY',MLI:'ML',MRT:'MR',MEX:'MX',MNG:'MN',MAR:'MA',
  MOZ:'MZ',MMR:'MM',NAM:'NA',NPL:'NP',NLD:'NL',NZL:'NZ',NIC:'NI',NER:'NE',NGA:'NG',PRK:'KP',
  NOR:'NO',OMN:'OM',PAK:'PK',PSE:'PS',PAN:'PA',PNG:'PG',PRY:'PY',PER:'PE',PHL:'PH',POL:'PL',
  PRT:'PT',QAT:'QA',ROU:'RO',RUS:'RU',RWA:'RW',SAU:'SA',SEN:'SN',SRB:'RS',SLE:'SL',SGP:'SG',
  SVK:'SK',SOM:'SO',ZAF:'ZA',KOR:'KR',SSD:'SS',ESP:'ES',LKA:'LK',SDN:'SD',SWE:'SE',CHE:'CH',
  SYR:'SY',TWN:'TW',TJK:'TJ',TZA:'TZ',THA:'TH',TGO:'TG',TUN:'TN',TUR:'TR',TKM:'TM',UGA:'UG',
  UKR:'UA',ARE:'AE',GBR:'GB',USA:'US',URY:'UY',UZB:'UZ',VEN:'VE',VNM:'VN',YEM:'YE',ZMB:'ZM',
  ZWE:'ZW',HKG:'HK',HRV:'HR',BIH:'BA',MDA:'MD',ARM:'AM',LTU:'LT',ALB:'AL',SVN:'SI',LVA:'LV',
  MKD:'MK',XKX:'XK',BHR:'BH',TTO:'TT',TLS:'TL',EST:'EE',CYP:'CY',MUS:'MU',SWZ:'SZ',DJI:'DJ',
  FJI:'FJ',COM:'KM',GUY:'GY',SLB:'SB',BTN:'BT',MAC:'MO',LUX:'LU',MNE:'ME',SUR:'SR',MLT:'MT',
  MDV:'MV',CPV:'CV'
};

const NAME_FIX = { ALB: 'Albania', SWZ: 'Eswatini' };

const totalBirths = raw.reduce((s, c) => s + (c.births || 0), 0);
const totalPop = raw.reduce((s, c) => s + (c.pop || 0), 0);

const countries = raw.map(c => {
  const iso2 = ISO3_TO_ISO2[c.id];
  const xy = coords[c.id];
  if (!iso2) throw new Error('Missing ISO2 for ' + c.id);
  if (!xy) throw new Error('Missing coords for ' + c.id);
  const name_en = NAME_FIX[c.id] || c.name_en;
  const slug = name_en.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return {
    ...c,
    iso2,
    flag: [...iso2].map(ch => String.fromCodePoint(127397 + ch.charCodeAt(0))).join(''),
    name_zh: c.id === 'ALB' ? '阿尔巴尼亚' : c.id === 'SWZ' ? '斯威士兰' : c.name_zh,
    ...(c.id === 'ALB' ? {name_tw:'阿爾巴尼亞'} : c.id === 'SWZ' ? {name_tw:'史瓦帝尼'} : {}),
    slug,
    name_en,
    lon: xy[0],
    lat: xy[1],
    birthShare: Number(((c.births / totalBirths) * 100).toFixed(3)),
    popShare: Number(((c.pop / totalPop) * 100).toFixed(3))
  };
});

fs.writeFileSync(
  'content/data/world-countries.json',
  JSON.stringify({ totalCountries: countries.length, totalBirths, totalPop, countries })
);
console.log('Generated content/data/world-countries.json:', countries.length, 'countries');
