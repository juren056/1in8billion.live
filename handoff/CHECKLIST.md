# CHECKLIST — 交接包核对结果 / package verification

打包时间：2026-11-04（Asia/Shanghai）；图标 / 声音 / 全球化更新后重新核对并重新打包：2026-11-04 上午；现网 SEO 复查后补充 SEO 规则并重新打包：2026-11-04 下午（见 §8）。✅ = 已核对通过；❌ = 未通过（本表没有 ❌）。

## 1. 所有决定都写进了 AGENTS.md

| # | 决定 | AGENTS.md 位置 | 结果 |
|---|---|---|---|
| 1 | 基准分支 `codex/playback-ux`，不是 main | §2.1 | ✅ |
| 2 | 本地分支 `rewrite/v2`，Codex 只在本地提交，不 push、不开 PR、不合并（黄总自己 push 和开草稿 PR） | §0, §2.2, §12 M0 | ✅ |
| 3 | 不碰生产和远程（不 deploy、不 versions upload、不跑任何 `--remote` / `wrangler secret` / `wrangler login` / 写操作的 `gh`，不改 Cloudflare/DNS/D1/Stripe/AdSense/GA4/Clarity/GSC/Yandex）；只用本地 `npx wrangler dev` | §0.3, §2.3 | ✅ |
| 4 | 11 种语言（现有 10 种 + th），英文在根路径，无 `/en/` | §5 | ✅ |
| 5 | 每种语言 7 页（77 页）+ 8 个同类游戏对比页 = 85 页；网址清单冻结在 `docs/SEO-LAYOUT-FINAL.md` | §5, `seo/redirects.json` newPages, `seo/layout-final.json` | ✅ |
| 6 | 不登录，localStorage，护照页导出/导入码 | §2.5, §6 | ✅ |
| 7 | 未翻译剧情回退英文 + 提示 | §7, §13.6 | ✅ |
| 8 | 保留 GA4 `G-NKD2PNDL3P`、Clarity `z10y02dkut`、AdSense `ca-pub-2031710024449901` + slot、ads.txt、Yandex 文件、favicon/图标/manifest、og.png、sw.js（清缓存+自注销）、/undefined/*、robots/llms/release、/data/countries.json、安全头 | §8 | ✅ |
| 9 | 广告隐私/同意逻辑（拒绝、GPC、地区排除、`/api/ads/config`、Auto ads） | §8 | ✅ |
| 10 | Worker `/api/*`（Stripe webhook、keepsake、support、ads config）保持不变 | §2.4, §4, §13.8 | ✅ |
| 11 | 301 规则：一跳、同语言、目标都是 85 页之一（有更接近的页面时不跳首页）；从 redirects.json 生成 `_redirects` | §2.8, §9 | ✅ |
| 12 | hreflang 按分组（核心页面 11+x-default，对比页 8+x-default）/ canonical 自指 / sitemap index + 11 个语言 sitemap，共 85 页 + 真实 lastmod / html lang | §10, SEO-LAYOUT-FINAL §4 | ✅ |
| 13 | 修 6 个首页 html lang、307→301、静态资源长缓存 | §10, §9.2 | ✅ |
| 14 | IndexNow（key 文件 + 脚本，上线后由黄总运行） | §10 | ✅ |
| 15 | GSC / Yandex 重新提交（上线步骤，黄总做） | §12 Launch | ✅ |
| 16 | 先预览（由黄总上传），黄总确认后才切生产；DNS 不动；可回滚 v1.38.0 | §0.7, §2.3, §12 Launch | ✅ |
| 17 | 真实数据规则（UNICEF/WHO/World Bank/IHME，带引用） | §11 | ✅ |
| 18 | 示意数据警告 | §2.6, §11, §13.7 | ✅ |
| 19 | 里程碑 M0–M6 | §12 | ✅ |
| 20 | 验收：275 行 200 或一跳 301 到 200、Lighthouse/CLS、390/1280 截图对照 | §13 | ✅ |
| 21 | 技术栈：原生 HTML/CSS/JS、沿用现有构建、JS 预算 | §3 | ✅ |
| 22 | 设计来源 design/ui-v4 + DESIGN-SYSTEM 令牌 | §1, §12 M2 | ✅ |
| 23 | 图标定稿 V1「星尘细线」：favicon、app 图标、apple-touch-icon、manifest 同名替换，旧网址不变 | §8, §13.13, `design/icons/README.md` | ✅ |
| 24 | 站内 UI 图标用 V1 sprite，不用 emoji | §3, §5, §13.14 | ✅ |
| 25 | 声音 sound-v2：首次手势后才出声、音乐/音效分开开关、存 localStorage、柔和模式和减少动态效果时静音、无版权音频 | §3, §6, §12 M2, §13.15 | ✅ |
| 26 | 面向全球：zh-CN / zh-TW 显示「此生」，其余 9 种语言显示 "This One Life"；共用素材无中文 | §1, §5, §13.16 | ✅ |
| 27 | manifest 主题色改为 ui-v4 深空色 `#04060D` | §8, §13.2 | ✅ |
| 28 | 声音默认值（黄总 2026-11-04 已定）：第一次点击前不出声，之后默认打开，音乐 50%、音效 80%，用户关掉后记住 | §3, §13.15 | ✅ |
| 29 | 分享图换成 V1 新图（黄总 2026-11-04 已定）：`/public-assets/og.png` 同名替换，1200×630，只有英文；MVP 全部语言共用一张；`/og.png` 仍 301 到它；每页加 `og:image:width/height`；上线后刷新 Facebook / LinkedIn / X 的分享缓存 | §8, §12 Launch, §13.17 | ✅ |
| 30 | 85 页标题、描述、首页和对比页 h1 统一写在 `seo/meta-copy.csv`（草稿，待黄总/母语审核）；格式 = 吸引点击的问句或卖点 + 关键词 · 品牌 \| 1in8billion.live，不能只写品牌；前半句宽度 ≤ 50、整句 ≤ 80；描述拉丁文 ≤ 160 字符、中日韩 ≤ 100 字；不写本版本做不到的数字（如 172 国） | §1, §10.1, §13.18 | ✅ |
| 31 | 每页 1 个 `<h1>`、1 个 `<main>`，不靠 JS 也有足够正文；`/play/`、`/about/` 要覆盖被 301 过来的旧页面的主题（防软 404） | §10.2 | ✅ |
| 32 | 网站名（`WebSite` 结构化数据、`og:site_name`）保持 `1in8billion.live`；每页加 og:locale、og:image:alt、twitter:card；不写假的评分 | §1, §10.3, §10.4 | ✅ |
| 33 | sitemap 每页带本组的 `xhtml:link`（12 或 9 条）+ 真实 lastmod；未知网址真 404 + noindex；`/en/` 404 | §10, §13.2 | ✅ |
| 34 | `/LICENSE` 保持 200（现网关于页链接它，跳转表没覆盖） | §8 | ✅ |
| 35 | 求助热线按语言/地区给，不把台湾号码放到 zh-CN；`<noscript>` 不写报错文案 | §10.2 | ✅ |
| 36 | Lighthouse 跑两次（正常 / 屏蔽第三方广告统计脚本）；性能门槛按屏蔽后算，CLS 两次都要 ≤ 0.05；不为分数删广告 | §10.5, §13.3 | ✅ |
| 37 | 验收脚本加 SEO 检查（含：页面标题和描述必须与 `seo/meta-copy.csv` 一致），并附自测脚本 `tools/check-urls-selftest.mjs`（合规模拟站 PASS，12 个故意缺陷全部抓到，另有 3 个冻结清单离线测试） | §13.2, §14 | ✅ |
| 38 | 每类页面满足搜索意图：首屏直接回答「我会出生在哪」并有开始按钮、免费/免注册/时长；首页和关于页有可见 FAQ（FAQPage 结构化数据只写页面上看得到的问题）；除 /play/ 外每页 `<main>` 里有去 /play/ 的链接；图鉴/护照空状态要有说明和开始按钮；国家信息只用有出处的数据 | §10.2a, §10.4 | ✅ |
| 39 | 首页关键词：en birth lottery、zh-TW 投胎模擬器、ja 出生ガチャ（加 国ガチャ）、es/pt/fr/de/ru 保留现网词；zh-CN 由「出生彩票」改为「投胎模拟器」（副：人生模拟器）、ko 由「출생 복권」改为「출생 시뮬레이터」（副：랜덤 출생、인생 시뮬레이터）、zh-TW 副：人生模擬器——按 GSC 数据定（`seo/gsc-2026-11-04.md`）；th 用 เกมจำลองชีวิต（待母语审核）；别家游戏名只能出现在 8 个对比页 | §10.1 | ✅ |
| 40 | 8 个同类游戏对比页（`/alternatives/1in8b/`、`/ja/alternatives/` 等）原网址保留 200，内容改写成如实对比，有可见的核对日期；首页链到本语言对比页（GSC 高流量页） | §5, §10.2a, SEO-LAYOUT-FINAL §1.6 | ✅ |
| 41 | http / www 一次 301 到 https 主域名（现网已经是这样）；Cloudflare「Always Use HTTPS」属于黄总的设置，只列出；上线后用 `--origins-301` 检查 | §10, §13.2 | ✅ |
| 42 | SEO 版式冻结：`docs/SEO-LAYOUT-FINAL.md` 为准（改动要黄总签字）；85 个网址、7 个预留模式（国家、对比、指南、对比页，沿用现网结构）、robots.txt 逐字、无分页、真 404、性能预算、保留的标签 | 开头, §5, §14 | ✅ |
| 43 | 验收脚本执行冻结清单：清单哈希写死，模式外新增或删除网址都失败；内链不能指向跳转或清单外网址；禁止路径不能 200 | §13.2 | ✅ |
| 44 | GSC 原始数据存档（2026-10-19 至 11-01，只有约 2 周） | `seo/gsc-2026-11-04.md`, 审计报告 | ✅ |

## 2. 仓库路径和 ID 与 `codex/playback-ux` 逐项比对（只读）

分支头 `7014eafb`（文档提交），其父提交 `e975c048` = 现网 v1.38.0。

| 项 | 仓库实际 | 结果 |
|---|---|---|
| `site.config.json` | ga4 `G-NKD2PNDL3P`、clarity `z10y02dkut`、adsense `ca-pub-2031710024449901`、slot `9459958473`、adsEnabled true | ✅ |
| `wrangler.jsonc` | name `1in8billion-live`、`main src/worker.js`、`./dist`、`ASSETS`、`404-page`、`run_worker_first ["/api/*"]`、5 个 vars、`keep_vars`、D1 `ORDERS` id `4a38f0a0-…` | ✅ |
| `src/worker.js` 路由 | `/api/keepsake/{checkout,entitlement,health}`、`/api/stripe/webhook`、`/api/support/*`、`/api/ads/config` | ✅（补充了 support / ads config 两条） |
| ads.txt / `_redirects` / `_headers` | 由 `scripts/build-adsense.mjs` / `scripts/build.mjs` 生成，不是提交的文件 | ✅（已按此改写说明） |
| favicon | `public-assets/favicon.ico`，构建时复制到 `/favicon.ico` | ✅（已改正） |
| 图标 | `public-assets/icon-{16…512}.png`、`apple-touch-icon.png`、`icon-master.*`、`brand.svg`；根目录 `manifest.json`、`sw.js`、`yandex_5a1d54042883dd6c.html` | ✅ |
| `content/legacy-redirects.json` | 6 条 `/undefined/*`，目标是旧页面 | ✅（发现会二跳，已改目标） |
| 广告文件 | `advertising-privacy.js`、`content-ads-bootstrap.js`、`play-ads-layout.js`、`content-ads.js`、`content-ads-copy.js`、`content-ads.css` | ✅ |
| npm 脚本 / CI / 测试 | build、check:seo、check:assets、validate-data、test、verify；`.github/workflows/ci.yml`；`tests/*.test.mjs` | ✅ |
| `codex/auto-ads-20261103.md` | Auto ads 已开；**D1 `ORDERS` 在账号里不存在**，常规 deploy 会被拒 | ✅（已写进 §4 和 README） |
| 仓库名 | `juren056/1in8billion.live` | ✅ |

## 3. 跳转表

| 检查 | 结果 |
|---|---|
| `seo/redirects-map.csv` 275 行 = 258 个 sitemap 网址 + 17 个特殊地址 | ✅ |
| 258 个网址与审计 sitemap（`sm_urls.txt`）逐条对上，0 缺失 | ✅ |
| 39 个 200（同路径：10 个首页 + 21 个关于/隐私/条款 + 8 个对比页）+ 219 个 301 | ✅ |
| `seo/redirects.json` 843 条，全部 301，无重复来源 | ✅ |
| 每个目标（去掉查询串）都是 85 个新页面之一（og.png 除外，指向 `/public-assets/og.png`） | ✅ |
| 无链式跳转（没有目标同时是来源），无来源是新页面 | ✅ |
| CSV 与 JSON 一致 | ✅ |
| `_redirects` 规则数 843 < 2000 上限，全部写明 `301` | ✅ |
| `node tools/check-urls.mjs --offline` → PASS | ✅ |
| 联网模式对现网试跑：脚本正确识别现网的 GA4/Clarity/AdSense/ads.txt/健康检查，并按预期报告旧站与新规则的差异（证明脚本有效） | ✅ |

## 4. 文件、图片、原型

| 检查 | 结果 |
|---|---|
| AGENTS.md / README.md / CHECKLIST.md / 图标和声音 README 里提到的 47 个路径全部存在 | ✅ |
| 88 张 PNG 全部能打开（PIL verify） | ✅ |
| `design/ui-v4/index.html` 无头渲染 390 / 1280：8 个本地资源全部加载，0 失败，0 JS 报错 | ✅ |
| `design/ui-v4/codex.html` 无头渲染 390 / 1280：6 个本地资源，0 失败，0 报错 | ✅ |
| `design/ui-v4/system.html` 渲染：0 失败 | ✅ |
| 走查视频 `walkthrough-mobile.mp4`（5.4 MB，118 秒）能读取 | ✅ |
| 图标：`sprite.svg` 18 个 symbol，与 `svg/` 18 个文件一一对应；13 张 PNG 尺寸全对（16–512、180、1024、maskable 512、og 1200×630 且无中文）；`favicon.ico` 含 16/32/48/64；manifest 主题色 `#04060D`，引用的图标都存在；共用图标和 manifest 里没有中文、没有 `<text>` | ✅ |
| 声音：`node --check sound-v2.js` 通过；25 个音效、6 段音乐；`design/sound/demo.html` 390 / 1280 渲染 0 失败 0 报错，点击后 `unlocked=true`、可切到 lobby 音乐；包里除 `sound-showcase.mp3`（2.16 MB）外没有音频文件 | ✅ |
| `tools/check-urls.mjs` 加了 V1 图标检查（manifest 主题色 + maskable、全部 icon 路径 200）和分享图检查（og.png 是 1200×630 PNG，首页有 og:image 宽高），`--offline` → PASS | ✅ |

## 5. 解压到新目录后复查

| 检查 | 结果 |
|---|---|
| 两个分卷 zip 解压到同一个全新临时目录（合并后与完整版逐个文件一致），重跑 `tools/verify-package.py`：跳转表 PASS、88 张图全部能开、61 个路径全部存在、30 国默认名单和数据来源检查通过、包内没有指向包外的路径、验收脚本自测 SELFTEST PASS、图标和声音检查通过、3 个原型页面 + 声音试听台 390/1280 渲染 0 失败 0 报错 | ✅ |
| 完整版 zip 解压到另一个全新临时目录，同样重跑通过 | ✅ |
| 文件数对得上：核心资料 91 个 + 示例图片 74 个 = 完整版 165 个（17:35 后新增 `tools/codex-safety.rules`；2026-11-04 16:30 后新增 `CODEX-PROMPT.md`、`data/featured-countries-default.csv`、`data/sources-starter.json`、`data/README.md`、`seo/alternatives-facts-2026-11-04.md`；2026-11-04 下午新增 `seo/meta-copy.csv`、`tools/check-urls-selftest.mjs`；傍晚新增 `docs/SEO-LAYOUT-FINAL.md`、`seo/layout-final.json`、`seo/country-slugs.csv`、`seo/gsc-2026-11-04.md`）；三个 zip 顶层文件夹都是 `1in8billion-codex-handoff/`；两个分卷都小于 25 MB（实际大小见交付说明） | ✅ |

## 6. 以 Codex 视角二次通读后修正的歧义

1. 「每局 5–8 分钟」与原型不符 → 改为完整 ≈30 分钟 / 速览 ≈3 分钟。
2. 剧情范围没写 → 加 §5.1：MVP 30 个主打国家（含 7 个 `?country=` 国家和孟加拉），只在这 30 国里按真实出生占比抽样；地区包和「今日同命」属 v2。
3. `?seed=` 同命挑战链接、9:16 分享海报、课堂模式 `?edu=1`、FAQ 结构化数据、4 项导航 → 补进页面表和里程碑。
4. sitemap「真实 lastmod」怎么算 → 写明用 git 提交时间。
5. 没有 Cloudflare 凭证时怎么预览 → 写明不索要凭证，用分支预览或 wrangler dev。
6. 旧测试是否可删 → 写明必须改、不能删。
7. M0「复制 handoff」与 README 方法 A 重复 → 写明已存在就直接用。
8. 「占位文字仅限不可索引预览」含义不清 → 改为 M1–M3 可临时占位，M6 评审时不得残留。
9. 广告脚本是否也要 hash 长缓存 → 写明沿用原路径、正常缓存。
10. `seo/urls.csv` 和审计报告里的旧「建议」与最终决定冲突 → 写明以 AGENTS.md / redirects-map.csv 为准。
11. sw.js 检查从「清缓存」收紧为「清缓存 + 自注销」，与方案一致。
12. 验收脚本的 hreflang / canonical / AdSense 检测改为不依赖属性顺序。
13. 方案.md 里的分支名示例 `rewrite/cisheng` 统一为 `rewrite/v2`；Stripe 一行改为「MVP 原样保留 Worker」（原写「停用 webhook 再删路由」，与决定冲突）。PDF 已重新生成。

## 需要黄总拍板的默认值（Codex 会先按默认做，并在 `handoff-report/REPORT.md` 里列出）

- MVP 只在 30 个主打国家里出生（按真实出生占比重新归一），关于页说明覆盖了全球多少比例的出生。**默认名单已给出**：`data/featured-countries-default.csv`（UN WPP 2024 的 2023 年出生数，合计占全球 73.2 %），黄总可以换国家，换了就改这个文件。
- D1：预览环境缺 `ORDERS` 数据库。默认 Codex 只用 `npx wrangler dev`（本地 D1）开发和验收，不建临时配置、不碰正式 D1、不用 `--remote`；预览由黄总上传，上传前由黄总修好 D1。
- 英文品牌名 "This One Life"：已定，非中文的 9 种语言都用它（不翻译）。
- Yandex 文件 `.html` 直接 200：默认在 Worker 里加一条只针对这个文件的规则。
- 网站名：默认保持 `1in8billion.live`（和现网一致，Google 现在显示的就是它），"This One Life" / 「此生」只作 `alternateName`。若想让 Google 显示品牌名，要黄总决定，且只能改根首页的 `WebSite`。
- 85 页标题和描述用 `seo/meta-copy.csv` 的草稿（对比页的竞品事实要在发布当天重新核对）；上线前请黄总看 en / zh-CN / zh-TW，其余 8 种语言请母语者看（泰语关键词也要确认）。改字先改 CSV。
- 标题末尾保留 `| 1in8billion.live`（默认）。Google 已在结果上方显示网站名，若黄总想让标题更短（≤ 60 字符、完全不被截断），可以去掉这段，需改 AGENTS.md §1 / §10.1 和验收脚本。
- ~~zh-CN / ko 首页关键词：请黄总在 GSC 里看一眼再定~~ **已解决（2026-11-04，按 GSC 数据）**：zh-CN 定为「投胎模拟器」（出生彩票、投胎 0 次展示），副关键词「人生模拟器」；ko 改为「출생 시뮬레이터」（3 次展示，排名 6.7；복권/랜덤 0），副关键词「랜덤 출생; 인생 시뮬레이터」；zh-TW 加副关键词「人生模擬器」；ja 保持「出生ガチャ」。数据只有约 2 周，上线 4 周后再看一次。
- Lighthouse 性能门槛按「屏蔽第三方广告/统计脚本」那次算；广告是否改成用户操作后再加载，由黄总决定（默认不改，仍按 §8 进站就启动 Auto ads）。
- HSTS（`Strict-Transport-Security`）：默认不加；http → https 现在已由 Cloudflare 一次 301（2026-11-04 实测）。
- 可选：给 zh-tw、ko、th 加对比页（预留 `/{p}/alternatives/1in8b/`）；可选：Cloudflare Bulk Redirects 让旧网址的 http 版也只有一跳。默认都不做。
- `docs/SEO-LAYOUT-FINAL.md` 已由黄总于 2026-11-04 16:30（Asia/Shanghai）确认冻结，冻结正式生效。

## 7. 2026-11-04 图标 / 声音 / 全球化更新时核对的一致性

（本节和第 8 节是当时的记录，数字是当时的；现在的数字见第 9 节。）

| 检查 | 结果 |
|---|---|
| AGENTS.md、README.md、CHECKLIST.md、`docs/方案.md` 里的数字一致：11 种语言、77 页、258 个旧网址 = 31 个 200 + 227 个 301、275 行对照表、851 条规则 | ✅ |
| 四个文件都写的是图标 V1、声音 sound-v2；`docs/DESIGN-SYSTEM.md` 与 `design/ui-v4/DESIGN-SYSTEM.md` 已加同样的更新说明，两份仍相同 | ✅ |
| `docs/重写方案.pdf` 已按新的 `方案.md` 重新生成（14 页） | ✅ |
| 旧图标备选 V1–V5 只放在 `images/icon-options-archive/`，文件名带 `SUPERSEDED`，并有说明文件 | ✅ |
| 共用品牌素材检查：图标（地球 + 1）、manifest（`1in8billion.live`）无中文；原型里的「此生」只是 zh-CN 示意文案，已在 AGENTS.md §1 写明其他语言用 "This One Life" | ✅ |
| `i-language` 图标是通用的「A 文」翻译符号（与 Material「translate」相同），不算品牌元素，保留 | ✅（已注明） |

## 8. 2026-11-04 下午 现网 SEO 复查后的修改

复查数据和结论写在 `docs/seo-audit-report.md` 的「2026-11-04 复查」一节。

| 检查 | 结果 |
|---|---|
| 修改前已在打包机上备份（备份不随包提供；AGENTS.md、CHECKLIST.md、README.md、`docs/seo-audit-report.md`、`docs/方案.md`、`docs/重写方案.pdf`、`seo/urls.csv`、`tools/check-urls.mjs`、`tools/verify-package.py`，以及 rewrite-plan 里的三份） | ✅ |
| 旧报告「6 个首页 `lang="en"`、zh-tw 为 `zh-Hant`」是误读（读到了 `data-game-lang`）。现网 258 页 `<html lang>` 全部正确，已在 AGENTS.md §10、`docs/方案.md`、审计报告里更正，`seo/urls.csv` 的 html_lang 列改了 7 行（只改这一列） | ✅ |
| 跳转规则没有改：275 行、258 页 = 31 个 200 + 227 个 301、851 条、77 个新页面，`--offline` → PASS | ✅ |
| `tools/check-urls-selftest.mjs`：合规模拟站 → PASS；带 8 个缺陷的模拟站 → FAIL，报出的正好是这些缺陷（10 行：重复标题同时与 meta-copy 不一致，软 404 同时让 `/en/` 失败） | ✅ |
| 搜索意图调研（2026-11-04 网页搜索，11 种语言 + 竞品标题，结果写在审计报告）→ 新建 `seo/meta-copy.csv`（77 行，UTF-8），`--offline` 校验通过：77 行一一对应新页面、标题/描述不重复、长度合规、品牌正确、首页关键词同时出现在标题和 h1 | ✅ |
| 文案只写本版本真的有的东西（7 章、速览约 3 分钟 / 完整约 30 分钟、图鉴、护照导出码、同命挑战链接、进度存在本机、UN/WHO/世界银行数据）；首页描述写「抽到一个国家」，不写「地球上任何地方」「172 国」（MVP 只有 30 国） | ✅ |
| 新验收脚本对现网试跑：按预期报出现网和新规则的差异（缺 og:site_name / og:locale / 图片宽高、hreflang 不全、标题不含品牌、首页 h1 无关键词、部分描述过长或过短、sitemap 不合要求等），同时现网已合格的项（真 404、`/en/` 404、`/LICENSE` 200、WebSite 名称）没有误报 | ✅ |

## 9. 2026-11-04 傍晚 GSC 数据 + SEO 版式冻结

数据和结论写在 `docs/seo-audit-report.md` 的「2026-11-04 GSC 数据」一节，原始数字在 `seo/gsc-2026-11-04.md`。

| 检查 | 结果 |
|---|---|
| 修改前已在打包机上备份（不随包提供）；旧 zip 也先备份 | ✅ |
| 关键词按 GSC 定：zh-CN 投胎模拟器（副：人生模拟器）、ko 출생 시뮬레이터（副：랜덤 출생; 인생 시뮬레이터）、zh-TW 副：人生模擬器、ja 出生ガチャ不变；`seo/meta-copy.csv` 85 行，有 `h1`、`secondary_keywords` 列 | ✅ |
| 8 个对比页原网址 200 保留（GSC 有流量），别家游戏名只出现在这 8 页；ko、zh-tw、th 没有对比页，`choosing-a-life-simulator` 301 到同语言首页 | ✅ |
| 数字一致：85 页、258 个旧网址 = 39 个 200 + 219 个 301、275 行对照表、843 条规则（AGENTS.md、README.md、CHECKLIST.md、`docs/方案.md`、`docs/SEO-LAYOUT-FINAL.md`） | ✅ |
| 高流量网址去向写进审计报告和 SEO-LAYOUT-FINAL §2.2：首页、关于页、8 个对比页都是 200；`/guides/`、`/ru/guides/` 301 到游玩页（网址预留，以后可以收回）；`/how-it-works/`、`/fr/how-it-works/` 301 到关于页 | ✅ |
| 现网实测：http 和 www 都是一次 301 到 https 主域名；只有不带斜杠的 http 旧网址会多一跳（301 + 307），新规则把 307 改成 301 | ✅ |
| `docs/SEO-LAYOUT-FINAL.md`：网址清单（85 个，SHA-256 写进验收脚本）、预留模式、每个旧网址去向（附录 A，258 + 17 行）、页面模板、sitemap index、robots、404、无分页、分享标签、性能预算、标签；自查 21 项全部解决，没有 TBD | ✅ |
| `node tools/check-urls.mjs --offline` → PASS（275 行、258 页、843 条、85 页、85 行文案） | ✅ |
| `tools/check-urls-selftest.mjs`：合规模拟站 PASS（1305 项）；12 个缺陷的模拟站 → 15 行失败，漏报 0、误报 0；3 个冻结清单测试（模式外加页 → 失败、删页 → 失败、合法加预留页 → 通过） | ✅ |
| `tools/verify-package.py .`：88 张图、51 个路径、图标、声音、原型渲染、验收脚本和自测全部通过 | ✅ |
| `docs/方案.md` 已同步到打包机上的方案目录，PDF 重新生成为 `docs/重写方案.pdf` | ✅ |
| 现网 `/data/countries.json` 里阿尔巴尼亚、斯威士兰的英文名写成了「ALB」「SWZ」；`seo/country-slugs.csv` 用了 ISO 正式名并注明 | ✅（已注明） |

## 10. 2026-11-04 16:30 后 最终 Codex 就绪复查

假设 Codex 只有仓库 `juren056/1in8billion.live`（分支 `codex/playback-ux`）和这几个 zip，看不到聊天记录和打包机，逐项检查能不能独立做完。修改前已在打包机上备份（不随包提供）。

| 发现的缺口 | 处理 | 结果 |
|---|---|---|
| 没有现成可粘贴的提示词文件，README 里的旧提示词没写分支、解压方法和每步命令 | 新增 `CODEX-PROMPT.md`（中英文）；README 改为指向它 | ✅ |
| 30 个主打国家没有名单，Codex 会卡住或自己编 | 新增 `data/featured-countries-default.csv`（默认名单，UN WPP 2024，带权重和入选理由）；AGENTS.md §5.1 写明这是默认值 | ✅ |
| 数据来源只有机构名，没有网址和指标代码 | 新增 `data/sources-starter.json` 和 `data/README.md`（UN WPP 2024、UN IGME、WHO GHO、World Bank WDI、IHME GBD 2021，网址 2026-11-04 实测可打开）；没网时的做法、台湾数据规则 | ✅ |
| 对比页需要竞品事实，Codex 可能上不了网 | 新增 `seo/alternatives-facts-2026-11-04.md`（2026-11-04 核对，带网址和复查规则） | ✅ |
| 设计素材复制到仓库哪里没写；原型里的示意数据、旧声音、旧图标可能被照搬 | AGENTS.md 新增 §12.0「素材放到仓库哪里」，写明原型只作参考 | ✅ |
| 里程碑只有名字，没有交付物和验收命令 | AGENTS.md 新增 §12.1：M0–M6 每步的交付物、文件位置和验收命令 | ✅ |
| D1 缺 `ORDERS`、Yandex 文件的 Worker 改法没有明确默认 | AGENTS.md §4、§9.6 写了保守默认（只用本地 `wrangler dev`；Worker 只加一条针对该文件的规则，做不了就不改并列进 Open questions） | ✅ |
| 文档里有打包机路径和在线页面链接，Codex 打不开 | 全部改成包内路径或删除；`tools/verify-package.py` 新增「包外路径」检查 | ✅ |
| AGENTS.md 里仓库的 data/countries.json 和包里的 `data/` 容易混 | 写明是仓库文件，不是交接包的 `data/` | ✅ |
| `tools/verify-package.py` 失败时也返回 0；只能在打包机上跑 | 现在检查失败会返回 1 并打印 `result`；没有 `/usr/bin/google-chrome` 时用 Playwright 自带 Chromium；截图写到临时目录；新增数据文件检查 | ✅ |
| 数字一致：85 页、39 + 219、843 条、275 行、11 种语言、30 国（73.2 %）、品牌规则、sound-v2、图标 V1、og.png、GA4 / Clarity / AdSense / Yandex ID | AGENTS.md、README.md、CHECKLIST.md、`docs/方案.md`、`docs/SEO-LAYOUT-FINAL.md`、`CODEX-PROMPT.md` 逐项核对一致 | ✅ |
| `python3 tools/verify-package.py .` → result PASS；`node tools/check-urls.mjs --offline` → PASS；`node tools/check-urls-selftest.mjs` → SELFTEST PASS | 解压后的包上也重跑通过 | ✅ |

## 11. 2026-11-04 17:35 后 改为本地 Codex 工作方式

黄总在自己电脑上用本地 Codex（CLI / IDE）改代码，做完自己上传。修改前已在打包机上备份（不随包提供）。

| 改动 | 位置 | 结果 |
|---|---|---|
| 新增 §0「Local workflow / 本地工作方式」（放在最前面）：第 0 步命令、检查 `handoff/` 是否齐全（缺就停下问黄总）、基准提交检查、Git 规则（只在本地 `rewrite/v2` 提交，不 push、不改 remote、不开或合并 PR） | AGENTS.md §0.1–0.2 | ✅ |
| 规则更严：这台电脑可能已登录 Cloudflare 和 GitHub，禁止 `wrangler deploy` / `versions upload` / `versions deploy` / `rollback` / `secret` / `login` / `logout`、远程 `wrangler d1`、任何 `--remote`、写操作的 `gh`、Stripe CLI，不读凭证；只允许本地 `npx wrangler dev` | AGENTS.md §0.3、§2.3、§4 | ✅ |
| 预览上传改成黄总的步骤（命令 `npx wrangler versions upload --preview-alias rewrite-v2`），从 M6 交付物和验收要求里去掉；门禁对 `http://127.0.0.1:8787` 跑，对预览网址跑是黄总的步骤 | AGENTS.md §0.7、§12.1、§13.2 | ✅ |
| 原来写进「PR 描述」的内容全部改写进仓库里的 `handoff-report/REPORT.md`：进度表 + `Next:` 续做行、验收输出、Lighthouse 表、截图路径 `handoff-report/screenshots/`、Open questions、上线步骤、可直接粘贴的 PR 标题和正文 | AGENTS.md 开头说明、§0.5、§2、§4、§5.1、§9、§12、§12.0、§12.1、§13、§14、§15 | ✅ |
| 中途停下 / 续做：REPORT.md 进度表 + 续做提示词 | AGENTS.md §0.6、`CODEX-PROMPT.md` | ✅ |
| 网络：可能有网也可能离线；`npm install` 只装 `package.json` 已有的依赖，不加新依赖；离线用包里的数据 | AGENTS.md §0.4 | ✅ |
| Lighthouse / axe / 截图在本机对 `wrangler dev` 跑，分数仅供参考，黄总在预览上再跑 | AGENTS.md §0.5、§13.3 | ✅ |
| `handoff/`、`handoff-report/` 只在仓库里，构建白名单不复制进 `dist/`；验收脚本新增检查：这些路径返回 200 就判失败；自测新增 [2b]（模拟站对外提供这些文件 → 正好 1 行失败），原 12 个缺陷 → 15 行不变；合规模拟站 1306 项 PASS | AGENTS.md §12.0、§13.2，`tools/check-urls.mjs`、`tools/check-urls-selftest.mjs` | ✅ |
| 新增可选 `tools/codex-safety.rules`（Codex 规则文件：`git push`、发布 / 上传类 `wrangler`、`gh`、Stripe CLI 直接拦下；远程 `wrangler d1` 要确认），用 Codex CLI 0.166.0 的 `codex execpolicy check` 实测：push / versions upload / deploy / gh → forbidden，`wrangler dev`、`git commit` 不受影响 | `tools/codex-safety.rules`，AGENTS.md §0.3、§14 | ✅ |
| `CODEX-PROMPT.md` 重写：A 黄总准备步骤、B 粘贴的提示词（中英文）、续做提示词、C 做完后黄总的核对清单；README 同步「怎么交给 Codex（本地）」和做完后的核对清单；`docs/方案.md` 上线步骤和 PDF 同步 | `CODEX-PROMPT.md`、README.md、`docs/方案.md`、`docs/重写方案.pdf` | ✅ |
| 全包搜索「draft PR / PR description / open the PR / versions upload / 草稿 PR / 在 PR 里」：只剩黄总的步骤和 REPORT.md 里的 PR 文字；`docs/SEO-LAYOUT-FINAL.md` 没有提到 PR，未改动（冻结内容不变） | 全包 | ✅ |
| `python3 tools/verify-package.py .` → result PASS；`node tools/check-urls.mjs --offline` → PASS；`node tools/check-urls-selftest.mjs` → SELFTEST PASS；解压后的包上重跑通过 | | ✅ |

