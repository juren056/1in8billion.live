# 「此生」重写 · Codex 交接包

黄总，这个包是给 Codex 执行网站重写用的。**Codex 在您自己的电脑上本地运行**：它只在本地分支 `rewrite/v2` 上提交，不 push、不开 PR、不发布；做完后您自己检查、push、开 PR、上传预览。Codex 只需要读 `AGENTS.md`（§0 是本地工作方式），里面写清了要做什么、不能做什么、按什么顺序做、怎么验收。

This package is the handoff for rewriting https://1in8billion.live as the game 「此生」 / "This One Life". Codex reads `AGENTS.md`.

## 先读哪个 / Read first

1. **Codex：只读 `AGENTS.md`**（英文执行说明，开头有中文摘要）。它是唯一的规则来源；其他文件冲突时以它为准。
   **Codex: read `AGENTS.md` first.** It is the single source of rules; it wins over every other file.
2. 黄总：先看本文件，再看 `docs/重写方案.pdf`（完整方案 + 示例图），最后看 `design/icons/preview/final-v1.png`（图标定稿）和打开 `design/sound/demo.html` 试听。
3. 交给 Codex 时：按 `CODEX-PROMPT.md` 的 A 部分准备，再粘贴 B 部分的提示词（见下文「怎么交给 Codex」）。

## 包里有什么 / Index

| 文件夹/文件 path | 内容（中文） | what (English) |
|---|---|---|
| `AGENTS.md` | 给 Codex 的执行说明：规则、85 页结构、必须保留的资产、跳转、SEO、里程碑 M0–M6、验收标准 1–18 | execution brief for Codex (rules, pages, must-keep items, redirects, SEO, milestones, acceptance 1–18) |
| `CODEX-PROMPT.md` | **本地 Codex 用法**：A 准备步骤、B 粘贴的提示词（中英文）、续做提示词、C 做完后您要做的 | local setup, the prompt, the resume line, owner steps after |
| `tools/codex-safety.rules` | 可选：复制到 `~/.codex/rules/`，让 Codex 在您电脑上直接拦下 push、发布、`gh` 等命令 | optional Codex rules (block push/deploy) |
| `README.md` | 本文件：目录、交接方法、更新记录 | this index, how to hand over, changelog |
| `CHECKLIST.md` | 打包时逐项核对的结果 | verification results of this package |
| `docs/方案.md`、`docs/重写方案.pdf` | 完整重写方案（PDF 内容相同，带示例图） | full plan in Chinese (PDF = same + images) |
| `docs/NOVEL-REPLAY-DESIGN.md` | 小说式七章、章末钩子、稀有度、复玩规则 | story structure and replay design |
| `docs/DESIGN-SYSTEM.md` | 设计规范（颜色、字体、组件、动效、声音），与 `design/ui-v4/DESIGN-SYSTEM.md` 相同 | design tokens and components |
| `docs/SEO-LAYOUT-FINAL.md` | **SEO 版式定稿（已冻结，改动要您签字）**：85 个网址、预留网址模式、每个旧网址的去向、每类页面的模板/标题/链接/结构化数据、sitemap、robots、分享标签、性能预算、统计和验证标签、自查 | **frozen SEO layout (authoritative)** |
| `docs/seo-audit-report.md` | 现网 SEO 体检报告（258 个网址、307、html lang 问题、缓存头）；其中的旧建议以 AGENTS.md 为准 | SEO audit of the live site (facts current; AGENTS.md wins on recommendations) |
| `seo/redirects-map.csv` | 旧网址 → 新网址对照表 275 行（258 个 sitemap 网址 + 17 个特殊地址）：39 个同网址 200、219 个 301 | old → new map, 275 rows |
| `seo/redirects.json` | 全部 301 规则 843 条 + 85 个新页面清单 | 843 machine-readable 301 rules + the 85 new pages |
| `seo/layout-final.json` | 冻结的网址清单（带哈希）、预留模式、固定文件、禁止路径，验收脚本读它 | machine-readable frozen inventory |
| `seo/country-slugs.csv` | 172 个国家的固定网址名（以后加国家页只能用这里的） | frozen country slugs |
| `seo/alternatives-facts-2026-11-04.md` | 8 个对比页用的竞品事实（2026-11-04 核对，带网址和复查规则） | comparison-page fact sheet |
| `data/` | 真实数据起点：30 个主打国家默认名单（UN WPP 2024 出生数，合计占全球出生 73.2 %）、数据来源清单（网址、指标代码）、说明 | default 30 featured countries + data sources |
| `seo/gsc-2026-11-04.md` | Search Console 原始数据（2026-10-19 至 11-01） | GSC raw numbers |
| `seo/_redirects.draft` | 由 redirects.json 生成的 Cloudflare `_redirects` 草稿 | generated `_redirects` draft |
| `seo/urls.csv` | 现网网址体检快照（「建议」一列是早期建议，以对照表为准） | audit snapshot (ignore its old recommendation column) |
| `seo/meta-copy.csv` | 85 页的标题、描述、首页和对比页 h1、主/副关键词（草稿，上线前请您 / 母语者审核；改字先改这个文件） | titles, descriptions, h1 and keywords for all 85 pages (draft, review before launch) |
| `tools/check-urls.mjs` | 自动验收脚本：每个旧网址 200 或一跳 301 到 200，85 页 SEO 检查（标题和描述必须与 meta-copy.csv 一致；执行冻结的网址清单） | URL/SEO acceptance gate |
| `tools/check-urls-selftest.mjs` | 验收脚本的自测：用本机模拟站证明它能放行合格的站、抓出故意埋的缺陷 | self-test of the gate |
| `tools/verify-package.py` | 本交接包自检脚本（图片、路径、图标、声音、原型渲染） | self-check of this package |
| `design/ui-v4/` | **原型（设计定稿）**：浏览器直接打开 `index.html`（游戏）、`codex.html`（图鉴）、`system.html`（组件表）；`media/walkthrough-mobile.mp4` 是 390px 走查视频 | the prototype (design source of truth) + walkthrough video |
| `design/ui-v3/` | 旧版设计变量和组件表，仅供参考（以 ui-v4 为准） | older tokens, reference only |
| `design/icons/` | **图标定稿 V1「星尘细线」**：`public-assets/`（与仓库同名的 favicon / app 图标，直接覆盖）、`manifest.json`、`sprite.svg` 和 `svg/`（18 个站内图标）、`app/`（源 SVG）、`preview/final-v1.png`（定稿图）、`public-assets/og.png`（新分享图，1200×630，只有英文）、`README.md`（head 标签、manifest、图标对照） | **final V1 icons**: drop-in favicon/app icons, manifest, UI sprite, sources, preview, README |
| `design/sound/` | **声音定稿 sound-v2**：`sound-v2.js`（引擎）、`demo.html`（试听台）、`README.md`（规则、音效表、音乐分段）、`sound-showcase.mp3`（90 秒试听，仅供参考，不上线） | **final sound engine v2** + test bench + cue table + listening reference |
| `images/key-screens/` | 9 个目标界面 × 手机/电脑截图（验收时对照） | the target screens, mobile + desktop |
| `images/boards/` | 3 张总览拼图：电脑版、手机版、新站结构 | overview boards |
| `images/ui-v4-screens/` | 原型的全部截图 | all prototype screenshots |
| `images/icon-options-archive/` | **已作废**：图标备选方案 V1–V5 的对比图，仅存档，不要照做 | **superseded** icon options, record only |

本包分两个 zip 时：`1in8billion-handoff-1-核心资料.zip`（除 `images/` 外的全部）+ `1in8billion-handoff-2-示例图片.zip`（`images/`）。两个都解压到同一个位置，会合并成同一个 `1in8billion-codex-handoff/` 文件夹。也有一个完整版 `1in8billion-codex-handoff.zip`。

## 怎么交给 Codex（本地）

详细步骤和提示词都在 **`CODEX-PROMPT.md`**。简要：

1. 在您电脑上的仓库目录里：`git fetch origin && git checkout -b rewrite/v2 origin/codex/playback-ux`（已有本地 `rewrite/v2` 就 `git checkout rewrite/v2`）。
2. 把两个分卷 zip 解压到同一个临时文件夹，会合并成一个 `1in8billion-codex-handoff/`。把它**里面的全部内容**复制到仓库根目录的 `handoff/`（应能看到 `handoff/AGENTS.md`、`handoff/images/`）。
3. 在仓库根目录打开 Codex，粘贴 `CODEX-PROMPT.md` B 部分的提示词。Codex 中途停下时，粘贴里面的「续做」那一行。

Codex 不会 push、不会开 PR、不会运行任何发布或远程命令（您电脑可能登录了 Cloudflare 和 GitHub，规则全部禁止）。它只用本地的 `npx wrangler dev` 测试，并把汇报写进 `handoff-report/REPORT.md`。

## Codex 做完后您要做的（核对清单）

- [ ] 1. 看 `handoff-report/REPORT.md`：进度表 M0–M6 都是 done，验收脚本 PASS，看截图（`handoff-report/screenshots/`）和「Open questions」
- [ ] 2. `git push -u origin rewrite/v2`
- [ ] 3. 在 GitHub 开**草稿** PR：`rewrite/v2` → `codex/playback-ux`，标题和正文复制 REPORT.md 第 7 节
- [ ] 4. 先处理 D1（Cloudflare 里缺 `ORDERS` 数据库），再上传预览：`npx wrangler versions upload --preview-alias rewrite-v2`
- [ ] 5. 在预览网址上跑 `node handoff/tools/check-urls.mjs --base <预览网址>` 和 Lighthouse，自己点一遍游戏
- [ ] 6. 确认没问题后合并、切正式版本，再做下面「上线前 / 上线后」的步骤

## 上线前您要做的

1. 先看 `seo/meta-copy.csv` 里 en、zh-CN、zh-TW 的标题和描述（其余语言最好请母语者看一眼），有要改的直接改这个文件。
2. 在预览网址上看游戏和截图，确认没问题。
3. 您确认后再合并、发布（DNS 不用动）。
4. 发布后：在 Google Search Console 和 Yandex 重新提交 sitemap（`/sitemap.xml`，现在是 sitemap index），运行 `scripts/indexnow.mjs` 通知搜索引擎。
5. 分享图换了：用 Facebook 分享调试器（Sharing Debugger）对首页点「重新抓取」，LinkedIn 用 Post Inspector；X 会在约一周内自己更新。

## 注意

- 原型里的所有数字、国家数据、人名都是**示意数据**，不能当真实数据上线。
- Cloudflare 账号里 `ORDERS` 这个 D1 数据库目前不存在（上次发布时就发现了），普通发布会被拒绝。Codex 不会去动它，只用本地 `wrangler dev`（本地 D1）；上传预览之前需要您先处理。

## 更新记录 / Changelog

- **2026-11-04 17:35 之后（Asia/Shanghai）— 改为本地 Codex 工作方式**：Codex 在黄总电脑上本地运行，只在本地 `rewrite/v2` 提交，不 push、不开 PR、不跑任何发布 / 远程命令；汇报改写进 `handoff-report/REPORT.md`（含进度、续做位置、PR 标题和正文）；预览上传改为黄总的步骤。AGENTS.md 新增 §0，`CODEX-PROMPT.md` 重写（A 准备 / B 提示词 / 续做 / C 做完后），验收脚本新增「`handoff/`、`handoff-report/` 不得对外访问」检查。详见 CHECKLIST.md §11。
- **2026-11-04 16:30 之后（Asia/Shanghai）— 最终 Codex 就绪复查**：新增 `CODEX-PROMPT.md`（粘贴给 Codex 的提示词）、`data/`（30 国默认名单、数据来源）、`seo/alternatives-facts-2026-11-04.md`；AGENTS.md 新增 §12.0 素材去向、§12.1 里程碑验收表，写明 D1 和 Yandex 的保守默认；去掉所有包外路径。详见 CHECKLIST.md §10。
- **2026-11-04 16:30（Asia/Shanghai）— 黄总确认冻结 SEO 版式**：`docs/SEO-LAYOUT-FINAL.md` 签字栏已更新，冻结正式生效；网址清单与哈希未改动。
- **2026-11-04 傍晚（Asia/Shanghai）— 按 GSC 数据定关键词，SEO 版式冻结**：zh-CN 主关键词「投胎模拟器」（副：人生模拟器）、ko 改为「출생 시뮬레이터」（副：랜덤 출생、인생 시뮬레이터）、zh-TW 加副词「人生模擬器」、ja 不变。GSC 显示同类游戏对比页（`/alternatives/1in8b/` 等 8 个）有流量，改为原网址保留 200、内容如实对比，新站共 85 页（39 个 200 + 219 个 301，843 条规则）。新增 `docs/SEO-LAYOUT-FINAL.md`（冻结，改动要您签字）、`seo/layout-final.json`、`seo/country-slugs.csv`、`seo/gsc-2026-11-04.md`；验收脚本执行冻结清单（清单外新增、删除网址、内链指向跳转、禁止路径 200 都会失败），自测 12 个缺陷 + 3 个冻结测试全部通过。
- **2026-11-04 下午（Asia/Shanghai）— 现网 SEO 复查**：现网技术 SEO 基本合格，问题在标题/描述不吸引人、首页 h1 无关键词、性能差（详见 `docs/seo-audit-report.md` 文末）。按 11 种语言的真实搜索说法重写了 77 页标题和描述（`seo/meta-copy.csv`）；AGENTS.md 加了每类页面的搜索意图要求（首屏回答问题、可见 FAQ、链到 /play/）；验收脚本加了相应检查和自测脚本；更正了旧报告「6 个首页 lang=en」的误读。跳转表没有改。
- **2026-11-04 上午（Asia/Shanghai）— 图标、声音、全球化**
  - 图标定稿 **V1「星尘细线」**（地球点阵 + 金色数字 1，不含任何文字）。网站图标（favicon、app 图标、apple-touch-icon、manifest）和站内 UI 图标都用 V1。比上一版提亮：背景更亮、地球点更亮、金色「1」更饱和并加暗影分离和外发光；16/32/48 用手绘小尺寸版。V2–V5 已作废，只在 `images/icon-options-archive/` 存档。
  - 旧图标网址全部不变：同名文件直接覆盖（`/favicon.ico`、`/public-assets/icon-*.png`、`apple-touch-icon.png`、`icon-master.*`、`brand.svg`、`/manifest.json`），不会出现 404。manifest 主题色改为 ui-v4 深空色 `#04060D`，新增 `icon-maskable-512.png`。
  - 声音定稿 **sound-v2**：25 个音效 + 6 段背景音乐，全部 WebAudio 实时合成，没有音频文件和版权素材；第一次点击后才出声；音乐、音效分开开关并记在本机；柔和模式和「减少动态效果」时静音。替换原型里的 `js/sound.js`。
  - **面向全球用户**：简中 / 繁中显示「此生」，其余 9 种语言显示 "This One Life"；图标、manifest、分享图不放中文字。AGENTS.md 加了品牌规则（§1）和验收第 13–16 条。
  - **声音默认值（黄总已定）**：第一次点击前不出声，之后默认打开（音乐 50%、音效 80%），用户关掉后会记住。取代原先的「声音默认关闭」，见 AGENTS.md §3。
  - **分享图换新（黄总已定）**：`/public-assets/og.png` 同名换成 V1 新图（1200×630，只有英文 "This One Life · 1in8billion.live"，无中文），MVP 全部 11 种语言共用一张；`/og.png` 仍 301 到它。上线后要在 Facebook 分享调试器点「重新抓取」、用 LinkedIn Post Inspector 刷新、看一下 X 的卡片预览（见 AGENTS.md §12 上线步骤）。
- **2026-11-04 凌晨 — 首版交接包**：方案、跳转表、SEO 审计、原型 ui-v4、关键页面截图、验收脚本。
