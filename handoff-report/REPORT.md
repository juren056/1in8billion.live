# Rewrite v2 local handoff report

## 1. Progress

| Milestone | Status | Commit | Date (Asia/Shanghai) | Summary |
|---|---|---|---|---|
| M0 | done | this commit | 2026-11-04 | Isolated local worktree; merged supplied packages; baseline recorded |
| M1 | done | this commit | 2026-11-04 | 85-page build, fixed SEO inventory and asset foundation |
| M2 | done | this commit | 2026-11-04 | Seven-chapter game and sound |
| M3 | done | this commit | 2026-11-04 | Codex, passport, challenge and export |
| M4 | done | this commit | 2026-11-04 | Exact cited birth data and computed coverage |
| M5 | done | this commit | 2026-11-04 | Eleven localized interfaces, legal pages and comparison facts |
| M6 | todo | — | — | Advertising, accessibility, performance, final acceptance |

Next: M6 — complete relay and accessibility; run final performance, migration and browser acceptance.

## 2. Check output

M0: `npm run verify` failed on the untouched baseline: homepage critical assets 459960 > 459832 bytes (128-byte difference). Build, data and SEO checks before that passed. Full log: checks/M0-baseline.log. The new per-page budgets will replace this v1 baseline comparison without weakening the v2 limits.

`node handoff/tools/check-urls.mjs --offline`: PASS (275 CSV rows, 843 redirects, 85 URLs/meta rows).

`node handoff/tools/check-urls-selftest.mjs`: SELFTEST PASS; compliant mock passes, all 12 injected defects caught, repo-only leakage and frozen-inventory mutations rejected.

M1: build generated 85 frozen pages and 843 explicit 301s. `npm run verify` passed after migrating obsolete v1 page assertions to v2 contracts (112 tests, with the independent Clarity loader and advertising inventory tests subsequently preserved/added; local dev repeated the full checks successfully). Exact supplied redirect JSON equality is enforced by tests. `check-urls --base http://127.0.0.1:8787`: 1002 checks, PASS. Offline PASS and selftest SELFTEST PASS. JS worst 12649 bytes gzip including deferred sound; CSS 3334 bytes gzip. Browser smoke: four homepage screenshots at 390/1280 in en/zh-CN, no overflow or page exceptions.

The old visual/page tests that asserted removed v1 carousels, 258 routes or paid keepsake screens were rewritten in their existing filenames for the frozen v2 requirements. Their source reference is retained in legacy-test-reference; legacy engine and payment/API tests remain.

M2: deterministic Full/Quick engine and country-specific fictional cast for 30 featured countries; seven original zh-CN/en chapter readings, three wishes, two choices per Full chapter, three Full key holds / one Quick key hold, actual-choice echoes, time allocation, energy, ending score and stored unlocks. Five new engine tests pass. Local dev full verification passed; worst JS 21810 bytes gzip including deferred sound, CSS 4712 bytes gzip. Full browser runs (four: en/zh-CN by 390/1280) passed, covering 14 decisions, cancelled/committed keyboard long presses, completion once, reload retention, no overflow and no page errors. Screenshot review caught stale scroll positioning; fixed and rerun. Local URL gate 1002 checks PASS; offline PASS; SELFTEST PASS.

Windows preview held directory handles: build now clears output files while retaining directory containers. No old file is copied implicitly; allowlist remains enforced.

M3: collection tabs now derive only from actual completed runs. Passport uses CS1 base64url UTF-8 with an eight-hex SHA-256 integrity checksum, 200KB input cap, schema/country/ending validation, import preview and merge/replace, reset confirmation, and copy fallback. Export/reset/import restores identical progress in four browser runs (en/zh-CN by 390/1280). Corrupt code changes nothing; unlocked entries reflect one real ending; selected threads carry forward. Four unit tests cover integrity, country forgery, merge idempotency, branching a completed life without rewriting it, and one-use thread choices. All 123 tests passed. Local URL gate PASS. A 540 by 960 PNG poster download is saved as screenshots/share-poster-en.png.

M4: Full verify passed (123 tests, zero failures). Birth counts and country shares match the supplied UN WPP CSV exactly for all 30 countries. Coverage is computed from cited counts and formatted per locale, rather than embedded as an unexplained constant. The visible sources table lists only the dataset actually used. No uncited income or lifespan figures are displayed.

M5: Full verification passed (123 tests); the additional nested-dictionary regression test passes (124 total at next full run). Missing nested navigation/UI keys, empty fallback notice and truncated FAQ/steps are rejected by build validation. Local gate 1002 checks PASS. Browser QA visited all 85 pages at 390px: zero page exceptions or horizontal overflow. Nine fallback locales each keep the page language, show a localized notice and wrap the complete English game in lang=en; collection tabs use their page language. Comparison copy uses the supplied dated fact sheet; no remote claims were rechecked. Evidence: checks/M5-browser-results.json.

## 3. Lighthouse and axe

Not yet run. Supplied live baseline: home performance 23, LCP 7.8s, CLS 0.827, TBT 690ms; zh-CN performance 30. Final local measurements are indicative and require preview rechecking by owner.

## 4. Screenshots

Initial home screenshots are available: home-390-en.png, home-1280-en.png, home-390-zh-cn.png and home-1280-zh-cn.png. Other screens pending. Targets are the supplied handoff/images/key-screens/ files, at 390×844 and 1280×800 in English and Simplified Chinese.

## 5. Open questions

- Owner instructed on 2026-11-04 to proceed directly despite the dirty original tree and package not being installed. Work is isolated at E:/GitHub/1in8billion.live-rewrite-v2 on rewrite/v2 from existing origin/codex/playback-ux 7014eaf. Original tree and branch untouched, no stash/reset. Both supplied extracted folders were copied, not recreated. No remote commands used.
- Legacy ORDERS database issue is owner-only; preserve all current D1 configuration and vars. No infrastructure workaround or credentials access.
- Meta-copy CSV draft rows require owner/native-language approval before launch.
- Old v1 sources remain in repository; excluded from new dist rather than deleted.
- All 11 page/interface dictionaries now contain authored/translated content, including legal disclosures and collection controls. Nine complete stories intentionally fall back to English with a localized notice; native editorial/legal review remains required, especially Traditional Chinese (authored separately, not mechanically converted).
- Product narrative design explicitly defers daily shared lives and regional packs beyond the 30-country MVP. No fabricated live counters.

## 6. Owner launch steps

1. Review local commits and this report, then push rewrite/v2 yourself.
2. Open a draft PR from rewrite/v2 to codex/playback-ux.
3. Fix the missing legacy D1 resource, then upload the preview yourself: `npx wrangler versions upload --preview-alias rewrite-v2`.
4. Run `node handoff/tools/check-urls.mjs --base <preview URL>`.
5. Re-run Lighthouse against preview; approve the actual mobile game and export/import.
6. After approval merge and switch the same Worker version; keep DNS. Submit sitemaps to GSC/Yandex/Bing, run scripts/indexnow.mjs, refresh Facebook/LinkedIn previews, verify origin 301s and monitor GSC for four weeks. Rollback is v1.38.0. None of these remote actions are performed by Codex.

## 7. PR text, ready to paste

Title: rewrite/v2: 此生 / This One Life — novel life game and frozen 85-page SEO layout

Draft only. Implementation in progress. Milestone checklist, complete local acceptance results, performance tables and screenshot inventory will be completed before requesting review. Do not merge before the preview is approved.

## Acceptance checklist (§13)

All 18 requirements remain pending final local acceptance. They cover verify; full URL gate; Lighthouse a/b; 32 reference screenshots; passport integrity; story-language fallback; cited data; unchanged APIs/config; asset budgets; console/axe; parameters/classroom; old SW update; V1 icon bytes; sprite accessibility; sound gestures/mutes; localized brand; V1 OG bytes; server-rendered SEO content/structured data/snippets. No unchecked requirement is claimed complete.
