// Lightweight shared utilities for Home, Shell, and Simulator (keeps Home initial JS < 8KB gzip)
export const ARCHIVE_KEY = 'cisheng.sim.v1';
export const MAX_ARCHIVE_LIVES = 120;

export const CURRENCIES = {
  USD: { symbol: '$', code: 'USD', rate: 1, name: 'US ($)' },
  CNY: { symbol: '¥', code: 'CNY', rate: 3.7, name: 'CNY (¥)' },
  TWD: { symbol: 'NT$', code: 'TWD', rate: 15.5, name: 'TWD (NT$)' },
  JPY: { symbol: '¥', code: 'JPY', rate: 105, name: 'JPY (¥)' },
  EUR: { symbol: '€', code: 'EUR', rate: 0.78, name: 'EUR (€)' },
  GBP: { symbol: '£', code: 'GBP', rate: 0.68, name: 'GBP (£)' },
  KRW: { symbol: '₩', code: 'KRW', rate: 890, name: 'KRW (₩)' },
  BRL: { symbol: 'R$', code: 'BRL', rate: 2.6, name: 'BRL (R$)' },
  RUB: { symbol: '₽', code: 'RUB', rate: 32, name: 'RUB (₽)' },
  THB: { symbol: '฿', code: 'THB', rate: 13, name: 'THB (฿)' }
};

export const DAILY_THEMES = [
  { id: 'poverty', en: 'Poverty', zh: '贫困', tw: '貧困', ja: '貧困', ko: '빈곤' },
  { id: 'family', en: 'Family', zh: '家人', tw: '家人', ja: '家族', ko: '가족' },
  { id: 'education', en: 'First classroom', zh: '第一间教室', tw: '第一間教室', ja: '最初の教室', ko: '첫 교실' },
  { id: 'water', en: 'Clean water', zh: '干净的水', tw: '乾淨的水', ja: '安全な水', ko: '깨끗한 물' },
  { id: 'roads', en: 'Safe roads', zh: '平安的路', tw: '平安的路', ja: '安全な道', ko: '안전한 길' },
  { id: 'kindness', en: 'Small acts of kindness', zh: '微小善意', tw: '微小善意', ja: '小さな親切', ko: '작은 친절' },
  { id: 'health', en: 'Longer mornings', zh: '更长的清晨', tw: '更長的清晨', ja: '長い朝', ko: '긴 아침' },
  { id: 'work', en: 'Dignified work', zh: '体面劳动', tw: '體面勞動', ja: '尊厳ある仕事', ko: '존엄한 일' },
  { id: 'memory', en: 'What stays behind', zh: '留下的东西', tw: '留下的東西', ja: '残るもの', ko: '남는 것' }
];

export function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function getDailyTheme(date = new Date()) {
  const dayKey = date.toISOString().slice(0, 10);
  const idx = hashStr(dayKey) % DAILY_THEMES.length;
  return { dayKey, ...DAILY_THEMES[idx] };
}

export function countryDisplayName(c, locale) {
  if (!c) return '';
  try {
    const lang = locale === 'zh-cn' ? 'zh-Hans' : locale === 'zh-tw' ? 'zh-Hant' : locale || 'en';
    const name = new Intl.DisplayNames([lang], { type: 'region' }).of(c.iso2);
    if (name && name !== c.iso2) return name;
  } catch {}
  return locale?.startsWith('zh') ? (c.name_zh || c.name_en) : c.name_en;
}

export function readArchive(storage) {
  try {
    storage ??= globalThis.localStorage;
    const raw = storage.getItem(ARCHIVE_KEY);
    if (!raw) return { v: 1, lives: [], settings: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.lives)) return { v: 1, lives: [], settings: {} };
    return parsed;
  } catch {
    return { v: 1, lives: [], settings: {} };
  }
}

export function saveArchive(archive, storage) {
  try {
    storage ??= globalThis.localStorage;
    archive.lives = archive.lives.slice(-MAX_ARCHIVE_LIVES);
    storage.setItem(ARCHIVE_KEY, JSON.stringify(archive));
    return true;
  } catch {
    return false;
  }
}

const LAND_BOXES = [
  [-165, -55, 50, 70], [-130, -70, 25, 52], [-110, -80, 14, 28], [-82, -50, -22, 10],
  [-74, -36, -50, -5], [-10, 40, 36, 62], [35, 142, 42, 68], [26, 58, 14, 42],
  [58, 128, 18, 44], [95, 142, 0, 22], [-16, 48, 2, 34], [10, 40, -32, 4],
  [114, 152, -38, -14], [130, 145, 32, 44], [-4, 2, 50, 58]
];

export function drawWorldMap(canvas, countries = [], { mode = 'baby', highlightId = null, pulse = 0 } = {}) {
  if (!canvas) return;
  const W = 560, H = 260;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, W, H);

  const px = lon => ((lon + 180) / 360) * W;
  const py = lat => ((84 - lat) / 150) * H;

  ctx.fillStyle = 'rgba(130, 140, 145, 0.28)';
  for (let gx = 4; gx < W; gx += 6) {
    for (let gy = 4; gy < H; gy += 6) {
      const lon = (gx / W) * 360 - 180;
      const lat = 84 - (gy / H) * 150;
      if (LAND_BOXES.some(([x0, x1, y0, y1]) => lon >= x0 && lon <= x1 && lat >= y0 && lat <= y1)) {
        ctx.fillRect(gx, gy, 2.2, 2.2);
      }
    }
  }

  const total = countries.reduce((s, c) => s + (mode === 'all' ? c.pop : c.births), 0) || 1;
  for (const c of countries) {
    if (!Number.isFinite(c.lon) || !Number.isFinite(c.lat)) continue;
    const x = px(c.lon), y = py(c.lat);
    const share = (mode === 'all' ? c.pop : c.births) / total;
    const r = Math.max(2, Math.min(18, Math.sqrt(share) * 44));
    const isHL = highlightId === c.id;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = isHL ? '#1D6F63' : 'rgba(140, 29, 53, 0.72)';
    ctx.fill();
    if (isHL) {
      ctx.beginPath();
      ctx.arc(x, y, r + 4 + (pulse % 10), 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(29, 111, 99, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

export function drawMiniRoom(canvas, { variant = 'shop', wall = '#f0e6d2', floor = '#b5895a', accent = '#8C1D35', pet = false, night = false } = {}) {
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
