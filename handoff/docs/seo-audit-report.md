# 1in8billion.live 现网代码与 SEO 审计（只读）

审计时间：2026-11-04 00:10（北京时间）。方法：GitHub API / raw 远程读取仓库（未克隆、未修改），curl 抓取线上全部 258 个 sitemap URL，再用 Web 搜索看收录和外链。线上站和仓库都没有改动。

## 0. 一句话结论

**必须复用旧的 URL 结构**，包括 hreflang、sitemap、验证文件、GA4 ID 和 ads.txt。新站的页面设计、文案、JS、CSS 可以全部推翻，但**原来每个公开网址都要在同一路径继续返回同语言内容**。实在要删的页面，逐条做 301。

**不复用的后果：中等偏重，可以避免。** 现在每天约 30 个用户，量不大。但站点上线才约 2 周（GSC 10-20 验证），Google 已经开始收录：搜索能直接查到 18 个以上页面，覆盖英、简中、日三种语言，外链也已经指过来了。如果换 URL 而不做 301：
- 已收录的页面在 Google 那边变成 404，2–8 周内会掉出索引；
- 外链权重断掉；
- 新 URL 要从“发现”重新排队，相当于 SEO 从零开始，又要再等 1–3 个月。

按现在的流量，绝对损失不大（每天可能少几个到十几个搜索访客），但会把“刚起量的势头”清零。另外，**俄语页是 Yandex 验证过的**，实时访客里也有俄罗斯用户。如果新版只做 5 种语言（简/英/日/韩/泰），德、西、法、葡、俄、繁中约 150 个 URL 会一起消失。这是最大的隐性风险。

---

## 1. 仓库与部署

| 项 | 实际情况 |
|---|---|
| 仓库 | juren056/1in8billion.live（2026-10-20 创建，fork 自 rollroyces/born-somewhere，MIT），共 226 个提交 |
| **线上实际版本** | release.json：v1.38.0，revision `e975c048`。这个提交**不在 main 上**，而在分支 `codex/playback-ux`。main（2f2e2f05，10-26）比线上**落后 30 个提交**（AdSense 自动广告、作者支持页、真实摄影首页等改动都只在这个分支上）。重写时要以 `codex/playback-ux` / 线上产物为基准，不能以 main 为准。 |
| 技术栈 | 原生 HTML/CSS/JS，但**有构建步骤**：`scripts/build.mjs` + 约 40 个 build-*.mjs，产物输出到 `dist/`。页面不在仓库里，是构建时生成的。 |
| 部署 | Cloudflare Workers + Static Assets（wrangler.jsonc：`name: 1in8billion-live`，`assets.directory: ./dist`，`not_found_handling: 404-page`，`run_worker_first: /api/*`）。部署走 Git → Cloudflare 构建，构建命令是 `npm run verify`。 |
| Worker | `src/worker.js` 只处理 `/api/*`：Stripe 结账/webhook/entitlement，用 D1 `ORDERS`；分支上另有 content-ads 和 author-support 的 API。其余请求一律交给 ASSETS。 |
| 跳转/头 | 构建时生成 `_redirects`（来自 `content/legacy-redirects.json`，6 条 `/undefined/*` → 正确路径的 301）和 `_headers`（安全头，sw/favicon/manifest 设为 no-cache）。 |
| DNS | 只有一条 Worker 记录（1in8billion.live），没有 www 记录。www.1in8billion.live 会 301 到裸域。GSC 是**DNS TXT 验证**（DNS_BEFORE_GSC.md）。 |
| CI | GitHub Actions 在 push/PR 时跑 `npm run verify`，里面包含 `check:seo` 门禁。 |

## 2. 页面清单（线上 sitemap，258 个，全部 200）

**10 种语言**，比之前以为的 9 种多一种：

| 语言 | 路径前缀 | 页数 |
|---|---|---|
| en | 根目录 `/` | 32 |
| zh-CN | `/zh-cn/` | 32 |
| es | `/es/` | 32 |
| pt-BR | `/pt-br/` | 32 |
| fr | `/fr/` | 32 |
| de | `/de/` | 32 |
| ru | `/ru/` | 32 |
| ja | `/ja/` | 12 |
| ko | `/ko/` | 11 |
| zh-TW | `/zh-tw/` | 11 |

按页面类型：

| 类型 | 路径模式 | 数量 |
|---|---|---|
| 游戏首页 | `/{lang}/` | 10 |
| 玩法、概率工具 | `/{lang}/how-it-works/`、`/{lang}/birth-odds/` | 20 |
| 国家目录 + 国家详情 | `/{lang}/countries/`，以及 japan, india, united-states, south-korea, china, nigeria 共 6 国（只有 en 和 6 种欧/简中语言有详情页） | 10 + 42 |
| 对比目录 + 对比页 | `/{lang}/compare/`，以及 japan-vs-united-states, south-korea-vs-japan, india-vs-united-states, china-vs-united-states, taiwan-vs-japan, nigeria-vs-united-states | 10 + 42 |
| 指南目录 + 指南 | `/{lang}/guides/`，以及 quick-play, replay-links, birth-share-vs-population-share, choosing-a-life-simulator, model-experiment, auto-mode, speed-controls（ja/ko/zh-tw 只有前 4 篇） | 10 + 61 |
| 竞品替代页 | `/{lang}/alternatives/1in8b/`（7 种语言）+ `/ja/alternatives/` | 8 |
| 纪念册 | `/{lang}/keepsake/` | 10 |
| 关于、来源、隐私、条款、联系 | `/{lang}/about/` 等（en + 6 种语言） | 35 |
| **合计可索引** | | **258** |

**不在 sitemap 里但可访问的地址：**
- `/{lang}/support/`：noindex,follow，共 10 个；
- `/LICENSE`；
- `/404`：返回 200（404.html 本身是 noindex）；
- 验证文件、ads.txt、llms.txt 等。

不存在的路径返回真实 404。

## 3. 页面 SEO 质量（逐页抓取统计）

| 检查项 | 结果 |
|---|---|
| title / description | 258/258 都有，大多已按语言本地化。**重复 title 2 组**：`/ru/countries/china/` 和 `/ru/countries/nigeria/` 的 title、H1 还是英文，没翻译。about/sources/privacy/terms/contact 的 description 太短（12–37 字符）。 |
| canonical | 258/258 自指向，正确。 |
| hreflang | 147 页有 8 组、110 页有 11 组（10 种语言 + x-default）。**全部互相回指，没有一个指向 sitemap 以外的地址**，质量很好。`/ja/alternatives/` 只有 ja + x-default 指向自己（独立页，可以接受）。 |
| `<html lang>` ✅（2026-11-04 下午更正） | ~~6 个语言首页写成了 `lang="en"`、`/zh-tw/` 写成 `zh-Hant`~~ —— **误读**：当时的脚本把 `data-game-lang` 当成了 `lang`。复查 258 页 `<html lang>` 全部正确（见文末「2026-11-04 复查」）。原文。新版要修好。 |
| robots | 没有 noindex，只有 support 页是 noindex。robots.txt 是 `Allow: /` + Sitemap。 |
| sitemap.xml | 258 个 URL，**故意不写 lastmod**（构建报告里说明过）。新站可以加上真实的 lastmod。 |
| 结构化数据 | 219 页有 BreadcrumbList；10 个首页有 WebSite + WebApplication + Offer（免费）；29 页没有。 |
| OG / Twitter | 每页 5 个 og 标签。og:image 统一是 `/public-assets/og.png`。twitter:card 为 summary_large_image。 |
| 内链 | sitemap 里**没有孤儿页**；页面链接到的站内地址，除 `/support/`（noindex）和 `/LICENSE` 外，都在 sitemap 里。 |
| 统计 / 验证 | 详见下面第 5 节 |
| IndexNow / Bing | **没有**：没有 IndexNow key，没有 BingSiteAuth.xml，也没有 msvalidate。GSC 用 DNS 验证，页面里没有 google-site-verification meta（构建时只在设置 env 时才输出）。 |
| llms.txt | 有，3 个链接。 |

## 4. 线上 HTTP 检查

- 258 个 sitemap URL 全部 200。首页 TTFB 约 55ms，Cloudflare `cf-cache-status: HIT`。
- 所有 HTML/CSS/JS 都是 `cache-control: public, max-age=0, must-revalidate` + ETag，也就是每次都要回源验证，**静态资源没有长缓存**。新版可以改成带 hash 的文件名 + 长缓存。
- 规范化跳转：
  - `/index.html` → `/`，`/ja` → `/ja/`，`/countries` → `/countries/`，都是 **307**（Cloudflare Assets 自动处理 html/尾斜杠）。新版最好改成 301/308。
  - `www.` → 裸域是 301。
  - `/undefined/*` 6 条是 301。
- `http://` 在本机测试返回 500，但同一台机器访问 example.com 也是 500，说明是测试网络的问题。外部抓取 http://1in8billion.live/robots.txt 正常。**不是网站的问题。**
- `/yandex_5a1d54042883dd6c.html` 会 307 到无扩展名地址，然后 200，内容里含验证码。Yandex 目前接受，但新版最好让 `.html` 直接返回 200。
- `/og.png` 是 **404**，而外站 gamehub.ignlab.net 引用了它。新站要补一条 301 → `/public-assets/og.png`。

## 5. 新站必须原样保留的资产

| 资产 | 现值 | 说明 |
|---|---|---|
| GA4 | **G-NKD2PNDL3P**（property 559735136） | 放在 site.config.json，由构建生成 `/analytics-config.js`。默认采集，关闭 Google signals，只保留 6 个 UTM 参数。新站继续用同一个 ID，历史数据才能连上。 |
| Microsoft Clarity | z10y02dkut | 258 页都有。 |
| AdSense | ca-pub-2031710024449901 | `/ads.txt`：`google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0`；首页有 `google-adsense-account` meta；11-03 开启了 Auto ads（分支 codex/playback-ux，广告位 slot 9459958473）。**ads.txt 必须保留。** 新站内容变化很大时，AdSense 可能重新审核，所以内容不能变“薄”。 |
| Yandex 站长验证 | `/yandex_5a1d54042883dd6c.html` | 必须保留（俄语流量）。 |
| Google Search Console | DNS TXT 验证 | 只要不动 DNS，就不受影响。新站上线后要在 GSC 重新提交 sitemap。 |
| 图标 / PWA | `/favicon.ico`、`/public-assets/icon-*.png`、`apple-touch-icon.png`、`/manifest.json` | Google 搜索结果里的图标已经抓取过，路径不要变。 |
| **Service Worker** | `/sw.js` | 老访客浏览器里装着旧的 SW。新站**必须在同路径发布新的 sw.js**：要么自注销，要么改用新缓存策略。否则老用户可能一直看到旧站或白屏。 |
| 查询参数 | `?edu=1`（课堂模式），以及 Replay v1/v2 回放链接参数 | neocities、slides.com 的外链指向 `/?edu=1`，玩家分享出去的回放链接也带参数。新版至少要优雅降级：首页正常打开并提示。 |
| 现有 301 | `/undefined/*` 6 条 | 保留。 |
| Stripe webhook | `/api/stripe/webhook` | 分支上 `KEEPSAKE_CHECKOUT_ENABLED=false`，结账已关闭。如果新版不做支付，要先在 Stripe 后台停用 webhook，再删这条路由。 |

## 6. 收录与外链证据

**Google/搜索引擎已能查到的页面**：通过品牌词和多语言词搜索，至少能查到 18 个：
- 英文：`/`、`/about/`、`/how-it-works/`、`/birth-odds/`、`/countries/`、`/compare/`、`/sources/`、`/guides/`、`/guides/quick-play/`、`/guides/choosing-a-life-simulator/`、`/alternatives/1in8b/`
- 简中：`/zh-cn/`、`/zh-cn/how-it-works/`、`/zh-cn/guides/`
- 日文：`/ja/`、`/ja/guides/quick-play/`、`/ja/guides/replay-links/`
- 另外，仓库报告（10-21）记录了 GSC 网址检查结果：birth-odds、compare、`/countries/japan/`、alternatives 均为“已收录”。GSC sitemap 显示“已发现 226 页”，当时还是 226 页，现在是 258 页。

`site:` 指令在当前搜索工具里没有返回结果，这是工具限制，不代表没有收录。**准确的收录数请在 GSC“网页”报告里看。**

**已知外链**（团队外链 + 自建渠道）：

| 来源 | 指向 |
|---|---|
| 1in8billion.neocities.org | `/`、`/?edu=1` |
| slides.slides.com/marcushuang/... | `/`、`/?edu=1` |
| gamehub.ignlab.net | `/`、`/og.png`（这个地址现在是 404） |
| GameJolt（marcushuang4595） | 首页 |
| IndieDB | 首页（页面是 JS 渲染，没抓到具体链接） |
| GROWTH_PROMOTION_PACK.md 里规划的推广链接 | v2ex/reddit → `/?utm_…`，X → `/ja/?utm_…`，繁中社区 → `/zh-tw/guides/quick-play/?utm_…` |

另外，原作 1in8b.life 的 About 页把 1in8billion.live 列为“无关站点”。这是提及，不是链接。

**结论：外链绝大多数指向首页**。另有 `/ja/`、`/zh-tw/guides/quick-play/`、`/?edu=1`、`/og.png` 四个需要特别保住的地址。

## 7. 什么必须复用、什么可以改

**必须复用**（P0，换了就会掉收录、断外链）：
1. **全部 258 个 URL 路径**，包括语言前缀格式：小写 `zh-cn`、`pt-br`，英文没有 `/en/` 前缀，并保留尾斜杠 `/`。
2. **hreflang 体系**：语言代码要一致（en, ja, ko, zh-TW, zh-CN, es, pt-BR, fr, de, ru, x-default → 英文根目录）、互相回指、自引用 canonical。
3. **sitemap.xml 和 robots.txt 的地址**，内容重新生成即可。
4. 验证与变现文件：yandex 验证文件、ads.txt、GA4 ID、Clarity ID、AdSense meta，以及 DNS 里的 GSC TXT 记录。
5. 图标、manifest、og.png 的路径，`/sw.js`，以及 `?edu=1` 参数入口。

**可以放心改**：
- 全部 HTML 结构、CSS、JS、视觉设计、游戏引擎、交互；
- title/description/H1 的文案（关键词和 85 页文案见文末复查与 `seo/meta-copy.csv`）；
- 结构化数据（可以加强，比如 VideoGame/FAQ）；
- 静态资源的文件名和缓存策略；
- `/release.json`、`/data/*.json`。

**可以删，但必须 301**：
- 新版不打算保留的类型，比如纪念册 `/keepsake/`、某些指南。（`/ja/alternatives/` 等 8 个同类游戏对比页按 GSC 数据改为原网址保留 200，见文末「2026-11-04 GSC 数据」。）逐条 301 到**同语言里最相近的页面**，不要统一跳到首页，否则 Google 会当成软 404。
- 如果确实要砍掉整种语言，也要按“同页面 → 英文或最近语言的对应页面”逐条 301，并且从其它页面的 hreflang 里删掉这种语言。

## 8. 新站 URL 保留 / 301 方案

1. **路由层面直接沿用旧结构**：`/{lang?}/{section}/{slug?}/`。新的游戏首页就放在原来的 10 个首页 URL 上。新增的功能页（结局图鉴、护照等）用新路径，例如 `/codex/`、`/{lang}/codex/`，不要占用旧路径。
2. **语言范围**：建议新版 MVP **至少保留现在的 10 种语言**（en, zh-cn, ja, ko, zh-tw, es, pt-br, fr, de, ru）的首页和 SEO 内容页。泰语作为新增的第 11 种。如果短期翻译不完：
   - 游戏剧情可以先只出部分语言，但该语言的 URL 必须继续返回 200 和本地化的 SEO 内容，游戏部分回退到英文并给出提示；
   - 或者按方案 3 逐条 301。
   - 不要直接让这些 URL 变成 404。
3. **301 映射表**：在新仓库里维护一份 `redirects.json`（旧路径 → 新路径），构建时生成 Cloudflare `_redirects` 文件。上限是静态 2000 条、动态 100 条，够用。
   - 保留现有 6 条 `/undefined/*`；
   - 新增 `/og.png` → `/public-assets/og.png`；
   - 删除的页面逐条映射，例如 `/{lang}/keepsake/` → `/{lang}/`（如果新版不做纪念册）。
4. **CI 门禁**：把本审计的 urls.csv 当作基准清单。CI 里遍历这 258 个旧 URL，要求每个都是 200（同路径）或者 301 到一个返回 200 的地址，**不允许出现 404**。同时检查 hreflang 是否互相回指、`<html lang>` 是否和路径语言一致。
5. **上线顺序**：
   1. 先部署到预览地址（Cloudflare preview / workers.dev，由黄总上传），在预览里跑一遍门禁和 Lighthouse；
   2. 黄总确认后，切换同一个 Worker 的生产版本（域名和 DNS 都不动，GSC 验证不受影响）；
   3. 当天在 GSC 重新提交 sitemap，并对 10 个首页和重点页面申请“请求编入索引”；
   4. 在 Yandex Webmaster 重新提交；
   5. 建议加上 IndexNow（Bing/Yandex），推送全部 URL；
   6. 之后 4 周内每周看一次 GSC 的“网页”和“效果”报告，重点看 404 和“已抓取未编入”。
6. **sw.js**：新站上线时发布同路径的新 SW。可以先做一个“清缓存 + 自注销”版本，下个版本再注册新 SW。
7. **顺手修掉的现存问题**：
   - ~~6 个首页的 `lang="en"`~~（误读，现网是对的，见文末复查）；
   - ru 国家页（china、nigeria）没翻译的英文 title；
   - 法务页 description 太短；
   - 307 改成 301；
   - yandex 文件 `.html` 直接返回 200；
   - 静态资源用长缓存。

## 9. 主要风险（按严重度）

1. **砍语言**（高）：从 10 种减到 5 种，会删掉约 150 个 URL，包括 ru（有 Yandex 验证、有俄罗斯访客）、de/es/fr/pt-br、zh-tw（推广链接指向它）。
2. **改 URL 不做 301**（中高）：约 18 个以上已收录页面会掉索引，外链指向的 `/ja/`、`/zh-tw/guides/quick-play/` 会变成 404，搜索排名基本清零。
3. **以 main 为基准重写**（中）：main 落后线上 30 个提交，会漏掉 AdSense、作者支持页等现网功能和对应的 URL/配置。
4. **丢了 ads.txt、AdSense meta、GA ID**（中）：广告收入中断，或者统计数据断档。
5. **旧 Service Worker**（中）：老访客可能一直看到旧缓存。
6. **AdSense 重新审核 / 内容变薄**（中低）：新版首页如果是重交互、文字少，搜索和广告审核都会吃亏。每页需要保留一定量的服务端可读文字（现在这套无 JS 也能读的静态文字是优点）。

附件：`urls.csv` 是全部 258 个页面加 17 个特殊地址，每行包含类型、语言、状态码、title、hreflang 数、JSON-LD、是否在搜索中出现、已知外链、优先级和保留/301 建议。

---

## 2026-11-04 复查（下午，北京时间）

只读复查，现网、仓库、Cloudflare、Search Console 都没有改动。现网版本仍是 release.json v1.38.0（`e975c048`）。方法：curl 抓取 sitemap 的 258 页并解析；本机跑 Lighthouse（移动端、模拟限速；PageSpeed API 当时返回 429）；网页搜索看排名、竞品标题和搜索说法；用新版验收脚本 `tools/check-urls.mjs --base https://1in8billion.live` 对现网试跑。原始抓取数据没有放进交接包，结论和数字都写在本报告里。

### A. 现网做得好的

- 258 页全部 200；每页都有指向自己的 canonical（258/258）；hreflang 都能互相回指；`<html lang>` 258/258 正确（旧报告说「6 个首页 lang=en」是误读，已更正）。
- 未知网址返回真 404 并带 `noindex`；www → 裸域、http → https 都是 301；`/support/` 是 noindex。
- 每页 1 个 `<h1>`；JSON-LD 能解析；Lighthouse SEO 分 100；robots.txt、ads.txt 正常。
- 网页搜索里，英文首页排在 "where would I be born simulator game" 第 4、"birth lottery simulator life game browser" 第 5；简中首页在「投胎模拟器 在线」类搜索里第 4（只是网页搜索看到的位置，不是 GSC 数据）。

### B. 现网的问题（按严重度）

| 严重度 | 问题 | 证据 |
|---|---|---|
| 高 | 性能差，影响排名和体验 | Lighthouse 移动端：`/` 性能 23、LCP 7.8 s、CLS 0.827、TBT 690 ms、3.7 MB；`/zh-cn/` 性能 30、LCP 11.3 s、CLS 0.833。LCP 是首屏风景图，CLS 来自首屏区块，广告约占 1.7 s 主线程 |
| 中 | 标题太长、不吸引点击 | 258 个标题里 136 个超过 65 字符（最长 113），89 个宽度超过 80；国家页标题拗口 |
| 中 | 描述长短不一、有机翻痕迹 | 50 个超过 170 字符；法务页极短（`/terms/` 12、`/privacy/` 25、`/about/` 37、`/zh-cn/about/` 12 字符）；en/de/ru 的 replay-links 指南里有 "None"；1 组描述重复；简中描述读起来像机翻 |
| 中 | 首页 `<h1>` 不含关键词 | 如 `/` 是 "One birthplace. A whole new life."，`/zh-cn/` 是「换个出生地，体验另一种人生。」；只有 ja、zh-TW 的 h1 带关键词 |
| 中 | 简中页面显示台湾求助热线；Google 把 zh-TW 的 `<noscript>` 报错文字「遊戲載入失敗…」当成了摘要 | 页面源码 / 搜索结果摘要 |
| 中低 | 29 页没有 JSON-LD；简中面包屑两级是同一个网址 | parsed.json |
| 中低 | 没有 `og:site_name`、`og:locale`、图片宽高/alt、`twitter:image` | 258 页都缺 |
| 低 | sitemap 没有 `lastmod` 和 `xhtml:link`；还有 307；`/og.png` 404；无 HSTS；ru 的 china、nigeria 页 h1 是英文；`/LICENSE` 不在跳转表里 | curl |
| 低 | 薄页 | `<main>` 正文最少的只有 59–68 个词/字（`/ja/guides/`、`/zh-tw/guides/`、`/zh-cn/how-it-works/`…） |

**结论：技术底子（URL、canonical、hreflang、404、跳转）是合格的；不合格的是「吸引用户」那一层：标题和描述太长、像翻译、h1 不回答搜索的问题，加上性能差。** 所以交接包这次主要补文案、搜索意图和验收，而不是改 URL。

### C. 搜索说法调研（2026-11-04 网页搜索）

用户搜的是一个问题，加上「免费 / 不用注册 / 浏览器里玩」。结果页里挤满了名字相近的站（1in8b.life、1in8billion.app、in8b.com、1in8b.dev、1in8b.app、1in8b.game、1in8b.org、1in8b.space、1in8b.world…），很多都自称「官方」。

| 语言 | 用户常用说法 | 结果页里的竞品标题（例） |
|---|---|---|
| en | where would I be born、birth lottery、random birthplace、1 in 8 billion game、what if you were born in another country | thebirthlottery.com「The Birth Lottery: Where Would You Be Born?」；life.kkiritest.com「Next Life: Where Would You Be Born If You Started Over?」；1in8b.life「1 in 8 Billion (1in8b, Official) · Life Simulation Game · Who will you be born as?」 |
| zh-CN | 投胎模拟器、你会出生在哪个国家、重新出生、80亿分之一 | 1in8b.org「80亿分之一投胎模拟器｜抽一个国家，体验另一种人生」；in8b.com「80亿分之一官网｜1in8B 免费人生模拟游戏」 |
| zh-TW | 投胎模擬器、隨機投胎、80億分之1 | quirkquiz「投胎模擬器：你會出生在哪個國家？3 分鐘人生模擬遊戲」；4Gamers 新闻「隨機投胎172國」 |
| ja | 国ガチャ、転生シミュレーター、どの国に生まれる、80億分の1 | 1in8billion.app「国ガチャ｜生まれる国を無料でランダム抽選」；quirkquiz「国ガチャ診断：どの国に生まれる？」 |
| ko | 80억 분의 1、인생 시뮬레이션、무작위/랜덤 출생 | 1in8b.life/ko「80억 분의 1 … 무작위로 태어나 한 번뿐인 삶을 살아보기」；in8b.com「80억 분의 1 게임 \| 1in8B 무료 인생 시뮬레이터」 |
| es | ¿dónde nacerías?、simulador de vida、1 entre 8 mil millones | life.kkiritest.com「Próxima Vida: ¿dónde nacerías si volvieras a empezar?」；1in8blife.org「Simulador de vida de 0 a 100 años gratis: ¿dónde nacerías?」 |
| pt-BR | onde você nasceria、simulador de vida grátis、1 em 8 bilhões | 1in8billion.app「Sorteio do país de nascimento: grátis」 |
| fr | où serais-je né、jeu de simulation de vie、1 sur 8 milliards | 1in8billion.app「Tirage au sort du pays de naissance : gratuit」 |
| de | wo wäre ich geboren、Lebenssimulator、zufälliges Geburtsland、1 von 8 Milliarden | 1in8billion.app「Zufälliges Geburtsland: kostenlos ziehen」 |
| ru | где бы я родился、симулятор жизни、1 из 8 миллиардов | in8b.com「Один из 8 миллиардов — бесплатная игра о жизни」 |
| th | เกมจำลองชีวิต、เกิดแบบสุ่ม、1 ใน 8 พันล้าน | 1in8b.life/th「1 ใน 8 พันล้าน … เกมจำลองชีวิต · เกิดแบบสุ่ม」 |

竞品页面的共同点（也就是用户想马上看到的）：标题里就是问题「你会出生在哪？」；免费、免注册、浏览器里玩；要玩多久；用真实的 UN / 世界银行数据；FAQ（免费吗？准吗？能选国家吗？是预测吗？）；各国出生占比列表。

取舍：
- 「80亿分之一 / 1 in 8 Billion」是 1in8b.life 那款游戏（2026-10-05 发布）的名字，对方的关于页还把 1in8billion.live 列为无关站点。**标题和描述里不用这个名字**，免得被当成蹭名或冒充；我们的域名本身已含 1in8billion。关于页继续写「独立、无隶属关系」。
- zh-CN 首页关键词由「出生彩票」（英文 birth lottery 的直译，搜索结果里没人这么说）改为「投胎模拟器」；ko 由「출생 복권」改为「랜덤 출생」；ja 保留「出生ガチャ」并加上更常见的「国ガチャ」；其他语言保留现网关键词，在前面加上本地说法的问句。
- 不写本版本做不到的数字：MVP 只有 30 个主打国家，所以不写「172 国」，首页描述写「抽到一个国家」，不写「地球上任何地方」。

### D. 标题改前 / 改后（节选，全部 85 页见 `seo/meta-copy.csv`）

| 页面 | 现网 | 新（草稿） |
|---|---|---|
| `/` | Free Birth Lottery Simulator — Live a Life from Birth to Death \| 1in8billion.live（宽 81，没有品牌） | Birth Lottery: Where Would You Be Born? · This One Life \| 1in8billion.live |
| `/zh-cn/` | 免费出生彩票模拟器 — 从出生到死亡的一生 \| 1in8billion.live | 投胎模拟器：你会出生在哪个国家？ · 此生 \| 1in8billion.live |
| `/zh-tw/` | 投胎模擬器線上玩｜免費、免下載的人生遊戲 \| 1in8billion.live | 投胎模擬器：你會出生在哪個國家？ · 此生 \| 1in8billion.live |
| `/ja/` | 出生ガチャ ゲーム無料｜ブラウザで別の人生を体験 \| 1in8billion.live | 出生ガチャ・国ガチャ：どこに生まれる？ · This One Life \| 1in8billion.live |
| `/es/` | Simulador gratuito de lotería de nacimiento: vive una vida desde el nacimiento hasta la muerte \| 1in8billion.live（113 字符） | ¿Dónde nacerías? Lotería de nacimiento · This One Life \| 1in8billion.live |
| `/de/` | Geburtslotterie – Ein anderes Leben kostenlos erleben \| 1in8billion.live | Wo wärst du geboren? Die Geburtslotterie · This One Life \| 1in8billion.live |
| `/about/` | About this independent life simulator \| 1in8billion.live（描述 37 字符） | How It Works: Birth Odds, Data & FAQ · This One Life \| 1in8billion.live |
| `/zh-cn/about/` | 关于这个独立的生活模拟器 \| 1in8billion.live（描述 12 字符） | 玩法说明：出生概率怎么算、数据从哪来 · 此生 \| 1in8billion.live |

规则：问句或卖点放在最前面（前半句宽度 ≤ 50，中日韩字算 2），整句宽度 ≤ 80；描述拉丁/西里尔文 ≤ 160 字符（文案都 ≤ 155），中日韩 ≤ 100 字，泰文 ≤ 170 个码位。所有行都标了「草稿，待审核」。

### E. 交接包里因此改了什么

- 新建 `seo/meta-copy.csv`：当时 77 行（GSC 补充后为 85 行），包括标题、描述、首页 h1、首页关键词、审核状态。
- AGENTS.md §10.1 改为「以 meta-copy.csv 为准」，并附关键词表和理由；新增 §10.2a「每类页面的搜索意图」，内容包括：首屏回答问题；首页和关于页有可见 FAQ；每页都链到 /play/；图鉴和护照的空状态；国家信息只用有出处的数据。§10.4 补充两条：FAQPage 只写页面上看得到的问题；`/play/` 可用 `VideoGame` + `WebApplication`，不写评分，也不写价格。
- `tools/check-urls.mjs`：
  - 离线：校验 meta-copy.csv，包括行数、唯一性、长度、品牌和关键词。
  - 在线：页面的标题和描述必须与 CSV 一致；首页 h1 含关键词；首页和关于页要有 FAQPage，且问题在 `<main>` 里可见；除 /play/ 外每页 `<main>` 都有指向 /play/ 的链接。
- `tools/check-urls-selftest.mjs`：模拟站加到 8 个故意缺陷，自测结果 PASS（之后加到 12 个缺陷和 3 个离线篡改测试，见下文 GSC 一节）。
- `seo/urls.csv`：只改了 html_lang 一列的 7 行（更正误读）。

### F. 需要黄总或线上处理的（只列出，不在本次做）

1. 现网的标题、描述、h1 要等新站上线才改；如果想先改现网，需要黄总确认。
2. 性能（首屏图、CLS）问题，新站按 AGENTS.md §10.5 处理。
3. 简中页的求助热线、zh-TW 的 noscript 文案、ru 两页的英文 h1：新站会修；现网要不要先修，由黄总定。
4. HSTS 和 Cloudflare「Always Use HTTPS」：默认不动。
5. 上线后的工作：
   - GSC 重新提交 sitemap，并对主要页面「请求编入索引」；
   - 每周看一次「网页」报告里的软 404；
   - 在 Bing Webmaster 从 GSC 导入网站，并开通 IndexNow；
   - 在 Yandex 重新提交。
6. 文案审核：en、zh-CN、zh-TW 由黄总看，其余语言由母语者看，泰语关键词也要确认；另外，是否去掉标题末尾的 `| 1in8billion.live`，由黄总定。

## 2026-11-04 GSC 数据（下午，北京时间）

**数据窗口只有约 2 周（2026-10-19 至 2026-11-01）**，展示量小，排名波动大，只用来判断方向。原始数字见 `seo/gsc-2026-11-04.md`（资源 `sc-domain:1in8billion.live`）。全站 365 次点击、6,540 次展示、CTR 5.6 %、平均排名 8.3、406 个查询。

### G1. 数据说明了什么

1. **同类游戏对比页是主要流量页**：`/alternatives/1in8b/` 29 次点击（排名 4.7）、`/ja/alternatives/` 24 次（CTR 38.1 %）+ http 版 14 次、`/fr/alternatives/1in8b/` 5 次。日语搜索「80億分の1 似たゲーム」排名 5.5。原方案把它们 301 到首页，会丢掉这些流量。→ **8 个对比页全部原网址保留 200**，内容改写成如实对比。
2. **最大的单个查询是「1 sur 8 milliard」**（24 次点击，CTR 41.4 %，排名 4.4），落在 `/fr/`。俄语「1in8b life на русском」「1 из 8 миллиардов」也有点击。→ 竞品名只放在对比页的标题里；首页保留看得见的独立声明，点名 1in8b.life 并链到对比页，保持相关性。
3. **zh-CN**：「出生彩票」和「投胎」0 次展示，「人生模拟器」1 次（排名 44）。→ 主关键词维持「投胎模拟器」（行业说法，证据来自网页搜索），副关键词「人生模拟器」写进描述。
4. **ko**：「출생 시뮬레이터」3 次展示、排名 6.7，是唯一有排名的类目词；「복권 / 랜덤」0 次。→ 主关键词改为「출생 시뮬레이터」，副关键词「랜덤 출생; 인생 시뮬레이터」。
5. **zh-TW**：「人生模擬器」5 次展示、排名 19。→ 副关键词「人生模擬器」写进描述，主关键词不变。
6. **ja**：「出生ガチャ」排名约 5–6。→ 维持「出生ガチャ」。
7. **高流量旧网址的去向**：`/guides/`（10 / 424）→ `/play/`、`/ru/guides/` → `/ru/play/`、`/how-it-works/`（9 / 218）→ `/about/`、`/fr/how-it-works/` → `/fr/about/`。这 4 个失去了专属落地页，内容分别由 `/play/` 和 `/about/` 的 H2 区块承接；`/guides/` 已预留，以后有 ≥ 3 篇指南时可以在原网址收回（`docs/SEO-LAYOUT-FINAL.md` §1.3）。`/fr/`、`/ru/`、`/about/` 原网址保留 200。
8. **http 版网址有流量**（`http://…/fr/` 14 次、`/ja/alternatives/` 14 次）。2026-11-04 用外部检测（hackertarget httpheaders）实测：http 和 www 都是一次 301 到 `https://1in8billion.live` 同一路径，然后 200。只有不带斜杠的 http 地址是两跳（301 → https，再 307 → 带斜杠），新站的规范化 301 规则会把 307 换掉。

### G2. 交接包里因此改了什么

- `seo/redirects-map.csv` / `redirects.json` / `_redirects.draft`：8 个对比页由 301 改为 200；`choosing-a-life-simulator` 指南改为 301 到同语言对比页（ko 和 zh-tw 没有对比页，仍到首页）。合计 275 行，258 个页面 = 39 个 200 + 219 个 301，843 条规则，新站 85 页。
- `seo/meta-copy.csv`：85 行，新增 `secondary_keywords` 一列；8 行对比页文案；ko 首页改为「출생 시뮬레이터」。
- `docs/SEO-LAYOUT-FINAL.md`（新，冻结）+ `seo/layout-final.json` + `seo/country-slugs.csv`：最终网址清单、预留模式、索引规则。
- `tools/check-urls.mjs`：按 hreflang 分组检查（核心页面 12 条，对比页 9 条）；执行冻结清单；sitemap 改为 index + 11 个语言 sitemap；robots.txt 逐字检查；检查禁止路径和内链；新增 `--origins-301` 检查 http 和 www 一次 301。
- `tools/check-urls-selftest.mjs`：12 个缺陷 → 15 行失败，另有 3 个离线篡改测试。
- AGENTS.md §5、§9、§10、§13、§14，CHECKLIST，README，`docs/方案.md` 同步更新。

### G3. 需要黄总处理的（只列出，不在本次做）

1. Cloudflare「Always Use HTTPS」和 www → apex 规则保持开启（现在是对的，不要关）。
2. 上线后在 GSC 重新提交 `/sitemap.xml`（它会变成 sitemap index，地址不变），并对 85 页中的重点页面「请求编入索引」。
3. 对比页的竞品事实要在发布当天重新核对（价格、时长、语言），ru 对比页要母语审校。
4. 可选：给 zh-tw、ko、th 加对比页（预留 `/{p}/alternatives/1in8b/`）。
5. 可选：Cloudflare Bulk Redirects，让旧网址的 http 版也只有一跳。
6. 数据窗口只有 2 周，建议上线 4 周后再看一次 GSC，再决定是否调整关键词。
