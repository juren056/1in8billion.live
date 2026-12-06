// Data visualization components: 10x10 Life Map, Survival Curve,
// 16-Grains Radar Flower, Financial & Happiness Barcode charts, and 5-year Sparklines.
import { lifeTable } from './sim-engine.js';
export { drawWorldMap } from './sim-shared.js';

export function renderLifeMapHtml(life, locale = 'en') {
  const le = Math.round(life.country?.le || 72);
  const cells = [];
  for (let age = 0; age < 100; age++) {
    const snap = life.statHistory?.[age];
    const isLE = age === le;
    const isNow = age === life.age && !life.died;
    let bg = 'var(--c-map-empty)';
    if (snap) {
      const h = snap.happy;
      bg = h >= 75 ? '#1D6F63' : h >= 58 ? '#4D9486' : h >= 42 ? '#8DBAA9' : '#C98A70';
    }
    const cls = `lm-cell${isLE ? ' is-le' : ''}${isNow ? ' is-now' : ''}`;
    cells.push(`<span class="${cls}" style="background:${bg}" title="Age ${age}${snap ? ' · Happiness ' + snap.happy : ''}"></span>`);
  }
  const legend = locale === 'zh-cn'
    ? `1 格 = 1 年 · 越深越幸福 · 框线 = 预期寿命 (${le} 岁)`
    : locale === 'zh-tw'
      ? `1 格 = 1 年 · 越深越幸福 · 框線 = 預期壽命 (${le} 歲)`
      : `1 square = 1 year · darker = happier · outlined = life expectancy (${le})`;
  return `<div class="lm-grid">${cells.join('')}</div><p class="lm-legend">${legend}</p>`;
}

export function renderSurvivalCurveSvg(country, sex, currentAge = 0, locale = 'en') {
  const lt = lifeTable(country, sex);
  const W = 280, H = 135, padL = 28, padR = 10, padT = 10, padB = 22;
  const cw = W - padL - padR, ch = H - padT - padB;
  const pts = [];
  const worldPts = [];
  for (let a = 0; a <= 100; a += 5) {
    const x = padL + (a / 100) * cw;
    const sC = lt.l[a] ?? 0;
    const y = padT + (1 - sC) * ch;
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    // Approximate world average baseline curve
    const sW = a < 5 ? 0.96 : Math.max(0, 1 - Math.pow(a / 88, 4.2));
    const yW = padT + (1 - sW) * ch;
    worldPts.push(`${x.toFixed(1)},${yW.toFixed(1)}`);
  }
  const curX = padL + (Math.min(100, currentAge) / 100) * cw;
  const curS = lt.l[Math.min(110, currentAge)] ?? 0;
  const curY = padT + (1 - curS) * ch;
  return `
    <svg viewBox="0 0 ${W} ${H}" class="surv-svg" role="img" aria-label="Survival curve">
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="var(--c-line)"/>
      <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="var(--c-line)"/>
      <polyline fill="none" stroke="var(--c-mut)" stroke-dasharray="3,3" stroke-width="1.5" points="${worldPts.join(' ')}"/>
      <polyline fill="none" stroke="var(--c-teal)" stroke-width="2.2" points="${pts.join(' ')}"/>
      <circle cx="${curX.toFixed(1)}" cy="${curY.toFixed(1)}" r="4" fill="var(--c-crimson)"/>
      <text x="${padL - 4}" y="${padT + 8}" text-anchor="end" font-size="9" fill="var(--c-mut)">100%</text>
      <text x="${padL - 4}" y="${H - padB}" text-anchor="end" font-size="9" fill="var(--c-mut)">0%</text>
      <text x="${padL}" y="${H - 6}" font-size="9" fill="var(--c-mut)">0</text>
      <text x="${padL + cw * 0.5}" y="${H - 6}" text-anchor="middle" font-size="9" fill="var(--c-mut)">50</text>
      <text x="${W - padR}" y="${H - 6}" text-anchor="end" font-size="9" fill="var(--c-mut)">100</text>
    </svg>
    <p class="surv-note">${Math.round(curS * 100)}% ${locale.startsWith('zh') ? '同龄存活率' : 'alive at age ' + currentAge}</p>
  `;
}

export function renderSparklineSvg(values = [], color = 'var(--c-teal)') {
  const slice = values.slice(-8);
  if (slice.length < 2) return '';
  const W = 54, H = 18;
  const pts = slice.map((v, i) => {
    const x = (i / (slice.length - 1)) * (W - 4) + 2;
    const y = H - 2 - (Math.max(0, Math.min(100, v)) / 100) * (H - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  return `<svg class="spark" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline fill="none" stroke="${color}" stroke-width="1.8" points="${pts}"/></svg>`;
}

export function renderGrainRadarSvg(axes = [50, 50, 50, 50], color = '#8C1D35', locale = 'en') {
  const W = 220, H = 220, cx = 110, cy = 110, R = 70;
  const labels = locale.startsWith('zh')
    ? ['群体/工作', '扎根/远行', '平静/波澜', '当下/长远']
    : ['Together/Work', 'Roots/Wind', 'Still/Waves', 'Today/Tomorrow'];
  const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const poly = axes.map((v, i) => {
    const d = (v / 100) * R;
    return `${(cx + dirs[i][0] * d).toFixed(1)},${(cy + dirs[i][1] * d).toFixed(1)}`;
  }).join(' ');
  return `
    <svg viewBox="0 0 ${W} ${H}" class="grain-svg" role="img" aria-label="Life grain radar">
      <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--c-line)"/>
      <circle cx="${cx}" cy="${cy}" r="${R * 0.5}" fill="none" stroke="var(--c-line)" stroke-dasharray="2,3"/>
      <line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="var(--c-line)"/>
      <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="var(--c-line)"/>
      <polygon points="${poly}" fill="${color}33" stroke="${color}" stroke-width="2.2"/>
      <text x="${cx}" y="20" text-anchor="middle" font-size="10" fill="var(--c-mut)">${labels[0]}</text>
      <text x="${W - 8}" y="${cy + 3}" text-anchor="end" font-size="10" fill="var(--c-mut)">${labels[1]}</text>
      <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--c-mut)">${labels[2]}</text>
      <text x="8" y="${cy + 3}" text-anchor="start" font-size="10" fill="var(--c-mut)">${labels[3]}</text>
    </svg>
  `;
}

export function renderFinancialChartsHtml(history = [], locale = 'en') {
  if (!history.length) return '';
  const W = 320, H = 120, pad = 22;
  const maxNet = Math.max(1000, ...history.map(h => Math.abs(h.netAssets || 0)));
  const cw = W - pad * 2, ch = H - pad * 2;
  const netPts = history.map((h, i) => {
    const x = pad + (i / Math.max(1, history.length - 1)) * cw;
    const y = pad + ch / 2 - ((h.netAssets || 0) / maxNet) * (ch / 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const rankPts = history.map((h, i) => {
    const x = pad + (i / Math.max(1, history.length - 1)) * cw;
    const y = pad + (1 - (h.worldRank || 50) / 100) * ch;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
  const barcode = history.map(h => {
    const col = h.happy >= 72 ? '#1D6F63' : h.happy >= 50 ? '#68A395' : '#C96A4A';
    return `<span style="background:${col}" title="Age ${h.age}: ${h.happy}"></span>`;
  }).join('');

  return `
    <div class="fin-charts">
      <div class="chart-box">
        <h4>${locale.startsWith('zh') ? '历年幸福条码' : 'Happiness barcode across life'}</h4>
        <div class="happy-barcode">${barcode}</div>
      </div>
      <div class="chart-box">
        <h4>${locale.startsWith('zh') ? '全球收入分位与净资产变化' : 'World income percentile & net worth'}</h4>
        <svg viewBox="0 0 ${W} ${H}" class="fin-svg">
          <line x1="${pad}" y1="${pad + ch / 2}" x2="${W - pad}" y2="${pad + ch / 2}" stroke="var(--c-line)" stroke-dasharray="3,3"/>
          <polyline fill="none" stroke="var(--c-teal)" stroke-width="2" points="${rankPts}"/>
          <polyline fill="none" stroke="var(--c-crimson)" stroke-width="2" points="${netPts}"/>
        </svg>
        <p class="chart-key"><i style="background:var(--c-teal)"></i> ${locale.startsWith('zh') ? '全球收入分位' : 'World income rank'} &nbsp; <i style="background:var(--c-crimson)"></i> ${locale.startsWith('zh') ? '净资产曲线' : 'Net worth'}</p>
      </div>
    </div>
  `;
}
