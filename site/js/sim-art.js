// Data-driven multi-style Canvas art engine: Portraits, 13 Plot-Synced Scenes, Funerals, Room, Village & Share Cards.

let ART = null;
export function setArtPack(pack) { ART = pack?.art || pack || null; }

function hash(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < String(s).length; i++) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SKINS = ['#f4d2b5', '#dfb18d', '#b8825d', '#86583d', '#5c3b28'];
const SHIRTS = ['#8C1D35', '#1D6F63', '#2E5A88', '#C26D3B', '#5C6F68', '#6B4C7A'];
const bx = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const cir = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
const grad = (c, x0, y0, x1, y1, stops) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([p, col]) => g.addColorStop(p, col));
  return g;
};

function applyStyleFilter(ctx, w, h, style) {
  if (style === 'ink') {
    ctx.save(); ctx.globalCompositeOperation = 'saturation'; bx(ctx, 0, 0, w, h, '#000'); ctx.restore();
    bx(ctx, 0, 0, w, h, 'rgba(244,239,228,0.14)');
  } else if (style === 'watercolor') {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.4, 10, w * 0.5, h * 0.5, w * 0.72);
    g.addColorStop(0, 'rgba(255,250,240,0.06)'); g.addColorStop(1, 'rgba(232,214,190,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}

function drawTree(c, x, baseY, lat, dark = false) {
  const trop = Math.abs(lat || 20) < 24, cold = Math.abs(lat || 20) > 48;
  if (trop) {
    bx(c, x - 2, baseY - 30, 4, 30, '#6a4c36');
    bx(c, x - 14, baseY - 34, 28, 5, dark ? '#2d533d' : '#4a8552');
    bx(c, x - 10, baseY - 39, 20, 5, dark ? '#366349' : '#5ca363');
  } else if (cold) {
    bx(c, x - 2, baseY - 12, 4, 12, '#5a4130');
    c.fillStyle = dark ? '#233b32' : '#355e4a';
    c.beginPath(); c.moveTo(x, baseY - 40); c.lineTo(x - 13, baseY - 10); c.lineTo(x + 13, baseY - 10); c.fill();
  } else {
    bx(c, x - 2, baseY - 14, 4, 14, '#6e4e37');
    cir(c, x, baseY - 22, 11, dark ? '#2f523a' : '#4f8656');
    cir(c, x - 6, baseY - 19, 7, dark ? '#3b6447' : '#639e68');
  }
}

function paintLayer(ctx, layer, lat = 20) {
  if (!layer) return;
  (layer.rects || []).forEach(r => bx(ctx, r[0], r[1], r[2], r[3], r[4]));
  (layer.trees || []).forEach(t => drawTree(ctx, t[0], t[1], t[2] ? 48 : lat, t[2]));
  (layer.circs || []).forEach(c => cir(ctx, c[0], c[1], c[2], c[3]));
}

function drawPetSprite(ctx, { x, y, s = 2, seed = 'pet', dog = true }) {
  const fur = (hash(seed) % 2) ? '#d6a16b' : '#ebe3d5';
  const bxS = (dx, dy, w, h, col) => bx(ctx, x + dx * s, y + dy * s, w * s, h * s, col);
  bxS(-5, -2, 10, 2, 'rgba(0,0,0,0.14)');
  bxS(-5, -7, 9, 5, fur); bxS(-6, -9, 2, 3, fur);
  bxS(-4, -3, 2, 3, fur); bxS(1, -3, 2, 3, fur);
  bxS(2, -11, 5, 5, fur);
  bxS(2, -13, 2, 2, '#9e6c3f'); if (dog) bxS(5, -12, 2, 3, '#9e6c3f'); else bxS(5, -13, 2, 2, '#9e6c3f');
  bxS(2, -7, 4, 1.4, '#8C1D35'); bxS(5, -10, 1.2, 1.2, '#222');
}

function drawPersonSprite(ctx, { seed, age = 25, sex = 'M', x, y, s = 2, style = 'pixel', prop = null, shadow = false }) {
  const h = hash(seed);
  const skin = SKINS[h % SKINS.length];
  const shirt = prop === 'clinic' ? '#eef3f5' : SHIRTS[(h >> 3) % SHIRTS.length];
  const elder = age >= 62;
  const hair = elder ? '#d8d4cc' : ['#261d18', '#4a3525', '#1b1c24', '#6d4726'][(h >> 5) % 4];
  const r = (dx, dy, w, z, col) => {
    if (style === 'watercolor') {
      ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x + dx * s, y + dy * s, w * s, z * s, s * 0.6); ctx.fill();
    } else bx(ctx, x + dx * s, y + dy * s, w * s, z * s, col);
  };

  if (shadow) r(-6, 1, 12, 2.5, 'rgba(15,20,30,0.16)');
  if (age < 2) {
    r(-5, -14, 10, 9, skin); r(-5, -15, 10, 3, hair);
    r(-3, -10, 1.5, 1.5, '#222'); r(1.5, -10, 1.5, 1.5, '#222');
    r(-6, -5, 12, 9, '#f2eee6'); r(-5, -4, 10, 7, shirt);
    return;
  }

  const body = age < 6 ? 7 : age < 14 ? 10 : 14;
  r(-5, -body - 11, 10, 10, skin);
  r(-5, -body - 13, 10, 4, hair);
  if ((h >> 7) % 3 === 0) r(-6, -body - 14, 12, 3, hair);
  if (sex === 'F') {
    r(-6, -body - 10, 2, 9, hair); r(4, -body - 10, 2, 9, hair);
    if ((h >> 9) % 2) r(-3, -body - 15, 6, 2.5, hair);
  }
  r(-3, -body - 7, 1.5, 1.8, '#202226'); r(1.5, -body - 7, 1.5, 1.8, '#202226');
  r(-4, -body - 5, 1.5, 1, 'rgba(215,115,105,0.3)'); r(2.5, -body - 5, 1.5, 1, 'rgba(215,115,105,0.3)');
  r(-1, -body - 4, 3, 1, '#a76a58');
  if (elder) { r(-4, -body - 8, 3, 3, 'rgba(220,235,240,0.45)'); r(1, -body - 8, 3, 3, 'rgba(220,235,240,0.45)'); }

  r(-5, -body, 10, body - 2, shirt); r(-2, -body, 4, 2, '#f5efe4');
  if (prop === 'bag') r(4, -body + 2, 3.5, 7, '#a87143');
  r(-8, -body + 1, 3, Math.max(4, body - 5), shirt); r(5, -body + 1, 3, Math.max(4, body - 5), shirt);
  r(-8, -body + Math.max(5, body - 4), 3, 2, skin); r(5, -body + Math.max(5, body - 4), 3, 2, skin);
  r(-4, -2, 3.5, 4, '#2d3748'); r(0.5, -2, 3.5, 4, '#2d3748');
  if (prop === 'umb') {
    r(6, -body - 16, 1.4, body + 12, '#3d342d');
    ctx.fillStyle = ['#8C1D35', '#1D6F63', '#C48A2B'][h % 3];
    ctx.beginPath(); ctx.arc(x + 6.5 * s, y + (-body - 15) * s, 11 * s, Math.PI, 0); ctx.fill();
  }
}

export function drawPortrait(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  canvas.width = 96; canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';
  const h = hash(life.id || life.name);
  const bgs = ['#dde8e4', '#ece4d5', '#dbe3ed', '#ebdbdc'];
  bx(ctx, 0, 0, 96, 96, style === 'ink' ? '#f3efe6' : bgs[h % bgs.length]);

  ctx.save(); ctx.beginPath(); ctx.arc(48, 56, 36, 0, Math.PI * 2); ctx.clip();
  bx(ctx, 10, 62, 76, 30, 'rgba(20,33,43,0.06)');
  if (life.urban) [18, 28, 38, 60, 70].forEach((x, i) => bx(ctx, x, 46 + (i % 2) * 8, 8, 30, 'rgba(29,111,99,0.12)'));
  else { ctx.fillStyle = 'rgba(29,111,99,0.12)'; ctx.beginPath(); ctx.moveTo(10, 72); ctx.lineTo(36, 52); ctx.lineTo(62, 66); ctx.lineTo(88, 54); ctx.lineTo(88, 92); ctx.lineTo(10, 92); ctx.fill(); }
  ctx.restore();

  ctx.strokeStyle = 'rgba(140, 29, 53, 0.22)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(48, 54, 37, Math.PI * 0.92, Math.PI * 0.08); ctx.stroke();
  drawPersonSprite(ctx, { seed: life.id || life.name, age: life.age, sex: life.sex, x: 48, y: 85, s: 2.6, style });
  applyStyleFilter(ctx, 96, 96, style);
}

function inferSceneKey(life) {
  const last = life.log?.at(-1);
  const recentTxt = (last && (life.age - (last.age ?? life.age) <= 1) ? `${last.text || ''} ${last.source || ''}` : '').toLowerCase();
  const around = (life.aroundYou?.en || '').toLowerCase();
  const rules = ART?.rules || [];
  for (const txt of [recentTxt, around]) {
    for (const [k, pat] of rules) if (new RegExp(pat).test(txt)) return k;
  }
  const age = life.age || 0;
  if (age < 5) return 'nursery';
  if (age < 18 && life.inSchool) return 'school';
  if (age >= 63 || life.retired) return 'elder';
  if (life.businessOwner || ['merchant', 'chef', 'shopkeeper'].includes(life.job?.id)) return 'market';
  if (!life.urban && ['farmer', 'fisher'].includes(life.job?.id)) return 'farm';
  if (age % 2 === 1 && !/street|road|wind|heat/.test(around)) return 'home';
  return life.urban ? 'street' : 'village';
}

export function describeScene(life, locale = 'en') {
  const key = inferSceneKey(life || {});
  const row = ART?.labels?.[key];
  const icoPath = ART?.icons?.[row?.[0] || key] || '<circle cx="8" cy="8" r="5"/>';
  const icon = `<svg class="sc-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icoPath}</svg>`;
  if (!row) return { key, icon, label: key };
  const idx = locale === 'zh-tw' ? 3 : locale.startsWith('zh') ? 2 : 1;
  return { key, icon, label: row[idx] };
}

export function drawScene(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  const W = 480, H = 200;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';

  const key = inferSceneKey(life);
  const year = life.birthYear + life.age;
  const sc = ART?.scenes?.[key] || { sky: [[0, '#d8e9f1'], [1, '#eff4f2']], ground: ['#737d85', '#9ba4ab'], city: life.urban, hills: !life.urban };
  const lat = life.country?.lat ?? 20;
  const h = hash(life.rawCountryId || 'ETH');

  bx(ctx, 0, 0, W, 148, grad(ctx, 0, 0, 0, 148, sc.sky || [[0, '#e6eff2'], [1, '#f4f1ea']]));
  if (sc.stars) for (let i = 0; i < 12; i++) cir(ctx, (i * 53 + 22) % W, 14 + (i * 19) % 42, 1.3, 'rgba(255,244,205,0.65)');
  if (sc.clouds) { bx(ctx, 58, 22, 42, 10, '#fff'); bx(ctx, 68, 16, 22, 8, '#fff'); bx(ctx, 320, 28, 48, 10, '#fff'); }
  if (sc.hills) { ctx.fillStyle = '#a8c29d'; ctx.beginPath(); ctx.moveTo(0, 148); ctx.lineTo(135, 98); ctx.lineTo(290, 128); ctx.lineTo(480, 94); ctx.lineTo(480, 148); ctx.fill(); }
  if (sc.city) {
    for (let x = 0; x < W; x += 44) {
      const bh = 42 + ((h + x * 17) % 62);
      bx(ctx, x + 2, 148 - bh, 38, bh, sc.rain ? '#2d3748' : (x / 44) % 2 ? '#b6c5ce' : '#9fb1bd');
      for (let wy = 154 - bh; wy < 140; wy += 12) { bx(ctx, x + 8, wy, 6, 6, sc.rain ? '#f5d27a' : '#e7f1f4'); bx(ctx, x + 22, wy, 6, 6, '#e7f1f4'); }
    }
    if (year >= 2045 && !sc.rain) { bx(ctx, 0, 74, W, 5, '#5c7382'); bx(ctx, 190, 64, 72, 10, '#1D6F63'); }
  }
  if (sc.ground) { bx(ctx, 0, 148, W, 52, sc.ground[0]); bx(ctx, 0, 148, W, 7, sc.ground[1]); }
  paintLayer(ctx, sc, lat);
  if (sc.grain) bx(ctx, sc.grain[0], sc.grain[1], sc.grain[2], sc.grain[3], life.grain?.color || '#1D6F63');
  if (sc.rain) {
    ctx.strokeStyle = 'rgba(210,232,248,0.45)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 38; i++) { const rx = (i * 37) % W, ry = (i * 53) % 165; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 14); ctx.stroke(); }
  }

  const actors = [{ seed: life.id, age: life.age, sex: life.sex, prop: sc.prop || null }];
  if (life.age < 18) {
    if (life.mother?.alive) actors.push({ seed: life.mother.name, age: life.mother.age, sex: 'F' });
    if (life.father?.alive) actors.push({ seed: life.father.name, age: life.father.age, sex: 'M' });
  } else {
    if (life.spouse?.alive) actors.push({ seed: life.spouse.name, age: life.spouse.age, sex: life.spouse.sex });
    life.children.slice(0, 3).forEach(ch => { if (ch.alive) actors.push({ seed: ch.name, age: ch.age, sex: ch.sex }); });
  }
  const startX = 240 - ((actors.length - 1) * 34) / 2;
  actors.forEach((a, i) => drawPersonSprite(ctx, { ...a, x: startX + i * 34, y: 176, s: 2.1, style, shadow: true }));
  if (life.pet?.alive) drawPetSprite(ctx, { x: startX + actors.length * 34 - 4, y: 180, s: 1.9, seed: life.pet.name, dog: life.pet.kind !== 'cat' });
  applyStyleFilter(ctx, W, H, style);
}

export function drawFuneral(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  const W = 480, H = 220;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';

  bx(ctx, 0, 0, W, 155, grad(ctx, 0, 0, 0, 155, [[0, '#131826'], [1, '#263044']]));
  bx(ctx, 0, 155, W, 65, '#2b3340');
  for (let i = 0; i < 28; i++) bx(ctx, (i * 73) % W, (i * 29) % 100, 2, 2, 'rgba(255,244,214,0.65)');

  const rel = (life.religion?.en || '').toLowerCase();
  const rKey = rel.includes('islam') ? 'islam'
    : rel.includes('hindu') ? 'hindu'
    : (['CHN', 'TWN', 'HKG', 'JPN', 'KOR'].includes(life.rawCountryId) || rel.includes('buddh')) ? 'east'
    : rel.includes('christ') ? 'christ' : 'folk';
  paintLayer(ctx, ART?.funerals?.[rKey] || { rects: [[224, 118, 32, 37, '#9aa3ad']] });

  const count = Math.min(4, 1 + (life.children?.length || 0) + (life.spouse ? 1 : 0));
  for (let i = 0; i < count; i++) drawPersonSprite(ctx, { seed: `${life.id}-m-${i}`, age: 34, sex: i % 2 ? 'F' : 'M', x: 140 + i * 32, y: 186, s: 1.9, style });
  if (life.pet) drawPetSprite(ctx, { x: 140 + count * 32, y: 188, s: 1.6, seed: life.pet.name });
}

export function drawRoom(canvas, room = {}, life = {}) {
  if (!canvas) return;
  const W = 420, H = 220;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const walls = { warm: '#f0e6d2', sage: '#dde6dc', slate: '#dce3eb', dusk: '#2f3646' };
  const floors = { oak: '#b5895a', walnut: '#785538', tile: '#c4bfb4' };
  bx(ctx, 0, 0, W, 160, walls[room.wall] || walls.warm); bx(ctx, 0, 156, W, 4, 'rgba(0,0,0,0.08)');
  bx(ctx, 0, 160, W, 60, floors[room.floor] || floors.oak);
  for (let y = 166; y < 220; y += 12) bx(ctx, 0, y, W, 2, 'rgba(0,0,0,0.07)');

  const winNight = room.window === 'night';
  bx(ctx, 38, 38, 86, 66, winNight ? '#1b263d' : '#9ecfd8');
  if (winNight) cir(ctx, 104, 52, 7, '#f6d884');
  paintLayer(ctx, ART?.room);
  bx(ctx, 180, 48, 16, 20, life.grain?.color || '#8C1D35');

  if (room.plant !== false) { bx(ctx, 294, 138, 22, 24, '#b46c4e'); bx(ctx, 290, 112, 30, 26, '#4e835c'); }
  if (room.easel) { bx(ctx, 264, 98, 4, 66, '#6f533b'); bx(ctx, 290, 98, 4, 66, '#6f533b'); bx(ctx, 260, 88, 38, 32, '#faf4e6'); bx(ctx, 264, 92, 30, 16, '#3b828e'); }
  if (room.pet) drawPetSprite(ctx, { x: 118, y: 174, s: 1.8, seed: life.pet?.name || 'pet' });
  drawPersonSprite(ctx, { seed: life.id || life.name || 'room', age: life.age || 60, sex: life.sex || 'M', x: 248, y: 184, s: 2.1, shadow: true });
}

export function drawVillage(canvas, lives = [], state = { lantern: false, gather: false }) {
  if (!canvas) return;
  const W = 520, H = 280;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const night = !!state.lantern;
  paintLayer(ctx, ART?.village?.[night ? 'night' : 'day'] || { rects: [[0, 0, W, H, night ? '#24362f' : '#8cb87a']] }, 35);

  const slots = [[36, 48], [134, 48], [336, 48], [44, 174], [148, 174], [282, 174]];
  lives.slice(0, 6).forEach((l, idx) => {
    const [hx, hy] = slots[idx];
    const roof = l.grain?.color || SHIRTS[idx % SHIRTS.length];
    const tall = l.urban && (l.quintile || 3) >= 4;
    const hH = tall ? 46 : 38, hY = hy + (tall ? 10 : 18);
    const trop = ['ssa', 'sa', 'lac', 'mena'].includes(l.region);
    bx(ctx, hx + 40, hY - 14, 7, 10, '#6c635b');
    if (!night) { cir(ctx, hx + 43, hY - 18, 3, 'rgba(255,255,255,0.45)'); cir(ctx, hx + 46, hY - 23, 2.5, 'rgba(255,255,255,0.32)'); }
    bx(ctx, hx, hY, 54, hH, trop && !l.urban ? '#ebd5b8' : '#f3ead8');
    bx(ctx, hx - 4, hY - 9, 62, 11, roof);
    if (l.region === 'eap') { bx(ctx, hx - 7, hY - 6, 4, 4, roof); bx(ctx, hx + 57, hY - 6, 4, 4, roof); }
    bx(ctx, hx + 20, hY + hH - 22, 14, 22, '#6f533c');
    bx(ctx, hx + 6, hY + 8, 10, 10, night ? '#ffd66b' : '#9ed0db');
    if (tall) bx(ctx, hx + 38, hY + 8, 10, 10, night ? '#ffd66b' : '#9ed0db');
    if (l.badges?.includes('entrepreneur') || l.job?.id === 'merchant') {
      bx(ctx, hx + 55, hY + hH - 18, 16, 18, '#7a583b'); bx(ctx, hx + 53, hY + hH - 22, 20, 6, '#C48A2B');
    } else if (!l.urban || l.job?.id === 'farmer') {
      for (let gx = 0; gx < 14; gx += 5) bx(ctx, hx - 14 + gx, hY + hH - 8, 3, 8, '#d9a441');
    } else if (trop) drawTree(ctx, hx + 60, hY + hH, 10, night);
    const vx = state.gather ? 208 + (idx % 3) * 34 : hx + 27;
    const vy = state.gather ? 148 + Math.floor(idx / 3) * 26 : hY + hH + 14;
    drawPersonSprite(ctx, { seed: l.id || l.name, age: l.age || 60, sex: l.sex || 'M', x: vx, y: vy, s: 1.5, shadow: true });
    if (l.pet) drawPetSprite(ctx, { x: vx + 15, y: vy + 2, s: 1.25, seed: l.pet.name, dog: l.pet.kind !== 'cat' });
  });
}

function wrapText(ctx, text, x, y, maxW, lh, maxLines = 4) {
  const chars = [...String(text || '')];
  let line = '', row = 0;
  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxW && line && !/^[”"'.,。，！？]$/.test(chars[i])) {
      ctx.fillText(line, x, y + row * lh);
      row++;
      if (row >= maxLines) return y + row * lh;
      line = chars[i] === ' ' ? '' : chars[i];
    } else line = test;
  }
  if (line && row < maxLines) { ctx.fillText(line, x, y + row * lh); row++; }
  return y + row * lh;
}

export function renderShareCard(canvas, life, template = 'card', format = '4:5', locale = 'en', customQuote = '') {
  if (!canvas || !life) return;
  const W = 720, H = format === '9:16' ? 1280 : format === '1:1' ? 720 : 900;
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const isZh = locale.startsWith('zh'), dark = template === 'signature';
  const ink = dark ? '#F2EEE6' : '#14212B', mut = dark ? '#9AA3B5' : '#5B6770';
  const accent = life.grain?.color || '#8C1D35';
  const tx = (en, zh, tw) => (locale === 'zh-tw' ? (tw || zh) : isZh ? zh : en);
  const cName = isZh ? (life.countryNameZh || life.country?.name_zh) : (life.countryNameEn || life.country?.name_en);
  const gTitle = locale === 'zh-cn' ? life.grain?.zh : locale === 'zh-tw' ? life.grain?.tw : life.grain?.en;
  const causeTxt = life.cause?.labels ? (locale === 'zh-cn' ? life.cause.labels.zh : locale === 'zh-tw' ? life.cause.labels.tw : life.cause.labels.en) : '';
  const jobTxt = life.job ? (locale === 'zh-cn' ? life.job.zh : locale === 'zh-tw' ? life.job.tw : life.job.en) : tx('Youth', '年少时光', '年少時光');
  const outlived = 100 - (life.survivalPct ?? 50);
  const quote = customQuote?.trim() || life.thoughts?.at(-1)?.text || life.bookmarks?.at(-1)?.text || tx('Ordinary days stayed bright long after they passed.', '寻常岁月走过以后，依然在记忆里发着光。', '尋常歲月走過以後，依然在記憶裡發著光。');

  bx(ctx, 0, 0, W, H, dark ? '#12151E' : '#F7F5F0');
  ctx.strokeStyle = dark ? 'rgba(226,180,90,0.28)' : 'rgba(20,33,43,0.12)'; ctx.lineWidth = 2;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  bx(ctx, 0, 0, W, 14, dark ? '#E2B45A' : accent);

  const tf = (s, x, y, c, f) => { ctx.fillStyle = c; ctx.font = f; ctx.fillText(s, x, y); };
  tf(tx('1 in 8 Billion', '80 亿分之 1', '80 億分之 1'), 48, 68, ink, 'bold 28px Georgia, serif');
  ctx.textAlign = 'right'; tf(life.serialId || '', W - 48, 66, mut, '16px monospace'); ctx.textAlign = 'left';
  const labels=[life.isDaily?`DAILY #${life.dailyDate}`:'',(life.generation||1)>1?tx(`GEN ${life.generation}`,`第 ${life.generation} 代`,`第 ${life.generation} 代`):''].filter(Boolean);
  if(labels.length)tf(labels.join(' · '),48,92,mut,'14px sans-serif');

  if (template === 'quote') {
    tf('“', 48, H * 0.32, accent, 'bold 72px Georgia, serif');
    ctx.fillStyle = ink; ctx.font = 'bold 34px Georgia, serif';
    const endY = wrapText(ctx, quote, 52, H * 0.39, W - 104, 52, 5);
    bx(ctx, 52, endY + 26, 64, 4, dark ? '#E2B45A' : accent);
    tf(`${life.name} · ${cName} · ${life.birthYear}–${life.deathYear || life.birthYear + life.age} (${life.age})`, 52, endY + 72, mut, '22px sans-serif');
  } else if (template === 'peers') {
    tf(tx('Born the exact same second', '同一秒降生的世界同行者'), 48, 128, ink, 'bold 34px Georgia, serif');
    tf(`${tx('You:', '你：')} ${life.name} · ${cName} (${life.age})`, 48, 166, mut, '20px sans-serif');
    let y = 224;
    (life.peers || []).slice(0, 4).forEach(p => {
      const pn = isZh ? (p.country?.name_zh || p.country?.name_en) : p.country?.name_en;
      const st = isZh ? (p.status?.zh || p.status?.en) : p.status?.en;
      bx(ctx, 48, y - 34, W - 96, format === '1:1' ? 92 : 114, '#EFECE4');
      bx(ctx, 48, y - 34, 6, format === '1:1' ? 92 : 114, accent);
      tf(`${p.name} · ${pn || ''}`, 70, y, ink, 'bold 22px sans-serif');
      ctx.fillStyle = mut; ctx.font = '19px sans-serif'; wrapText(ctx, st || '', 70, y + 32, W - 140, 26, 2);
      y += format === '1:1' ? 104 : 130;
    });
  } else {
    tf(life.name, 48, 134, ink, 'bold 44px Georgia, serif');
    tf(`${cName} · ${life.birthYear}–${life.deathYear || life.birthYear + life.age} · ${tx(`Age ${life.age}`, `享年 ${life.age} 岁`, `享年 ${life.age} 歲`)}`, 48, 174, mut, '22px sans-serif');

    const tmp = document.createElement('canvas');
    drawPortrait(tmp, life, 'pixel');
    ctx.drawImage(tmp, 48, 206, 136, 136);
    tf(gTitle || '', 208, 248, dark ? '#E2B45A' : accent, 'bold 26px Georgia, serif');
    tf(`${jobTxt} · ${causeTxt}`, 208, 286, ink, '20px sans-serif');
    tf(tx(`Outlived ${outlived}% of cohort · ${life.decisions?.length || 0} decisions`, `超过了同期 ${outlived}% 的人 · 做过 ${life.decisions?.length || 0} 次重大抉择`, `超過了同期 ${outlived}% 的人 · 做過 ${life.decisions?.length || 0} 次重大抉擇`), 208, 322, mut, '19px sans-serif');

    const hist = life.statHistory || [];
    if (template === 'graph' && hist.length > 1) {
      const gx = 48, gy = 374, gw = W - 96, gh = 130;
      bx(ctx, gx, gy, gw, gh, 'rgba(29,111,99,0.08)');
      ctx.strokeStyle = '#1D6F63'; ctx.lineWidth = 4; ctx.beginPath();
      hist.forEach((pt, i) => {
        const px = gx + (i / (hist.length - 1)) * gw, py = gy + gh - (pt.happy / 100) * gh;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    } else if (hist.length) {
      const bw = (W - 96) / Math.max(1, hist.length);
      hist.forEach((pt, i) => bx(ctx, 48 + i * bw, 376, Math.max(2, bw - 1), 46, pt.happy > 72 ? '#1D6F63' : pt.happy > 48 ? '#72A898' : '#C96A4A'));
    }

    const qY = template === 'graph' ? 548 : 472;
    bx(ctx, 48, qY - 22, 4, 72, dark ? '#E2B45A' : accent);
    ctx.fillStyle = ink; ctx.font = 'italic 24px Georgia, serif';
    const nextY = wrapText(ctx, `“${quote}”`, 68, qY, W - 120, 34, 3);

    if (format !== '1:1') {
      const rows = template === 'strip'
        ? (life.bookmarks?.length ? life.bookmarks : (life.log || []).filter(l => l.kind !== 'life')).slice(-3).map(b => `★ ${b.age}: ${b.text}`)
        : [
            tx(`Birth share: ${life.country?.birthShare || '—'}% · Estate: $${(life.inheritance?.estate || 0).toLocaleString()}`, `出生概率权重 ${life.country?.birthShare || '—'}% · 身后留存 $${(life.inheritance?.estate || 0).toLocaleString()}`, `出生機率權重 ${life.country?.birthShare || '—'}% · 身後留存 $${(life.inheritance?.estate || 0).toLocaleString()}`),
            life.funeralText || ''
          ].filter(Boolean);
      ctx.fillStyle = mut; ctx.font = '19px sans-serif';
      let ly = Math.max(nextY + 34, 595);
      rows.forEach(r => { ly = wrapText(ctx, r, 48, ly, W - 96, 28, 2) + 14; });
    }
  }

  tf(tx('1in8billion.live · Real UN statistics · Live the same start', '1in8billion.live · 基于真实联合国人口数据 · 点击同起点链接开启同一生', '1in8billion.live · 基於真實聯合國人口資料 · 點擊同起點連結開啟這一生'), 48, H - 44, mut, '16px monospace');
}
