<!--
给 Codex 的执行说明（中文摘要）：
把 1in8billion.live 从零重写成小说式人生游戏「此生」。Codex 在黄总电脑上的本地仓库里做（见 §0）：本地分支 rewrite/v2，基于 codex/playback-ux（不是 main），只在本地提交，不 push、不开 PR、不碰正式环境；汇报写进 handoff-report/REPORT.md。
11 种语言 × 7 个页面 + 8 个同类游戏对比页 = 85 页（网址清单已冻结，见 docs/SEO-LAYOUT-FINAL.md）；不登录，进度存在本机，可在「人生护照」页导出/导入；旧网址全部 301 一跳到新页面。
网站面向全球用户：品牌名只在 zh-CN / zh-TW 显示「此生」，其余 9 种语言显示 "This One Life"；图标用 V1 星尘细线（地球 + 数字 1，不含文字），见 design/icons/；声音用 design/sound/sound-v2.js（全部合成，无版权音频）。
下面是完整英文说明，按「里程碑」顺序执行，每个里程碑都要通过验收再进入下一个。
-->

# AGENTS.md — 1in8billion.live rewrite ("此生 / This One Life")

This file is the execution brief. Read all of it before writing code. When anything here conflicts with older docs in the repo, **this file wins** — except for URLs, indexing rules and page structure, where **`docs/SEO-LAYOUT-FINAL.md` is authoritative (frozen; changes require owner sign-off)**: the 85-URL inventory, the reserved patterns for future pages, every old URL's fate, per-page-type structure, hreflang/canonical/sitemap/robots/404 rules, og/twitter, SEO performance budgets and the kept analytics/verification tags. `tools/check-urls.mjs` enforces it (frozen-inventory hash, reserved patterns). When something is genuinely undecided, do not guess silently: pick the conservative option, write it down under "Open questions" in `handoff-report/REPORT.md` (§0.5), and continue.

All paths below that are not repo paths are **relative to this handoff folder** (in the repo it lives at `handoff/`, e.g. `handoff/seo/redirects.json`).

---

## 0. Local workflow / 本地工作方式 (read this first)

<!--
中文摘要：Codex 在黄总自己电脑上的本地仓库里工作。只在本地分支 rewrite/v2 上提交，每个里程碑至少提交一次。
不 push、不开 PR、不合并、不改远程仓库。这台电脑可能已经登录了 Cloudflare 和 GitHub，所以除了本地的 `npx wrangler dev`，
任何 wrangler 发布/上传/远程命令、任何写操作的 gh 命令都不许运行。所有汇报写进仓库里的 handoff-report/REPORT.md 并提交；
黄总看完后自己 push、开草稿 PR、上传预览。上下文用完中途停下也没关系，下次读 AGENTS.md + REPORT.md 接着做。
-->

You (Codex) run **locally on the owner's (黄总's) computer**, in his clone of `juren056/1in8billion.live`. The owner reviews your local commits, then pushes and opens the PR himself. Everything in this file that is "yours" happens on that computer; everything that touches GitHub or Cloudflare is an **owner step**.

### 0.1 Step 0 — before M0

Run from the repo root:

```bash
git status --short            # must be clean, apart from an untracked handoff/ folder
git branch --show-current     # expect rewrite/v2
test -f handoff/AGENTS.md && test -f handoff/seo/redirects.json && test -d handoff/images/key-screens && echo HANDOFF-OK
```

- If the current branch is not `rewrite/v2`: if a local `rewrite/v2` exists, `git checkout rewrite/v2`; otherwise `git fetch origin && git checkout -b rewrite/v2 origin/codex/playback-ux`. (`git fetch` is read-only. It is the only command that talks to the remote, and you may run it only here.)
- Check the base: `git merge-base --is-ancestor e975c04829e4fa034dd1936a583fa80fd7d1a548 HEAD && echo BASE-OK` (v1.38.0 must be an ancestor). If it is not, stop and ask the owner.
- If `HANDOFF-OK` is not printed (no `handoff/` folder, or one zip part missing: `handoff/images/` comes from part 2): **stop and ask the owner** to unzip both parts into `handoff/` (see `CODEX-PROMPT.md`). Do not recreate the package yourself.
- If the working tree has other uncommitted changes, stop and ask. Never stash, reset or delete the owner's work.

### 0.2 Git rules

- Commit **only on the local branch `rewrite/v2`**, at least one commit per milestone (`M1: …`, `M2: …`; a work-in-progress commit `M2 (wip): …` is fine when you have to stop). Every milestone commit also updates `handoff-report/REPORT.md`.
- **Never** run `git push` (in any form), `git remote add/set-url/remove`, `git pull` into another branch, or a rebase/reset/force on `codex/playback-ux`, `main` or any other branch. Never switch the owner's other branches. Never open, comment on or merge a PR. The owner pushes and opens the draft PR.

### 0.3 Commands you must never run (this computer may be logged in to Cloudflare and GitHub)

- `wrangler deploy`, `wrangler versions upload`, `wrangler versions deploy`, `wrangler rollback`, `wrangler deployments …`, `wrangler secret …`, `wrangler login`, `wrangler logout`, `wrangler d1 …` (only `wrangler d1 … --local` is allowed, if the local D1 needs the migration), `wrangler kv …` / `wrangler r2 …` against Cloudflare, `wrangler dev --remote`, and **any command with `--remote`**.
- Any `gh` command that writes (`gh pr create/edit/merge/comment`, `gh repo …`, `gh release …`, `gh api` with a method other than GET). You do not need `gh` at all.
- Stripe CLI, and anything that changes Cloudflare, DNS, D1, Stripe, AdSense, GA4, Clarity, Search Console or Yandex.
- Do not read, print or copy credentials (`~/.wrangler`, `~/.config/gh`, `.dev.vars`, tokens). Do not create `.dev.vars` with real secrets.
- Do not run the gate, Lighthouse or load tests against `https://1in8billion.live`. Read-only GETs of single public pages for reference are fine.
- **Allowed:** `npx wrangler dev` (local mode; it uses a local D1 and needs no Cloudflare account), `npm run …`, `node …`, `npx` dev tools (Lighthouse, `@axe-core/cli`, Playwright), git commands on the local repo except those above. Tip: set `WRANGLER_SEND_METRICS=false` and run `npx wrangler dev --ip 127.0.0.1 --port 8787`.

The preview upload (`npx wrangler versions upload --preview-alias rewrite-v2`) is an **owner step**. Write the exact command into REPORT.md, and do not run it. The owner may also install `tools/codex-safety.rules` (Codex rules that block these commands); a blocked command means you broke a rule, so do not try another way.

### 0.4 Network and dependencies

The local Codex may have network access, or it may be sandboxed offline. Either way:

- `npm install` / `npm ci` only installs what `package.json` already lists. Add **no new dependencies**.
- `npx` tools need network or a cache. If one is unavailable, skip that check, say so under Open questions, and continue.
- Without network, use the in-package data: `handoff/data/`, `handoff/seo/`, `handoff/seo/alternatives-facts-2026-11-04.md` (§11, §10.2a).

### 0.5 The local report `handoff-report/REPORT.md`

Wherever this file says "report", "record" or "list it", write it into `handoff-report/REPORT.md` and commit it. Create the file in M0 with exactly these sections:

1. **Progress.** A table with one row per milestone M0–M6: `status` (`todo` / `in progress` / `done`), commit hash, date (Asia/Shanghai), one-line summary. Below it, a line `Next: <milestone> — <first unfinished task>`. Keep this line true at every commit; it is how a new session resumes.
2. **Check output.** The last lines of each acceptance command per milestone (§12.1): `npm run verify`, the gate (`--offline` and `--base http://127.0.0.1:8787`), the selftest, `cmp …`.
3. **Lighthouse and axe.** Lighthouse runs on your computer against `npx wrangler dev`, as tables (a) and (b) (§13.3), next to the live baseline (§10.5). Local scores are **indicative**: the owner re-runs them on the preview. Put the reports under `handoff-report/lighthouse/` (one JSON or HTML per page and run is enough), and the axe summary in the same section.
4. **Screenshots.** `handoff-report/screenshots/{screen}-{390|1280}-{en|zh-cn}.png` (§13.4), listed in a table next to the matching `handoff/images/key-screens/*-mobile.png` / `*-desktop.png`.
5. **Open questions.** Anything undecided, every place you chose the conservative default, anything skipped or blocked (D1, network, an `npx` tool, comparison facts not re-checked, placeholder text left).
6. **Owner launch steps.** In this order:
   - push;
   - draft PR;
   - preview upload with the exact command;
   - the gate against the preview URL;
   - Lighthouse on the preview;
   - the §12 launch steps.
7. **PR text, ready to paste.** A title (e.g. `rewrite/v2: 此生 / This One Life — new site (85 pages, frozen SEO layout)`) and a Markdown body:
   - summary;
   - milestones;
   - the gate and selftest results;
   - Lighthouse tables;
   - the screenshot paths;
   - Open questions;
   - Owner launch steps;
   - "do not merge before the preview is approved".

`handoff-report/` and `handoff/` stay in the repo only. The allowlist build (§12.0) never copies them into `dist/`, and the gate fails if `/handoff/…` or `/handoff-report/…` answers 200.

### 0.6 Stopping and resuming

You may run out of context between milestones. That is fine:

- Before stopping, commit the work, set the Progress table and the `Next:` line, and commit REPORT.md.
- When the owner says "Continue", do this:
  - read this file and `handoff-report/REPORT.md`;
  - run `git log --oneline -15` and `git status`;
  - finish the milestone marked `in progress`, or else start the first `todo` one;
  - do not redo milestones marked `done`, unless their checks now fail.

After M6, stop. REPORT.md must be complete, including the PR text, and committed. Then tell the owner it is ready.

### 0.7 What the owner does after you finish (for reference; you never do these)

1. Read `handoff-report/REPORT.md` and look at the screenshots.
2. Run `git push -u origin rewrite/v2`.
3. On GitHub, open a **draft** PR `rewrite/v2` → `codex/playback-ux` with the title and body from REPORT.md §7.
4. Upload a preview: `npx wrangler versions upload --preview-alias rewrite-v2`. If it fails because of the missing D1 `ORDERS`, fix D1 first (§4).
5. Run `node handoff/tools/check-urls.mjs --base <preview URL>` and Lighthouse on the preview, then review.
6. Merge and run the launch steps (§12).

---

## 1. Goal

Replace the whole public site of `https://1in8billion.live` with a new, simple, novel-like life game called **「此生」** in Chinese and **"This One Life"** in every other language (keep the brand/domain `1in8billion.live` in titles and footer):

- The player is "born" somewhere on Earth with a probability that follows real birth shares: a birth reveal (globe/starfield) and a short wish (许愿), then **7 chapters** of a life (infancy → old age), then an **ending** (wish score, threads, "next life").
- Two modes, exactly as in the prototype and `docs/NOVEL-REPLAY-DESIGN.md`: **Full (完整) ≈ 30 min** — each chapter = title card → 2–4 scene cards (one is a reading page) → 2–3 choices → a hook to the next chapter; **Quick (速览) ≈ 3 min** — seven cards, one key long-press, no chapter-end pauses.
- Endings, characters and threads are collected in a **codex** (图鉴, "one book per country"). Lives, countries and endings are stamped in a **passport** (人生护照).
- Replay is the core loop: every ending unlocks a codex entry, and the end screen offers "live another life". `docs/NOVEL-REPLAY-DESIGN.md` is the source for chapter beats, hooks, rarities and replay rules; follow it rather than inventing new mechanics.
- Keep it simple. No accounts, no server state, no framework.

**The site serves a global audience, not only Chinese readers. Brand rule:**

- Wordmark in the top bar, `<title>`, `og:title`, JSON-LD `name` of the game (`VideoGame`), share poster: **「此生」 only on `/zh-cn/` and `/zh-tw/`**; on all other 9 languages (en, es, pt-br, fr, de, ru, ja, ko, th) use **"This One Life"** (not translated, not 「此生」). Titles are `{localized keyword phrase} · {brand} | 1in8billion.live`, e.g. `Birth Lottery: Where Would You Be Born? · This One Life | 1in8billion.live` / `投胎模拟器：你会出生在哪个国家？ · 此生 | 1in8billion.live` — **never the brand alone**; all 85 titles are in `seo/meta-copy.csv` (§10.1). The site name (`WebSite` JSON-LD, `og:site_name`) stays `1in8billion.live` on every page (§10.3–10.4).
- Shared, language-neutral assets carry **no Chinese text**: favicon, app icons, `manifest.json` (`name` "1in8billion.live"), `og.png`, `brand.svg`. The V1 icon (globe + "1") has no text at all.
- The prototype is Chinese-only (`design/ui-v4` shows 「此生」, 「开始此生」 etc.); that is placeholder copy for zh-CN. In en the CTA is "Start this life"; other languages translate the CTA but keep the brand "This One Life".
- Story content must not assume a Chinese player: the birth country is random worldwide (§5.1), names/places follow the birth country.

Design source of truth: `design/ui-v4/` (prototype: A "星尘 Stardust" visual + C "命运长卷 Scroll of Fate" structure), its `DESIGN-SYSTEM.md` and `NOVEL-REPLAY-DESIGN.md`; icons: `design/icons/` (final V1, 2026-11-04); sound: `design/sound/` (sound-v2, 2026-11-04). Full product plan in Chinese: `docs/方案.md` / `docs/重写方案.pdf`. SEO baseline: `docs/seo-audit-report.md`, `seo/urls.csv`; page titles/descriptions: `seo/meta-copy.csv`.

## 2. Hard rules (do not break)

1. **Base branch is `codex/playback-ux`, NOT `main`.** `codex/playback-ux` is what is live (release v1.38.0 = commit `e975c04829e4fa034dd1936a583fa80fd7d1a548`; the branch head `7014eafb` adds docs only on top). `main` is stale — do not base on it, do not merge into it.
2. Work on the **local** branch **`rewrite/v2`** created from `origin/codex/playback-ux` (§0.1). Commit only there, locally. **You never push and never open or merge a PR** (§0.2): the owner (黄总) pushes, opens one draft PR `rewrite/v2` → `codex/playback-ux` with the text from `handoff-report/REPORT.md`, and merges.
3. **Never touch production or any remote** (full command list in §0.3): no `git push`; no `wrangler deploy`, `wrangler versions upload`, `wrangler versions deploy`, `wrangler secret`, `wrangler login/logout`, remote `wrangler d1`, or any command with `--remote`; no `gh` command that writes; no change to Cloudflare dashboard settings, DNS, routes, secrets, D1, Stripe, AdSense, GA4, Clarity, Search Console or Yandex. The only server you run is **`npx wrangler dev`** (local). The preview upload is an **owner step**: put the command `npx wrangler versions upload --preview-alias rewrite-v2` in REPORT.md and do not run it. Do not ask for credentials, and do not "fix" infrastructure (D1: §4).
4. **Do not change the Worker's API behaviour.** `src/worker.js` and everything under `/api/*` must keep working exactly as today (see §4). The only allowed Worker change is the optional, additive Yandex fix in §9.
5. **No login, no backend for the game.** All progress lives in `localStorage` (§6).
6. **Real data only from cited sources.** All numbers, country facts and names in `design/ui-v4/` are **示意数据 (placeholder / illustrative data)**. Never ship them as facts (§11).
7. Keep everything listed in §8 ("must keep"). Removing any of these is a release blocker.
8. Old URLs are not kept as pages (except the 39 listed as 200 in the map): **every old URL returns a single 301 to a 200 page** (§9).

## 3. Stack and constraints

- **Vanilla HTML + CSS + JS (ES modules).** No React/Vue/Svelte/Astro/Tailwind, no bundler, no new npm dependencies (the current `package.json` has none; keep it that way — dev-only tools like Lighthouse may be run via `npx` without adding them).
- **Build = the existing pipeline:** `npm run build` → `node scripts/build.mjs` writes static files to `dist/`. Rewrite/extend `scripts/build.mjs` (and helpers in `scripts/`) to generate the new 85 pages from templates + `content/` JSON. No other build step. Node ≥ 22 (per `package.json` `engines`).
- Keep the npm scripts and their meaning: `build`, `check:seo` (`scripts/check-seo.mjs`), `check:assets` (`scripts/asset-budget.mjs`), `validate-data`, `test` (`node --test tests/*.test.mjs`), `verify` (chains them; Cloudflare's build command is `npm run verify`). Update the checks for the new site; do not delete the gates. Existing tests in `tests/` (analytics URL, Clarity, favicon search, play Clarity, content ads) must be updated for the new pages, not deleted — they guard must-keep items. CI: `.github/workflows/ci.yml` must pass.
- **Budgets (enforce in `scripts/asset-budget.mjs`):** first-screen JS on the home page ≈ **18 KB gzip** target (load the game code only on `/play/`); hard cap per page total JS ≤ **60 KB gzip** (the whole prototype is ≈ 32 KB gzip), total CSS ≤ **30 KB gzip**, no web fonts larger than 100 KB total (prefer system fonts as in the prototype), images lazy-loaded with explicit width/height.
- New static assets get content-hashed file names under `/assets/` (e.g. `/assets/app.3f9c1a.js`) so they can be cached long (§10). The reused ad/privacy scripts of §8 may keep their current root paths and normal (revalidated) caching.
- Progressive enhancement: every page renders meaningful, crawlable HTML text without JS (title, intro, how to play, links). The game itself may need JS.
- Accessibility: keyboard-playable choices, visible focus, `prefers-reduced-motion` turns off the starfield/globe animation **and mutes sound** (soft mode), contrast ≥ 4.5:1, every icon-only button has a localized `aria-label`.
- **Sound = `design/sound/sound-v2.js`** (replaces the prototype's `design/ui-v4/js/sound.js`; same v1 calls keep working). Nothing plays before the first user gesture (no autoplay; the AudioContext is created on the first pointerdown/keydown/touchend). Two separate toggles, **music** and **SFX** (own volume + mute), saved in `localStorage` `cisheng:audio-v2`. **Default (decided by 黄总, 2026-11-04): silent until the first gesture, then ON with music 50 % / SFX 80 %; once the user turns either off, that choice is remembered.** This replaces the older "sound off by default" rule. Soft mode and `prefers-reduced-motion` → silent. 100 % synthesized: do **not** add any audio file, sample, or third-party/copyrighted music. Load it with a dynamic `import()`/deferred script on the first gesture so it does not count toward the home first-screen JS target (it is ≈ 10.5 KB gzip). `design/sound/sound-showcase.mp3` is a listening reference only — do not ship it.
- **Icons = `design/icons/`** (V1 星尘细线). UI icons come from `design/icons/sprite.svg` (`<use href="#i-…">`, `currentColor`, gold accent `--i-gold`). **No emoji as UI icons** (nav, buttons, toggles, badges); the live site's emoji (🌐 ♪ 📖 …) go away.

## 4. Deploy model (as it is today — keep it)

From `wrangler.jsonc` on `codex/playback-ux`:

- Worker name `1in8billion-live`, `main: src/worker.js`, Workers **Static Assets** with `assets.directory: ./dist`, `binding: ASSETS`, `not_found_handling: 404-page`, `run_worker_first: ["/api/*"]`.
- `vars`: `CONTENT_ADS_ENABLED "true"`, `AUTHOR_SUPPORT_ENABLED "true"`, `PUBLIC_ORIGIN`, `KEEPSAKE_PREVIEW_ENABLED "true"`, `KEEPSAKE_CHECKOUT_ENABLED "false"`; `keep_vars: true`. Do not change these values.
- D1 binding `ORDERS` (database `1in8billion-keepsake-test`, id `4a38f0a0-81ca-4c68-8c9e-fec415638941`, `migrations/0001_keepsake.sql`). **Known issue** (see `codex/auto-ads-20261103.md` in the repo): this D1 database is missing from the Cloudflare account, so a regular `wrangler deploy` is rejected; v1.38.0 was released with a temporary ignored config using Cloudflare's `inherit` binding. Do **not** create, delete, rebind or replace the database, do not edit the D1 block in `wrangler.jsonc`, and do not create a temporary/ignored config to get around it. **Default:** develop and run the gate against `npx wrangler dev` (it uses a local D1, no Cloudflare account needed; if a local table is needed, only `npx wrangler d1 migrations apply ORDERS --local`). If `wrangler dev` itself fails because of the D1 block, paste the error under Open questions in `handoff-report/REPORT.md`, keep building, and test the static output as far as possible. Never use `--remote`. The preview upload is an owner step (§0.7); the owner fixes D1 before uploading the preview and before launch.
- Worker routes that must keep responding as today: `/api/keepsake/checkout`, `/api/keepsake/entitlement`, `/api/keepsake/health`, `/api/stripe/webhook` (POST, Stripe), `/api/support/*`, `/api/ads/config` (regional ad policy used by the ad bootstrap). Everything else is served from `dist/` via `env.ASSETS.fetch`.
- Note: `_redirects` and `_headers` in `dist/` apply only to static-asset responses, not to responses produced by Worker code. That is fine because the Worker only handles `/api/*`.
- Checkout is off (`KEEPSAKE_CHECKOUT_ENABLED "false"`). The new site has **no** keepsake/payment UI; the old `/keepsake/` pages redirect to `/passport/`. The API routes stay.

## 5. Page structure (exactly 85 pages — frozen in `docs/SEO-LAYOUT-FINAL.md`)

11 languages. Path prefix → hreflang / `<html lang>` value:

| prefix | hreflang & html lang | status of story text in MVP |
|---|---|---|
| *(root, no prefix)* | `en` | full |
| `/zh-cn/` | `zh-CN` | full (source language of the story) |
| `/es/` | `es` | UI translated, story falls back to English |
| `/pt-br/` | `pt-BR` | same |
| `/fr/` | `fr` | same |
| `/de/` | `de` | same |
| `/ru/` | `ru` | same |
| `/ja/` | `ja` | same |
| `/ko/` | `ko` | same |
| `/zh-tw/` | `zh-TW` | same (do not machine-convert from zh-CN without review) |
| `/th/` | `th` | **new language**; same |

English lives at the root. There is **no `/en/`** prefix (if `/en/...` is requested it is a normal 404; do not add it to the sitemap).

7 pages per language (`{p}` = prefix, empty for English):

| path | purpose | design reference |
|---|---|---|
| `{p}/` | home: stardust globe (8 billion points) with a one-line hook, Quick / Full mode choice, "开始此生 / Start this life" button; below it a server-rendered, crawlable introduction (needed for Google and AdSense). `/?edu=1` (any language) shows a small classroom-mode notice | `images/key-screens/01-home-*.png` |
| `{p}/play/` | the whole game on one page, no page changes: birth reveal (three fate cards) → wish → 7 chapters (title card, reading page, choices, chapter-end hook) → ending (life scroll 一生长卷, 9:16 share poster, "next life"). Supports `?country={slug}` (preset birth country) and `?seed={code}` (同命挑战 challenge link: same start for a friend) | `02`–`06` |
| `{p}/codex/` | codex (图鉴): unlocked endings / silhouettes / rarity / hints; tabs for endings, characters, threads, countries | `07-codex-*.png`, `design/ui-v4/codex.html` |
| `{p}/passport/` | life passport: one page per life lived, stamps, "live again", **export/import code** (§6) | `08-passport-*.png`, `08b-passport-stamps-*.png` |
| `{p}/about/` | how to play, method, **data sources with citations**, FAQ, contact (replaces old how-it-works, birth-odds, sources, contact) | — |
| `{p}/privacy/` | privacy (must keep GA4/Clarity/AdSense disclosures) | — |
| `{p}/terms/` | terms (rewrite the too-short legal meta descriptions) | — |

Plus **8 same-kind comparison pages** (`alternatives`), kept at their live URLs because they are top GSC pages (§10.2a): `/alternatives/1in8b/`, `/ja/alternatives/` (legacy path, kept as is — never `/ja/alternatives/1in8b/`), `/zh-cn/alternatives/1in8b/`, `/es/alternatives/1in8b/`, `/pt-br/alternatives/1in8b/`, `/fr/alternatives/1in8b/`, `/de/alternatives/1in8b/`, `/ru/alternatives/1in8b/`. They are not in the global navigation; they are linked from that language's home (independence line) and footer.

Global navigation has exactly 4 items: Play / Codex / Passport / About (+ language switcher, music toggle, SFX toggle, soft mode 柔和模式 toggle as in the prototype; icons from `design/icons/sprite.svg`: `i-language`, `i-music`, `i-sound`/`i-mute`, `i-soft`). The wordmark follows the brand rule in §1.

The full list of the 85 URLs is `seo/redirects.json` → `newPages` (= `seo/layout-final.json` → `frozenPages`). Do not add, remove or rename any URL; future pages (countries, compare, guides, more alternatives) may only use the reserved patterns of `docs/SEO-LAYOUT-FINAL.md` §1.3 — not in this MVP. Plus the non-indexed `404.html` (`noindex`).

`?country=` slugs that must be supported (they come from old country/compare pages): `japan, india, united-states, south-korea, china, nigeria, taiwan`. Unknown slug → ignore it and do a normal random birth. Parameters only preset the start; any URL with parameters has a canonical without them. Unknown or invalid `?seed=` → normal random start. Seed format: lowercase base36, ≤ 16 chars, encoding mode (quick/full) + birth country + RNG seed; use a small deterministic PRNG (e.g. mulberry32) so the same seed and the same choices give the same life on every device.

### 5.1 Story content scope (MVP)

- Story data = **storylet JSON** (`content/story/{lang}/…`): passages picked by country / age / attributes, following `docs/NOVEL-REPLAY-DESIGN.md`.
- MVP covers **30 featured countries**, story in **zh-CN and en**. The 30 = the 7 `?country=` countries (Japan, India, United States, South Korea, China, Nigeria, Taiwan) + Bangladesh (prototype sample) + the countries with the most births until there are 30. **Decided default list (use it; do not wait):** `data/featured-countries-default.csv` — computed from UN DESA World Population Prospects 2024, births in 2023: India, China, Nigeria, Pakistan, Indonesia, DR Congo, Ethiopia, United States, Bangladesh, Brazil, Egypt, Tanzania, Mexico, Philippines, Uganda, Sudan, Kenya, Afghanistan, Vietnam, Yemen, Angola, Russia, Mozambique, South Africa, Iran, Iraq, Niger, Japan, South Korea, Taiwan (slugs from `seo/country-slugs.csv`). Together they had 96.66 of 132.11 million births = **73.2 %** (the X of the `/about/` sentence). Copy it to `content/data/featured-countries.json` with `source: "un-wpp-2024"`, `year: 2023` on each figure, and list it in `handoff-report/REPORT.md`; the owner may swap countries later (then recompute the weights and X from the same file).
- Birth sampling in MVP: sample **among the 30 featured countries**, weights = their real birth shares renormalised to 100 % (column `weight_within_30_pct`), and say so on `/about/` ("in this version you can be born in 30 countries that together account for X % of births" — X computed from the cited data). Regional packs covering ≈ 172 countries and 今日同命 (daily shared life) are **v2, not in scope**; do not ship the prototype's "今日同命 · 12,408 人已活过" counter (it is placeholder and would need a server).

## 6. Progress, no login, export/import

- Store everything in `localStorage` under one key `cisheng.v1` as JSON `{ v: 1, lives: [...], endings: {...}, stamps: {...}, settings: {...} }`. Version the schema; migrate forward, never crash on bad data (reset to empty with a console warning).
- Passport page: **Export** creates a text code = `CS1.` + base64url(JSON) + `.` + 8-char checksum (e.g. first 8 hex of SHA-256 via `crypto.subtle`). A "copy" button. **Import** accepts a pasted code, validates prefix + checksum + schema, shows a preview ("12 lives, 9 endings") and asks to **merge** or **replace**. Cap import size at 200 KB.
- No cookies of our own, no server calls for progress, no personal data in the code.
- One exception to the single key: sound preferences live in `cisheng:audio-v2`, written by `sound-v2.js`. They are a device preference, not progress: not exported, not imported, and "reset all progress" may leave them.
- A "reset all progress" button with confirmation.

## 7. i18n and English fallback

- All UI strings (buttons, labels, page text, meta title/description, notices) exist for all 11 languages in `content/i18n/{lang}.json` (or similar). The build fails if a UI key is missing.
- Story content (`content/story/{lang}/…`): MVP ships **zh-CN and en** fully. For any language whose story file is missing, `/play/` loads the **English** story and shows a small localized notice at the top: "This story is not yet translated into {language}; showing English." (translated into that page's language). `<html lang>` of the page stays the page language; wrap the English story container in `lang="en"`.
- Never mix a half-translated chapter: fallback is per whole story, not per paragraph.
- Language switcher links to the same page in the other language.

## 8. Must keep (release blockers if missing)

| item | exact value / file | where it comes from today |
|---|---|---|
| GA4 | `G-NKD2PNDL3P` | `site.config.json` `ga4MeasurementId` → build writes `/analytics-config.js` |
| Microsoft Clarity | `z10y02dkut` | `site.config.json` `clarityProjectId`; tag from `scripts/clarity.mjs` (`clarityTag`), privacy text `clarityPrivacy` injected into `/privacy/` pages |
| AdSense | `ca-pub-2031710024449901`, content slot `9459958473`, `adsenseAdsEnabled: true` | `site.config.json`; `scripts/build-adsense.mjs` injects `<meta name="google-adsense-account" content="ca-pub-2031710024449901">` into every non-noindex page and copies `advertising-privacy.js`, `content-ads-bootstrap.js`, `play-ads-layout.js`, `content-ads.js`, `content-ads-copy.js`, `content-ads.css` |
| ads.txt | exactly `google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0` | generated by `scripts/build-adsense.mjs` (not a committed file) |
| Ad consent/privacy logic | visitor denial, GPC, private query/hash URLs, EEA/UK/CH and unknown-region exclusions, `/api/ads/config` regional policy, Auto ads SDK start on entry | `advertising-privacy.js`, `content-ads-bootstrap.js`; see `codex/auto-ads-20261103.md`. Reuse these files; do not weaken the checks. Legal pages (`/privacy/`, `/terms/`) do not load the ad SDK. No ads inside the reading text or between a choice and its result. |
| Yandex verification | `/yandex_5a1d54042883dd6c.html` (repo root), copied by `scripts/build.mjs` | must stay byte-identical |
| Favicon / icons / manifest | `public-assets/favicon.ico` (build copies it to `/favicon.ico`), `public-assets/apple-touch-icon.png`, `public-assets/icon-{16,32,48,64,96,128,192,256,512}.png`, `public-assets/icon-master.png/.svg`, `public-assets/brand.svg`, `manifest.json` (repo root) | keep the head tags: `icon-96.png`, apple-touch-icon 180×180, manifest link. **Replace the contents with the V1 set** from `design/icons/public-assets/` (same file names → every old URL still answers 200) and `design/icons/manifest.json` (theme/background `#04060D`, adds `icon-maskable-512.png`); head tags in `design/icons/README.md`. Never rename or remove the old icon paths |
| Social image | `/public-assets/og.png` (and `/og.png` → 301 to it, unchanged) | `og:image`/`twitter:image` on every page. **Replace the file with the V1 version** `design/icons/public-assets/og.png` (same name, 1200×630 PNG, English only: "This One Life · 1in8billion.live", no Chinese). **One shared og.png for all 11 languages in the MVP** (no per-language images). Every page also outputs `<meta property="og:image:width" content="1200">`, `<meta property="og:image:height" content="630">`, `<meta property="og:image:alt" content="…">` (alt localized) and `twitter:card` `summary_large_image` |
| Service worker | `/sw.js` must exist and be a **cache-clearing** version: on `activate` delete all caches whose name starts with `1in8billion` or `born-somewhere`, then `self.registration.unregister()` (the plan calls it 清缓存 + 自注销); it must not cache anything new. Test it with a browser that has the old SW installed: the new site must appear without a hard refresh loop or blank page. The new pages do not register a service worker. | today `sw.js` (root) uses `CACHE='1in8billion-live-v1'`; returning visitors still have it installed |
| Legacy `/undefined/*` redirects | 6 rules, **retargeted** to final pages (see §9) | today `content/legacy-redirects.json` (targets are old pages, which would now chain) |
| robots.txt | exactly `User-agent: *` / `Allow: /` / (blank line) / `Sitemap: https://1in8billion.live/sitemap.xml` (SEO-LAYOUT-FINAL §4.4; `/sitemap.xml` becomes the sitemap index) | `scripts/build.mjs` |
| llms.txt, release.json, routes.json | keep generating; update links to the new pages; bump version to `2.0.0` | `scripts/build.mjs` |
| `/data/countries.json` | keep the public URL answering 200 (content may be replaced by the new cited data) | repo file data/countries.json (not the handoff `data/` folder) |
| `/api/*` Worker | see §4 | `src/worker.js` |
| `/LICENSE` | keep answering 200 (copy the repo `LICENSE` into `dist/`, plain text) | live today (200), linked from the live `/about/` page; it is not in `seo/redirects-map.csv`, so nothing else would catch a 404 |
| `_headers` security headers | `/*`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, the existing `Permissions-Policy` | generated by `scripts/build.mjs` |

## 9. Redirects

Source of truth: **`seo/redirects.json`** (843 rules, all 301, every target is one of the 85 new pages or `/public-assets/og.png`; no chains). Human-readable map: `seo/redirects-map.csv` (275 rows = 258 old sitemap URLs + 17 special addresses, with reason per row). Ready-made output: `seo/_redirects.draft`.

1. Copy `handoff/seo/redirects.json` to `content/redirects.json`. Change `scripts/build.mjs` so `dist/_redirects` is **generated from it** (one line per rule: `{from} {to} 301`, always with the explicit `301`, because Cloudflare's default is 302). Replace `content/legacy-redirects.json` and its "target must be a route" check with an equivalent check against the new route list.
2. What the 843 rules contain:
   - 219 old pages → new page (e.g. `/ja/countries/japan/` → `/ja/play/?country=japan`, `/compare/japan-vs-united-states/` → `/play/?country=japan`, `/sources/` → `/about/`, `/keepsake/` → `/passport/`, `/fr/guides/choosing-a-life-simulator/` → `/fr/alternatives/1in8b/`), plus the same 219 without trailing slash and with `index.html` (438 rules), so old variants also reach the final page in one hop;
   - `/og.png` → `/public-assets/og.png`; 10 × `{p}/support/` → `{p}/about/`;
   - 6 × `/undefined/*`: `/undefined/` → `/`, `/undefined/guides/replay-links/`, `/undefined/countries/`, `/undefined/compare/`, `/undefined/guides/quick-play/`, `/undefined/guides/` → `/play/`;
   - normalization (fixes today's 307s): `{page}index.html` → `{page}` for all 85 pages, and `{page-without-trailing-slash}` → `{page}` for 84 pages (all except `/`).
3. The 39 old URLs that stay 200 at the same path: 10 homes, `about/privacy/terms` in the 7 languages that had them (21), and the 8 comparison pages. They now serve the new pages.
4. Limits: Cloudflare `_redirects` allows 2000 static + 100 dynamic rules; we use 843 static, 0 dynamic. Query strings in destinations are allowed; incoming query strings are kept.
5. **Verify there are no loops** with Cloudflare's own `html_handling` (`/play/` is served from `play/index.html` internally; the `/play/index.html → /play/` rule must not loop). Test with `npx wrangler dev` and the gate in §13. If any normalization rule loops, remove only that rule and report it in `handoff-report/REPORT.md`.
6. Yandex file: today `/yandex_5a1d54042883dd6c.html` answers 307 → extensionless path (Cloudflare html_handling). Target: 200 directly at the `.html` URL. Preferred fix (additive, does not touch other routes): add `"/yandex_5a1d54042883dd6c.html"` to `run_worker_first` and in `src/worker.js` return the asset fetched from the extensionless path with status 200 and `content-type: text/html`. **Decided default (owner, see CHECKLIST owner defaults): do this additive Worker change** on the local `rewrite/v2` only (it ships with the owner's merge, never deployed by you); the gate checks the 200. If it cannot be done without touching other routes, leave the Worker unchanged and list it under "Open questions" in REPORT.md. Do not change `html_handling` globally.

## 10. SEO rules

Live baseline re-checked on 2026-11-04 (Asia/Shanghai): `docs/seo-audit-report.md` § "2026-11-04 复查". The live site is technically sound (real 404s, self canonicals, reciprocal hreflang, `<html lang>` correct on all 258 pages, www/http → one 301 to the https apex — re-checked 2026-11-04) but weak on titles/descriptions, structured data, social tags, sitemap and especially performance (mobile Lighthouse 23–30). The new site must keep what works and fix the rest:

- `<html lang>` = the hreflang value of the path prefix (table in §5). (Live is already correct on all 258 pages, incl. `zh-TW`; the older audit note "6 homes say `lang="en"`" was a parsing error — it read `data-game-lang`.)
- **hreflang (per cluster, `seo/redirects.json` → `hreflangClusters`):** each of the 77 core pages has 12 `<link rel="alternate">` tags: the same page in all 11 languages + `x-default` pointing to the English (root) version. Each of the 8 comparison pages has 9: the 8 languages that have one + `x-default` = `/alternatives/1in8b/` (zh-TW, ko and th have no comparison page; never point their hreflang at another language's page). All absolute `https://1in8billion.live/...` URLs (also on previews), reciprocal, each href = the same page in that language.
- **canonical:** self-referencing absolute `https://1in8billion.live/...` URL, without query string (also on `/play/?country=…`, `/play/?seed=…`, `/?edu=1`).
- **sitemap:** `/sitemap.xml` is a **sitemap index** listing the 11 per-language sitemaps `/sitemap-{en|zh-cn|zh-tw|ja|ko|es|pt-br|fr|de|ru|th}.xml` (each with `lastmod` = newest entry); together they list exactly the 85 pages, each in its own language's file, each with the `xhtml:link` alternates of its cluster (same set as the page head), `lastmod` = real last content change date (not build time): the newest git commit date of the template/i18n/content files that page is built from (`git log -1 --format=%cI -- <files>`), falling back to the build date only when git history is unavailable. `robots.txt` exactly as in §8 / SEO-LAYOUT-FINAL §4.4. No redirected URL, 404 or noindex page in the sitemap. (Live today: no `lastmod`, no `xhtml:link`.)
- **http / www:** `http://`, `http://www.` and `https://www.` must answer **one 301** straight to `https://1in8billion.live` + the same path and query (no 302/307, no chain). Live does this today (Cloudflare "Always Use HTTPS" + the www rule, checked 2026-11-04: `http://1in8billion.live/fr/` → 301 → `https://1in8billion.live/fr/` → 200). It is a Cloudflare setting: owner only — Codex does not change it. After launch the owner runs the gate with `--origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live`.
- **404:** unknown URLs return status 404 with the `404.html` page (`noindex`), as today (`not_found_handling: 404-page`). `/en/…` is a 404 (§5). Never answer 200 for unknown URLs (soft 404).

### 10.1 Titles and descriptions — use `seo/meta-copy.csv`

**`seo/meta-copy.csv` is the source of truth** for the `<title>`, `<meta name="description">` (also `og:title` / `og:description`) and the home / comparison-page `<h1>` of all 85 pages. Build the page meta by reading `handoff/seo/meta-copy.csv` directly at build time (single source — the gate reads the same file); do not retype or copy it. Columns: `path, lang, page, title, description, h1` (home and alternatives rows; other pages write their own `<h1>`), `primary_keyword` (home and alternatives rows), `secondary_keywords` (`;`-separated, worked into the description/body, never stuffed), `review`. Every row is marked `draft — … review`: the owner / a native speaker may change wording **in the CSV first**, then the build; the gate (`tools/check-urls.mjs`) checks the CSV offline and checks that each live page uses exactly the CSV title and description.

Why: the copy has to win the click, not only rank. A web search check on 2026-11-04 (not GSC data) showed the live homes at #4 for "where would I be born simulator game" and #5 for "birth lottery simulator life game browser", in result pages full of look-alike "1 in 8 billion" sites. Searchers ask a question ("where would I be born?", 你会出生在哪个国家, どこに生まれる, wo wäre ich geboren) and want: start right away, free, no sign-up, how long it takes, whether the odds use real data. The titles answer the question in the first ≈ 40 characters and the descriptions promise exactly what the page delivers. Details and the competitor titles: `docs/seo-audit-report.md` § "2026-11-04 复查".

**GSC evidence (2026-11-04, `seo/gsc-2026-11-04.md`; window 2026-10-19 → 11-01, only ≈ 2 weeks, so directional):** 365 clicks / 6,540 impressions, avg. position 8.3. The comparison pages are top pages (`/alternatives/1in8b/` 29 clicks at position 4.7, `/ja/alternatives/` 24 + 14 on http, 38 % CTR) and the biggest single query is "1 sur 8 milliard" (24 clicks, 41 % CTR, landing on `/fr/`) → the 8 comparison pages stay 200 with their own titles (below), and homes keep a visible independence line that names 1in8b.life and links to the comparison page. zh-CN: 出生彩票 / 投胎 had 0 impressions and 人生模拟器 1 → keep 投胎模拟器 (genre term from web results), add 人生模拟器 as secondary. ko: 출생 시뮬레이터 3 impressions at position 6.7, 복권 / 랜덤 0 → primary 출생 시뮬레이터. zh-TW: 人生模擬器 5 impressions at position 19 → secondary. ja: 出生ガチャ position ≈ 5–6 → kept.

Rules (enforced by the gate):

- Pattern `{hook with keyword} · {brand} | 1in8billion.live` (brand per §1). Hook width ≤ 50 so Google never cuts it (CJK/full-width = 2); whole title width 15–80 — if Google cuts, it cuts the end (`| 1in8billion.live`), which it also shows as the site name above the result. Unique across the 85 pages.
- Description: unique; Latin/Cyrillic 70–160 characters (copy is ≤ 155), Thai 60–170 code points, zh/ja/ko width 70–200 (≈ 35–100 characters). Hook + benefit + what happens next; no numbers that are not true for the shipped version (MVP: 30 featured countries, story in zh-CN/en with English fallback — so no "172 countries", no "in your language" claims, no player counts).
- Home and comparison-page title **and** `<h1>` contain `primary_keyword`; the home `<h1>` also contains the brand.
- Natively written, not translated word by word; no English left in other languages; no `此生` outside zh-CN/zh-TW.
- Other games' names (「80亿分之一 / 80億分の1 / 80억 분의 1 / 1 in 8 Billion / 1 sur 8 milliards / 1 из 8 миллиардов / 1in8b」, the game at 1in8b.life, released 2026-10-05) appear **only on the 8 comparison pages** (nominative, factual: title, description, `<h1>`, body) — never in any other title or description (the gate checks it). Our domain already contains "1in8billion"; the "independent, not affiliated" sentence stays on `/about/` and on the homes (§10.2).

Home keyword per language (from live rankings and competitor result pages, 2026-11-04):

| lang | `primary_keyword` | why | home title in the CSV |
|---|---|---|---|
| en | birth lottery | live home ranks with it; "where would you be born" is the question users type | `Birth Lottery: Where Would You Be Born? · This One Life \| 1in8billion.live` |
| zh-CN | 投胎模拟器 | what Chinese players and media call this genre (zh results: 投胎模拟器 / 重新出生会在哪个国家); live 「出生彩票」 is a literal translation nobody searches | `投胎模拟器：你会出生在哪个国家？ · 此生 \| 1in8billion.live` |
| zh-TW | 投胎模擬器 | live keyword, also used by 4Gamers and quirkquiz | `投胎模擬器：你會出生在哪個國家？ · 此生 \| 1in8billion.live` |
| ja | 出生ガチャ | live keyword; 国ガチャ (more common in competitor titles) is added next to it | `出生ガチャ・国ガチャ：どこに生まれる？ · This One Life \| 1in8billion.live` |
| ko | 출생 시뮬레이터 | GSC: the only genre query with a position (3 impressions, #6.7); 복권/랜덤 had 0; secondary 랜덤 출생; 인생 시뮬레이터 (native review) | `출생 시뮬레이터: 나는 어디서 태어날까? · This One Life \| 1in8billion.live` |
| es | lotería de nacimiento | live keyword + the question ¿dónde nacerías? | `¿Dónde nacerías? Lotería de nacimiento · This One Life \| 1in8billion.live` |
| pt-BR | loteria de nascimento | live keyword + onde você nasceria? | `Onde você nasceria? Loteria de nascimento · This One Life \| 1in8billion.live` |
| fr | loterie de naissance | live keyword + où seriez-vous né ? | `Où seriez-vous né ? Loterie de naissance · This One Life \| 1in8billion.live` |
| de | Geburtslotterie | live keyword + wo wärst du geboren? | `Wo wärst du geboren? Die Geburtslotterie · This One Life \| 1in8billion.live` |
| ru | лотерея рождения | live keyword + где бы вы родились? | `Где бы вы родились? Лотерея рождения · This One Life \| 1in8billion.live` |
| th | เกมจำลองชีวิต | Thai results use เกมจำลองชีวิต (life-simulation game); no live Thai page — native review required | `คุณจะเกิดที่ไหน? เกมจำลองชีวิตสุ่มประเทศเกิด · This One Life \| 1in8billion.live` |

(In the table `\|` is a literal `|`, escaped for Markdown.) Other pages carry the page's own promise: `/play/` "Play Now: Be Born at Random, Live a Life", `/codex/` "Endings Codex: Which Lives Have You Lived?", `/passport/` "Life Passport: Every Life, One Stamp", `/about/` "How It Works: Birth Odds, Data & FAQ", `/privacy/` "Privacy: What We Store and Why", `/terms/` "Terms of Use" — all 85 in the CSV. Comparison pages: en "1in8b Alternative: Games Like 1 in 8 Billion", ja 「80億分の1に似たゲーム・類似サイト比較」, fr "Jeux comme 1 sur 8 milliards (1in8b)", ru "Игры как 1 из 8 миллиардов (1in8b) на русском" … (keywords from GSC queries).

### 10.2 Headings and crawlable text (soft-404 protection)

148 old URLs 301 to a `/play/` page and 51 to an `/about/` page. If those targets are thin, Google may treat the redirects as soft 404s and drop the signals. So:

- Exactly **one `<h1>`** and **one `<main>`** per page. Home and comparison-page `<h1>` = the `h1` column of `seo/meta-copy.csv` (brand + keyword + the question, e.g. `This One Life — a birth lottery game: where would you be born?`, `此生 · 投胎模拟器：你会出生在哪里？`); the poetic one-line hook may sit below it as a `<p>`.
- Server-rendered localized text inside `<main>` (no JS needed): home, `/play/`, `/about/` ≥ **150 words** (zh/ja/ko/th ≥ **300 characters**); codex, passport, privacy, terms ≥ 80 words / 160 characters. Text in `<script>`, `<noscript>`, `<template>` does not count.
- `/play/` below (or before) the game, as `<h2>` sections: how to play (Quick vs Full), pacing and saving progress, sharing a life and the `?seed=` challenge link, birth share vs population share in two sentences (link to `/about/`), the featured birth countries (cited figures from §11; the 7 `?country=` slugs as links). This covers the intent of the old guides/countries/compare pages that redirect here.
- `/about/`: how it works, birth odds method, data sources with citations, FAQ, contact, a sentence that the site is independent and not affiliated with similarly named sites (1in8b.life's own about page lists 1in8billion.live as unrelated), the fiction disclaimer (§11).
- `<noscript>` text is neutral ("JavaScript is needed to play; everything else on this page works without it") — never an error message. Google indexed the live zh-TW `<noscript>` text 「遊戲載入失敗…」 as the snippet.
- Crisis/help lines (the live homes show them): numbers must match the page's language/region from an official source, or link to a neutral directory (e.g. findahelpline.com). Do not reuse the Taiwan numbers (1925, 0800-788-995) on `/zh-cn/` as live does.

### 10.2a Search intent per page (what the searcher must find without scrolling or JS)

The people who land here searched a question ("where would I be born?", 投胎模拟器, 国ガチャ, ¿dónde nacerías?). Competitors (thebirthlottery.com, 1in8b.life, in8b.com, quirkquiz, life.kkiritest.com…) answer it with: a start button at the top, "free · no sign-up · browser", play time, "real UN / World Bank data", an FAQ and a birth-share list. Each page must answer its own intent:

| page | above the fold (first mobile screen, server-rendered) | below | links |
|---|---|---|---|
| home | `<h1>` from the CSV; one sentence saying what happens ("you are born in a country drawn by real birth shares, then live 7 chapters"); Quick ≈ 3 min / Full ≈ 30 min choice; the start button; "free · no sign-up · progress stays on this device" | how it works in 3 steps; a short "where babies are born" list of the featured countries with **cited** birth shares (§11, `content/data/sources.json`; no number without a source and year); FAQ (below) | start → `{p}/play/`; codex, passport, about; in the 8 languages that have one, the comparison page (inside a visible line such as "independent game, not the official 1in8b.life — how they compare") |
| `/play/` | the game start (mode choice + start) | the `<h2>` sections of §10.2 | about, codex, passport; the 7 `?country=` links |
| `/codex/` | what the codex is + what is unlocked; empty state = "no endings yet" + start button (no blank page for Googlebot, which has no saved progress) | ending/thread categories with the hint text | `{p}/play/` |
| `/passport/` | what the passport is, export/import in one sentence; empty state + start button | how export/import works | `{p}/play/` |
| `/about/` | the one-paragraph answer "how is my birthplace chosen?" (birth share vs population share, "in this version: 30 countries = X % of births", X from cited data) | data sources table (source, indicator, year, URL), fiction disclaimer, independence sentence, FAQ, contact | `{p}/play/` |
| privacy / terms | what is stored where / the rules, in plain words | full text | `{p}/play/` |

FAQ (visible text on home and `/about/`, localized; answers must be true for the shipped build): Is it free? (yes — the MVP has no keepsake or payment UI, so just "yes, free, no account") · Do I need an account? (no; progress in this browser, export code to move it) · How long is one life? (Quick ≈ 3 min, Full ≈ 30 min) · Is the data real? (birth odds and the indicators from the cited sources; the story is fiction) · Can I choose my country? (only via a `?country=` link / challenge link — say exactly what the build allows) · Is it a prediction about me? (no). The gate requires `FAQPage` JSON-LD on home and `/about/` whose questions are visible in `<main>`, and a link to that language's `/play/` inside `<main>` on every page except `/play/`.

| alternatives (8) | `<h1>` from the CSV; one sentence on what is compared; the review date as visible `<time datetime="YYYY-MM-DD">`; "independent, not affiliated with 1in8b.life"; start button | an honest comparison of 1in8b.life (the original), 1in8b.app and this site: pacing/length, data sources, price/offers, languages — facts from `seo/alternatives-facts-2026-11-04.md` (checked 2026-11-04, with the rules for re-checking), cited/linked; "where can I play it?" FAQ; no ratings, no disparagement | `{p}/play/`, `{p}/about/`; outbound links to the compared sites |

Country information: only from cited data (§11). No country, compare or guide pages in this version (the 85-page rule, §5); they are a v2 option for the owner and may only use the reserved URL patterns of `docs/SEO-LAYOUT-FINAL.md` §1.3 (`/{p}/countries/{slug}/`, `/{p}/compare/{a}-vs-{b}/`, `/{p}/guides/{slug}/` — the same URLs live uses today, so they can be reclaimed without new redirects).

### 10.3 Social / Open Graph tags (every page)

`og:type` `website`, `og:title`, `og:description`, `og:url` (= canonical), `og:site_name` `1in8billion.live`, `og:locale` (en_US, zh_CN, zh_TW, ja_JP, ko_KR, es_ES, pt_BR, fr_FR, de_DE, ru_RU, th_TH) + `og:locale:alternate` for the other languages of the page's hreflang cluster (10 on core pages, 7 on comparison pages), `og:image` / `og:image:width` / `og:image:height` / `og:image:alt` (§8), `twitter:card summary_large_image`, `twitter:image`. (Live: no `og:site_name`, `og:locale`, image size/alt or `twitter:image` on any of the 258 pages.)

### 10.4 Structured data (JSON-LD, valid, matching visible content)

- Homes: `WebSite` with `name` **`1in8billion.live`** (exactly as live today, so Google keeps the current site name), `alternateName` = the brand of that page (`This One Life` / `此生`), `url` `https://1in8billion.live/`, `inLanguage`.
- `/play/`: `VideoGame` (`name` = brand, `url`, `inLanguage`, `gamePlatform` "Web browser", `isAccessibleForFree` true, `genre`) + `BreadcrumbList`. `"@type": ["VideoGame", "WebApplication"]` with `applicationCategory` "GameApplication" and `operatingSystem` "Any" is allowed. No `offers` with a price unless a paid item really ships, and never ratings (Google's software-app rich result needs ratings, so do not chase it).
- Homes (next to `WebSite`) and `/about/` (next to `BreadcrumbList`): `FAQPage` with only the questions that are visible in `<main>`, same wording — the gate checks it. Google shows FAQ rich results only for a few sites, so this is for meaning, not for a rich result.
- Codex, passport, privacy, terms: `BreadcrumbList` (`WebPage` optional).
- Comparison pages: `BreadcrumbList`; `ItemList` / `FAQPage` optional and only for visible content; never `Review` or ratings.
- `BreadcrumbList`: ≥ 2 items with distinct URLs, first = that language's home, last = the page canonical (live zh-CN has both items on the same URL).
- **No `aggregateRating` or `review`** — there are no real ratings; inventing them violates §11 and Google's policies.

### 10.5 Performance (SEO-relevant, measured in §13.3)

Live mobile Lighthouse (2026-11-04, lab): `/` Performance 23, LCP 7.8 s, CLS 0.827, TBT 690 ms, 3.7 MB; `/zh-cn/` 30. The LCP element is the hero scenery `<img>` (4.8 s render delay); CLS comes from the hero block in `main > section`, not from ads; Google ads/DoubleClick take ≈ 1.7 s main-thread time (incl. a ≈ 1 MB video ad); ≈ 1.76 MB of images are oversized. In the new site:

- The LCP element is text or the starfield canvas; if it is an image: explicit `width`/`height`, `fetchpriority="high"`, never lazy, `srcset` sized for 390/1280 px, ≤ 100 KB.
- The hero has a fixed size from CSS before any JS runs (no layout shift on hydration); ad slots reserve their height (§13.3).
- Do not remove or weaken ads (§8) to pass Lighthouse; measure with and without third-party scripts (§13.3).
- Frozen SEO budgets (`docs/SEO-LAYOUT-FINAL.md` §6): HTML ≤ 50 KB gzip per page, first load ≤ 500 KB with third parties blocked, field p75 after launch LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, TTFB ≤ 0.8 s (plus the JS/CSS caps of §3 and the lab targets of §13.3).

### 10.6 Other

- **Cache headers** (in generated `_headers`): HTML `Cache-Control: public, max-age=0, must-revalidate`; hashed static files `/assets/*` `public, max-age=31536000, immutable`; keep `no-cache` on `/sw.js`, `/favicon.ico`, `/public-assets/icon-*.png`, `/public-assets/brand.svg`, `/public-assets/apple-touch-icon.png`, `/manifest.json`; `/public-assets/og.png` `max-age=86400`. Do not add `Strict-Transport-Security` unless the owner decides it (CHECKLIST owner decisions; http → https is already a 301 at Cloudflare).
- **307 → 301:** done by the normalization rules in §9.
- **IndexNow:** add a key file `/{key}.txt` (key = 32 hex chars, generate once and commit) and a script `scripts/indexnow.mjs` that POSTs the 85 URLs to `https://api.indexnow.org/indexnow`. Do **not** run it; the owner runs it after launch.

## 11. Data rule (示意数据)

- Everything in `design/ui-v4/js/life.js`, `codex-data.js` and the screenshots — probabilities, country stats, life events, names — is **示意数据 (illustrative placeholder)**. Use it only for layout and flow.
- Real numbers may only come from these sources, each cited with source name, dataset/indicator, year and URL in `content/data/sources.json` (start from `data/sources-starter.json`: ids, dataset names, indicator codes, URLs/APIs, licences — URLs checked 2026-11-04) and shown on `/about/`: **UN/UNICEF** (births, child mortality, education), **WHO** (life expectancy, health), **World Bank** (income, poverty, urbanisation, WDI), **IHME / GBD** (causes of death/disability). UN World Population Prospects is acceptable for birth shares (cite it as UN DESA WPP).
- Each figure in `content/data/*.json` has a `source` id that exists in `sources.json`. `npm run validate-data` fails on any figure without a source.
- No network at build time is fine: the birth shares for the 30 countries are already in `data/featured-countries-default.csv` (cited). Other indicators (life expectancy, income …) need a fetch from the URLs in `data/sources-starter.json`; if you cannot fetch them, ship without them (qualitative text only) and list it under Open questions. Taiwan has no World Bank/WHO data: show only UN WPP figures for it.
- If a real figure is not available, leave the feature out or use a clearly qualitative sentence. **Never invent or keep a placeholder number.** Story events must be plausible for the country but are fiction; the about page says so.
- The birth-country probability must be computed from real birth shares (births per country / world births, same year), not from population share.

## 12. Milestones (do them in order; each ends with a commit and the checks passing)

### 12.0 Where each handoff asset goes in the repo

The prototype `design/ui-v4/` is a **reference for look, flow and interaction only**, not code to ship as is: its copy is zh-CN placeholder, every number/name/probability is 示意数据 (`js/life.js`, `js/codex-data.js`), it still loads the old `js/sound.js`, it has no favicon (`<link rel="icon" href="data:,">`), no i18n, no SEO head and the 「今日同命 · 12,408」 counter. Port its HTML structure, CSS and interaction logic; replace its data, sound, icons and copy with the sources below.

| handoff source | repo destination (`rewrite/v2`) | how |
|---|---|---|
| `design/icons/public-assets/*` (favicon.ico, icon-16…512, apple-touch-icon, icon-master.png/.svg, brand.svg, **icon-maskable-512.png** new, **og.png** new) | `public-assets/` (same file names) | overwrite byte-for-byte; never rename/remove an old icon path. Keep copying the whole `public-assets/` folder to `dist/public-assets/` as today (old image URLs keep answering 200) |
| `design/icons/manifest.json` | `manifest.json` (repo root) | overwrite byte-for-byte |
| `design/icons/README.md` | — | head tags to put in every page template |
| `design/icons/sprite.svg` | `site/icons/sprite.svg` | copy; inline it into each page at build time (or emit `/assets/sprite.<hash>.svg`); use `<use href="#i-…">` |
| `design/sound/sound-v2.js` | `site/js/sound-v2.js` | copy **unchanged**; build emits `/assets/sound-v2.<hash>.js`, loaded with `import()`/deferred on the first gesture (§3). Do not copy `sound-showcase.mp3` or `demo.html` |
| `design/ui-v4/css/tokens.css`, `app.css`, `codex.css` | `site/css/` | port; tokens stay identical to `design/ui-v4/DESIGN-SYSTEM.md`; build emits hashed `/assets/*.css` |
| `design/ui-v4/js/app.js`, `novel.js`, `globe.js`, `codex.js` | `site/js/` (ES modules) | port the logic; strings move to `content/i18n/`, data to `content/` |
| `design/ui-v4/js/life.js`, `codex-data.js` | `content/story/{zh-cn,en}/…`, `content/data/…` | structure only — every number and fact is replaced (§11) |
| `design/ui-v4/index.html`, `codex.html` | `site/templates/` (one template per page type) | port the markup; add the SEO head of §10 |
| `docs/NOVEL-REPLAY-DESIGN.md` | `content/story/` | chapter beats, hooks, rarities, replay rules |
| `seo/redirects.json` | `content/redirects.json` | copy byte-identical (`cmp handoff/seo/redirects.json content/redirects.json` must pass); build writes `dist/_redirects` from it (§9) |
| `seo/meta-copy.csv` | stays in `handoff/seo/` | the build reads it there (§10.1) |
| `seo/layout-final.json`, `seo/country-slugs.csv` | stay in `handoff/seo/` | read by the gate; country slugs for `?country=` and any future page |
| `data/featured-countries-default.csv` | `content/data/featured-countries.json` | convert, keep source + year per figure (§5.1) |
| `data/sources-starter.json` | `content/data/sources.json` | start from it; `npm run validate-data` checks every figure's `source` id |
| `seo/alternatives-facts-2026-11-04.md` | `content/i18n/` comparison-page copy | facts for the 8 comparison pages (§10.2a) |
| `tools/check-urls.mjs`, `tools/check-urls-selftest.mjs` | stay in `handoff/tools/` | run as `node handoff/tools/…`; optional `npm run check:urls` wrapper |

The build (`scripts/build.mjs`) copies an **explicit allowlist** into `dist/`: the generated pages, `/assets/*`, `public-assets/`, the must-keep files of §8 (ad/privacy scripts, Yandex file, manifest, sw.js, LICENSE, data/countries.json, ads.txt, robots, sitemaps, llms/release/routes, plus any v1 runtime file those reused scripts import or the analytics/Clarity loaders need, e.g. `analytics-url.js`, `play-clarity.js` — check with the existing tests) and the IndexNow key. **Never** copy `handoff/`, `handoff-report/`, `.git`, `node_modules/` or tests into `dist/` (the gate checks that `/handoff/…` and `/handoff-report/…` answer 404). The old v1 source files (root `*.js`/`*.css`, `content/*.mjs`, `premium-keepsake/`, `zu-pu/` …) stay in the repo untouched on `rewrite/v2` but are no longer copied to `dist/` (deleting them is a later owner decision; list it under Open questions in REPORT.md). Tests that import an old file are rewritten to test its new equivalent.

### 12.1 Milestone table

| milestone | deliverables (repo paths) | acceptance commands (all must pass before the next) |
|---|---|---|
| M0 | Step 0 of §0.1 passed; local branch `rewrite/v2` with `handoff/` committed; `handoff-report/REPORT.md` created (§0.5) with the §13 checklist, the Progress table and the baseline `npm run verify` output | `git log -1`, `npm run verify` (record result, even if it fails on the untouched branch), `node handoff/tools/check-urls.mjs --offline` → PASS, `node handoff/tools/check-urls-selftest.mjs` → SELFTEST PASS |
| M1 | `scripts/build.mjs` (+ helpers), `site/templates/`, `site/css/`, `content/i18n/{11 langs}.json`, `content/redirects.json`, generated `dist/_redirects`, `_headers`, sitemap index + 11 sitemaps, `robots.txt`, `sw.js`, `public-assets/` + `manifest.json` = V1, must-keep files (§8), optional Yandex Worker addition (§9.6) | `npm run build`, `cmp handoff/seo/redirects.json content/redirects.json`, `npx wrangler dev` then `node handoff/tools/check-urls.mjs --base http://127.0.0.1:8787` (only min-text / content checks may still fail) |
| M2 | `site/js/` game (birth reveal, 7 chapters, ending), `site/js/sound-v2.js`, sprite icons, `localStorage` progress, `content/story/{zh-cn,en}/` | `npm test`, `npm run check:assets`, gate against `wrangler dev`, §13 items 13–15 by hand, screenshots of `/play/` at 390 and 1280 |
| M3 | `/codex/`, `/passport/` (export/import/reset), share poster, `?seed=` | §13 items 5, 11; `npm test` (add tests for export/import/checksum and seed determinism) |
| M4 | `content/data/featured-countries.json`, `content/data/sources.json`, other cited figures, `/about/` sources table, `scripts/validate-data.mjs` updated | `npm run validate-data`; search `dist/` for prototype numbers (e.g. `12,408`) → 0 hits; §13 item 7 |
| M5 | all 11 `content/i18n/*.json` complete, English-story fallback notice, legal pages per language, comparison pages from the fact sheet | build fails on a missing key; gate against `wrangler dev` → PASS; §13 items 6, 16 |
| M6 | ads per §8, budgets, Lighthouse (a)/(b) and axe against `wrangler dev`, screenshots in `handoff-report/screenshots/`, REPORT.md complete incl. Owner launch steps (with the exact preview command) and the ready-to-paste PR title + body | `npm run verify`, full gate `--base http://127.0.0.1:8787` → PASS, `--offline` → PASS, selftest → SELFTEST PASS, Lighthouse/axe reports in `handoff-report/lighthouse/`, §13 items 1–18 ticked in REPORT.md, `git status` clean (everything committed locally, nothing pushed) |


- **M0 — Setup.** Step 0 (§0.1): local branch `rewrite/v2` from `origin/codex/playback-ux` (if it already exists, use it). The owner has put the package at `handoff/`; if it is missing, stop and ask. Commit `handoff/` as the first commit if it is still untracked. Run `npm run verify` on the untouched code, then create `handoff-report/REPORT.md` (§0.5) with the result and the checklist from §13, and commit it.
- **M1 — Skeleton + i18n + SEO plumbing.** New `scripts/build.mjs` generating the 85 pages (temporary placeholder copy is fine during M1–M3, but by the review in M6 no placeholder text or number may remain), templates, i18n files for 11 langs, hreflang/canonical/html lang/sitemap/robots/llms, `_redirects` from `content/redirects.json`, `_headers`, the must-keep items of §8, cache-clearing `sw.js`. Gate: `node handoff/tools/check-urls.mjs --base http://127.0.0.1:8787` passes against `npx wrangler dev` (except story/game content; the minimum-text check of §10.2 may fail until real copy lands, but must pass by M6).
- **M2 — Game core (zh-CN + en).** Port `design/ui-v4` into `/play/`: birth reveal (globe/starfield), 7 chapters, choices, ending, replay. Swap the prototype `sound.js` for `design/sound/sound-v2.js` (music phases + cues as in `design/sound/README.md`, music/SFX toggles) and use the `design/icons/sprite.svg` icons in the bar and buttons. Install the V1 favicon/app icons and new `manifest.json` (already in M1 if convenient: they are must-keep files). Progress in `localStorage` (§6). Keep the prototype's look (tokens from `design/ui-v4/css/tokens.css`, see `design/ui-v4/DESIGN-SYSTEM.md`; older token reference `design/ui-v3/css/tokens.css` + `design/ui-v3/system.html`).
- **M3 — Replay.** `/codex/` and `/passport/` incl. export/import/reset; 9:16 share poster (canvas → PNG download/share), `?seed=` challenge link, "next life" relay.
- **M4 — Real data.** Replace all 示意数据 with cited data (§11); `/about/` with the sources list; `validate-data` gate.
- **M5 — Other languages.** UI strings for all 11 languages, English story fallback notice (§7), legal pages per language with GA4/Clarity/AdSense disclosures.
- **M6 — Ads, performance, QA.** Ads per §8 (never inside story/choices), budgets (§3), Lighthouse, screenshots, full gate (§13) including items 13–17 (icons, sound, brand per language, share image). Finish REPORT.md (Lighthouse/axe tables, screenshots, Open questions, Owner launch steps with `npx wrangler versions upload --preview-alias rewrite-v2`, PR title + body), commit, and stop. Do not upload a preview, push or open a PR.

Launch (owner only; after pushing, opening the draft PR and uploading the preview per §0.7, and after 黄总 confirms the preview): merge, switch the production version of the same Worker, re-check live with the gate, resubmit the sitemap in Google Search Console (and request indexing for the 11 homes and play pages) and Yandex Webmaster, add the site to Bing Webmaster Tools (import from GSC), run `scripts/indexnow.mjs`, watch the GSC "Pages" report weekly for 4 weeks (soft 404, "Crawled – currently not indexed", redirect errors), then refresh social caches for the new share image: Facebook Sharing Debugger "Scrape Again" for `https://1in8billion.live/` and the 11 home URLs, LinkedIn Post Inspector, and re-check an X/Twitter card preview (X refreshes on its own within about a week). DNS is not changed. Rollback = re-activate v1.38.0 in Cloudflare. Codex does not do these steps; list them in `handoff-report/REPORT.md` §6 "Owner launch steps" (and in the PR body of REPORT.md §7).

## 13. Acceptance criteria (all must be true before asking for review)

1. `npm run verify` passes locally (CI runs after the owner pushes).
2. **URL gate:** `node handoff/tools/check-urls.mjs --offline` and `node handoff/tools/check-urls.mjs --base http://127.0.0.1:8787` (against `npx wrangler dev`) both print `PASS` (the run against the preview URL is an owner step, §0.7). It checks: all **275 rows** of `seo/redirects-map.csv` (258 old URLs + 17 special) and all 843 rules of `seo/redirects.json` return 200, or exactly one 301 whose target returns 200; all 85 new pages are 200 with correct `<html lang>`, self canonical, the hreflang links of their cluster (12 / 9), GA4 loader, Clarity id, AdSense meta; `ads.txt` content, `robots.txt` exactly as frozen, `/sitemap.xml` = index of the 11 per-language sitemaps with exactly the 85 URLs, the frozen inventory (`seo/layout-final.json` hash; any page outside the reserved patterns fails), forbidden paths (`/ja/alternatives/1in8b/`, `/{p}/alternatives/`) not 200, every internal `<a href>` pointing at an inventory page or fixed file (never at a redirect), Yandex file 200, favicon, manifest (V1: `theme_color` `#04060D` + a maskable icon), every `public-assets/icon-*` / `icon-master.*` / `brand.svg` path, og image, `sw.js` cache-clearing, `/?edu=1` 200, `/release.json` and `/data/countries.json` 200, `/api/keepsake/health` 200, `/handoff/…` and `/handoff-report/…` not 200; and the SEO rules of §10: hreflang hrefs, canonical/og:url on `https://1in8billion.live`, titles and descriptions exactly as in `seo/meta-copy.csv` (the CSV itself is validated offline: 85 rows, other games' names only on comparison rows, unique, length windows, brand + `| 1in8billion.live`, home keyword in title and `<h1>`), home keyword in `<h1>`, `FAQPage` on home and `/about/` with the questions visible in `<main>`, a link to `/play/` in `<main>` on every other page, one `<h1>`, one `<main>` with the minimum text, no `noindex`, no placeholder words, og:site_name/og:locale/og:locale:alternate/og:image:alt/twitter:card, JSON-LD types per page (WebSite name `1in8billion.live`, breadcrumbs with distinct URLs, no ratings), comparison pages with a visible review `<time>`, homes linking to their comparison page, sitemap `xhtml:link` per cluster + valid `lastmod`, unknown URL → 404 + `noindex`, `/en/` → 404, `/LICENSE` 200, canonical of `/?edu=1` and `/play/?country=japan` without query. `node handoff/tools/check-urls-selftest.mjs` must print `SELFTEST PASS` (proves the gate passes a compliant site, catches 12 known defects in 15 lines, fails when the repo-only `handoff/` / `handoff-report/` files are served, and rejects an unreserved or removed URL offline). After launch (owner): `node handoff/tools/check-urls.mjs --base https://1in8billion.live --origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live` — every page and old URL on those origins must be one 301 to the https apex, same path. Wire it into CI (`npm run check:urls` against `wrangler dev`) if feasible.
3. **Lighthouse (mobile, simulated throttling)**, run locally against `npx wrangler dev` (scores are indicative; the owner re-runs on the preview), on `/`, `/play/`, `/codex/`, `/zh-cn/`, run twice: **(a)** as shipped, **(b)** with third-party ad/analytics scripts blocked (`--blocked-url-patterns="*googlesyndication.com*" "*doubleclick.net*" "*fundingchoicesmessages.google.com*" "*googletagmanager.com*" "*clarity.ms*"`). In (b): Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO = 100, LCP ≤ 2.5 s, TBT ≤ 200 ms. In both (a) and (b): **CLS ≤ 0.05** (reserve ad slot height), SEO = 100, Accessibility ≥ 95. Report (a) as measured next to (b) and next to the live baseline (§10.5); never remove or delay ads beyond §8 to pass (changing when ads load is an owner decision). Put the JSON/HTML reports in `handoff-report/lighthouse/` and the summary table in REPORT.md §3.
4. **Screenshots** at **390×844** and **1280×800** of: home, birth reveal, chapter title, chapter reader, chapter hook, ending, codex, passport (en and zh-CN). Save them as `handoff-report/screenshots/{screen}-{390|1280}-{en|zh-cn}.png` and list them in REPORT.md §4 side by side with `images/key-screens/*-mobile.png` / `*-desktop.png`. Layout, hierarchy, colours and type scale must match the design; copy may differ.
5. Export a passport code, clear `localStorage`, import it → identical progress. Corrupted code → friendly error, no crash.
6. A language without story translation (e.g. `/th/play/`) shows the English story + the localized notice; `<html lang="th">`.
7. No 示意数据 numbers remain (search the build output for prototype numbers; `validate-data` passes).
8. `src/worker.js` `/api/*` behaviour unchanged (diff shows no change except the optional Yandex addition); `wrangler.jsonc` vars and D1 block unchanged.
9. JS ≤ 60 KB gzip, CSS ≤ 30 KB gzip per page (`npm run check:assets`).
10. No console errors on any of the 85 pages; `npx @axe-core/cli` (or equivalent) reports no serious/critical issues on `/`, `/play/`, `/codex/`, `/passport/`.
11. `/?edu=1` opens the home with the classroom notice; `?country=` and `?seed=` work and canonicals drop the query.
12. A browser with the old v1.38.0 service worker installed lands on the new site after one normal reload.
13. **Icons = V1.** `/favicon.ico` (16/32/48/64), `/public-assets/apple-touch-icon.png` (180×180), `/public-assets/icon-{16…512}.png`, `icon-master.*`, `brand.svg` are byte-identical to `handoff/design/icons/public-assets/`; `/manifest.json` equals `handoff/design/icons/manifest.json` (theme_color `#04060D`); all old icon URLs still answer 200 (no 404, no redirect). Every page has the head tags of `design/icons/README.md`.
14. **UI icons = V1 sprite.** The bar, buttons and toggles use `design/icons/sprite.svg` symbols; no emoji is used as a UI icon on any of the 85 pages; icon-only buttons have a localized `aria-label`.
15. **Sound = sound-v2.** No AudioContext and no sound before the first user gesture; after it, a first-time visitor hears music at 50 % and SFX at 80 % (decided default); separate music and SFX toggles that persist across reloads (`localStorage` `cisheng:audio-v2`); soft mode and `prefers-reduced-motion: reduce` are silent; the build contains no audio files (`find dist -name "*.mp3" -o -name "*.wav" -o -name "*.ogg" -o -name "*.m4a"` is empty) and no third-party/copyrighted audio.
16. **Brand per language.** `/zh-cn/` and `/zh-tw/` show 「此生」; the other 9 languages show "This One Life" in the bar, `<title>`, `og:title` and share poster and contain no 「此生」 (search the built HTML of those 63 pages for `此生`: 0 hits outside the language switcher). Favicon, icons, manifest and `og.png` contain no Chinese text.
17. **Share image = V1.** `/public-assets/og.png` is byte-identical to `handoff/design/icons/public-assets/og.png` (1200×630, no Chinese text); `/og.png` is still one 301 to it; every one of the 85 pages has `og:image` and `twitter:image` = `https://1in8billion.live/public-assets/og.png` plus `og:image:width` 1200 and `og:image:height` 630.
18. **SEO content (§10.1–10.4).** Titles, descriptions and home `<h1>`s come from `seo/meta-copy.csv` (any wording change is made in the CSV and listed in REPORT.md; the owner approves the `draft` rows before launch); each page meets its intent row in §10.2a (above-the-fold answer, visible FAQ on home and `/about/`, link to `/play/`, empty states on codex/passport); `/play/` and `/about/` carry the sections of §10.2 in server-rendered HTML; help lines match the region; JSON-LD validates in the Rich Results Test / validator.schema.org for `/`, `/play/`, `/about/` (en + zh-CN). Put a screenshot of the en, zh-CN and ja home search snippets (e.g. a local SERP-preview rendering) in `handoff-report/screenshots/` and list it in REPORT.md.

## 14. What is in this folder

| path | what |
|---|---|
| `CODEX-PROMPT.md` | owner preparation steps, the prompt the owner pastes into the local Codex (zh + en), the resume prompt, and the owner steps after |
| `AGENTS.md` | this brief |
| `README.md` | Chinese notes for the owner (how to hand this to Codex) |
| `CHECKLIST.md` | the verification done when this package was built |
| `docs/方案.md`, `docs/重写方案.pdf` | full plan in Chinese (same content) |
| `docs/NOVEL-REPLAY-DESIGN.md` | story structure, chapters, replay/codex design |
| `docs/DESIGN-SYSTEM.md` | design tokens and components (same as `design/ui-v4/DESIGN-SYSTEM.md`) |
| `docs/seo-audit-report.md` | audit of the live site (258 URLs, 307s, cache headers) plus the **2026-11-04 re-check** (titles, structured data, social tags, sitemap, performance, keywords; corrects the old html-lang note). Facts are current; where its recommendations differ from this file (e.g. keeping country/guide pages), **this file wins** |
| `seo/redirects-map.csv` | 275 rows, old → new with reasons |
| `seo/redirects.json` | 843 machine-readable 301 rules + the 85 `newPages` + `hreflangClusters` |
| `seo/_redirects.draft` | `_redirects` generated from `redirects.json` |
| `seo/urls.csv` | audit snapshot (275 rows: the 258 sitemap URLs + 17 extra addresses) with status, title, html lang (re-checked 2026-11-04), hreflang count, backlinks at audit time. Its `recommendation` column predates the final decisions — **ignore it; `seo/redirects-map.csv` / `redirects.json` win** |
| `tools/check-urls.mjs` | the URL/SEO acceptance gate (§13.2) |
| `seo/meta-copy.csv` | the 85 draft `<title>` / `<meta description>` / home and comparison `<h1>` / keyword rows (§10.1); UTF-8 with BOM (opens in Excel), one row per new page; `review` column says who still has to check it |
| `tools/check-urls-selftest.mjs` | self-test of the gate: local mock site, must print `SELFTEST PASS` (§13.2) |
| `docs/SEO-LAYOUT-FINAL.md` | **frozen SEO layout (authoritative; changes require owner sign-off)**: final URL inventory, reserved patterns, every old URL's fate, per-page-type structure, indexing rules, robots.txt, og/twitter, performance budgets, kept tags, self-review |
| `seo/layout-final.json`, `seo/country-slugs.csv` | machine-readable frozen inventory + reserved patterns (read by the gate); the fixed country slug table (172, from live `/data/countries.json`) |
| `seo/alternatives-facts-2026-11-04.md` | checked facts for the 8 comparison pages (1in8b.life, 1in8b.app, this site) + re-check rules |
| `data/featured-countries-default.csv`, `data/sources-starter.json`, `data/README.md` | the decided default 30 featured countries with UN WPP 2024 birth shares (2023) and weights; the allowed data sources with indicator codes and URLs (§5.1, §11) |
| `seo/gsc-2026-11-04.md` | raw Google Search Console numbers (2026-10-19 → 11-01) behind the keyword and comparison-page decisions |
| `tools/codex-safety.rules` | optional Codex rules file for the owner's computer (`~/.codex/rules/`): blocks `git push`, remote/deploy `wrangler`, `gh`, Stripe CLI (§0.3) |
| `tools/verify-package.py` | how this package itself was checked (images open, referenced files exist, V1 icon set, sound-v2, prototype + sound demo render); not needed for the build |
| `design/ui-v4/` | the prototype: open `index.html` (game) and `codex.html` (codex) directly in a browser; `system.html` is the component sheet; `media/walkthrough-mobile.mp4` a 390px walkthrough |
| `design/ui-v3/css/tokens.css`, `design/ui-v3/system.html` | older token sheet (reference only; ui-v4 wins) |
| `design/icons/` | **final V1 icons** (2026-11-04): `public-assets/` drop-in favicon/app icons (same file names as the repo), `manifest.json`, `sprite.svg` + `svg/` (18 UI icons), `app/` source SVGs, `preview/final-v1.png` board, `public-assets/og.png` (new V1 share image 1200×630, English only, replaces the live one), `README.md` (head tags, manifest, icon ids) |
| `design/sound/` | **sound engine v2** (2026-11-04): `sound-v2.js`, `demo.html` test bench, `README.md` (rules, cue table, music phases), `sound-showcase.mp3` (90 s listening reference; do not ship) |
| `images/key-screens/` | the 9 target screens × mobile/desktop |
| `images/boards/` | overview boards (desktop, mobile, site structure) |
| `images/ui-v4-screens/` | all prototype screenshots |
| (created by you) `handoff-report/` | **not in this package**: your local report `REPORT.md`, `screenshots/`, `lighthouse/` (§0.5); committed, never copied to `dist/` |
| `images/icon-options-archive/` | **superseded** icon option boards V1–V5 (record only; do not implement — `design/icons/` wins) |

## 15. If you are unsure

- Prefer the prototype for look and flow, this file for rules, `docs/方案.md` for intent.
- Unsure whether something touches production, a remote or an account → don't do it; write it under Open questions in `handoff-report/REPORT.md`, or stop and ask the owner.
- Keep `handoff-report/REPORT.md` updated and committed (§0.5): progress + `Next:` line, check output, Lighthouse table, screenshots, open questions, owner launch steps, PR text.
