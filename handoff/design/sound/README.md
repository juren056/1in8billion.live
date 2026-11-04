# design/sound — 声音引擎 v2 / Sound engine v2 (final)

`sound-v2.js` replaces the prototype's `design/ui-v4/js/sound.js`. Everything is synthesized live with WebAudio: **0 audio files, 0 samples, no third-party or copyrighted audio**; melodies and harmony are original procedural writing. The v1 calls (`Snd.tick() whoosh() heartbeat() flip() chime() echo() river() star() stamp() page()`, `Snd.setSoft(v)`, `Snd.toggle()`, `Snd.on`) still work.

全部 WebAudio 实时合成，没有音频文件、没有采样、没有版权素材。可直接替换 ui-v4 的 `js/sound.js`，旧调用全部保留。

| file | what |
|---|---|
| `sound-v2.js` | the engine (vanilla JS, ~30 KB raw; no dependencies). Exposes `window.Snd` |
| `demo.html` | 试听台 / test bench: open in a browser, click once, then play every cue, every music phase, the volume/mute/soft controls and a 90 s "full story" timeline |
| `sound-showcase.mp3` | 2.1 MB offline render of the same 90 s story timeline, for listening without a browser (reference only, do **not** ship it) |

## Rules (must keep)

- **No sound before the first user gesture.** The AudioContext is created on the first `pointerdown` / `keydown` / `touchend` (browser autoplay policy). Nothing plays on page load.
- **Music and SFX are separate:** own volume and own mute each — `Snd.setVolume('music'|'sfx', 0..1)`, `Snd.setMuted(kind, bool)`, `Snd.toggleMusic()`, `Snd.toggleSfx()`. The UI shows two toggles (`i-music`, `i-sound`/`i-mute` from `design/icons/sprite.svg`), each with an `aria-label` and `aria-pressed`.
- **Persisted** in `localStorage` key `cisheng:audio-v2` (`{music, sfx, musicOn, sfxOn}`); a returning visitor's choice wins.
- **Soft mode 柔和模式 and `prefers-reduced-motion: reduce` → silent** by default (`softMode:'mute'`, same as `DESIGN-SYSTEM.md`). `Snd.config({softMode:'gentle'})` keeps only gentle cues instead.
- Suspends when the tab is hidden; low-power devices (≤ 4 cores or Save-Data) get a light delay instead of convolution reverb.
- iOS: sets `navigator.audioSession.type='ambient'` where supported, so the ring/silent switch is respected.

## Music phases

`Snd.music('lobby'|'countdown'|'life'|'crisis'|'ending'|'passport'|null, {intensity})`, `Snd.setIntensity(0..1)`, `Snd.stopMusic()`

| phase | where | BPM |
|---|---|---|
| lobby | home, 8 billion points | 60 |
| countdown | before birth | 100 |
| life | chapters; `intensity` 0 (childhood) → 1 (adult climax) | 76 |
| crisis | key choice | 92 |
| ending | ending + constellation | 54 |
| passport | passport | 66 |

## Cue table / 音效表（`Snd.play(name, opts)` or `Snd[name](opts)`）

| 音效 cue | 触发时机 | 感觉 | 时长 |
|---|---|---|---|
| tick | 滚动 / 标签 | 嗒声 | 0.03 秒 |
| ui | 按钮 | 轻触 | 0.07 秒 |
| whoosh | 转场 | 风 | 约 2 秒 |
| heartbeat | 开始 / 出生前 / 按住 | 心跳 | 1.1 秒 |
| flip | 翻卡 | 纸牌 | 0.33 秒 |
| fate | 命运卡（`{kind:'origin'|'luck'|'choice'}`） | 小调钟 | 约 2.4 秒 |
| chime | 许愿 / 完成 | 钟 | 2.3 秒 |
| echo | 回忆 | 回响 | 2.9 秒 |
| river | 河流 | 水 | 1.3–2.1 秒 |
| star | 星点 | 闪烁 | 1.7–2.2 秒 |
| stamp | 盖章 | 印章 | 0.7–1.1 秒 |
| page | 翻页 | 纸声 | 0.7–1.0 秒 |
| riser | 出生前倒计时（`{dur:3.6}`） | 憋气渐紧 | 3.6 秒（尾音约 4.9 秒） |
| reveal | 出生 | 爆开 | 3.9 秒 |
| chapter | 新阶段 / 章首 | 庄重 | 5.4 秒 |
| hook | 结尾钩子 | 悬而未决 | 4.1 秒 |
| crisis | 危机 / 关键抉择出现 | 不协和 | 2.2 秒 |
| holdStart | 按住抉择 | 张力上升 | 0.65 秒（共 1.4 秒） |
| holdCancel | 松手 | 泄气 | 0.5–0.7 秒 |
| commit | 确认 | 落定 | 2.7 秒 |
| death | 终结 | 心跳渐停 + 钟 | 9.3 秒 |
| constellation | 星座 | 汇聚 | 5.2 秒 |
| unlock | 解锁 | 奖励 | 2.3 秒 |
| deny | 不可操作 | 否定 | 0.36 秒 |
| wish | 许愿 | 上扬 | 2.6 秒 |

## Suggested wiring / 建议接入

- Home: `lobby`. On "Start this life": `countdown` + `riser({dur:3.6})` + `heartbeat`.
- Birth: `reveal`, then the three fate cards `fate({kind:'origin'})`, `fate({kind:'luck'})`, `fate({kind:'choice'})`, then `chapter`.
- Chapters: `life`, raise `setIntensity` with age and events. Key choice: `crisis` music + `crisis` cue; long-press `holdStart`, release `holdCancel`, confirm `commit`.
- Chapter end `hook`; death `death` then `ending` music; constellation `constellation`.
- Passport: `passport` music, `stamp`, `page`; codex unlock `unlock`.
