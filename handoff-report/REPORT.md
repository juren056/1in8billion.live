# Rewrite v2 local handoff report

## 1. Progress

| Milestone | Status | Commit | Date (Asia/Shanghai) | Summary |
|---|---|---|---|---|
| M0 | done | this commit | 2026-11-04 | Isolated local worktree; merged supplied packages; baseline recorded |
| M1 | in progress | — | 2026-11-04 | 85-page build, fixed SEO inventory and asset foundation |
| M2 | todo | — | — | Seven-chapter game and sound |
| M3 | todo | — | — | Codex, passport, challenge and export |
| M4 | todo | — | — | Cited birth data |
| M5 | todo | — | — | Eleven locales and content |
| M6 | todo | — | — | Advertising, accessibility, performance, final acceptance |

Next: M1 — implement the allowlist static build and verify the frozen routes locally.

## 2. Check output

M0: `npm run verify` failed on the untouched baseline: homepage critical assets 459960 > 459832 bytes (128-byte difference). Build, data and SEO checks before that passed. Full log: checks/M0-baseline.log. The new per-page budgets will replace this v1 baseline comparison without weakening the v2 limits.

`node handoff/tools/check-urls.mjs --offline`: PASS (275 CSV rows, 843 redirects, 85 URLs/meta rows).

`node handoff/tools/check-urls-selftest.mjs`: SELFTEST PASS; compliant mock passes, all 12 injected defects caught, repo-only leakage and frozen-inventory mutations rejected.

## 3. Lighthouse and axe

Not yet run. Supplied live baseline: home performance 23, LCP 7.8s, CLS 0.827, TBT 690ms; zh-CN performance 30. Final local measurements are indicative and require preview rechecking by owner.

## 4. Screenshots

Pending implementation. Targets are the supplied handoff/images/key-screens/ files, at 390×844 and 1280×800 in English and Simplified Chinese.

## 5. Open questions

- Owner instructed on 2026-11-04 to proceed directly despite the dirty original tree and package not being installed. Work is isolated at E:/GitHub/1in8billion.live-rewrite-v2 on rewrite/v2 from existing origin/codex/playback-ux 7014eaf. Original tree and branch untouched, no stash/reset. Both supplied extracted folders were copied, not recreated. No remote commands used.
- Legacy ORDERS database issue is owner-only; preserve all current D1 configuration and vars. No infrastructure workaround or credentials access.
- Meta-copy CSV draft rows require owner/native-language approval before launch.
- Old v1 sources remain in repository; excluded from new dist rather than deleted.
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
