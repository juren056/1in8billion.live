// Multi-style Canvas art engine: Pixel, Watercolor, and Ink + Room, Village & 6 Share Card Templates.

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

function applyStyleFilter(ctx, w, h, style) {
  if (style === 'ink') {
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = 'rgba(244, 239, 228, 0.14)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (style === 'watercolor') {
    ctx.save();
    const g = ctx.createRadialGradient(w * 0.5, h * 0.4, 10, w * 0.5, h * 0.5, w * 0.7);
    g.addColorStop(0, 'rgba(255,250,240,0.08)');
    g.addColorStop(1, 'rgba(240,225,205,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function drawPersonSprite(ctx, { seed, age = 25, sex = 'M', x, y, s = 2, style = 'pixel' }) {
  const h = hash(seed);
  const skin = SKINS[h % SKINS.length];
  const shirt = SHIRTS[(h >> 3) % SHIRTS.length];
  const elder = age >= 62;
  const hair = elder ? '#d4d0c8' : ['#2a211c', '#4a3525', '#1d1d24', '#6d4726'][(h >> 5) % 4];
  const r = (dx, dy, w, z, col) => {
    ctx.fillStyle = col;
    if (style === 'watercolor') {
      ctx.beginPath();
      ctx.roundRect(x + dx * s, y + dy * s, w * s, z * s, s * 0.6);
      ctx.fill();
    } else {
      ctx.fillRect(Math.round(x + dx * s), Math.round(y + dy * s), Math.round(w * s), Math.round(z * s));
    }
  };

  if (age < 2) {
    // Swaddled baby
    r(-5, -14, 10, 9, skin);
    r(-5, -15, 10, 3, hair);
    r(-3, -10, 1.5, 1.5, '#222');
    r(1.5, -10, 1.5, 1.5, '#222');
    r(-6, -5, 12, 9, '#f2eee6');
    r(-5, -4, 10, 7, shirt);
    return;
  }

  const body = age < 6 ? 7 : age < 14 ? 10 : 14;
  // Head
  r(-5, -body - 11, 10, 10, skin);
  r(-5, -body - 12, 10, 4, hair);
  if (sex === 'F') {
    r(-6, -body - 10, 2, 9, hair);
    r(4, -body - 10, 2, 9, hair);
  }
  // Eyes & smile
  r(-3, -body - 7, 1.5, 1.8, '#202226');
  r(1.5, -body - 7, 1.5, 1.8, '#202226');
  r(-1, -body - 4, 3, 1, '#a76a58');
  if (elder) {
    r(-4, -body - 8, 3, 3, 'rgba(220,235,240,0.45)');
    r(1, -body - 8, 3, 3, 'rgba(220,235,240,0.45)');
  }
  // Torso & limbs
  r(-5, -body, 10, body - 2, shirt);
  r(-8, -body + 1, 3, Math.max(4, body - 5), shirt);
  r(5, -body + 1, 3, Math.max(4, body - 5), shirt);
  r(-8, -body + Math.max(5, body - 4), 3, 2, skin);
  r(5, -body + Math.max(5, body - 4), 3, 2, skin);
  r(-4, -2, 3.5, 4, '#334155');
  r(0.5, -2, 3.5, 4, '#334155');
}

export function drawPortrait(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';
  const h = hash(life.id || life.name);
  const bgs = ['#dfe8e4', '#ece5d8', '#dde4ec', '#ebdcdc'];
  ctx.fillStyle = style === 'ink' ? '#f3efe6' : bgs[h % bgs.length];
  ctx.fillRect(0, 0, 96, 96);

  // Subtle passport guilloche arch
  ctx.strokeStyle = 'rgba(140, 29, 53, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(48, 52, 36, Math.PI, 0);
  ctx.stroke();

  drawPersonSprite(ctx, { seed: life.id || life.name, age: life.age, sex: life.sex, x: 48, y: 84, s: 2.6, style });
  applyStyleFilter(ctx, 96, 96, style);
}

export function drawScene(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  const W = 480, H = 200;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';

  const year = life.birthYear + life.age;
  const future = year >= 2045;
  const urban = life.urban;
  const age = life.age || 0;

  if (age < 5) {
    // Cozy nursery / family interior
    ctx.fillStyle = '#f2ead8';
    ctx.fillRect(0, 0, W, 148);
    ctx.fillStyle = '#c49d71';
    ctx.fillRect(0, 148, W, 52);
    // Window showing city or hills
    ctx.fillStyle = '#7e6652';
    ctx.fillRect(42, 26, 94, 72);
    ctx.fillStyle = '#a7d6de';
    ctx.fillRect(47, 31, 84, 62);
    ctx.fillStyle = '#f8f5ee';
    ctx.fillRect(87, 31, 4, 62);
    ctx.fillRect(47, 60, 84, 4);
    // Crib & warm rug
    ctx.fillStyle = '#b48a62';
    ctx.fillRect(320, 114, 76, 36);
    ctx.fillStyle = '#fdfaf2';
    ctx.fillRect(326, 120, 64, 18);
    ctx.fillStyle = 'rgba(140, 29, 53, 0.16)';
    ctx.fillRect(150, 162, 180, 24);
  } else if (age < 18 && life.inSchool) {
    // Classroom with chalkboard & desks
    ctx.fillStyle = '#ece6d8';
    ctx.fillRect(0, 0, W, 148);
    ctx.fillStyle = '#b9936c';
    ctx.fillRect(0, 148, W, 52);
    ctx.fillStyle = '#705842';
    ctx.fillRect(130, 24, 220, 82);
    ctx.fillStyle = '#254f41';
    ctx.fillRect(136, 30, 208, 70);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(156, 46, 84, 3);
    ctx.fillRect(156, 58, 120, 3);
    ctx.fillStyle = '#8b6845';
    ctx.fillRect(88, 128, 46, 20);
    ctx.fillRect(346, 128, 46, 20);
  } else if (age >= 63 || life.retired) {
    // Peaceful elder living room with warm lamp & framed life memento
    ctx.fillStyle = '#eae2d2';
    ctx.fillRect(0, 0, W, 148);
    ctx.fillStyle = '#9e7750';
    ctx.fillRect(0, 148, W, 52);
    ctx.fillStyle = '#7e6652';
    ctx.fillRect(44, 28, 92, 72);
    ctx.fillStyle = '#e8c488';
    ctx.fillRect(49, 33, 82, 62);
    ctx.fillStyle = '#7a614a';
    ctx.fillRect(320, 38, 44, 50);
    ctx.fillStyle = life.grain?.color || '#1D6F63';
    ctx.fillRect(325, 43, 34, 40);
    ctx.fillStyle = '#d9b56e';
    ctx.fillRect(408, 92, 26, 18);
    ctx.fillStyle = '#6c5a48';
    ctx.fillRect(419, 110, 4, 40);
  } else {
    // Outdoor neighborhood (urban vs rural)
    ctx.fillStyle = future ? '#d9e7ee' : '#e6eff2';
    ctx.fillRect(0, 0, W, 148);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(58, 22, 42, 10);
    ctx.fillRect(68, 16, 22, 8);
    ctx.fillRect(320, 28, 48, 10);

    if (urban) {
      const h = hash(life.rawCountryId || 'ETH');
      for (let x = 0; x < W; x += 44) {
        const bh = 42 + ((h + x * 17) % 62);
        ctx.fillStyle = (x / 44) % 2 ? '#b6c5ce' : '#9fb1bd';
        ctx.fillRect(x + 2, 148 - bh, 38, bh);
        ctx.fillStyle = '#e7f1f4';
        for (let wy = 154 - bh; wy < 140; wy += 12) {
          ctx.fillRect(x + 8, wy, 6, 6);
          ctx.fillRect(x + 22, wy, 6, 6);
        }
      }
      if (future) {
        ctx.fillStyle = '#5c7382';
        ctx.fillRect(0, 74, W, 5);
        ctx.fillStyle = '#1D6F63';
        ctx.fillRect(190, 64, 72, 10);
      }
    } else {
      ctx.fillStyle = '#b4c9a8';
      ctx.beginPath();
      ctx.moveTo(0, 148); ctx.lineTo(140, 104); ctx.lineTo(290, 132); ctx.lineTo(480, 98); ctx.lineTo(480, 148);
      ctx.fill();
      ctx.fillStyle = '#e6d6bc';
      ctx.fillRect(338, 100, 76, 48);
      ctx.fillStyle = '#9c5243';
      ctx.fillRect(330, 92, 92, 12);
      ctx.fillStyle = '#735743';
      ctx.fillRect(368, 120, 16, 28);
      ctx.fillStyle = '#9fd1d8';
      ctx.fillRect(346, 112, 14, 14);
    }

    ctx.fillStyle = urban ? '#6b757d' : '#c9b38c';
    ctx.fillRect(0, 148, W, 52);
    ctx.fillStyle = urban ? '#9ba4ab' : '#9eb887';
    ctx.fillRect(0, 148, W, 8);
  }

  // Cast members standing together
  const actors = [{ seed: life.id, age: life.age, sex: life.sex }];
  if (life.age < 18) {
    if (life.mother?.alive) actors.push({ seed: life.mother.name, age: life.mother.age, sex: 'F' });
    if (life.father?.alive) actors.push({ seed: life.father.name, age: life.father.age, sex: 'M' });
  } else {
    if (life.spouse?.alive) actors.push({ seed: life.spouse.name, age: life.spouse.age, sex: life.spouse.sex });
    life.children.slice(0, 3).forEach(ch => {
      if (ch.alive) actors.push({ seed: ch.name, age: ch.age, sex: ch.sex });
    });
  }

  const startX = 240 - ((actors.length - 1) * 34) / 2;
  actors.forEach((a, i) => {
    drawPersonSprite(ctx, { ...a, x: startX + i * 34, y: 176, s: 2.1, style });
  });

  applyStyleFilter(ctx, W, H, style);
}

export function drawFuneral(canvas, life, style = 'pixel') {
  if (!canvas || !life) return;
  const W = 480, H = 220;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = style !== 'pixel';

  ctx.fillStyle = '#181c26';
  ctx.fillRect(0, 0, W, 155);
  ctx.fillStyle = '#2b3340';
  ctx.fillRect(0, 155, W, 65);

  // Stars
  ctx.fillStyle = 'rgba(255,244,214,0.6)';
  for (let i = 0; i < 24; i++) {
    ctx.fillRect((i * 73) % W, (i * 29) % 100, 2, 2);
  }

  const rel = (life.religion?.en || '').toLowerCase();
  if (rel.includes('islam')) {
    // Sunset crescent & white shroud procession
    ctx.fillStyle = '#e8c47a';
    ctx.beginPath(); ctx.arc(410, 48, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#181c26';
    ctx.beginPath(); ctx.arc(416, 44, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2eee6';
    ctx.fillRect(205, 160, 70, 14);
  } else if (['CHN', 'TWN', 'HKG', 'JPN', 'KOR'].includes(life.rawCountryId) || rel.includes('buddh')) {
    // White mourning lanterns & incense
    ctx.fillStyle = '#e8e5dc';
    ctx.fillRect(140, 72, 18, 24);
    ctx.fillRect(322, 72, 18, 24);
    ctx.fillStyle = '#8b7355';
    ctx.fillRect(216, 134, 48, 22);
    ctx.fillStyle = '#f2b84b';
    ctx.fillRect(239, 124, 3, 6);
  } else {
    // Cypress trees & quiet stone memorial
    ctx.fillStyle = '#2d4739';
    ctx.fillRect(88, 92, 16, 63);
    ctx.fillRect(376, 92, 16, 63);
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(224, 118, 32, 37);
  }

  // Mourners
  const count = Math.min(4, 1 + (life.children?.length || 0) + (life.spouse ? 1 : 0));
  for (let i = 0; i < count; i++) {
    drawPersonSprite(ctx, { seed: `${life.id}-m-${i}`, age: 34, sex: i % 2 ? 'F' : 'M', x: 140 + i * 30, y: 184, s: 1.9, style });
  }
}

export function drawRoom(canvas, room = {}, life = {}) {
  if (!canvas) return;
  const W = 420, H = 220;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const walls = { warm: '#f0e6d2', sage: '#dde6dc', slate: '#dce3eb', dusk: '#333a4a' };
  const floors = { oak: '#b5895a', walnut: '#785538', tile: '#c4bfb4' };
  ctx.fillStyle = walls[room.wall] || walls.warm;
  ctx.fillRect(0, 0, W, 160);
  ctx.fillStyle = floors[room.floor] || floors.oak;
  ctx.fillRect(0, 160, W, 60);
  for (let y = 165; y < 220; y += 12) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(0, y, W, 2);
  }

  // Window
  ctx.fillStyle = '#7c6550';
  ctx.fillRect(32, 32, 98, 78);
  ctx.fillStyle = room.window === 'night' ? '#1f2b44' : '#9ecfd8';
  ctx.fillRect(38, 38, 86, 66);
  ctx.fillStyle = '#f7f4ec';
  ctx.fillRect(79, 38, 4, 66);
  ctx.fillRect(38, 69, 86, 4);

  // Framed wall mementos
  ctx.fillStyle = '#6d5846';
  ctx.fillRect(170, 38, 36, 40);
  ctx.fillStyle = '#faf5ea';
  ctx.fillRect(174, 42, 28, 32);
  ctx.fillStyle = life.grain?.color || '#8C1D35';
  ctx.fillRect(180, 48, 16, 20);

  // Table & tea
  ctx.fillStyle = '#8b633f';
  ctx.fillRect(150, 148, 88, 8);
  ctx.fillRect(158, 156, 6, 22);
  ctx.fillRect(224, 156, 6, 22);
  ctx.fillStyle = '#f2eee6';
  ctx.fillRect(184, 138, 16, 10);

  if (room.plant !== false) {
    ctx.fillStyle = '#b46c4e';
    ctx.fillRect(344, 140, 22, 24);
    ctx.fillStyle = '#4e835c';
    ctx.fillRect(342, 114, 26, 26);
  }
  if (room.easel) {
    ctx.fillStyle = '#6f533b';
    ctx.fillRect(284, 102, 4, 66);
    ctx.fillRect(312, 102, 4, 66);
    ctx.fillStyle = '#faf4e6';
    ctx.fillRect(282, 92, 36, 32);
    ctx.fillStyle = '#3b828e';
    ctx.fillRect(286, 96, 28, 14);
  }
  if (room.pet) {
    ctx.fillStyle = '#c89b6d';
    ctx.fillRect(114, 168, 18, 10);
    ctx.fillRect(128, 162, 8, 8);
  }

  drawPersonSprite(ctx, { seed: life.id || life.name || 'room', age: life.age || 60, sex: life.sex || 'M', x: 256, y: 184, s: 2.1 });
}

export function drawVillage(canvas, lives = [], state = { lantern: false, gather: false }) {
  if (!canvas) return;
  const W = 520, H = 280;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  // Meadow & paths
  ctx.fillStyle = state.lantern ? '#24342e' : '#8cb87a';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#dfd0ad';
  ctx.fillRect(0, 126, W, 26);
  ctx.fillRect(246, 0, 28, H);

  // Town square & well
  ctx.fillStyle = '#cfc9bc';
  ctx.fillRect(204, 100, 112, 78);
  ctx.fillStyle = '#6d7a84';
  ctx.fillRect(248, 128, 24, 20);
  ctx.fillStyle = '#8C1D35';
  ctx.fillRect(244, 114, 32, 8);

  // Pond
  ctx.fillStyle = '#5da4bd';
  ctx.fillRect(26, 194, 78, 54);

  // Houses for past lives (up to 6 visible plots)
  const slots = [
    [42, 34], [140, 34], [344, 34],
    [42, 164], [344, 164], [430, 164]
  ];
  lives.slice(0, 6).forEach((l, idx) => {
    const [hx, hy] = slots[idx];
    const roof = l.grain?.color || SHIRTS[idx % SHIRTS.length];
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(hx, hy + 18, 54, 40);
    ctx.fillStyle = roof;
    ctx.fillRect(hx - 4, hy + 8, 62, 12);
    ctx.fillStyle = '#6f533c';
    ctx.fillRect(hx + 20, hy + 36, 14, 22);
    // Resident villager
    const vx = state.gather ? 226 + idx * 14 : hx + 27;
    const vy = state.gather ? 154 : hy + 72;
    drawPersonSprite(ctx, { seed: l.id || l.name, age: l.age || 60, sex: l.sex || 'M', x: vx, y: vy, s: 1.5 });
  });

  if (state.lantern) {
    ctx.fillStyle = '#ffcf66';
    for (let i = 0; i < 12; i++) {
      ctx.fillRect(40 + ((i * 41) % 440), 18 + ((i * 23) % 90), 6, 8);
    }
  }
}

export function renderShareCard(canvas, life, template = 'card', format = '4:5', locale = 'en') {
  if (!canvas || !life) return;
  const W = 720;
  const H = format === '9:16' ? 1280 : 900;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = template === 'signature' ? '#141720' : '#F7F5F0';
  ctx.fillRect(0, 0, W, H);
  const dark = template === 'signature';
  const ink = dark ? '#F2EEE6' : '#14212B';
  const mut = dark ? '#9AA3B5' : '#5B6770';
  const accent = life.grain?.color || '#8C1D35';

  // Top band
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, W, 18);

  ctx.fillStyle = ink;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('1 in 8 Billion', 48, 78);
  ctx.fillStyle = mut;
  ctx.font = '18px monospace';
  ctx.fillText(life.serialId || '', W - 240, 76);

  ctx.fillStyle = ink;
  ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText(life.name, 48, 152);
  ctx.fillStyle = mut;
  ctx.font = '24px sans-serif';
  const cName = locale.startsWith('zh') ? (life.countryNameZh || life.country?.name_zh) : (life.countryNameEn || life.country?.name_en);
  ctx.fillText(`${cName} · ${life.birthYear}–${life.deathYear || life.birthYear + life.age} (${life.age})`, 48, 194);

  if (template === 'card' || template === 'strip') {
    const tmp = document.createElement('canvas');
    drawPortrait(tmp, life, 'pixel');
    ctx.drawImage(tmp, 48, 232, 160, 160);
    ctx.fillStyle = ink;
    ctx.font = 'bold 28px Georgia, serif';
    const gTitle = locale === 'zh-cn' ? life.grain?.zh : locale === 'zh-tw' ? life.grain?.tw : life.grain?.en;
    ctx.fillText(gTitle || '', 232, 282);
    ctx.fillStyle = mut;
    ctx.font = '22px sans-serif';
    ctx.fillText(life.cause?.labels ? (locale === 'zh-cn' ? life.cause.labels.zh : locale === 'zh-tw' ? life.cause.labels.tw : life.cause.labels.en) : '', 232, 326);
    ctx.fillText(`Survival percentile: ${life.survivalPct ?? 50}%`, 232, 364);
  }

  // Happiness barcode strip
  const hist = life.statHistory || [];
  if (hist.length) {
    const bw = (W - 96) / Math.max(1, hist.length);
    hist.forEach((pt, idx) => {
      const v = pt.happy || 50;
      ctx.fillStyle = v > 72 ? '#1D6F63' : v > 48 ? '#72A898' : '#C96A4A';
      ctx.fillRect(48 + idx * bw, 430, Math.max(2, bw - 1), 64);
    });
  }

  // Bookmarked / key lines
  ctx.fillStyle = ink;
  ctx.font = '22px sans-serif';
  const lines = (life.thoughts?.length ? life.thoughts.map(t => `"${t.text}"`) : (life.bookmarks?.length ? life.bookmarks : (life.log || []).slice(-4))).slice(0, 5);
  let y = 550;
  for (const item of lines) {
    const txt = typeof item === 'string' ? item : `Age ${item.age}: ${item.text}`;
    ctx.fillText(txt.slice(0, 54), 48, y);
    y += 46;
  }

  ctx.fillStyle = mut;
  ctx.font = '18px monospace';
  ctx.fillText('1in8billion.live · Free real-statistics life simulation', 48, H - 46);
}
