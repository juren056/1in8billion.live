# 1in8billion.live 上线验收报告（ui-v4 重写版）

- 检查时间：2026-11-05 07:20–08:05（北京时间）
- 方式：只读。只做了 HTTP GET/HEAD、只读查看 GitHub、在本机跑 Playwright、Lighthouse 和脚本。线上没有任何改动。
- 对照依据：`/workspace/1in8billion-codex-handoff-build/1in8billion-codex-handoff/`（AGENTS.md、docs/方案.md、seo/meta-copy.csv、design/、images/key-screens/）
- 证据目录：`/workspace/live-audit-20261105/`
  - `check-urls-run*.txt`
  - `pages/`（85 个页面的 HTML）
  - `assets-live/`
  - `headers.txt`
  - `screenshots/`
  - `design-compare/`
  - `lighthouse/`
  - `pw-*.json`
- 本机限制：本机出口代理对所有 `http://` 请求都返回 500，这是本机的问题，和网站无关。所以 gate 的 http 来源检查在本机算 FAIL。http 改用外部服务 hackertarget 抽查（见 `http-sample.txt`），结果全部正常。

## 总结论：**有条件通过（可以继续上线运行，3 项必须修）**

| 统计 | 数量 |
|---|---|
| 检查大项 | 10 |
| PASS | 6（第 2、3、4、6、7、8 项的主体） |
| 部分 FAIL | 4（第 1、5/9、8、10 项各有问题） |
| 必须修 | 3（1 项需要黄总本人操作，2 项交给 Codex） |
| 建议修 | 12 |
| 可接受 | 8 |

所有 FAIL 都在 08:00 前后用 curl 和 Playwright 重新查过一遍，结果一致。

---

## 1. 线上版本 / commit 与仓库 —— **FAIL（必须修，需黄总本人操作）**

- `https://1in8billion.live/release.json` 返回 `{"version":"2.0.0","revision":"c03ba12c3a91d82501b67f104c76f4359c029cc8"}`。
- GitHub 上找不到 c03ba12（接口返回 422 "No commit found"）。
  - 分支 `main` = 2f2e2f05（2026-10-26）。
  - 分支 `codex/playback-ux` = 7014eafb。
  - 没有 PR，也没有 rewrite/v2 分支。
- 结论：线上跑的是一个只在本地、从没推送过的 commit，rewrite/v2 没有合并。风险是以后只要从 GitHub 再部署一次，就会把整个重写版回滚掉。
- 处理（需黄总本人操作，Codex 不做）：把本地 `rewrite/v2` 推送到 GitHub，开 PR，合并进 main，然后核对 release.json 里的 revision 能在 GitHub 上查到。

## 2. 85 个固定网址 SEO —— **PASS（另有 1 项必须修）**

- gate 命令：`tools/check-urls.mjs --base https://1in8billion.live --origins-301 https://www.1in8billion.live`，共 1306 项检查，结果 **PASS**（见 `check-urls-run3-https.txt`）。以下各项全部通过：
  - 85 个页面都是 200
  - title 格式 `{hook} · {brand} | 1in8billion.live`；「此生」只出现在 15 个 zh-CN/zh-TW 页面
  - description、canonical、hreflang（核心页 12 条、对比页 9 条，都带 x-default）
  - html lang、单个 H1、OG/Twitter 标签（og.png）、JSON-LD 有效、和 meta-copy.csv 的 85 行一致
- 自己脚本补查（见 `pages-analysis.json`）：
  - 非中文页面里没有「此生」
  - 没有 emoji、没有占位数字、没有台湾求助热线
  - 85 个页面都带 icon、manifest、theme-color
- **FAIL（必须修，SEO）：图鉴页和护照页的 H1 是计数占位符，共 22 页。**
  - 涉及 `/{lang}/codex/` 和 `/{lang}/passport/`，11 种语言各 2 页。
  - 服务端输出的 H1 例如：
    - `/codex/` → `<h1 class="cx-h">— / 30 · Birthplaces</h1>`
    - `/zh-cn/passport/` → `<h1 class="pp-h">— 本护照 · — 枚章 · — 个出生地</h1>`
    - `/ja/codex/` → `— / 30 · 出生地`
  - Google 抓到的 H1 是一串破折号。gate 没发现，是因为「—」不在它的占位符名单里。08:00 复查，问题仍在。
  - Codex 修复指令：
    > 在本地分支 rewrite/v2 修改 codex 和 passport 页面模板：服务端 H1 改成描述性的本地化标题（如 en「Endings Codex」/「Life Passport」，zh-CN「结局图鉴」/「人生护照」，其余语言用 i18n 现有词条）。把「n / 30 · …」「n 本护照 · …」计数移到 H1 下方的 `<p class="cx-count">`/`<p class="pp-count">`，由 JS 填数，服务端默认显示不带数字的句子。同时在 tools/check-urls.mjs 的占位符检测里把「—」「— /」也算作失败。npm run build && npm test && node tools/check-urls.mjs（离线部分）全部通过后在本地 commit。不要 push，不要部署。

## 3. 301 跳转 / http→https / 404 —— **PASS**

- 843 条旧网址跳转：都是一跳 301 到目标（gate）。www→apex 也是一跳。
- 外部抽查 http：`http://1in8billion.live/`、`/guides/`、`/alternatives/1in8b/`、`/sitemap.xml`、`http://www.1in8billion.live/ja/` 都是一跳 301 到 https apex 的同一路径。
  - 两跳的情况都在规则允许内：
    - `http://…/guides` 先到 https 同一路径，再跳 `/play/`（文档写明的例外）
    - `http://www…/countries/japan/` 先到 https 同一路径，再跳 `/play/?country=japan`
- 不存在的网址返回真 404，例如 `/zh-cn/nope-xyz/` 是 404 并显示 404 页面；handoff 里的文件和禁止路径也都是 404（gate）。

## 4. Sitemap / robots —— **PASS**

- `sitemap.xml` 是 sitemap 索引，下面 11 个语言 sitemap，覆盖全部 85 个网址。
- robots.txt 和规范逐字节一致：`User-agent: *\nAllow: /\n\nSitemap: https://1in8billion.live/sitemap.xml\n`
- 建议修（低）：所有 lastmod 都是同一个时间 2026-11-05T02:02:57+08:00（构建时间）。建议改成内容真实修改的日期。
  - Codex 修复指令：
    > 本地 rewrite/v2：sitemap 生成时 lastmod 取该页内容源文件的 git 最后提交日期（无法取得时省略 lastmod），本地 commit，不 push 不部署。

## 5. GA4 / AdSense / ads.txt / 赞助 / 图标 / manifest / 声音 —— **PASS（缓存问题见第 9 项）**

- GA4 G-NKD2PNDL3P、Clarity、AdSense meta 和脚本都在（gate）；ads.txt 内容正确。
- Stripe：`/api/support/health` 返回 `{"enabled":true,"currency":"usd","minimum":50,"mode":"live"}`。
  - `/support/` 301 到 `/about/`，按方案页面上没有支付界面，有 mailto:support@1in8billion.live。
  - 没有发起支付。`/api/keepsake/health` 显示 checkout:false。
- 图标 V1 星尘细线：`public-assets/` 里全部图标、favicon.ico、manifest.json、og.png 都和 handoff 里 `design/icons/` 的文件**逐字节一致**。
- 声音：线上 `sound-v2.*.js` 和 `design/sound/sound-v2.js` 逐字节一致。
  - 首次手势前 AudioContext 数为 0，手势后为 1。
  - 默认 music 0.5、sfx 0.8；柔和和声音开关都在。
  - zh-cn 完整模式、en 速览、th 速览三次实测结果都一样。

## 6. 游戏实测（Playwright）—— **PASS**

| 路线 | 视口 | 步数 | 控制台错误 | 4xx/5xx 请求 | 结果 |
|---|---|---|---|---|---|
| /play/ 速览 | 390 | 19 | 0 | 0 | 走到结局，写入护照（1 生 9 章） |
| /zh-cn/play/ 完整 7 章 | 1280 | 69 | 0 | 0 | 走到结局，图鉴和护照都更新 |
| /th/play/ 速览 | 1280 | 19 | 0 | 0 | 走到结局；lang="th"，`data-story-fallback="1"`，故事用英文并有提示（符合方案） |
| 设计对比用 zh-cn 完整 7 章 + 速览 | 390@2x 与 1280 | 70 / 69 | 0 | 0 | 走到结局 |

- 另外 17 个页面在 1280 和 390 两个宽度下都没有横向滚动，也没有控制台错误。`/?edu=1` 会显示课堂模式提示。
- 截图：
  - `screenshots/*.png`
  - `screenshots/flow-*.png`
  - `design-compare/live-steps/*.png`

## 7. Lighthouse 移动端 —— **PASS（大幅提升）**

| 页面 | 跑法 | Performance | LCP | TBT | CLS | 最佳实践 | SEO | 无障碍 |
|---|---|---|---|---|---|---|---|---|
| 旧站基线 `/` | — | 23 | 7.8 s | — | 0.83 | — | — | — |
| `/` | 原样上线 | **81** | 2.5 s | 450 ms | 0 | 58 | 100 | 100 |
| `/` | 屏蔽第三方 | **100** | 1.0 s | 40 ms | 0 | 100 | 100 | 100 |
| `/zh-cn/` | 原样上线 | **85** | 1.1 s | 580 ms | 0 | 77 | 100 | 100 |
| `/zh-cn/` | 屏蔽第三方 | **100** | 1.1 s | 40 ms | 0 | 100 | 100 | 100 |
| `/play/` | 原样上线 | **96** | 1.0 s | 230 ms | 0 | 73 | 100 | 100 |
| `/play/` | 屏蔽第三方 | **100** | 0.9 s | 0 ms | 0 | 100 | 100 | 100 |

- §13.3 的目标全部达到：屏蔽第三方时 ≥90、LCP ≤2.5 s、TBT ≤200 ms；两种跑法 CLS 都 ≤0.05。
- 原样上线时 TBT 和最佳实践的扣分全部来自 AdSense/GA 等第三方：third-party-cookies、deprecations、inspector-issues。属于可接受范围。
- 报告文件：`lighthouse/*.json`

## 8. 8 个对比页 —— **PASS（200 / sitemap / 链接正常），内容 建议修**

- 8 个对比页都是 200，hreflang 9 条，都在 sitemap 里。
- 内容和 `seo/alternatives-facts-2026-11-04.md` 对照后，缺少这些（例如 `/alternatives/1in8b/`，08:00 复查结果相同）：
  1. 没有「语言数」对比（1in8b.life 19 种、1in8b.app 15 种、本站 11 种 UI）。现在只写了 "Check its own page for current pricing and languages"。
  2. 没有 1in8b.app 的 keepsake 价格 US$3.99（事实文件里已经核实过）。
  3. 没有年龄提示 15+。
  4. 没有「在哪里玩」的 FAQ。
  5. 关系声明只写了 "Not affiliated with 1in8b.life"。事实文件要求写「与两者都无关联」。
- Codex 修复指令：
  > 本地 rewrite/v2：按 seo/alternatives-facts-2026-11-04.md 在 8 个对比页的对比部分补一张三列对比表（节奏、出生抽取、数据、价格/账号含 1in8b.app keepsake US$3.99（注明 2026-11-04 核实）、语言数 19/15/11、年龄提示 15+、关系），独立声明改为「与 1in8b.life 和 1in8b.app 均无关联」，并加一条「在哪里玩」FAQ（同时写入 FAQPage JSON-LD）。9 种语言都要本地化；ja 页把「約30分.」改为「約30分。」。build + test 通过后本地 commit，不 push 不部署。
- 建议修：对比页（8 页）和 404 页的面包屑最后一节用了整个 `<title>`。
  - 例如 `此生 / 类似《80亿分之一》的游戏：同类人生模拟器对比 · 此生 | 1in8billion.live`
  - Codex 修复指令：
    > 面包屑末节改用页面 H1 或短标题字段，不要用 title；BreadcrumbList JSON-LD 的 name 同步修改。本地 commit，不 push 不部署。

## 9. 安全头 / 缓存 / 压缩 —— **部分 FAIL**

- PASS：
  - 用了 br 压缩。
  - 有 `X-Content-Type-Options: nosniff`、Referrer-Policy、Permissions-Policy。
  - 体积都在预算内：HTML 最大 13.9 KB gzip（/ru/）；首页 JS 约 8.5 KB，游玩页约 45 KB（含声音）；CSS 15.8 KB，codex.css 17.9 KB。
- **FAIL（必须修，违反 §10.6）：缓存头冲突**（`headers.txt`，08:00 复查结果相同）。
  - `/assets/site.d18d069ad1f8.css` → `cache-control: public, max-age=0, must-revalidate, public, max-age=31536000, immutable`
  - `/public-assets/og.png` → `cache-control: public, max-age=0, must-revalidate, public, max-age=86400`
  - 原因：`_headers` 里 `/*` 的 HTML 规则和 `/assets/*` 的规则叠加了。浏览器取第一个 max-age=0，所以每次回访都要重新验证带哈希的静态文件。
  - Lighthouse 没有报这个问题，因为它取的是最后一个值，但实际浏览器行为不符合 §10.6。
  - Codex 修复指令：
    > 本地 rewrite/v2：修改生成 `_headers` 的脚本。不要再对 `/*` 设 Cache-Control；改为对 HTML 路径（`/`、`/*/`、`/{lang}/…/`）或在 `/assets/*`、`/public-assets/og.png`、no-cache 各块里先写 `! Cache-Control` 再写各自的值（Cloudflare _headers 的 detach 语法），保证每个响应只有一条 Cache-Control。给 tools/check-urls.mjs 加一条检查：Cache-Control 头里 max-age 只能出现一次，/assets/* 必须是 `public, max-age=31536000, immutable`。本地 commit，不 push 不部署。
- 建议修（黄总决定）：没有 CSP 和 X-Frame-Options（或 `frame-ancestors`）。HSTS 按 §10.6 由黄总决定，现在不加是对的。
  - Codex 修复指令（如果黄总同意）：
    > 在 `_headers` 的 `/*` 加 `X-Frame-Options: SAMEORIGIN`，以及仅 report-only 的 `Content-Security-Policy-Report-Only`（允许 self、googletagmanager、google-analytics、googlesyndication、doubleclick、clarity、static.cloudflareinsights.com）。本地 commit，不 push 不部署。

## 10. 设计稿对比（线上 vs ui-v4 设计稿）

- 设计稿：`images/key-screens/*.png`（桌面 1280×800，手机 780×1688 也就是 390×844 @2x）。
- 线上截图用了同样的视口：1280×800 @1x，390×844 @2x，zh-CN。
- 左右对比图在 `/workspace/live-audit-20261105/design-compare/`：
  - `01-home-{desktop,mobile}.png`
  - `02-birth-reveal-…`
  - `03-chapter-title-…`
  - `04-chapter-reader-…`
  - `05-chapter-hook-…`
  - `06-ending-…`
  - `07-codex-…`
  - `08-passport-…`
  - `08b-passport-stamps-…`
- 线上原始截图在 `design-compare/live-steps/`，包括 about、alternatives、404、support 和全流程每一步。
- 令牌：设计稿 `design/ui-v4/css/tokens.css` 共 56 个变量，线上 site.css 全部一致。差异只在 reduced-motion 下的时长覆盖，这本来就是设计要求。字体栈和原型一样（Noto Serif CJK SC / Instrument Serif / Inter / DM Mono，不加载网络字体）。
- 品牌：zh 页面用「此生」，其他语言用「This One Life」，符合要求。V1 图标、favicon、og.png 逐字节一致。顶栏是纯文字胶囊（护照 / 柔和 / 声音），和原型一样。

### 每页匹配结论

| 页面 | 结论 | 主要差异 |
|---|---|---|
| 首页 | **基本一致** | 城市名没有本地化；地球上没有高亮出生点 |
| 出生揭晓 | **基本一致** | 城市名没有本地化（Enugu）；第 3 张卡配图和文字对不上 |
| 章首标题卡 | **一致** | 无 |
| 章节读页 | **基本一致** | 顶栏没有年龄（如「14 岁」）；数据来源脚注只在部分页出现 |
| 章末钩子 | **一致** | 只有文案不同（设计稿是示意数据） |
| 结局 / 分享海报 | **基本一致** | 动画结束（约 4.8 s）后和设计稿一致；海报缺少挑战链接和画幅切换 |
| 图鉴 | **部分一致** | 缺少地区统计、页签计数、稀有度计数；H1 是占位（见第 2 项） |
| 护照 | **基本一致** | 印章地名只用国家代码；桌面版标题对齐有问题；底部操作栏遮住内容 |
| 游玩页大厅 | **部分一致** | 1280 宽度下模式胶囊靠左，没有居中 |
| 关于 / 对比 | 无设计稿，按方案结构 **一致** | 关于页小标题重复；对比页面包屑 |
| support / 国家页 / guides | 按方案合并：support→about、国家页→`/play/?country=`，**一致** | — |
| 404 | 无设计稿，**可接受** | 所有语言都显示英文 404 |
| 手机端整体 | **基本一致** | 无横向滚动，触控区够大 |

### 差异明细

1. **建议修：城市名没有本地化。**
   - zh-CN 页面出现 Chicago、Busan、Enugu、Pune、Yogyakarta；ja 页面出现 Kyoto；zh-CN 首页轮播出现繁体「臺中」。
   - 设计稿首页写的是「拉各斯」。
   - Codex 修复指令：
     > 本地 rewrite/v2：给 30 个出生地的城市数据加 `name_i18n`（11 种语言；zh-CN 用简体，zh-TW 用繁体），首页轮播、出生揭晓、海报、护照、图鉴统一用本地化名称，缺失时退回英文。加测试：zh-cn 渲染结果里不得出现拉丁字母城市名。本地 commit，不 push 不部署。
2. **建议修：首页地球上没有出生地高亮光点。** 设计稿 01-home 里城市位置有金色光晕。
   - Codex 修复指令：
     > 在首页星尘地球上，按当前轮播城市的经纬度画金色高亮点（--c-choice，带呼吸动画，reduced-motion 下静止）。本地 commit。
3. **建议修：出生揭晓第 3 张卡配图不对。** 文字是「留下的物件 · 一本红色笔记本」，配图却是收入柱状图。
   - Codex 修复指令：
     > 第 3 张卡按卡片类型选图，「物件」类用物件插图（design/ui-v4/media 里的物件图或简单线稿），柱状图只用于收入档位。本地 commit。
4. **建议修：读页顶栏没有当前年龄。** 设计稿 04 在顶栏右侧显示「14 岁」（--c-choice）。
   - Codex 修复指令：
     > 读页顶栏加 `<span class="age">` 显示当前年龄或年龄段，11 种语言本地化。本地 commit。
5. **可接受：首页「今日同命 · 12,408 人」改成了「图鉴 · 翻开结局图鉴」。** 设计稿里是示意数字，按 §11 不能编造数字，现在的做法正确。
6. **可接受：结局动画中途的星座阶段是交叉网格，和「63 颗星依次点亮成星座」的感觉有差距。** 动画结束后的海报和设计稿一致（`live-steps/390-qend-1s/3s/6s.png`）。
   - 可选修：星座阶段只连相邻年份的点，避免交叉线。
7. **建议修：分享海报缺少「你会活成谁？同一开局挑战 → 链接」和 9:16 / 1:1 画幅切换。** 线上只显示「9:16 · PNG」。
   - Codex 修复指令：
     > 海报底部加同一开局链接（`?seed=` 短链，无追踪参数），海报下方加 9:16 / 1:1 切换（1:1 复用同一绘制函数）。本地 commit。
8. **建议修：图鉴页信息密度比设计稿低。**
   - 缺少地区统计（南亚 1/8 …）、页签计数（结局 1/12、人物 7/11、丝线 1/24）、国家胶囊上的「1 / 12」计数、稀有度计数（常见 / 少见 / 稀有 / 传说）。
   - 手机端统计卡里还重复显示了一行「国家与地区」。
   - 已解锁结局的配图复用了家人插图。
   - Codex 修复指令：
     > 按 images/key-screens/07-codex-* 和 images/ui-v4-screens/15a–15i 补上页签计数、国家胶囊计数、当前国家的稀有度计数和地区统计；删除统计卡里重复的「国家与地区」；当前出生国家的胶囊要选中并排在第一位。本地 commit。
9. **建议修：护照页问题。**
   - 1280 宽度下 kicker「人生护照」左对齐（x=120，标题是居中的）。
   - 「翻开结局图鉴」链接横跨整个宽度（设计稿是紧凑胶囊）。
   - 底部固定操作栏（开始此生 / 图鉴）遮住了护照卡底部和「▶ 关于」（见 `live-steps/1280-passport.png`），违反设计系统 §3「内容区留 148px padding-bottom」。
   - 印章副标题只有国家代码 NGA / IDN，设计稿是城市名加事件名。
   - Codex 修复指令：
     > 护照页 `.pp-k` 居中；图鉴链接改为 inline-flex 胶囊；`main` 加 `padding-bottom: 148px`（等于底栏高度）；印章副标题用城市本地化名或章节事件名。本地 commit。
10. **建议修：游玩页大厅模式胶囊没对齐。** 1280 宽度下「完整 / 速览」胶囊在 x=24–345，而 H1 和开始按钮居中（x=460–820）。en、zh-cn、th 都一样，08:00 复查结果相同。
    - Codex 修复指令：
      > 游玩页大厅的模式切换容器加 `justify-content:center; margin-inline:auto`，与首页一致；加一张 1280 截图回归。本地 commit。
11. **建议修：主导航和语言切换藏在「声音」下拉菜单里。** §5 / 方案要求 4 个导航项加语言切换，现在很难找到。
    - Codex 修复指令：
      > 把主导航（游玩 / 图鉴 / 护照 / 关于）和语言切换移出 Sound `<details>`：桌面放顶栏，手机放页脚或单独的菜单按钮；声音菜单里只保留音乐 / 音效开关。本地 commit。
12. **建议修：关于页小标题重复。** 「数据来源与方法 / Sources and method」和「开始之前 / Before you begin」各出现两次。
    - Codex 修复指令：
      > 合并重复的段落，保证每个 H2 只出现一次。本地 commit。
13. **建议修：复数语法。** 例如 en 的「1 passports · 1 birthplaces」。
    - Codex 修复指令：
      > 计数文案改用 Intl.PluralRules 选择单复数词条。本地 commit。
14. **可接受：404 页面不管什么语言前缀都显示英文。** 例如 `/zh-cn/nope-xyz/` 返回 lang="en"、「Page not found · This One Life」。
    - 可选修：Worker 按路径前缀返回对应语言的 404 页面（状态码仍然是 404）。
15. **可接受：zh 页面 og:image:alt 写「此生 · 1in8billion.live」，但 og.png 图上是英文。** og.png 和设计 V1 逐字节一致。
16. **可接受：章首标题和章末钩子的文案和设计稿不同。** 设计稿用的是示意文案，版式、字号、颜色、按钮位置都一致。

---

## 必须修清单（按优先级）

1. **推送并合并 rewrite/v2**（需黄总本人操作）：c03ba12 不在 GitHub 上。
2. **缓存头冲突**：`/assets/*` 和 og.png 出现两条 max-age（Codex 改 `_headers` 生成脚本）。
3. **22 个图鉴页和护照页的 H1 是「—」占位**（Codex 改模板和 gate）。

## 黄总本人要做的事（Codex 不做）

- 推送 `rewrite/v2`，开 PR，合并进 main。
- 决定要不要加 HSTS、CSP、X-Frame-Options。
- 在 GSC 重新提交 `https://1in8billion.live/sitemap.xml`，同时运行 IndexNow 脚本。
- 修复上线后，再跑一次 `node tools/check-urls.mjs --base https://1in8billion.live --origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live`，要在正常网络下跑（本机代理会让 http 请求返回 500）。

所有 Codex 修复都只在本地分支 rewrite/v2 上做，在本地 commit，**不要 push，不要部署**。
