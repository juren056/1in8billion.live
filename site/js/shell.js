import { readArchive, saveArchive } from './sim-shared.js';

const config = JSON.parse(document.querySelector('#page-config').textContent);
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const archive = readArchive();
const settings = archive.settings || {};

// Theme: light editorial paper default (1in8b.life), toggleable to dark (1in8b.game)
const savedTheme = settings.theme || 'light';
root.dataset.theme = savedTheme;

const classroom = new URLSearchParams(location.search).get('edu') === '1';
const initialSoft = classroom || (typeof settings.soft === 'boolean' ? settings.soft : reduced.matches);
root.dataset.soft = initialSoft ? '1' : '0';
if (classroom) document.querySelector('[data-classroom]')?.removeAttribute('hidden');

function setSetting(key, val) {
  const a = readArchive();
  a.settings = a.settings || {};
  a.settings[key] = val;
  saveArchive(a);
}

// Theme toggle button
const themeBtn = document.querySelector('[data-theme-toggle]');
if (themeBtn) {
  const { light, dark: darkLabel } = themeBtn.dataset;
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-pressed', String(dark));
    const lbl = themeBtn.querySelector('[data-theme-state]');
    if (lbl) lbl.textContent = dark ? darkLabel : light;
  };
  syncTheme();
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    setSetting('theme', root.dataset.theme);
    syncTheme();
  });
}

// Soft / reduced motion toggle
const softBtn = document.querySelector('button[data-soft]');
if (softBtn) {
  const syncSoft = () => {
    const on = root.dataset.soft === '1';
    softBtn.setAttribute('aria-pressed', String(on));
    softBtn.dataset.state = on ? 'on' : 'off';
    const st = softBtn.querySelector('[data-soft-state]');
    if (st) st.textContent = config.copy.controlState[on ? 'on' : 'off'];
  };
  syncSoft();
  softBtn.addEventListener('click', () => {
    const next = root.dataset.soft !== '1';
    root.dataset.soft = next ? '1' : '0';
    setSetting('soft', next);
    window.Snd?.setSoft(next);
    if (!next) window.ThisOneLifeAudio?.ready?.().then(s => s?.play('ui'));
    syncSoft();
    syncAudio();
  });
}

// Synchronous AudioContext pre-unlock on real user gesture + deferred Web Audio engine
let soundPromise;
function preUnlockAudio() {
  if (window.Snd) {
    window.Snd.unlock();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (AC && !window.__preAudioCtx) {
    try {
      const c = new AC({ latencyHint: 'interactive' });
      c.resume?.().catch(() => {});
      window.__preAudioCtx = c;
    } catch {}
  }
}

function sound() {
  preUnlockAudio();
  return (soundPromise ??= import(config.assets.sound).then(() => {
    window.Snd?.setSoft(root.dataset.soft === '1');
    window.Snd?.unlock();
    if (!window.Snd?.phase) {
      window.Snd?.music(root.dataset.page === 'passport' ? 'passport' : 'lobby');
    }
    syncAudio();
    return window.Snd;
  }).catch(() => {
    // A cancelled navigation or offline audio module must not block interaction.
    soundPromise = null;
    return null;
  }));
}
window.ThisOneLifeAudio = { ready: sound };

let playedIntroUi = false;
async function onUserGesture() {
  preUnlockAudio();
  const s = await sound();
  if (!s) return;
  if (s.state?.ctxState !== 'running') s.unlock();
  if (!playedIntroUi && s.state?.ctxState === 'running') {
    playedIntroUi = true;
    if (root.dataset.page !== 'play') s.play('ui');
    ['pointerdown', 'keydown', 'click'].forEach(ev => document.removeEventListener(ev, onUserGesture, true));
  }
}
['pointerdown', 'keydown', 'click'].forEach(ev => document.addEventListener(ev, onUserGesture, true));
window.addEventListener('snd:change', syncAudio);

function syncAudio() {
  const state = window.Snd?.state;
  const copy = config.copy.controlState;
  const soft = root.dataset.soft === '1';
  const statuses = [];
  for (const b of document.querySelectorAll('[data-audio]')) {
    const k = b.dataset.audio;
    const on = state?.[k + 'On'] ?? true;
    const status = !on ? 'off' : soft ? 'muted' : 'on';
    statuses.push(status);
    b.setAttribute('aria-pressed', String(on));
    const st = b.querySelector('[data-audio-state]');
    if (st) st.textContent = copy[status];
  }
  for (const inp of document.querySelectorAll('[data-volume]')) {
    const k = inp.dataset.volume;
    const pct = state && typeof state[k] === 'number' ? Math.round(state[k] * 100) : Number(inp.value);
    if (document.activeElement !== inp) inp.value = String(pct);
    const lbl = document.querySelector(`[data-vol-pct="${k}"]`);
    if (lbl) lbl.textContent = `${pct}%`;
  }
  const summary = document.querySelector('.volume-tools > summary');
  if (summary) {
    const overall = statuses.includes('on') ? 'on' : 'off';
    const st = summary.querySelector('[data-sound-state]');
    if (st) st.textContent = copy[overall];
  }
}
document.querySelectorAll('[data-audio]').forEach(b =>
  b.addEventListener('click', async () => {
    preUnlockAudio();
    const s = await sound();
    if (!s) return;
    const on = b.dataset.audio === 'music' ? s.toggleMusic() : s.toggleSfx();
    b.setAttribute('aria-pressed', String(on));
    if (on && b.dataset.audio === 'sfx') s.play('ui');
    syncAudio();
  })
);
document.querySelectorAll('[data-volume]').forEach(inp =>
  inp.addEventListener('input', async () => {
    const pct = document.querySelector(`[data-vol-pct="${inp.dataset.volume}"]`);
    if (pct) pct.textContent = `${inp.value}%`;
    preUnlockAudio();
    const s = await sound();
    s?.setVolume(inp.dataset.volume, Number(inp.value) / 100);
  })
);
syncAudio();

// Update passport count across top bar
document.querySelectorAll('[data-passport-count]').forEach(n => {
  n.textContent = String((archive.lives || []).length);
});

// Close dropdowns on Escape or outside click
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  for (const d of document.querySelectorAll('.languages[open]')) {
    d.open = false;
    d.querySelector('summary')?.focus();
  }
  document.querySelectorAll('.cselect.is-open').forEach(el => { el._close?.(); el.querySelector('.cselect-btn')?.focus(); });
});
document.addEventListener('click', e => {
  for (const d of document.querySelectorAll('.languages[open]')) {
    if (!d.contains(e.target)) d.open = false;
  }
  document.querySelectorAll('.cselect.is-open').forEach(el => { if (!el.contains(e.target)) el._close?.(); });
});

// Mount page-specific JS
async function mountSurface() {
  const page = root.dataset.page;
  try {
    if (page === 'home' && config.assets.home) {
      const m = await import(config.assets.home);
      await m.mountHome(config);
    } else if (page === 'play' && config.assets.game) {
      const m = await import(config.assets.game);
      await m.mountGame(config);
    } else if (['codex', 'passport'].includes(page) && config.assets.collection) {
      const m = await import(config.assets.collection);
      await m.mountCollection(config);
    }
  } catch (err) {
    console.error(err);
    const alert = document.querySelector('[data-load-error]');
    if (alert) {
      alert.hidden = false;
      alert.querySelector('[data-retry]').addEventListener('click', () => location.reload());
    }
    document.querySelector('#collection[aria-busy]')?.setAttribute('hidden', '');
  }
}
mountSurface();
