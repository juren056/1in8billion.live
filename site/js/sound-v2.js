/* 「此生」声音引擎 v2 —— 音效 + 自适应背景音乐，全部 WebAudio 实时合成。
 * 0 个音频文件、0 个第三方采样 → 无版权/授权风险。旋律与和声均为本项目原创的程序化编排。
 * 兼容 v1：Snd.tick() whoosh() heartbeat() flip() chime() echo() river() star() stamp() page()
 *           Snd.setSoft(v) Snd.toggle() Snd.on   —— 旧调用全部照常工作。
 * 新增：   见文件末尾 API 与 README（cue 表）。
 * 规则：
 *  - 首次用户手势（pointerdown/keydown/touchend）后才创建 AudioContext（遵守浏览器自动播放策略）。
 *  - 音乐与音效两条独立总线：各自音量 + 各自静音，设置存 localStorage（cisheng:audio-v2）。
 *  - 柔和模式 / prefers-reduced-motion：默认全部静音（与 DESIGN-SYSTEM.md 一致）；可配置为 'gentle'
 *    （音效减半、去掉冲击类、音乐只用平静段落）。
 *  - 标签页隐藏时挂起 AudioContext；回来后自动恢复。
 *  - 低功耗设备（≤4 核或 Save-Data）自动用延迟回声替代卷积混响、垫音只用单振荡器。
 */
(function (root) {
'use strict';
const KEY = 'cisheng:audio-v2';
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------------- 音频图 ---------------- */
function makeNoise(c, sec) { const n = c.sampleRate * sec | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0), r = rng(7); for (let i = 0; i < n; i++) d[i] = r() * 2 - 1; return b; }
function makeIR(c, sec, decay) { const n = c.sampleRate * sec | 0, b = c.createBuffer(2, n, c.sampleRate), r = rng(11); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < n; i++) { const x = i / n; d[i] = (r() * 2 - 1) * Math.pow(1 - x, decay) * (i < 64 ? i / 64 : 1); } } return b; }
function buildGraph(c, o) {
  const G = { ctx: c, low: !!o.lowPower };
  G.master = c.createGain(); G.master.gain.value = 0.9;
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.25;
  G.master.connect(comp); comp.connect(c.destination);
  const verbIn = c.createGain(), verbOut = c.createGain(); verbOut.gain.value = 0.6; verbOut.connect(G.master);
  if (G.low) { const d = c.createDelay(1), fb = c.createGain(), lp = c.createBiquadFilter(); d.delayTime.value = 0.27; fb.gain.value = 0.42; lp.type = 'lowpass'; lp.frequency.value = 2000; verbIn.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(verbOut); }
  else { const cv = c.createConvolver(); cv.buffer = makeIR(c, 3.2, 2.4); verbIn.connect(cv); cv.connect(verbOut); }
  const bus = (vol) => { const dry = c.createGain(), wet = c.createGain(); dry.gain.value = wet.gain.value = vol; dry.connect(G.master); wet.connect(verbIn); return { dry, wet }; };
  G.sfx = bus(o.sfx); G.music = bus(o.music);
  G.noise = makeNoise(c, 2.5);
  return G;
}
function setBusVol(G, b, v, t) { const now = t ?? G.ctx.currentTime; [b.dry, b.wet].forEach(n => { n.gain.cancelScheduledValues(now); n.gain.setTargetAtTime(v, now, 0.08); }); }
function route(G, node, bus, wet) { node.connect(bus.dry); if (wet > 0) { const s = G.ctx.createGain(); s.gain.value = wet; node.connect(s); s.connect(bus.wet); } }
function panNode(G, node, pan) { if (!pan || !G.ctx.createStereoPanner) return node; const p = G.ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); return p; }

/* ---------------- 合成声部 ---------------- */
// 通用振荡器声部：a 起音，len 持续，r 释放，sus 持续电平比例
function voice(G, bus, o) {
  const c = G.ctx, t = o.t, a = o.a ?? 0.005, len = Math.max(o.len ?? 0.2, a), r = o.r ?? 0.15, g = o.g ?? 0.1;
  const v = c.createGain(), oscs = [];
  const dets = o.unison ? (G.low ? [0] : [-o.unison, o.unison]) : [o.detune || 0];
  let head = v;
  if (o.lp || o.hp || o.bp) { const f = c.createBiquadFilter(); f.type = o.lp ? 'lowpass' : o.hp ? 'highpass' : 'bandpass'; const f0 = o.lp || o.hp || o.bp; f.frequency.setValueAtTime(f0, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + (o.fglide || len)); f.Q.value = o.q ?? 0.7; f.connect(v); head = f; }
  dets.forEach(dt => { const s = c.createOscillator(); s.type = o.type || 'sine'; s.frequency.setValueAtTime(o.f, t); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide || len)); s.detune.value = dt; if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vibRate || 5; lg.gain.value = o.vib; l.connect(lg); lg.connect(s.detune); l.start(t); l.stop(t + len + r + 0.1); } s.connect(head); oscs.push(s); });
  const p = v.gain; const peak = g / dets.length;
  p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
  if (o.decay) { p.setTargetAtTime(0, t + a, o.decay / 4); }
  else { if (o.sus != null && o.sus < 1) p.setTargetAtTime(peak * o.sus, t + a, Math.max(0.01, (len - a) / 3)); p.setTargetAtTime(0, t + len, Math.max(0.005, r / 5)); }
  const end = o.decay ? t + a + o.decay * 1.2 : t + len + r;
  oscs.forEach(s => { s.start(t); s.stop(end + 0.05); });
  route(G, panNode(G, v, o.pan), bus, o.wet ?? 0.15);
  return { gain: v, oscs, end };
}
// 噪声声部（共享噪声缓冲，随机偏移）
function noise(G, bus, o) {
  const c = G.ctx, t = o.t, a = o.a ?? 0.002, len = Math.max(o.len ?? 0.1, a), r = o.r ?? 0.05, g = o.g ?? 0.1;
  const s = c.createBufferSource(); s.buffer = G.noise; s.loop = true; s.playbackRate.value = o.rate || 1;
  const f = c.createBiquadFilter(); f.type = o.type || 'lowpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.fglide || len)); f.Q.value = o.q ?? 0.7;
  const v = c.createGain(); s.connect(f); f.connect(v);
  const p = v.gain; p.setValueAtTime(0, t);
  if (o.curve === 'exp') { p.setValueAtTime(0.0001, t); p.exponentialRampToValueAtTime(g, t + a); } else p.linearRampToValueAtTime(g, t + a);
  if (o.decay) p.setTargetAtTime(0, t + a, o.decay / 4); else p.setTargetAtTime(0, t + len, Math.max(0.003, r / 5));
  const end = o.decay ? t + a + o.decay * 1.2 : t + len + r;
  s.start(t, (Math.random() * 2) % 2); s.stop(end + 0.05);
  route(G, panNode(G, v, o.pan), bus, o.wet ?? 0.1);
  return { gain: v, src: s, end };
}
// 钟/铃：不和谐泛音叠加，衰减不同
function bell(G, bus, t, m, g, dec, o = {}) {
  const f = mtof(m); [[1, 1, 1], [2.01, 0.42, 0.62], [2.76, 0.22, 0.42], [5.4, 0.08, 0.22]].forEach(([k, a, d], i) => {
    if (G.low && i > 2) return; voice(G, bus, { t, f: f * k, g: g * a, a: 0.003, decay: dec * d, wet: o.wet ?? 0.45, pan: o.pan || 0 });
  });
}
// 拨弦：三角波 + 八度正弦，快速衰减
function pluck(G, bus, t, m, g, dec, o = {}) {
  const f = mtof(m); voice(G, bus, { t, f, type: 'triangle', g, a: 0.004, decay: dec, lp: o.lp || 2400, wet: o.wet ?? 0.25, pan: o.pan || 0 });
  if (!G.low) voice(G, bus, { t, f: f * 2, g: g * 0.25, a: 0.002, decay: dec * 0.4, wet: o.wet ?? 0.25, pan: o.pan || 0 });
}
// 垫音：一组和弦音共用一个滤波器
function pad(G, bus, t, len, notes, o = {}) {
  const c = G.ctx, f = c.createBiquadFilter(), v = c.createGain(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp || 800, t); if (o.lp2) f.frequency.linearRampToValueAtTime(o.lp2, t + len); f.Q.value = o.q ?? 0.9; f.connect(v);
  const a = o.a ?? 1.2, r = o.r ?? 1.8, g = o.g ?? 0.03, p = v.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(g, t + a); p.setTargetAtTime(0, t + Math.max(len, a), r / 5);
  const det = G.low ? [0] : [-9, 8];
  notes.forEach(m => det.forEach(d => { const s = c.createOscillator(); s.type = o.type || 'sawtooth'; s.frequency.value = mtof(m); s.detune.value = d; s.connect(f); s.start(t); s.stop(t + len + r + 0.1); }));
  route(G, panNode(G, v, o.pan), bus, o.wet ?? 0.5);
}
// 低频心跳/鼓：音高下滑的正弦 + 轻微咔嗒
function thump(G, bus, t, g, o = {}) {
  voice(G, bus, { t, f: o.f || 95, f2: o.f2 || 40, glide: 0.12, g, a: 0.004, decay: o.dec || 0.32, lp: 260, wet: o.wet ?? 0.08 });
  // 手机扬声器听不到 60Hz 以下：加一层 150–250Hz 的"体感"泛音，保证手机上也能听见心跳
  voice(G, bus, { t, f: (o.f || 95) * 2.2, f2: (o.f2 || 40) * 2.6, glide: 0.08, type: 'triangle', g: g * 0.32, a: 0.003, decay: 0.12, lp: 700, wet: o.wet ?? 0.08 });
  noise(G, bus, { t, len: 0.02, g: g * 0.18, f: 900, r: 0.03, wet: 0 });
}

/* ---------------- 音效（cue） ---------------- */
// 每个 cue：(G, bus, t, opts) => 可选返回句柄
const CUES = {
  tick(G, B, t) { voice(G, B, { t, f: 1850, g: 0.16, a: 0.001, decay: 0.055, wet: 0.1 }); noise(G, B, { t, len: 0.01, g: 0.11, type: 'highpass', f: 3800, r: 0.02, wet: 0 }); },
  ui(G, B, t) { voice(G, B, { t, f: 1180, g: 0.16, a: 0.002, decay: 0.085, wet: 0.14 }); voice(G, B, { t, f: 590, type: 'triangle', g: 0.13, a: 0.002, decay: 0.1, wet: 0.1 }); },
  whoosh(G, B, t, o = {}) { const d = o.dur || 1.1; noise(G, B, { t, a: d * 0.55, len: d * 0.55, r: d * 0.45, g: 0.22, type: 'bandpass', f: 280, f2: 3600, fglide: d * 0.7, q: 1.1, wet: 0.35, curve: 'exp' }); },
  heartbeat(G, B, t, o = {}) { const bpm = o.bpm || 64, s = o.g ?? 1, gap = 0.26 * 64 / bpm; thump(G, B, t, 0.55 * s, { f: 80, f2: 38, dec: 0.3 }); thump(G, B, t + gap, 0.38 * s, { f: 70, f2: 36, dec: 0.34 }); },
  flip(G, B, t) { noise(G, B, { t, len: 0.05, g: 0.2, type: 'bandpass', f: 2600, q: 0.9, r: 0.06, wet: 0.08 }); voice(G, B, { t: t + 0.01, f: 900, f2: 520, g: 0.03, a: 0.002, decay: 0.08, wet: 0.05 }); },
  // 命运牌：出身/运气/选择 三张依次 → 合成一个 D 小调和弦
  fate(G, B, t, o = {}) { CUES.flip(G, B, t); const m = { origin: 74, luck: 77, choice: 81 }[o.kind || 'origin']; bell(G, B, t + 0.03, m, 0.09, 2.2, { pan: { origin: -0.35, luck: 0, choice: 0.35 }[o.kind || 'origin'] }); if (o.kind === 'luck') voice(G, B, { t: t + 0.03, f: mtof(m), g: 0.02, a: 0.2, len: 0.6, r: 0.8, vib: 25, vibRate: 6, wet: 0.6 }); },
  chime(G, B, t) { bell(G, B, t, 81, 0.07, 1.6); bell(G, B, t + 0.08, 86, 0.06, 1.8); },
  echo(G, B, t) { [0, 0.34, 0.68, 1.02].forEach((d, i) => bell(G, B, t + d, i % 2 ? 81 : 74, 0.07 * Math.pow(0.55, i), 1.6, { pan: i % 2 ? 0.5 : -0.5, wet: 0.7 })); voice(G, B, { t, f: mtof(62), g: 0.03, a: 0.3, len: 1.0, r: 1.2, vib: 18, wet: 0.7 }); },
  river(G, B, t) { voice(G, B, { t, f: 220, f2: 330, glide: 0.5, g: 0.07, a: 0.08, len: 0.4, r: 0.4, lp: 1400, wet: 0.4 }); noise(G, B, { t, a: 0.2, len: 0.3, r: 0.4, g: 0.06, type: 'bandpass', f: 700, f2: 1100, q: 2, wet: 0.4 }); },
  star(G, B, t, o = {}) { const P = [86, 88, 91, 93, 98, 100]; const m = o.m || P[Math.floor(Math.random() * P.length)]; bell(G, B, t, m, 0.045, 1.2, { pan: (Math.random() - 0.5) * 0.8, wet: 0.7 }); },
  stamp(G, B, t) { voice(G, B, { t, f: 120, f2: 48, glide: 0.1, g: 0.5, a: 0.002, decay: 0.22, lp: 400, wet: 0.12 }); noise(G, B, { t, len: 0.05, g: 0.5, f: 700, r: 0.08, wet: 0.15 }); noise(G, B, { t: t + 0.012, len: 0.04, g: 0.09, type: 'bandpass', f: 2400, r: 0.05, wet: 0.1 }); },
  page(G, B, t) { noise(G, B, { t, a: 0.06, len: 0.18, r: 0.15, g: 0.11, type: 'bandpass', f: 1600, f2: 3800, q: 0.8, wet: 0.12 }); },
  // 出生前蓄力：滤波噪声上扫 + 锯齿上滑 + 越来越快的钟表声，结尾突然抽空
  riser(G, B, t, o = {}) {
    const d = o.dur || 3.6;
    noise(G, B, { t, a: d, len: d, r: 0.04, g: 0.2, type: 'bandpass', f: 180, f2: 5200, fglide: d, q: 1.4, wet: 0.3, curve: 'exp' });
    voice(G, B, { t, f: mtof(45), f2: mtof(69), glide: d, type: 'sawtooth', unison: 12, g: 0.07, a: d * 0.95, len: d, r: 0.03, lp: 300, lp2: 4200, fglide: d, wet: 0.3 });
    voice(G, B, { t, f: mtof(50), f2: mtof(74), glide: d, type: 'sawtooth', g: 0.04, a: d * 0.95, len: d, r: 0.03, lp: 300, lp2: 3800, fglide: d, wet: 0.3 });
    let x = 0, k = 0; while (x < d - 0.05) { CUES.tick(G, B, t + x); x += Math.max(0.06, 0.42 * Math.pow(0.86, k++)); }
  },
  // 出生揭晓：次低频冲击 + 噪声爆 + 明亮的 D 大调加九和弦（光）
  reveal(G, B, t) {
    voice(G, B, { t, f: 62, f2: 30, glide: 1.4, g: 0.7, a: 0.004, decay: 1.8, lp: 220, wet: 0.2 });
    noise(G, B, { t, len: 0.08, g: 0.35, f: 3500, f2: 300, fglide: 0.6, r: 0.6, wet: 0.5 });
    pad(G, B, t, 1.6, [50, 57, 62, 66, 69, 76], { a: 0.02, r: 3.2, g: 0.05, lp: 3800, lp2: 900, wet: 0.7 });
    bell(G, B, t + 0.02, 86, 0.06, 3); bell(G, B, t + 0.1, 93, 0.04, 3, { pan: 0.4 }); bell(G, B, t + 0.18, 98, 0.03, 3, { pan: -0.4 });
  },
  // 章首标题卡：远处的一声低钟 + 垫音浮起
  chapter(G, B, t) { bell(G, B, t, 50, 0.12, 5, { wet: 0.7 }); bell(G, B, t, 62, 0.05, 4, { wet: 0.7 }); pad(G, B, t, 2.2, [38, 45, 53], { a: 1.0, r: 2.5, g: 0.035, lp: 600, wet: 0.6 }); },
  // 章末钩子：三全音悬而不决 + 一声心跳 + 高音悬停（"下一章会发生什么？"）
  hook(G, B, t) { pad(G, B, t, 1.4, [46, 52], { a: 0.6, r: 0.25, g: 0.06, lp: 900, wet: 0.5 }); CUES.heartbeat(G, B, t + 1.5, { g: 0.9 }); bell(G, B, t + 1.55, 81, 0.05, 3.5, { wet: 0.8 }); voice(G, B, { t: t + 1.55, f: mtof(80), g: 0.012, a: 0.4, len: 1.6, r: 1.5, vib: 12, wet: 0.8 }); },
  // 关键抉择出现：低音小二度颤音 + 警示冲击
  crisis(G, B, t) {
    thump(G, B, t, 0.6, { f: 70, f2: 32, dec: 0.6 });
    const c = G.ctx, l = c.createOscillator(), lg = c.createGain(), v = c.createGain(); l.frequency.value = 7; lg.gain.value = 0.5; l.connect(lg); lg.connect(v.gain); v.gain.value = 0.5; route(G, v, B, 0.3);
    const tmp = { dry: v, wet: v }; [38, 39, 50].forEach(m => voice(G, tmp, { t, f: mtof(m), type: 'sawtooth', g: 0.07, a: 0.15, len: 1.3, r: 0.6, lp: 700, wet: 0 }));
    l.start(t); l.stop(t + 2.2);
  },
  // 长按蓄力（650ms）：上升音 + 加速颤音；返回 {cancel()}
  holdStart(G, B, t, o = {}) {
    const d = (o.ms || 650) / 1000, c = G.ctx;
    const a = voice(G, B, { t, f: mtof(57), f2: mtof(69), glide: d, type: 'sawtooth', unison: 10, g: 0.06, a: d * 0.9, len: d, r: 0.12, lp: 500, lp2: 3000, fglide: d, wet: 0.3 });
    const b = noise(G, B, { t, a: d, len: d, r: 0.1, g: 0.06, type: 'bandpass', f: 600, f2: 3000, fglide: d, q: 2, wet: 0.2, curve: 'exp' });
    CUES.heartbeat(G, B, t, { bpm: 110, g: 0.7 });
    return { cancel() { const n = c.currentTime; [a.gain, b.gain].forEach(g => { g.gain.cancelScheduledValues(n); g.gain.setTargetAtTime(0, n, 0.02); }); } };
  },
  holdCancel(G, B, t) { voice(G, B, { t, f: mtof(64), f2: mtof(57), glide: 0.18, type: 'triangle', g: 0.08, a: 0.005, decay: 0.2, wet: 0.1 }); },
  // 关键抉择落定：重击 + 小调和弦齐奏 + 钟
  commit(G, B, t) {
    voice(G, B, { t, f: 75, f2: 34, glide: 0.5, g: 0.65, a: 0.003, decay: 1.2, lp: 300, wet: 0.2 });
    noise(G, B, { t, len: 0.06, g: 0.3, f: 2500, f2: 250, fglide: 0.4, r: 0.4, wet: 0.4 });
    pad(G, B, t, 0.5, [38, 50, 53, 57, 62], { a: 0.008, r: 2.4, g: 0.07, lp: 2800, lp2: 500, wet: 0.6 });
    bell(G, B, t + 0.02, 74, 0.08, 3);
  },
  // 生命终点：三下渐慢渐弱的心跳 → 一口气 → 高处一声铃 → 低垫音
  death(G, B, t) {
    CUES.heartbeat(G, B, t, { bpm: 60, g: 0.9 }); CUES.heartbeat(G, B, t + 1.15, { bpm: 50, g: 0.55 }); CUES.heartbeat(G, B, t + 2.6, { bpm: 40, g: 0.28 });
    noise(G, B, { t: t + 3.6, a: 0.7, len: 0.7, r: 1.2, g: 0.05, f: 700, wet: 0.5 });
    bell(G, B, t + 4.4, 81, 0.06, 5, { wet: 0.85 });
    pad(G, B, t + 4.4, 2.5, [38, 45, 50, 53], { a: 1.4, r: 3, g: 0.04, lp: 700, wet: 0.7 });
  },
  // 星座完成 / 结局海报：D 大调五声上行琶音 + 温暖垫音（释然）
  constellation(G, B, t) { [74, 78, 81, 86, 88, 93].forEach((m, i) => bell(G, B, t + i * 0.13, m, 0.05, 2.6, { pan: (i - 2.5) * 0.15, wet: 0.7 })); pad(G, B, t, 2.6, [50, 54, 57, 62, 64], { a: 0.6, r: 3, g: 0.04, lp: 1800, wet: 0.7, type: 'triangle' }); },
  // 图鉴解锁 / 成就
  unlock(G, B, t) { [81, 86, 90, 93].forEach((m, i) => bell(G, B, t + i * 0.07, m, 0.06, 1.6, { pan: (i - 1.5) * 0.2 })); noise(G, B, { t, a: 0.05, len: 0.3, r: 0.5, g: 0.035, type: 'highpass', f: 7000, wet: 0.6 }); },
  deny(G, B, t) { voice(G, B, { t, f: mtof(52), type: 'triangle', g: 0.07, a: 0.004, decay: 0.14, lp: 1200, wet: 0.05 }); voice(G, B, { t: t + 0.11, f: mtof(48), type: 'triangle', g: 0.07, a: 0.004, decay: 0.2, lp: 1200, wet: 0.05 }); },
  // 许愿 / 普通确认（比 chime 更轻）
  wish(G, B, t) { [69, 74, 76].forEach((m, i) => bell(G, B, t + i * 0.09, m + 12, 0.04, 2, { wet: 0.6 })); }
};
// 柔和模式 gentle：冲击类改温和版本或不播
const GENTLE = { riser: null, reveal: 'chime', crisis: null, commit: 'chime', death: 'chapter', hook: 'echo', holdStart: null, heartbeat: null, whoosh: null, stamp: 'page' };

/* ---------------- 自适应背景音乐 ---------------- */
const CH = { // 和弦：[低音, 垫音, 琶音音]
  Dm: [38, [50, 57, 62, 65], [62, 65, 69, 74]], Bb: [34, [50, 53, 58, 62], [62, 65, 70, 74]], F: [41, [48, 53, 57, 60], [60, 65, 69, 72]],
  C: [36, [48, 52, 55, 60], [60, 64, 67, 72]], D: [38, [50, 54, 57, 62], [62, 66, 69, 74]], Gm: [43, [50, 55, 58, 62], [62, 67, 70, 74]]
};
const PENTA = [74, 77, 79, 81, 84, 86, 89, 91];
const PHASES = {
  // 首页：80 亿光点，神秘、缓慢、远处偶尔一声心跳
  lobby: { bpm: 60, bar(G, B, t, n, I, L) { const ch = CH[['Dm', 'Bb', 'Dm', 'C'][n % 4]], r = rng(100 + n);
    pad(G, B, t, L, ch[1], { a: 1.2, r: 2.4, g: 0.095, lp: 780 + 180 * Math.sin(n), wet: 0.6 }); voice(G, B, { t, f: mtof(ch[0]), type: 'triangle', g: 0.13, a: 0.6, len: L, r: 2, lp: 400, wet: 0.3 });
    const k = 2 + (r() * 2 | 0); for (let i = 0; i < k; i++) bell(G, B, t + r() * L, PENTA[r() * PENTA.length | 0] + 12, 0.055, 2.4, { pan: r() - 0.5, wet: 0.8 });
    if (n % 2 === 1) thump(G, B, t + L * 0.5, 0.24, { f: 70, f2: 36, dec: 0.4, wet: 0.3 }); } },
  // 出生倒计时：钟表声 + 心跳 + 越开越亮的不协和垫音
  countdown: { bpm: 100, bar(G, B, t, n, I, L) { const e = L / 8, pat = [50, 50, 53, 50, 51, 50, 57, 50];
    pad(G, B, t, L, [38, 50, 57, 62, 63], { a: 0.3, r: 0.8, g: 0.045, lp: Math.min(800 + n * 700, 4500), lp2: Math.min(1400 + n * 700, 5000), wet: 0.4 });
    for (let i = 0; i < 8; i++) { pluck(G, B, t + i * e, pat[i] + (n % 2 ? 12 : 0), 0.085, 0.25, { lp: 1800 }); CUES.tick(G, B, t + i * e); }
    for (let b = 0; b < 4; b++) thump(G, B, t + b * 2 * e, 0.35 + 0.05 * Math.min(n, 4), { f: 85, f2: 40, dec: 0.25 });
    voice(G, B, { t, f: mtof(69), type: 'sawtooth', unison: 6, g: 0.018, a: L * 0.8, len: L, r: 0.4, lp: 3000, wet: 0.5 }); voice(G, B, { t, f: mtof(70), type: 'sawtooth', g: 0.012, a: L * 0.8, len: L, r: 0.4, lp: 3000, wet: 0.5 }); } },
  // 人生进行中：i–VI–III–VII 推进；intensity 0→1 = 童年 → 成年高潮（分层加入）
  life: { bpm: 76, bar(G, B, t, n, I, L) { const name = ['Dm', 'Bb', 'F', 'C'][n % 4], ch = CH[name], q = L / 4, r = rng(300 + n);
    pad(G, B, t, L, ch[1], { a: 0.8, r: 1.6, g: 0.065 + 0.035 * I, lp: 780 + 1800 * I, wet: 0.55 });
    voice(G, B, { t, f: mtof(ch[0]), type: 'triangle', g: 0.14 + 0.06 * I, a: 0.02, len: L * (I > 0.4 ? 0.48 : 0.95), r: 0.4, lp: 400, wet: 0.15 });
    if (I > 0.4) voice(G, B, { t: t + 2 * q, f: mtof(ch[0]), type: 'triangle', g: 0.14, a: 0.02, len: L * 0.45, r: 0.4, lp: 400, wet: 0.15 });
    const step = I < 0.3 ? 4 : I < 0.7 ? 8 : 16, arp = ch[2];
    for (let i = 0; i < step; i++) { if (step === 16 && i % 4 === 3 && r() < 0.5) continue; const m = arp[(i + (i >> 2)) % 4] + (step === 16 && i % 2 ? 12 : 0); pluck(G, B, t + i * L / step, m, (i % (step / 4) === 0 ? 0.12 : 0.08) * (0.7 + 0.65 * I), step === 4 ? 0.85 : 0.4, { lp: 1800 + 2200 * I, pan: (i % 2 ? 0.25 : -0.25) }); }
    if (I > 0.5) { thump(G, B, t, 0.36 * I, { f: 80, f2: 40 }); thump(G, B, t + 2 * q, 0.28 * I, { f: 80, f2: 40 }); }
    if (I > 0.75) for (let i = 0; i < 8; i++) noise(G, B, { t: t + i * L / 8, len: 0.012, g: i % 2 ? 0.022 : 0.036, type: 'highpass', f: 7000, r: 0.04, wet: 0.1 });
    if (I > 0.6) { const mel = [[69, 0, 74, 72], [70, 0, 69, 65], [69, 0, 72, 67], [67, 64, 0, 0]][n % 4]; mel.forEach((m, i) => m && bell(G, B, t + i * q, m + 12, 0.06 * I, 2.2, { wet: 0.55 })); }
    if (I < 0.35 && r() < 0.7) bell(G, B, t + r() * L, PENTA[r() * PENTA.length | 0] + 12, 0.032, 2.2, { wet: 0.8, pan: r() - 0.5 }); } },
  // 关键抉择：小二度/三全音和声 + 心跳 + 低音 16 分音符驱动 + 高音弦乐簇
  crisis: { bpm: 92, bar(G, B, t, n, I, L) { const s = L / 16, A = n % 2 === 0;
    pad(G, B, t, L, A ? [38, 50, 51, 57] : [34, 46, 52, 58], { a: 0.4, r: 0.8, g: 0.045, lp: 1000 + 300 * (n % 4), wet: 0.4 });
    const pat = A ? [38, 38, 50, 38, 38, 50, 38, 51] : [34, 34, 46, 34, 34, 46, 34, 40];
    for (let i = 0; i < 16; i++) pluck(G, B, t + i * s, pat[i % 8], i % 4 === 0 ? 0.1 : 0.06, 0.18, { lp: 1100, wet: 0.12 });
    for (let i = 0; i < 8; i++) CUES.tick(G, B, t + i * 2 * s);
    [0, 8].forEach(b => CUES.heartbeat(G, B, t + b * s, { bpm: 92, g: 0.8 }));
    voice(G, B, { t, f: mtof(69), type: 'sawtooth', unison: 8, g: 0.02, a: L * 0.6, len: L, r: 0.5, lp: 3200, vib: 8, wet: 0.6 }); voice(G, B, { t, f: mtof(70), type: 'sawtooth', g: 0.015, a: L * 0.6, len: L, r: 0.5, lp: 3200, vib: 8, wet: 0.6 }); } },
  // 结局：Bb–F–C–D（大调收束），慢钟旋律，释然而苦涩
  ending: { bpm: 54, bar(G, B, t, n, I, L) { const name = ['Bb', 'F', 'C', 'D'][n % 4], ch = CH[name], q = L / 4;
    pad(G, B, t, L, ch[1], { a: 1.2, r: 2.6, g: 0.052, lp: 1500, wet: 0.65, type: n % 4 === 3 ? 'triangle' : 'sawtooth' }); voice(G, B, { t, f: mtof(ch[0]), type: 'triangle', g: 0.095, a: 0.8, len: L, r: 2, lp: 340, wet: 0.3 });
    const mel = [[74, 0, 70, 0], [72, 0, 69, 0], [67, 0, 72, 0], [74, 0, 78, 0]][n % 4]; mel.forEach((m, i) => m && bell(G, B, t + i * q, m, 0.075, 3.2, { wet: 0.7 }));
    ch[2].forEach((m, i) => pluck(G, B, t + q * (0.5 + i * 0.75), m + 12, 0.036, 1.3, { lp: 2600, wet: 0.6, pan: (i - 1.5) * 0.3 })); } },
  // 护照夹：F–C–Dm–Bb 八音盒，温暖怀旧
  passport: { bpm: 66, bar(G, B, t, n, I, L) { const ch = CH[['F', 'C', 'Dm', 'Bb'][n % 4]], q = L / 4;
    pad(G, B, t, L, ch[1], { a: 1.2, r: 2, g: 0.052, lp: 1050, wet: 0.6, type: 'triangle' });
    for (let i = 0; i < 8; i++) { const m = ch[2][[0, 2, 1, 3, 2, 1, 3, 0][i]] + 12; voice(G, B, { t: t + i * q / 2, f: mtof(m), g: 0.085, a: 0.002, decay: 0.95, wet: 0.5, pan: i % 2 ? 0.3 : -0.3 }); voice(G, B, { t: t + i * q / 2, f: mtof(m) * 4.01, g: 0.012, a: 0.002, decay: 0.35, wet: 0.5 }); } } }
};
Object.values(PHASES).forEach(p => p.L = 240 / p.bpm);
const GENTLE_PHASE = { countdown: 'lobby', crisis: 'life' };
class Track {
  constructor(G, name, t0, I, fadeIn) {
    this.G = G; this.name = name; this.p = PHASES[name]; this.n = 0; this.next = t0; this.I = I; const c = G.ctx;
    this.bus = { dry: c.createGain(), wet: c.createGain() }; this.bus.dry.connect(G.music.dry); this.bus.wet.connect(G.music.wet);
    [this.bus.dry, this.bus.wet].forEach(g => { g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(1, t0 + (fadeIn ?? 0.8)); });
  }
  pump(until) { if (this.dead) return; while (this.next < until) { this.p.bar(this.G, this.bus, this.next, this.n, this.I, this.p.L); this.next += this.p.L; this.n++; } }
  fadeOut(t, d = 1.2) { this.dead = true; [this.bus.dry, this.bus.wet].forEach(g => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + d); }); /* 无需手动断开：声源停止后整条支路会被回收（离线渲染也安全） */ }
}

/* ---------------- 运行时（浏览器） ---------------- */
const S = { music: 0.5, sfx: 0.8, musicOn: true, sfxOn: true, softMode: 'mute' };
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { }
let G = null, soft = false, master = true, track = null, want = null, wantI = 0, timer = null, wasRunning = false;
const listeners = new Set();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ music: S.music, sfx: S.sfx, musicOn: S.musicOn, sfxOn: S.sfxOn })); } catch (e) { } };
const emit = () => { const st = api.state; listeners.forEach(f => { try { f(st); } catch (e) { } }); if (root.dispatchEvent && root.CustomEvent) root.dispatchEvent(new CustomEvent('snd:change', { detail: st })); };
const lowPower = () => { try { return (navigator.hardwareConcurrency || 8) <= 4 || !!(navigator.connection && navigator.connection.saveData); } catch (e) { return false; } };
const silentAll = () => !master || (soft && S.softMode === 'mute');
const effMusic = () => (silentAll() || !S.musicOn) ? 0 : S.music * (soft ? 0.6 : 1);
const effSfx = () => (silentAll() || !S.sfxOn) ? 0 : S.sfx * (soft ? 0.5 : 1);
function ensure() {
  if (G) return G; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { } // iOS：尊重静音键
  const c = root.__preAudioCtx || new AC({ latencyHint: 'interactive' });
  try { delete root.__preAudioCtx; } catch (e) { }
  G = buildGraph(c, { sfx: effSfx(), music: effMusic(), lowPower: lowPower() });
  c.onstatechange = () => { if (c.state === 'running') { unlocked = true; syncMusic(); emit(); } };
  return G;
}
function applyVol() { if (!G) return; setBusVol(G, G.sfx, effSfx()); setBusVol(G, G.music, effMusic()); syncMusic(); }
function unlock() {
  const g = ensure(); if (!g) return false;
  if (g.ctx.state !== 'running') {
    Promise.resolve(g.ctx.resume()).then(() => { if (g.ctx.state === 'running') { unlocked = true; syncMusic(); emit(); } }).catch(() => {});
  } else {
    unlocked = true;
    syncMusic();
  }
  return g.ctx.state === 'running';
}
let unlocked = false;
function syncMusic() {
  if (!G || (!unlocked && G.ctx.state !== 'running')) return;
  const name = want && (soft && S.softMode === 'gentle' ? (GENTLE_PHASE[want] || want) : want);
  const active = name && effMusic() > 0;
  const now = G.ctx.currentTime;
  if (!active) { if (track) { track.fadeOut(now, 1.0); track = null; } stopTimer(); return; }
  const I = soft ? Math.min(wantI, 0.3) : wantI;
  if (track && track.name === name) { track.I = I; return; }
  if (track) track.fadeOut(now, 1.2);
  track = new Track(G, name, now + 0.05, I, 1.0); track.pump(now + 1.5); startTimer();
}
function startTimer() { if (timer) return; timer = setInterval(() => { if (!G || !track || G.ctx.state !== 'running') return; track.pump(G.ctx.currentTime + 1.5); }, 250); }
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
function play(name, opts) {
  let n = name; if (soft && S.softMode === 'gentle' && n in GENTLE) n = GENTLE[n];
  if (!n || !CUES[n] || effSfx() <= 0) return null; const g = ensure(); if (!g || (!unlocked && g.ctx.state !== 'running')) return null;
  if (g.ctx.state !== 'running') g.ctx.resume().catch(() => {});
  return CUES[n](g, g.sfx, g.ctx.currentTime + 0.01, opts || {}) || null;
}
if (root.document) {
  const tryUnlock = () => {
    if (unlock()) ['pointerdown', 'keydown', 'touchend', 'click'].forEach(e => root.document.removeEventListener(e, tryUnlock, true));
  };
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(e => root.document.addEventListener(e, tryUnlock, true));
  root.document.addEventListener('visibilitychange', () => { if (!G) return; if (root.document.hidden) { wasRunning = G.ctx.state === 'running'; G.ctx.suspend(); } else if (wasRunning) G.ctx.resume(); });
  try { const mq = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)'); if (mq && mq.matches) soft = true; } catch (e) { }
}

/* ---------------- 离线渲染（工具用：导出 MP3/WAV 试听） ---------------- */
async function renderOffline(dur, script, o = {}) {
  const sr = o.sampleRate || 44100, c = new OfflineAudioContext(2, Math.ceil(sr * dur), sr);
  const g = buildGraph(c, { sfx: o.sfx ?? 0.8, music: o.music ?? 0.5, lowPower: !!o.lowPower });
  let tr = null;
  const E = {
    cue(name, t, op) { return CUES[name](g, g.sfx, t, op || {}); },
    music(name, t, op = {}) { if (tr) { tr.pump(t); tr.dead = false; tr.fadeOut(t, op.xfade ?? 1.2); } tr = name ? new Track(g, name, t, op.intensity ?? 0, op.fadeIn ?? 1.0) : null; },
    intensity(v, t) { if (tr) { tr.pump(t); tr.I = v; } },
    stop(t, d = 2) { if (tr) { tr.pump(t); tr.dead = false; tr.fadeOut(t, d); tr = null; } }
  };
  script(E);
  if (tr) tr.pump(dur);
  return c.startRendering();
}

/* ---------------- 公共 API ---------------- */
const api = {
  // v1 兼容 + 新 cue：Snd.tick() … Snd.play('reveal')
  play,
  unlock,
  // 音乐：Snd.music('lobby'|'countdown'|'life'|'crisis'|'ending'|'passport'|null, {intensity})
  music(name, o = {}) { want = name || null; if (o.intensity != null) wantI = clamp(o.intensity, 0, 1); syncMusic(); emit(); },
  setIntensity(v) { wantI = clamp(v, 0, 1); if (track) track.I = soft ? Math.min(wantI, 0.3) : wantI; },
  stopMusic() { api.music(null); },
  get phase() { return want; },
  setVolume(kind, v) { S[kind === 'music' ? 'music' : 'sfx'] = clamp(+v || 0, 0, 1); save(); applyVol(); emit(); },
  getVolume(kind) { return S[kind === 'music' ? 'music' : 'sfx']; },
  setMuted(kind, m) { S[kind === 'music' ? 'musicOn' : 'sfxOn'] = !m; save(); applyVol(); emit(); },
  isMuted(kind) { return !S[kind === 'music' ? 'musicOn' : 'sfxOn']; },
  toggleMusic() { api.setMuted('music', S.musicOn); return S.musicOn; },
  toggleSfx() { api.setMuted('sfx', S.sfxOn); return S.sfxOn; },
  // v1：总开关（音乐+音效）
  toggle() { master = !master; applyVol(); emit(); return master; },
  get on() { return master; },
  setSoft(v) { soft = !!v; applyVol(); emit(); },
  config(o) { if (o && o.softMode) S.softMode = o.softMode === 'gentle' ? 'gentle' : 'mute'; applyVol(); },
  onChange(f) { listeners.add(f); return () => listeners.delete(f); },
  get state() { return { on: master, soft, music: S.music, sfx: S.sfx, musicOn: S.musicOn, sfxOn: S.sfxOn, phase: want, intensity: wantI, unlocked, ctxState: G ? G.ctx.state : 'uncreated', lowPower: !!(G && G.low) }; },
  get _track() { return track && { name: track.name, bars: track.n, I: track.I }; },
  cues: Object.keys(CUES), phases: Object.keys(PHASES),
  renderOffline, _CUES: CUES, _PHASES: PHASES
};
Object.keys(CUES).forEach(k => { api[k] = (o) => play(k, o); });
root.Snd = api;
if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
