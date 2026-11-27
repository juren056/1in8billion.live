# Rewrite v2 local handoff report

> **当前状态（2026-11-27）**：14项UI/UX修复已保留，本轮地球性能优化源dbf9b06已100%上线（Worker e210135a-a141-446a-9b5a-303aafcc6c8f）。85页/11份站点地图及中英日线上核心流程验收通过，12个绑定一致；跨引擎、键盘及真实GSC数据核验已完成。177项测试通过，TBT<200ms仍未稳定达到，人工验收仍待完成。详见 [REMAINING-20261127.md](REMAINING-20261127.md)。下方旧版本记录为历史证据。

> 2026-11-05 09:30 Shanghai: audit repair source 6b7db85 is LIVE at 100%, Worker d2e6e603-cebd-4d0d-b597-a2047f35ba62, deployment 3608bd4d-055a-4b30-a68e-78484b353a8c. Fresh 158-test build and owner Chrome UI smoke passed; bindings unchanged. Production raw Cache-Control remains unverified because terminal HEADs returned 403. See [RELEASE-6b7db85.md](RELEASE-6b7db85.md). Prior not-deployed notes are historical.

> 2026-11-05 uploaded-audit repairs completed LOCALLY: descriptive collection H1s, unambiguous cache policies, dated comparisons, localized cities, real collection counts, navigation/layout/poster fixes and independent 11-language window. 158 tests and local URL/cache/browser/axe/Lighthouse gates pass. See [AUDIT-REPAIRS.md](AUDIT-REPAIRS.md). These changes are NOT pushed/deployed; production remains source c03ba12.

> 2026-11-05 02:07 Shanghai: owner-authorized ui-v4 source c03ba12 is LIVE at 100%, Worker c0e2e80a-b983-40df-8d2f-f84434f69696, deployment f522d165-8dad-417d-a10c-735849f628ff. Bindings retained; actual Chrome smoke passed for the inspected scope. See [RELEASE-c03ba12.md](RELEASE-c03ba12.md). Earlier not-deployed notes below are historical; A13 remains pending.

> 2026-11-05 unfinished-task follow-up: eight verified UI/state/reading gaps fixed locally; 150 tests, 27 fallback-language flows, 4 Full + 8 Quick lives, touch/keyboard, axe, lifecycle, URL and Lighthouse gates pass. See [REMAINING-COMPLETION.md](REMAINING-COMPLETION.md). A13 remains unsigned; no deployment.

> 2026-11-05 local ui-v4 revision: reference layout/interaction restoration and local technical acceptance completed. This revision is not deployed. See [DESIGN-PARITY.md](DESIGN-PARITY.md); A13 human acceptance remains pending.

> 2026-11-04 production release: owner explicitly authorized deployment and ORDERS binding inheritance. Version 2.0.0, source 4e96399 (application 33f0302), Cloudflare f1772f43-3c73-4319-a72a-324e31fb4056 is active at 100%. Production Chrome smoke passed for the inspected scope. No database was created/replaced; original missing D1 data is not restored. A13 human acceptance remains pending.

## 1. Progress

| Milestone | Status | Commit | Date (Asia/Shanghai) | Summary |
|---|---|---|---|---|
| M0 | done | b9075d0 | 2026-11-04 | Isolated local worktree; merged supplied packages; baseline recorded |
| M1 | done | 143c863 | 2026-11-04 | 85-page build, fixed SEO inventory and asset foundation |
| M2 | in progress | HEAD (ui-v4 reference parity) | 2026-11-05 | Reference presentation/interactions restored; A13 human acceptance pending |
| M3 | done | 22cc91d + HEAD | 2026-11-05 | Reference passport/codex, actual stamps, challenge, export/import and relay verified |
| M4 | done | f2b147b | 2026-11-04 | Exact cited birth data and computed coverage |
| M5 | done | de8f809 | 2026-11-04 | Eleven localized interfaces, legal pages and comparison facts |
| M6 | in progress | HEAD (ui-v4 reference parity) | 2026-11-05 | Local browser, URL, axe and Lighthouse gates pass; human/owner acceptance pending |

Next: Authorized remaining-work release is live and verified. A13 real-device/reader/native review, the unstable <200ms TBT target and future Google/CrUX evidence remain explicitly pending.

## 2. Check output

### Follow-up technical acceptance at 4bd2a29 (historical; current repair acceptance below)

Full local startup verification: **141 tests passed, zero failures**. Frozen 85 pages / 843 redirects, source data and allowlist checks pass. URL gate: 1002 checks PASS, offline PASS, SELFTEST PASS (12 defects caught). Last build budgets: total JS 35,600B gzip including deferred sound; CSS 5,683B gzip; initial home JS 9,611B gzip; conservative first load 191,620B. See checks/M6-followup-verification.txt.

New seed version 4 enables stateful effects and country/chapter storylets; old v2/v3 codes and saved history keep their original rules. Country packs contain six distinct fictional family episodes each and conditional care scenes (210 storylets per story language), alongside shared reading structure. Actual school/work/city/relationship choices feed future scenes, memory voice, hooks, fate interrupts and semantic wish/ending evidence. Five carried threads each have a separate eligible choice and callback. Relay persists actual identity, source ID, relationship and chronology, including deterministic replay. Independent rare echo slots coexist with legacy IDs.

Birth camera/door/card/name timeline and ending constellation-to-scroll are skippable and have instant soft alternatives. Causal river/poster use actual recorded nodes, not illustrative percentages. Dedicated swipes and directional key holds preserve 650ms commitment/cancellation. Eleven native UI/control sets, classroom default soft, legacy replay notice, full frozen footer and sensitive reading warnings are implemented. Local saves up to 4M characters remain readable independently of the 200KB passport input cap; denied localStorage access and malformed optional fields fail safely.

Browser acceptance: 85 mobile pages without exceptions/overflow; nine actual fallback-language birth controls localized; four Full and four Quick runs and all 32 screenshots refreshed. Final targeted Full flow confirms six fate interruptions, rare chain, wish evidence, swipe/arrow commitment and actual relay-passport identity. Axe: zero violations in all nine actual game stages and five principal pages. Audio 50/80 defaults, independent retained controls, deferred context, soft silence and exact old-worker one-reload migration pass. Evidence: checks/followup-functional.json, lighthouse/active-story-axe.json, checks/M5-browser-results.json, lighthouse/axe-and-behavior.json.


Follow-up batch 1: shared identity resolver now preserves the actually played relay name in game/passport/poster, including deterministic fallback for old relay records. New seed version 3 marks new narrative rules; old version-2 seeds and stored endings retain old rules. New rare endings use an independent :echo key; old rare records are recognized in the codex without rewriting their export. Fourteen targeted identity/game/passport/relay tests pass, including old-code roundtrip. A05 identity error and A04 ID collision are fixed; deeper genealogy/narrative/ending interpretation remain open.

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

M6: Final Wrangler startup executed the full npm verification: 127 tests, zero failures. Cited data, frozen SEO, no leaked source paths and asset budgets passed. Worst total JS 25,364 bytes gzip (includes deferred sound); CSS 5,162 bytes gzip; initial home JS 6,456 bytes gzip; conservative first load 146,394 bytes. Evidence: checks/M6-final-verification.txt. Local gate: 1002 checks PASS; offline PASS; SELFTEST PASS. Byte comparison: supplied icons/manifest/OG, sound engine and redirect JSON match exactly (checks/M6-byte-equality.txt). All 85 pages were revisited at 390px without horizontal overflow or page exceptions. Four Full and four Quick browser runs passed; passport roundtrip, corrupt-code rejection, actual unlocks, three relay variants and their deterministic seeds, keyboard hold cancellation/commit, audio state and exact old-worker migration passed. IndexNow public key/script are committed but no POST was sent. API/config diff remains limited to the authorized additive Yandex route; vars and D1 are unchanged.

## 3. Lighthouse and axe

Lighthouse 13.6.0, mobile simulated throttling, Chromium 1243 against local Wrangler at 127.0.0.1:8787. Run (a) is shipped code with third parties enabled; run (b) blocks googlesyndication.com, doubleclick.net, fundingchoicesmessages.google.com, googletagmanager.com and clarity.ms. Local results are indicative; owner must repeat on preview. Reports: lighthouse/{home,play,codex,zh-cn}-{a,b}.json.

| Page | Run | Perf | A11y | Best practices | SEO | LCP | TBT | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| / | a | 83 | 100 | 77 | 100 | 0.77s | 685ms | 0.000 |
| / | b | 100 | 100 | 100 | 100 | 0.77s | 6ms | 0.000 |
| /play/ | a | 99 | 100 | 77 | 100 | 0.77s | 144ms | 0.000 |
| /play/ | b | 100 | 100 | 100 | 100 | 0.78s | 0ms | 0.000 |
| /codex/ | a | 97 | 100 | 77 | 100 | 0.77s | 208ms | 0.000 |
| /codex/ | b | 100 | 100 | 100 | 100 | 0.79s | 0ms | 0.000 |
| /zh-cn/ | a | 92 | 100 | 77 | 100 | 0.80s | 342ms | 0.000 |
| /zh-cn/ | b | 100 | 100 | 100 | 100 | 0.78s | 58ms | 0.000 |

Supplied production baseline (not remeasured against production): home performance 23 / LCP 7.8s / CLS 0.827 / TBT 690ms; zh-CN performance 30. The local server disables GA on nonproduction hosts and denies ads for unknown regions according to unchanged policy. These results do not predict real ad fill or all production third-party costs. Shipped runs record Best Practices 77 because Chromium flags third-party cookies and associated DevTools issues (Clarity). The blocked runs score 100. We preserved the required integration and did not hide this result by changing ad logic.

Axe browser checks: zero violations on /, /play/, /codex/, /passport/ and /zh-cn/. Completed-passport state is included (the stamp contrast defect was fixed). Browser result file: lighthouse/axe-and-behavior.json.

## 4. Screenshots

All 32 required screen/size/language combinations are present. Each screen below has four files: {screen}-390-en.png, {screen}-1280-en.png, {screen}-390-zh-cn.png and {screen}-1280-zh-cn.png in screenshots/.

| Screen | Supplied design reference | Local filename stem |
|---|---|---|
| Home | 01-home-mobile.png / 01-home-desktop.png | home |
| Birth reveal | 02-birth-reveal-mobile.png / 02-birth-reveal-desktop.png | birth |
| Chapter title | 03-chapter-title-mobile.png / 03-chapter-title-desktop.png | chapter-title |
| Reader | 04-chapter-reader-mobile.png / 04-chapter-reader-desktop.png | chapter-reader |
| Hook | 05-chapter-hook-mobile.png / 05-chapter-hook-desktop.png | chapter-hook |
| Ending | 06-ending-mobile.png / 06-ending-desktop.png | ending |
| Codex | 07-codex-mobile.png / 07-codex-desktop.png | codex |
| Passport | 08-passport-mobile.png / 08-passport-desktop.png | passport |

Additional files: share-poster-en.png (540×960), search-snippet-en.png, search-snippet-zh-cn.png and search-snippet-ja.png. The last three are **local snippet previews, not real search results**. See checks/M6-serp.py.

Visual QA retained the supplied deep-space/paper/gold direction and decorative geographic stardust. Frozen SEO copy, the four-item navigation and real-data sourcing replace the prototype’s shorter hero and fictional counters. No live-user counter is fabricated. The globe is an illustration; actual birthplace sampling uses cited birth counts independently.

## 5. Open questions

- Owner instructed on 2026-11-04 to proceed directly despite the dirty original tree and package not being installed. Work is isolated at E:/GitHub/1in8billion.live-rewrite-v2 on rewrite/v2 from existing origin/codex/playback-ux 7014eaf. Original tree and branch untouched; no stash/reset. Supplied extracted folders were copied, not recreated. No remote commands used.
- The legacy ORDERS D1 resource is missing from the owner's Cloudflare account. No binding, vars, credentials or infrastructure changed. Owner must fix it before preview upload. This was not worked around with a temporary config.
- Metadata marked draft in the supplied CSV still needs owner/native-language approval. Text was not silently changed. Other-language legal/UI translations and the separately authored Traditional Chinese text need native editorial/legal review. No claim of certified translation or local-author review is made.
- Thirty country packs now provide original fictional family episodes plus state-dependent callbacks, within a shared seven-chapter reading structure. These are not independently researched cultural documentaries. Regional packs and daily shared lives remain outside this MVP. Cultural sensitivity review remains pending A13.
- A13 remains pending. checks/reading-volume.json is a historical version-4 text-volume estimate, not a version-5 reading-time measurement. Revised prose and choice pauses do not prove a 30/3-minute median. Physical Android, actual reading sessions and native/cultural review must be recorded in manual-acceptance.md; no forced timer added.
- Comparison facts use the dated supplied 2026-11-04 fact sheet; not rechecked remotely. Recheck competitors before publishing future updates. Birth data are the supplied UN WPP 2024 figures for 2023, 30 countries, 73.2% conditional coverage. Unverified GDP, income and lifespan figures are not displayed.
- Old v1 source remains in the repository but is excluded from the explicit new output allowlist. No legacy progress is overwritten; v2 uses cisheng.v1. No new web fonts or audio downloads ship.
- Real production ad fill, external rich-result tools, social cache refresh, live indexing and regional consent/CMP account settings require owner preview/production verification. Ad SDK entry, denial/GPC/private-URL/regional checks remain unchanged; no account settings were changed.
- The supplied sound engine is byte-identical. Its public unlock name is also used by an SFX cue; the deferred integration notifies the engine’s internal gesture listener after a real initial gesture. Browser tests confirm no AudioContext before interaction, 50% music / 80% SFX defaults, separate retained mute/volume, and silent soft mode.
- The old-worker migration fixture supplies the exact original worker with a distinct test ETag, then performs a normal reload against the new worker. Mutating a static file without restarting local Wrangler can retain a stale manifest ETag; fixture interception avoids that dev-server artifact. No production cache header workaround was added.

## 6. Owner launch steps

1. Review local commits and this report; push rewrite/v2 yourself.
2. Open a **draft** PR from rewrite/v2 to codex/playback-ux (not main).
3. Fix the missing legacy D1 resource, then upload the preview yourself: `npx wrangler versions upload --preview-alias rewrite-v2`.
4. Run `node handoff/tools/check-urls.mjs --base <preview URL>`; repeat passport transfer, sound, old-worker migration and region-sensitive ad policy on the actual preview.
5. Repeat Lighthouse (a)/(b), validate structured data with Rich Results Test / validator.schema.org, review the 32 screenshots and approve native copy/draft metadata. **Do not merge before the preview is approved.**
6. After approval, merge and switch the same Worker version; keep DNS. Recheck HTTPS/apex one-hop origin redirects with the full origin gate. Resubmit sitemaps to Google Search Console and Yandex, request indexing of home/play pages, and import GSC into Bing Webmaster Tools.
7. Run `node scripts/indexnow.mjs --submit` after launch (without --submit it is a dry run). The committed public key file is generated into the root automatically. Codex has not executed this script or sent an IndexNow request.
8. Refresh Facebook Sharing Debugger and LinkedIn Post Inspector for the eleven home URLs; check X card preview. Monitor GSC Pages weekly for four weeks for soft 404, crawled-not-indexed and redirect errors. Rollback is owner reactivation of v1.38.0.

Historical local-only phase: none of these actions had been performed. The owner later authorized the production release and binding inheritance explicitly; that release is recorded below. Git push, PR, DNS and search/account settings were not changed.

## 7. PR text, ready to paste

Title: rewrite/v2: 此生 / This One Life — seven-chapter fiction and frozen 85-page SEO layout

Rebuilds the browser life game as a stardust/paper narrative experience: weighted birth among 30 cited countries, wishes, Full/Quick chapters, actual-choice echoes, deliberate key decisions, remembered threads, relay starts, codex, local passport transfer and share posters. No account or payment UI. The supplied icon set, sound engine, GA4/Clarity/ad privacy integration and API behavior are preserved.

- M0–M5: local isolation; 85-page allowlist build and 843 one-hop redirects; game; passport/codex; cited data; eleven page/interface languages and explicit complete-English-story fallback.
- Independent acceptance repairs: R01–R07 locally reverified (acceptance-repair/FIXES.md); A13 reader/device/native acceptance remains pending. Do not describe this candidate as having full human sign-off.
- Gate: 1002 local checks PASS; offline PASS; SELFTEST PASS (all 12 known injected defects detected). Full npm verification: 148 tests, zero failures.
- Lighthouse tables: §3 above, JSON reports in lighthouse/. Screenshots: 32 combinations plus three local search-snippet previews in screenshots/.
- Open questions: native/draft-copy review, real preview ad/CMP/third-party verification, missing legacy D1 resource and final external structured-data validation. Local scores are indicative.
- Owner launch steps: §6 above. All work is committed only locally on rewrite/v2; nothing was pushed, deployed or opened as a PR.

**Do not merge before the preview is approved.**

## Acceptance checklist (§13)

These are technical acceptance items only. They do not cover the full referenced narrative/design brief; open product gaps are tracked separately in requirements-audit.md.

- [x] 1. Full local npm verification: 148 passing tests (checks/M6-repair-verification.txt).
- [x] 2. Frozen inventory/redirect gate: 1002 local checks, offline PASS and SELFTEST PASS.
- [x] 3. All eight Lighthouse reports meet the specified (a)/(b) targets; table above. Production/preview remains owner verification.
- [x] 4. All 32 screenshots refreshed; birth/ending/river/gesture implementation verified locally. Human visual/device acceptance remains A13.
- [x] 5. Passport export → reset → import restores identical data; corrupt code has no side effects.
- [x] 6. Nine localized notices and complete English-story containers preserve root page language.
- [x] 7. Cited CSV values, years and weights validated; no uncited prototype statistics displayed.
- [x] 8. API behavior unchanged, only authorized Yandex route added; vars/D1 block unchanged.
- [x] 9. JS/CSS/HTML/first-load budgets enforced and passed.
- [x] 10. All 85 pages have no page exceptions/overflow; axe reports zero violations on five main pages, including a completed passport.
- [x] 11. Classroom notice, all featured country parameters and deterministic challenge/relay seeds work; query-free canonicals pass gate.
- [x] 12. Exact old v1 worker fixture → one ordinary reload clears only legacy caches and unregisters the old controller.
- [x] 13. V1 icon/manifest byte equality and all original public paths pass.
- [x] 14. V1 inline sprite, localized icon labels, no UI emoji; keyboard radios/tabs/holds work.
- [x] 15. Sound engine byte equality, first-gesture-only context, 50/80 defaults, retained independent mute/volume, silent soft/reduced mode; no audio downloads.
- [x] 16. Brand localization passes the frozen gate and HTML checks.
- [x] 17. Shared V1 OG bytes and head metadata pass the gate.
- [x] 18. Local metadata/FAQ/JSON-LD, snippet previews and complete frozen footer inventory pass. External rich-results verification remains an owner preview step.
- [ ] A13. Actual reader timing, physical Android and native/cultural review remain pending.


## Independent acceptance follow-up

User requested review first. The review-only commit adds acceptance-review/REVIEW.md, two reproducible scripts, raw narrative/browser evidence and 15 fresh screenshots. No application code, frozen brief, gates or remote resources changed. Review finds product acceptance failures R01–R07; previous broad completion language is corrected. Source revision under review: 4bd2a29.


## Acceptance repairs after independent review

R01–R07 repaired and locally reverified; source/editorial scope, new seed 5 compatibility and before/after evidence are in acceptance-repair/FIXES.md. New regression suite: 7 semantic tests; full final verification 148 pass / 0 fail. Browser scope: five viewport sizes, four Full/four Quick, actual carried-thread result, all 85 pages and native fallback controls, nine active-stage axe checks. A13 remains open.

Latest budgets: total JS 36,710B gzip including deferred sound; CSS 5,914B gzip; initial home JS 10,080B gzip; conservative first load 199,793B. All below frozen limits.


## Owner-authorized production deployment attempt (2026-11-04)

Latest user instruction authorizes production deployment of application commit 33f0302a4c218386b50f82a49ee121f22433d8c6; it supersedes the earlier local-only restriction for that release action. It does not authorize replacing D1, changing DNS/vars or recovering data without evidence.

Executed original configuration: `npx wrangler deploy --keep-vars --strict --tag rewrite-v2-33f0302 --message "Deploy reviewed rewrite v2 source 33f0302"`. Its fresh build/verification passed 148 tests; release.json identifies exact source 33f0302. Cloudflare rejected the version upload with error 10181: ORDERS database 4a38f0a0-81ca-4c68-8c9e-fec415638941 was not found. The standard deployment was not successful.

Before/after deployment listings confirm active deployment f7a559d5-110b-400e-ba13-9d3d517a8a29 is unchanged: version 9ad624c8-e12d-43fe-828d-c3fe5e455861 at 100%. Sanitized metadata: checks/deploy-before.json and checks/deploy-after.json. Command log: checks/production-deploy.log (local ignored log). No bindings, DNS, vars, secrets or database resources changed. Direct public HTTP checks returned 403 in this tool environment; no claim of new production UI acceptance is made.

Pending explicit owner exception: preserve the existing ORDERS binding through Cloudflare inheritance for this upload, leaving wrangler.jsonc unchanged and without creating/rebinding a database. The existing handoff §4 prohibits a temporary/ignored configuration workaround, so this exception was requested rather than assumed. Inheritance is not data restoration. Alternative is owner restoration of the original database before a normal deployment. Do not retry with a workaround until the owner answers.


## Successful production release after explicit binding-inheritance approval

Owner response: “授权沿用现网绑定，继续发布”. This specifically overrides the original §4 temporary-config prohibition for this release. A temporary root config copied wrangler.jsonc, omitted its D1 declaration and supplied unsafe.bindings [{name: ORDERS, type: inherit}]. Original wrangler.jsonc was unchanged. The temporary file was removed after release. No database creation, data migration, rebinding, secret read/change, DNS change or Git push occurred.

- Published source: 4e96399c3e6fa3d7ec2ef0f38e52c6c35f89f307; application implementation 33f0302a4c218386b50f82a49ee121f22433d8c6. The extra commit records the first failed deployment; it does not change application code.
- Build: full verify 148 pass / 0 fail before upload. release.json reports 2.0.0 and exact source 4e96399.
- Uploaded Cloudflare version: f1772f43-3c73-4319-a72a-324e31fb4056, then inspected before rollout. Evidence checks/release-binding-comparison.json confirms same ORDERS D1 ID 4a38f0a0-81ca-4c68-8c9e-fec415638941, same five configured public vars and same three secret binding names. Secret values were not read.
- Activation: `wrangler versions deploy f1772f43-3c73-4319-a72a-324e31fb4056@100` with owner-approved temporary config, explicit message and yes. Active deployment da55359a-f51d-41c8-86e4-17c4628435a8, created 2026-11-04 15:15:32 UTC / 23:15:32 Asia/Shanghai, 100%. Evidence checks/deploy-production.json.
- Rollback target remains the actual previous version 9ad624c8-e12d-43fe-828d-c3fe5e455861, same bindings. No rollback was required or executed.

Production browser acceptance on the owner's real Chrome (not HTTP tool estimates): release.json changed from 1.38.0 to 2.0.0; Chinese home renders the new stardust design; click through start, birth reveal, wish, first chapter, full-page reading and first decision succeeds. The next infant choice shows exploring/play, family and rest, and local-save status is visible. /how-it-works/ resolves to /about/. robots.txt permits crawling and points to the sitemap; sitemap index and the missing-page body render. /api/keepsake/health returns preview=true, checkout=false, free=true, amount=0, currency=usd, mode=free, matching the retained behavior. Evidence checks/production-smoke.json and checks/production-public-browser.json; screenshots/production-home-zh-cn.jpg and production-play-zh-cn.jpg.

Scope/limits: direct terminal HTTP returned 403, while the actual owner Chrome succeeds; full production gate/load test was not run. Browser navigation establishes the legacy redirect destination and missing-page body, not independent raw 301/404 status measurement. Preview workers.dev was blocked by the browser client; no claim of preview UI acceptance. Browser extension errors were visible, so no claim of an entirely clean owner-browser console. No ads were clicked, no real payment was performed, no ad-fill guarantee or database restoration is asserted. This deployment retains the existing missing-database condition; A13 reader timing, physical Android and native/cultural review are still open.

The prior local-only and failed-attempt sections are historical records. Production is now released; they must not be read as the current deployment state. Git remains local on rewrite/v2 for owner review/push.


## Icon replacement audit and owner-requested GSC submission (2026-11-04)

The owner asked whether icons were replaced, for old icons to be removed, and for GSC submission. Verified all 16 approved branding files under public-assets against handoff/design/icons/public-assets; every file differs from the pre-rewrite e975c048 version. Scanned every raster/vector/icon asset in dist by SHA-256 against those old icon payloads: zero old icon payloads remain. Root dist/favicon.ico matches the approved file; public manifest matches the approved manifest. There are no obsolete active icon copies to delete, so no redundant application edit or redeployment was made. Stable public icon URLs and no-cache icon headers remain. Historical Git commits and non-published handoff references are not active website assets and were not erased.

Production check: downloaded https://1in8billion.live/public-assets/icon-96.png through owner Chrome; it is byte-identical to the approved new file. Root /favicon.ico opens as an image with 64x64 displayed dimensions. A second ICO download did not complete; no byte-equality claim for that download is made. Evidence: checks/icon-replacement-audit.json; the existing favicon contract test passes.

GSC property is sc-domain:1in8billion.live, not the unrelated restoryhelper property. Resubmitted https://1in8billion.live/sitemap.xml; GSC explicitly displayed “已成功提交站点地图”. Screenshot screenshots/gsc-sitemap-submitted.jpg. Its previous discovery count was 258 and last read November 3: that is the old report, not evidence the new 85-page sitemap has already been processed. Homepage inspection says the URL is already on Google; a fresh reindex request was triggered, with final result recorded separately below. Submission is not proof the new release or favicon is already reflected in search results.


GSC final result: sitemap submission is confirmed successful, with submission date updated to November 4. Last-read date remains November 3 and discovered pages remains 258, so new-map processing is pending. The separate homepage request was not confirmed: Google returned “提交您的索引编制请求时出现了问题。请稍后重试。” and “无法连接到 reCAPTCHA 服务”. No CAPTCHA was solved or bypassed, and no browser protection/network settings were disabled. Screenshot screenshots/gsc-home-reindex-recaptcha-error.jpg. GSC tab is retained on the correct property's sitemap report. The main sitemap submission is complete; manual homepage reindexing can be retried after the reCAPTCHA connection is restored. No other site's property was modified.

Official guidance: https://developers.google.com/search/docs/appearance/favicon-in-search says the stable favicon URL is recrawled from the home page and processing may take days to weeks; no immediate search-result icon update is claimed. https://support.google.com/webmasters/answer/7451001 explains sitemap submission versus subsequent processing/crawling. This turn is verification/submission only; production application remains the released version and was not redundantly redeployed.

### 2026-11-05 ui-v4 reference parity follow-up (current local revision)

Restored supplied reference component structure/styles across home, birth, wish, chapter title/reader/hook, ending, passport and codex. SSR collection geometry fixes the measured codex CLS regression (about 0.754 before repair). Preserved deterministic rules, actual records, frozen SEO/i18n, V1 icons, sound V2 and API bindings. No deployment or remote mutation in this follow-up.

Evidence and all 18 reference screenshot mappings: [DESIGN-PARITY.md](DESIGN-PARITY.md).

Latest verification: 148 tests pass; offline/live/selftest pass (1002 local URL checks); 4 Full + 8 Quick lives; 85 pages and 15 additional narrow/tablet reader runs; nine active story states and eleven screenshot states have zero axe violations; poster/challenge/rewind/family relay/reset/import verified. Raw logs and JSON: `checks/reference-*`; screenshots: `screenshots/reference/`; Lighthouse: `lighthouse/reference/`.

| Run | Page | P | A | BP | SEO | LCP ms | TBT ms | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| a | / | 94 | 100 | 77 | 100 | 919 | 290 | 0.0000 |
| a | /play/ | 99 | 100 | 77 | 100 | 922 | 138 | 0.0000 |
| a | /codex/ | 98 | 100 | 77 | 100 | 924 | 150 | 0.0054 |
| a | /zh-cn/ | 88 | 100 | 77 | 100 | 921 | 470 | 0.0000 |
| b | / | 100 | 100 | 100 | 100 | 912 | 70 | 0.0000 |
| b | /play/ | 100 | 100 | 100 | 100 | 930 | 0 | 0.0000 |
| b | /codex/ | 100 | 100 | 100 | 100 | 914 | 0 | 0.0054 |
| b | /zh-cn/ | 100 | 100 | 100 | 100 | 915 | 40 | 0.0000 |

A13 human timing, physical Android and native/cultural acceptance remains pending. This local visual revision is not deployed.


## Unfinished-task follow-up — 2026-11-05

See [REMAINING-COMPLETION.md](REMAINING-COMPLETION.md) for eight concrete fixes, current verification and remaining owner/human work. New reading-volume evidence covers 1,440 actual v5 simulations, not human timing. The supplied 22 design/asset copies remain byte-identical. All changes remain local on rewrite/v2.


## Owner-authorized ui-v4 release — 2026-11-05

[RELEASE-c03ba12.md](RELEASE-c03ba12.md) records current 100% production activation, unchanged bindings, fresh 150-test build and owner Chrome smoke. Supersedes earlier local-only status for this candidate. No Git push or database mutation.


## Audit repair batch 1 — 2026-11-05

Owner supplied [AUDIT-20261105-INPUT.md](AUDIT-20261105-INPUT.md). Fixed 22 SSR collection H1s with native descriptive titles and separate counts; preserved all frozen metadata/URLs. HTML cache policy now matches only slash-terminated HTML routes, so hashed assets and OG receive one Cache-Control. Extended gate to reject dash placeholders/duplicate max-age and enforce immutable referenced assets. Build + 152 tests pass; offline and selftest pass. No remote action. Follow-up recommendations remain in progress.


## Uploaded audit remediation complete locally — 2026-11-05

See [AUDIT-REPAIRS.md](AUDIT-REPAIRS.md) for each requested item, 158 passing tests, 33 native language-window cases, four targeted mobile/desktop flows, real codex denominators, 29 raw cache headers, frozen URL/selftest results and eight current Lighthouse reports. Includes first-batch critical repair commit ccb0e23. Layout/contrast findings during validation were repaired, including codex CLS 0.0876 → 0.0023. Supplied source-copy equality remains intact. No changes to D1, Worker/API, payment, secrets, DNS, advertising policy, seed rules or frozen URL inventory; no push/deploy/search submission. Human/owner-only items remain explicitly open.


## Owner-authorized audit release — 2026-11-05

[RELEASE-6b7db85.md](RELEASE-6b7db85.md) records the active 100% deployment, same bindings and public vars, fresh 158-test build and actual Chrome language-window/H1/passport/resume smoke. Raw production cache checks were blocked with 403 and are not claimed passed. No Git push, infrastructure change or database restoration.


## Audit round 2

已按 [原始复查报告](AUDIT-ROUND2-INPUT.md) 和 [修复指令](AUDIT-ROUND2-INSTRUCTIONS.md) 完成本轮九个必修项目。逐项实施、commit、验收输出及保留范围见 [AUDIT-ROUND2-REPAIRS.md](AUDIT-ROUND2-REPAIRS.md)。以下为本轮最终状态，取代早期 pending 记录。

| 项目 | 状态 | 本地提交 |
|---|---|---|
| N1 双斜杠/错误别名 | 已修复验收 | ecadb97 |
| N2 404 metadata | 已修复验收 | d6caad3 |
| N3 UI/故事语言 | 已修复验收 | 9ab5e92、bb8c8a4 |
| N4 可见文字与辅助名称 | 已修复验收 | d11d534 |
| N5 护照固定栏与按钮 | 已修复验收 | 21958e1、04fcebb |
| 第一轮 #4 sitemap lastmod | 真实 Git 日期已逐页核验 | 966f301 |
| N6 整数百分比 | 已修复验收 | 732f1d4 |
| N8 / D8 图鉴重复统计 | 已修复验收 | 5112b94 |
| N7 对比表项目列 | 已修复验收 | d704154 |

最终 build/完整 verify：169 项测试通过，无失败/跳过；离线 gate、本地 1008 项 URL 检查及 selftest 通过。5 项真实 Playwright 测试通过；日文 Quick 全流程文本语言违规为零；85 页与 15 额外响应式案例、4 Full + 8 Quick、27 个额外原生 fallback 场景及 axe 检查通过。22 个交付设计/图标/音频拷贝保持字节一致。

Lighthouse 8 份本地报告无障碍均 100，指定中文图鉴的 label-content-name-mismatch 通过。屏蔽第三方的 4 份 P/A/BP/SEO 均 100；保留第三方的 BP 77，第三方 Cookie/Chrome Issues 限制已记录，不宣称全项 100。原始 JSON 与截图均已保存。

lastmod 的 85 页日期及 11 个子 sitemap 最大值均与真实 Git 依赖记录一致。目前相同日期 2026-11-05T10:37:45+08:00 来自 bb8c8a4 对全部语言字典的实际更新，非构建时间。证据 checks/r2-lastmod-provenance.json。

只在本地 rewrite/v2 工作；N1 在本地配置开启 Worker-first，其余 vars/D1/支付/广告设置不变。未 push、未开 PR、未部署、未提交 GSC/IndexNow。最近有记录的生产发布源仍为 6b7db85。可选三项未做，A13 人工阅读计时、安卓真机、母语与文化人工审核仍待完成。

Next：按修复指令停止。站长自行审核、push/PR/合并/部署，再运行生产 gate 并提交 GSC/IndexNow；安全头由站长决定。


## Owner-authorized audit round 2 release — 2026-11-05

[RELEASE-bd203f9.md](RELEASE-bd203f9.md) records the owner-requested production release of bd203f9, new Worker version 06ca0fd0-1619-4bf6-9f61-110a9def6940 at 100%, unchanged existing bindings/public vars, fresh 169-test verify and actual Chrome version/codex/passport/error-page smoke. This supersedes prior local-only status for the round-two application changes. Raw production HTTP checks returned 403 and are not claimed passed. No Git push, infrastructure/database change, search submission or repeated deployment for this report.


## Sound/motion controls follow-up — 2026-11-05

[CONTROL-STATE-REVIEW.md](CONTROL-STATE-REVIEW.md) records visible native on/off/muted states, preference-preserving soft mute, 169 passing tests and 33 localized responsive browser cases. Current birth ritual has one authored seven-second sequence; old photo/person/scene reveal is not retained. Animation/engine/sound source unchanged. This follow-up remains local and is not included in the earlier production bd203f9 release.


## Three birth openings — owner-authorized implementation and release

[BIRTH-EFFECTS-ACCEPTANCE.md](BIRTH-EFFECTS-ACCEPTANCE.md) records stars/cards/moments, presentation-only no-repeat shuffle and same-life resume, 171 passing tests, 17 dedicated birth browser cases, 33 control cases, five existing Playwright regressions and 1008 local URL checks. Sound-v2, icons, life RNG/probabilities and saved game rules unchanged. Owner explicitly requests automatic production release after tests; deployment evidence follows separately.


## Owner-authorized three-opening release — 2026-11-05

[RELEASE-86f16b9.md](RELEASE-86f16b9.md) records 100% production activation of Worker 61951925-f736-4a12-8d6e-0c3aefeb54ff from 86f16b9, fresh171-test verify, unchanged bindings and owner Chrome version/control/game-entry smoke. Prior local-only status for sound controls is superseded. No owner life overwritten for testing, no Git push/database/DNS change. All three natural animations have local isolated-browser evidence; production full-animation replay is not claimed.


## Plan omissions review — 2026-11-05

[PLAN-OMISSIONS-REVIEW.md](PLAN-OMISSIONS-REVIEW.md) distinguishes confirmed gaps, partially ported interactions, implemented features, explicit v2 deferrals and human acceptance. Browser evidence: checks/omissions-browser.json and omissions-quick-music.json. Previous engine-byte-equality and green unit tests did not cover the homepage cross-document first-start audio route. No application change, production action or user-save mutation this turn.


## Owner-authorized omissions repair candidate

[OMISSION-REPAIRS-ACCEPTANCE.md](OMISSION-REPAIRS-ACCEPTANCE.md) maps O1–O9 plus 30-country detail additions to code and tests.176 unit tests,17 entry/Full/Quick cases,17 birth cases,33 control cases,5 previous Playwright cases,1008 URL checks and 9 normal plus 9 soft axe states pass. Four b-group Lighthouse baselines are100 in all categories. Actual production evidence follows. A13/explicit v2 scope remains separate and is not marked achieved.


## 全站SEO检查与修复 — 2026-11-27（本地）

本次核对生产85个URL、11个语言sitemap及当前新版源码，排除原258页旧目录。修正11个About元描述中的WHO/世界银行失实声明；在11个Play页加入已有本地化条件概率说明；保留Play首次绘制标题，避免初始化重建导致LCP延迟。元描述按SEO-LAYOUT-FINAL §0在CSV修改，不改冻结URL、标题、索引、重定向或页面结构。

完整证据见 [全站报告](../1in8billion.live-audit/FULL-AUDIT-REPORT.md)。严格SEO/资源/数据检查、176测试、离线gate/selftest、44无JS响应式检查及2项中英文速读启动回归通过。本地Lighthouse：首页性能96/SEO100；Play性能91→100、LCP3.45s→1.20s。首页TBT232ms仍待真实环境复测；无GSC/CrUX账号数据，不能声称真实收录/INP通过。新增多语言meta保留原draft review状态。

未push、未部署、未修改云资源或提交索引。Owner launch steps：审核本地提交；按既有流程发布；核对22页更新和sitemap；按需由站长提交GSC/IndexNow。Next：站长审核本次SEO修复并决定发布。


## 用户授权SEO修复上线 — 2026-11-27

用户明确要求“部署上线”。[RELEASE-62cce05.md](RELEASE-62cce05.md) 记录应用源62cce05、Worker版本eab76e13-3fc2-4aa9-a7d3-eaa423983618、100%流量和2026-11-27 14:03:33上海时间生效。上传时176项测试通过，12绑定保持一致；生产85页元描述及canonical、11个sitemap、新游戏资源逐字验证通过，中英文手机Chrome速读开局与SSR标题保留通过。

本轮此前“未部署/站长决定发布”状态已被本次授权上线覆盖。无Git push、DNS/数据库/密钥/广告策略修改，未提交GSC/IndexNow。Next：本轮部署完成；GSC收录、CrUX真实用户指标和母语审校仍需后续数据。


## 全站UI/UX审计 — 2026-11-27

用户要求全面检查UI和UX及优化机会。采用UI/UX Pro Max、Impeccable Audit、Web Interface Guidelines；检查当前v2源码、85页11语言、194个页面/视口案例以及代表生产页。完整报告见 [UI/UX报告](uiux-20261127/REPORT.html)，结构化发现与逐页数据在同目录。诊断发现14项：3 P1、10 P2、1 P3；优先修复继续人生失败重试覆盖原current、手机选择文字截断、游戏模块加载失败无恢复。

本轮仅创建审计工具和证据，没有修改应用页面、游戏规则、概率、广告或部署。主流程4次Quick可完成；Full阅读和人物标签检查通过；85页手机axe零报错不等于人工WCAG全通过。真实手机、Safari和屏幕阅读器仍待验收。Next：按发现优先级安排修复，完成后针对性复验。


## 用户授权14项UI/UX修复 — 2026-11-27

按用户要求修复审计14项，逐项映射见 [UIUX-REPAIRS-20261127.md](UIUX-REPAIRS-20261127.md)。14定向回归、194响应式案例、9页axe、5旧流程回归及176单元测试通过，SEO/资源/离线URL gate通过；当前星尘与纸面身份、概率数据、故事和API保留。当前v2设计上下文已同步，旧版文档归档。Next：现有流程部署，通过生产版本、85页/sitemap/资源与隔离浏览器验证后记录发布完成。


## 用户授权14项UI/UX修复上线完成 — 2026-11-27

[RELEASE-85dda9f.md](RELEASE-85dda9f.md) 记录应用源85dda9f、Worker版本3e218167-d35a-4867-8eea-33ac3862a3ec和2026-11-27 15:16:44上海时间100%流量生效。上传176项测试通过，12绑定保持一致。正式85页、11个sitemap和新版CSS/game/collection/shell逐字验证通过；英/中/日隔离浏览器全部完成开局到结局、备份及图鉴状态验证。14项原审计问题均已实现、验证、上线；原报告保留为历史证据并添加完成状态。

Next：本轮修复与部署完成。真实设备/屏幕阅读器及生产CWV不在自动化通过声明内；未修改数据库、DNS、密钥、广告策略或提交GSC/IndexNow。
