# design/icons — V1 "星尘细线 Stardust Line" (final)

黄总定稿：网站图标（app icon / favicon）和站内 UI 图标都用 V1。图标里没有任何文字（地球 + 数字 1），所有语言通用。

## What is here

| path | what |
|---|---|
| `public-assets/` | **drop-in replacement, same filenames as the repo's `public-assets/`**: `favicon.ico` (16/32/48/64), `apple-touch-icon.png` (180, opaque), `icon-{16,32,48,64,96,128,192,256,512}.png`, `icon-master.png` (1024) / `icon-master.svg`, `brand.svg`, plus new `icon-maskable-512.png`, and the new share image `og.png` (1200×630, English only, no Chinese; one image for all 11 languages) |
| `manifest.json` | the new root `manifest.json` (same URL `/manifest.json`; theme/background `#04060D`; adds the maskable icon) |
| `app/` | source SVGs: `app-icon.svg` (512 design, used for ≥ 64 px), `favicon-32.svg` (hand-drawn, used for 32 and 48), `favicon-16.svg` (hand-drawn 16 px), `app-icon-maskable.svg` |
| `svg/` | the 18 UI icons as single files (24×24, stroke 1.5, round caps, `currentColor`) |
| `sprite.svg` | the same 18 icons as `<symbol id="i-{name}">` for inline use |
| `preview/final-v1.png` | the final board (home screen 60 pt on dark/light/colour wallpaper, browser tabs dark/light, every exported size, UI icons on dark and paper) |

Sizes ≤ 48 px use the hand-drawn small designs (ring + bold "1"); 64 px and up use the 512 design. Checked legible at 16/32/48/64.

## Replace without breaking any URL

Overwrite the files with the **same names**; do not rename or add new paths for the old ones:

- `public-assets/favicon.ico` → the build still copies it to `/favicon.ico`
- `public-assets/apple-touch-icon.png`, `public-assets/icon-*.png`, `public-assets/icon-master.*`, `public-assets/brand.svg`
- repo-root `manifest.json` → still served at `/manifest.json`
- `public-assets/og.png` → still `/public-assets/og.png`; `/og.png` stays a 301 to it
- keep `no-cache` on these paths in `_headers` (AGENTS.md §10) so returning visitors get the new icon.

## Head tags (every page)

```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="96x96" href="/public-assets/icon-96.png">
<link rel="icon" type="image/png" sizes="32x32" href="/public-assets/icon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/public-assets/apple-touch-icon.png">
<link rel="manifest" href="/manifest.json">
<meta name="theme-color" content="#04060D">
<meta property="og:image" content="https://1in8billion.live/public-assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="This One Life · 1in8billion.live">  <!-- alt localized per page -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://1in8billion.live/public-assets/og.png">
```

## manifest.json

```json
{
  "name": "1in8billion.live",
  "short_name": "1in8billion",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#04060D",
  "theme_color": "#04060D",
  "icons": [
    { "src": "/public-assets/brand.svg", "sizes": "any", "type": "image/svg+xml", "purpose": "any" },
    { "src": "/public-assets/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any" },
    { "src": "/public-assets/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any" },
    { "src": "/public-assets/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

`name`/`short_name` stay the language-neutral domain brand (one manifest serves all 11 languages). Do not put 「此生」 in the manifest.

## UI icons (sprite)

Inline `sprite.svg` once at the top of `<body>` (or build it into the page), then:

```html
<button class="pill" aria-label="Sound"><svg class="i" aria-hidden="true"><use href="#i-sound"/></svg></button>
```

```css
.i{width:20px;height:20px;flex:none}          /* 18px inside .pill, 24px in the bar */
:root{--i-gold:var(--choice)}                  /* gold accent dot/node: #F4B942 */
.paper{--i-gold:#8A5D00}                       /* on paper (#F4EADA) use the darker gold for contrast */
```

Icons draw with `currentColor`; 9 of them have one small gold accent that reads `var(--i-gold,#F4B942)`.

| id | use |
|---|---|
| `i-play` | Play / start this life |
| `i-codex` | Codex 图鉴 |
| `i-passport` | Passport 人生护照 |
| `i-about` | About |
| `i-sound` / `i-mute` | SFX on / off |
| `i-music` | music on/off |
| `i-language` | language switcher |
| `i-share` | share poster / link |
| `i-settings` | settings |
| `i-back` / `i-close` | back / close |
| `i-globe` | birth place / world |
| `i-life` | life / lives count |
| `i-ending` | ending |
| `i-choice` | key choice |
| `i-achieve` | unlock / achievement |
| `i-soft` | soft mode 柔和模式 |

Rule: **no emoji as UI icons** (nav, buttons, toggles, codex/passport/ending badges). The live site uses emoji (🌐 ♪ 📖 🎲 …); the new site uses this sprite instead. Every icon-only button needs an `aria-label` in the page language.

Note: `i-language` is the common "A 文" translate glyph (same idea as Material "translate"); it is a language symbol, not branding.
