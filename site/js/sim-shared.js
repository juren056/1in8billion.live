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

export function drawMiniRoom(canvas, { wall = '#f0e6d2', floor = '#b5895a', accent = '#8C1D35', pet = false, night = false } = {}) {
  if (!canvas) return;
  const W = 280, H = 136;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, 96);
  ctx.fillStyle = floor;
  ctx.fillRect(0, 96, W, 40);
  // Window
  ctx.fillStyle = '#7b6450';
  ctx.fillRect(20, 18, 62, 50);
  ctx.fillStyle = night ? '#24324d' : '#9ed0db';
  ctx.fillRect(24, 22, 54, 42);
  ctx.fillStyle = '#f8f5ee';
  ctx.fillRect(50, 22, 2, 42);
  ctx.fillRect(24, 42, 54, 2);
  // Wall frame & table
  ctx.fillStyle = '#6d5846';
  ctx.fillRect(114, 24, 26, 28);
  ctx.fillStyle = accent;
  ctx.fillRect(118, 28, 18, 20);
  ctx.fillStyle = '#8b633f';
  ctx.fillRect(102, 86, 56, 6);
  ctx.fillRect(108, 92, 4, 16);
  ctx.fillRect(148, 92, 4, 16);
  // Plant
  ctx.fillStyle = '#b46c4e';
  ctx.fillRect(228, 82, 16, 18);
  ctx.fillStyle = '#4e835c';
  ctx.fillRect(226, 64, 20, 18);
  // Person silhouette
  ctx.fillStyle = '#dfc09f';
  ctx.fillRect(178, 68, 14, 14);
  ctx.fillStyle = accent;
  ctx.fillRect(176, 82, 18, 18);
  ctx.fillStyle = '#334155';
  ctx.fillRect(178, 100, 6, 8);
  ctx.fillRect(186, 100, 6, 8);
  if (pet) {
    ctx.fillStyle = '#c89b6d';
    ctx.fillRect(72, 98, 14, 8);
    ctx.fillRect(82, 93, 6, 6);
  }
}
