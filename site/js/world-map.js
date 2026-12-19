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

