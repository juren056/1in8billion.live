# 1in8billion.live 第二轮复查报告

- 复查时间：2026-11-05 09:40–10:10（北京时间）
- 方式：**只读**。只用了 HTTP GET/HEAD、GitHub 只读接口、本机 Playwright 和 Lighthouse。没有部署、push、写 PR 评论，也没有改 Cloudflare 或 GSC。
- 证据目录：`/workspace/live-audit-20261105/round2/`
- 每个新问题都复测了两次，结果一致才写进来。有些问题第二次没复现，已经排除，见第 6 节。

## 总结论：**有条件通过。必须修剩 1 项（要黄总本人操作），新发现 8 项建议修，没有新的必须修**

| 项目 | 数量 |
|---|---|
| 第一轮必须修 3 项 | 已修复 2 项，未修复 1 项（线上版本不在 GitHub 上，风险比上一轮更大） |
| 第一轮建议修和设计差异 | 已修复 14 项，部分修复 2 项，未修复 2 项（其中 1 项由黄总决定） |
| 本轮新问题 | 必须修 0 项；建议修 8 项；可接受 9 项 |
| URL 门禁 `check-urls.mjs` | **PASS**：在线 1306 项检查全部通过，`www` 跳转也正常 |
| 85 页 × 5 种宽度（360/390/768/1280/1440），共 425 次渲染 | 横向滚动 0；超出视口 0；缺 alt 0；4xx 0；http:// 请求 0 |
| 内部链接 | 427 个不重复链接，全部直接返回 200，没有经过跳转的链接，也没有 http:// 链接 |
| Lighthouse 无障碍和 SEO | 4 类页面都是 100 / 100 |

---

## 1. 08:00 之后线上有什么变化

- **08:45 左右重新部署了一次。** 证据：sitemap 的 lastmod 是 `2026-11-05T08:45:41+08:00`，资源哈希也全部换了（`assets-0800.txt` 对比 `assets-now.txt`）。
  - css：`site.d18d069ad1f8.css` → `site.7ad29f6629d2.css`
  - js：game / shell / globe / collection / countries 全部换新
- `release.json` 里的 revision 现在是 **`6b7db850fc77bf55789ad771e2e5abc27085c058`**。
- 10:08 在 GitHub 上复查（`juren056/1in8billion.live`）：
  - 只有两个分支：`main=2f2e2f05` 和 `codex/playback-ux=7014eafb`
  - **没有 `rewrite/v2` 分支，也没有任何 PR**
  - 用 get_commit 查 6b7db85，GitHub 返回 422 "No commit found"
- **结论：** 这次部署又是用本地没有 push 的代码直接发上去的。线上代码现在和 GitHub 差了两个版本（c03ba12 → 6b7db85）。如果这台电脑出问题，线上代码就找不回来了。

## 2. 第一轮问题逐条复查

### 2.1 必须修

| # | 问题 | 状态 | 证据 |
|---|---|---|---|
| 1 | 线上 commit 不在 GitHub | **未修复（风险更大）** | 见第 1 节 |
| 2 | `/assets/*` 和 og.png 缓存头冲突 | **已修复** | css 返回 `public, max-age=31536000, immutable`；og.png 返回 `public, max-age=86400`；HTML 返回 `public, max-age=0, must-revalidate`（`hdr-*.txt`） |
| 3 | 图鉴页和护照页 H1 是「—」占位 | **已修复** | 22 页都有真实标题，例如「结局图鉴」「人生护照」「結局圖鑑」「結末図鑑」「결말 도감」「Endings Codex」「Life Passport」（`static.json`） |

### 2.2 建议修和设计差异

| # | 问题 | 状态 | 证据 |
|---|---|---|---|
| 4 | sitemap 的 lastmod 都是同一个时间 | **未修复** | 索引里 11 条、sitemap-en 里 8 条，全部是 `08:45:41+08:00`，也就是构建时间 |
| 8a | 对比页和 404 页面包屑用了整个 title | **已修复** | 0 页还有这个问题 |
| 8b | 对比页事实内容 | **已修复** | 有对比表：节奏、出生抽取、数据、价格（US$3.99，2026-11-04 核实）、语言数 19/15/11、15+ 年龄，并写明和另两站无关联，还有 FAQ。剩一处小问题，见新问题 N7 |
| 9 | 没有 CSP / X-Frame-Options | **未修复（黄总决定）** | 响应头只有 permissions-policy、referrer-policy 和 nosniff |
| D1 | 城市名没有本地化 | **已修复** | zh-cn 显示「浦那 · 印度」「达累斯萨拉姆」「拉合尔」「芝加哥」；ja 显示「プネー」「キンシャサ」；zh-cn 首页渲染文字里没有拉丁字母城市名（`render/design.json`） |
| D2 | 首页地球没有出生地高亮点 | **已修复** | 有金色光晕和圆环（`shots/d-zhcn-home-1280.png`） |
| D3 | 出生揭晓第 3 张卡配图不对 | **已修复** | 「留下的物件」换成了铃铛图标（`shots/fallback-ja-birth.png`） |
| D4 | 读页顶栏没有年龄 | **已修复** | 顶栏显示「此生 14年」（`shots/life-zh-cn-end.png`） |
| D7 | 海报没有挑战链接和 1:1 | **已修复** | 有 9:16 / 1:1 切换和 `?seed=` 挑战链接。海报能下载，`this-one-life.png` 540×960（zh-cn、ja 都测了）。用 `?seed=5q0e63rmrq` 在新浏览器里打开，开局完全相同（坦桑尼亚 · 达累斯萨拉姆 · Asha） |
| D8 | 图鉴信息密度低 | **部分修复** | 已补上地区统计（南亚 1/5…）、页签计数（结局 1/15、人物 2/60、丝线 1/5）和国家胶囊计数（x/15）。**还剩**：统计区连续两行「1 / 30 · 国家与地区」和「1 / 30 · 精选出生地」，内容重复（N8） |
| D9 | 护照页问题 | **部分修复，有新变化** | 已修复：kicker 居中；图鉴链接改成胶囊；`main` 的 padding-bottom 是 148px；印章显示城市名。**新问题**：底栏挡住页脚，按钮文字折行（N5） |
| D10 | 游玩页大厅模式胶囊没对齐 | **已修复** | 1280 宽度下胶囊在 x=480–800，开始按钮在 460–820，已经居中（en、zh-cn、th 都一样） |
| D11 | 导航和语言切换藏在声音菜单里 | **已修复** | 桌面顶栏有「开始人生 / 图鉴 / 人生护照 / 关于」、护照计数和语言按钮；手机有单独的菜单按钮 |
| D12 | 关于页 H2 重复 | **已修复** | 所有页面都没有重复的 H2 |
| D13 | 复数语法 | **已修复** | en「1 passport · 9 stamps · 1 birthplace」；ru「1 паспорт · 9 отметок · 1 место рождения」 |
| 14 | 404 页面只有英文 | 未修复（可接受） | `/zh-cn/nope-xyz/` 仍然返回 lang="en" |
| — | ja「約30分.」 | **已修复** | 现在是「約30分」 |

## 3. 本轮新问题

### N1 建议修（较高）：双斜杠路径和 `/404.html` 返回 307，不是 301
- **证据**（`variants.txt`、`recheck.txt`，测了两次）：
  - `/about//`、`//about/`、`/play//`、`/zh-cn//codex/` 都返回 307，跳到规范地址
  - `/404.html` 返回 307，跳到 `/404`
- 这违反 §10.6「307 一律改 301」。
- 原因可能是 Cloudflare 静态资源自己做了路径规范化。可以在 Worker 里，在调用 `env.ASSETS.fetch` 之前先处理。

### N2 建议修：404 页面带了 `canonical=https://1in8billion.live/404.html` 和 hreflang
- **证据**：`/zh-cn/nope-xyz/` 返回 404，页面有 noindex，但 `<link rel="canonical" href="https://1in8billion.live/404.html">`。而 `/404.html` 本身返回 307（测了两次）。
- noindex 页面不应该指向一个会跳转的 canonical。建议删掉 404 模板里的 canonical 和 hreflang。

### N3 建议修：故事退回英文的语言，`lang` 属性标反了，许愿页中英混排
- **影响范围**：zh-tw、ja、ko、es、pt-br、fr、de、ru、th 共 9 种语言。按 §7，这些语言的故事本来就该退回英文，退回提示也已经正确显示，例如「物語の日本語訳は準備中です…」。问题出在下面三点（`render/fallback-*.json`）：
  1. **lang 属性反了。** 出生揭晓卡片的外层容器是 `lang="en"`，可里面的本地化文字（「そばにいる人」「対象となる30の出生地の一つ」「世界の出生数に占める割合」）也被标成了 en。许愿页正好相反：英文故事文字（`P.wish-sub`「A wish does not change your birthplace…」、`SPAN.w-t`「Stop saving company for later」）被标成了 `lang="ja"`。这会让读屏软件和字体选择出错，违反 §7「英文故事容器要包 `lang="en"`」。
  2. **许愿卡片同一张卡里中英混排。** 标题是英文（来自故事），说明是本地化文字（「複数の章でケアを選んでみましょう。」），违反 §7「不要按段落混排」。
  3. **出生页的英文 kicker。** 「Somewhere in the world, you arrive」在 ja/es/th 页面上是英文，动画过程中显示为大写的「SOMEWHERE IN THE WORLD, YOU ARRIVE」。zh-cn 页面显示的是「世界的某一处，你来了」，说明这是界面文案，应该放进 i18n。

### N4 建议修（无障碍，85 页都有）：顶栏「声音」按钮的可见文字和无障碍名称不一致
- **证据**：
  - Lighthouse 在 zh-cn 图鉴页报 `label-content-name-mismatch`：`<summary aria-label="音乐 / 音效">` 显示的文字却是「声音」。
  - en 页面：aria-label 是「Music / Sound effects」，显示「Sound」。
  - ja 页面：aria-label 是「音楽 / 効果音」，显示「音」。
  - 语言按钮：aria-label 是「Choose language」，显示「en」。
- 这违反 WCAG 2.5.3：语音控制用户说「声音」时点不到这个按钮。

### N5 建议修：护照页底栏挡住页脚，桌面按钮文字折行
- **证据**（`pw_dock.py`，测了两次；截图 `shots/dock-*.png`、`shots/d-en-passport-1280-bottom.png`）：
  - 滚到页面最底部时，固定底栏（`.dock.pp-dock`，高 108–130px）和页脚链接重叠，en、de、zh-cn 都一样。en 1280 宽度下，Play / Codex / Passport / Compare the games / Privacy / Terms / About / MIT 全部和底栏重叠。
  - 链接点击测试（elementFromPoint）还能点到，但视觉上被盖住了。
  - 页脚的 padding-bottom 只有 40px。
- 1280 宽度下底栏的「Start this life」按钮宽 220px，因为字间距较大，文字折成两行，按钮高 62px；de 的「Dieses Leben beginnen」高 78px。

### N6 建议修（低）：结局的「出身 / 运气 / 选择」百分比加起来是 99% 或 101%
- **证据**：海报上是「出身 13% 运气 0% 选择 88%」，合计 101%。24 局里出现了合计 99%、100%、101% 三种情况（`render/lives-*.json`）。
- 建议用最大余数法取整，保证合计等于 100。

### N7 建议修（低）：对比表左上角表头重复「Compare the games」
- **证据**：en 对比页里，`<caption>`、`aria-label` 和 `<thead>` 第一个 `<th>` 都是「Compare the games」，这个标题出现了 3 次。
- 左上角的表头应该是「项目 / Feature」。

### N8 建议修（低）：图鉴统计区两行内容重复
- **证据**：「1 / 30 · Birthplaces」后面紧跟「1 / 30 · Featured birthplaces」。zh-cn 和 de 也一样（`render/design.json`）。

### 可接受（不用修，或者可以以后再做）

| # | 现象 | 说明 |
|---|---|---|
| A1 | `/EN/`、`/zh-CN/`、`/Play/` 等大写路径返回 404 | 旧的 CSV 里没有大写网址，可以以后加 301 跳到小写 |
| A2 | 游戏中按浏览器后退会直接离开网站（about:blank），没有章节深链 | 设计上就是单页加 localStorage。重新打开 `/play/` 会显示「继续这一生」，进度不会丢 |
| A3 | 游戏中途刷新 | PASS：回到大厅，显示「继续这一生」，seed 不变 |
| A4 | 每个国家只有一组固定人物，例如印度总是 Ananya / Meera / 小铜铃 | 这是 MVP 的内容量，不是 bug |
| A5 | 海报分辨率 540×960 | 可以考虑以后改成 2 倍图（1080×1920） |
| A6 | 第三方报错：fundingchoices 跨域错误，广告素材 CDN 偶发 ERR_CERT 或 ERR_CONNECTION_CLOSED，AdSense rum.js 报错 | 只在第三方域名上偶发，复测没有复现，和本站代码无关 |
| A7 | Lighthouse best-practices 77 | 只扣了第三方 cookie（doubleclick、clarity.ms、bing），这是用 AdSense / Clarity 必然会有的 |
| A8 | 85 页的 og:image 都是同一张 og.png | 和第一轮一样，可接受 |
| A9 | 47 个 title 超过 65 字；CJK 的 description 只有 53–68 字；zh-tw 首页「臺中」和「台灣」混用 | 文案已经按 meta-copy.csv 冻结；臺和台都是正确写法 |

## 4. 深度检查结果

### 4.1 渲染和多语言（`render/crawl-*.json`、`shots/`）
- 85 页 × 5 种宽度：没有横向滚动，没有元素超出视口，没有缺 alt 的图片，没有 4xx，没有 http:// 请求。
- 非英文页面的渲染文字里，只有专有名词是英文（World Population Prospects、World Bank WDI、Global Privacy Control、品牌名），界面没有漏翻。
- 占位符检查（—、TODO、{、undefined、NaN、null）：0 处。
- 简繁混用：zh-cn 页面只有语言切换里的「繁體中文」「日本語」，本来就该这样写；zh-tw 正常。
- RTL：这 11 种语言里没有从右到左书写的语言，不适用。
- 爬虫报出的「重叠」和「控件没有名称」是误报：那些是关闭状态 `<details>` 里的内容，Tab 键也跳不到。
- 按钮文字被裁切的告警在复测时都没有复现，是动画过程中的瞬时状态。

### 4.2 游戏边界测试（`render/lives-*.json`、`render/poster-*.json`、`render/dist.json`）
- 在 zh-cn、en、ja、es 四种语言的 390 手机宽度下，玩了 24 局速览，加上 4 局专门测海报的完整流程。
- 出现的出生国家：印度、尼日利亚、孟加拉国、伊拉克、越南、俄罗斯、乌干达、中国、刚果（金）、墨西哥、尼日尔、巴西、印度尼西亚、坦桑尼亚、巴基斯坦。
- 出生分布：抽了 208,000 次，卡方值 χ²=40.6（df=29，p<0.01 的临界值是 49.6），**PASS**。同一个 seed 每次结果相同。
- 海报能下载，9:16 / 1:1 切换和挑战链接都正常。无效的 `?seed=garbage` 会退回随机开局；`?country=japan` 生效。
- 刷新、前进和后退：见 A2、A3。
- 护照存档：6 局之后重新加载，`cisheng.v1` 里还是 6 本护照、54 枚印章，图鉴计数也同步。
- 声音：AudioContext 只在用户操作后才创建（加载时 0 个，点击后 1 个）。默认开启，音乐 0.5，音效 0.8。

### 4.3 SEO 和结构化数据（`static.json`、`variants.txt`）
- 85 页 JSON-LD 没有解析错误。各类页面的类型：
  - 首页：WebSite + FAQPage
  - 游玩页：BreadcrumbList + VideoGame
  - 对比页和关于页：BreadcrumbList + FAQPage
  - 图鉴页：BreadcrumbList
- title 和 description 都没有重复。
- 带 `?utm=` 或 `?country=`（包括无效值）时，canonical 仍然是干净的地址。
- 没有结尾斜杠的路径和 `index.html`：都只做一次 301。
- `/en/` 返回 404，符合规范。

### 4.4 Lighthouse 13.6（手机，`lighthouse/`）

| 页面 | 性能 | 无障碍 | 最佳实践 | SEO | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| `/` | 87 | 100 | 77 | 100 | 1.0 s | 520 ms | 0 |
| `/play/` | 89 | 100 | 77 | 100 | 1.0 s | 440 ms | 0 |
| `/zh-cn/codex/` | 95 | 100 | 77 | 100 | 1.1 s | 240 ms | 0.002 |
| `/ja/about/` | 96 | 100 | 77 | 100 | 1.1 s | 230 ms | 0 |
| `/play/?country=japan`（3G：RTT 300ms，700kbps，CPU 4 倍降速） | 98 | — | — | — | 1.9 s | 70 ms | 0 |
| `/alternatives/1in8b/`（3G，同上） | 96 | — | — | — | 1.8 s | 180 ms | 0 |

- 颜色对比度：全部通过。
- 键盘焦点：Tab 顺序合理，每个控件都有 2–3px 的可见焦点框。

### 4.5 AdSense（`render/ads-cls.txt`）
- 手动广告位 `aside.ad-space` 和自动广告都在内容下方（游玩页 1280 宽度下 y≈3100–4000，390 宽度下 y≈5100–5900）。`#game` 里没有任何广告，离游戏按钮很远，符合政策。
- 390 和 1280 宽度下，`/play/`、`/zh-cn/`、`/about/` 加载完再滚到底，用 PerformanceObserver 测到的 CLS 都是 **0**。广告位提前预留了高度，没填充时留白，这是可接受的。

### 4.6 赞助 / Stripe
- 所有页面都没有付款按钮，符合 AGENTS 的设计。
- `/api/support/health` 返回 `{"enabled":true,"mode":"live"}`。
- `/api/support/checkout` 返回 404。
- 没有创建任何支付会话。结论：不适用，符合设计。

### 4.7 控制台 / 混合内容 / CSP
- 本站代码没有 JS 报错，也没有混合内容。
- 没有 CSP，所以也没有 CSP 报告。第三方报错见 A6。

## 5. 每个问题交给谁

- **黄总本人：**
  1. push 本地包含 6b7db85 的分支，开 PR，合并进 main。
  2. 决定要不要加 CSP / X-Frame-Options / HSTS。
  3. 在 GSC 重新提交 sitemap。
- **Codex：** N1–N8 和第一轮第 4 项（lastmod）、D8、D9 的剩余部分。完整指令见 `CODEX-修复指令.md`，只在本地 commit，不 push，不部署。

## 6. 排除的误报

- 按钮文字裁切：复测两次都是 scrollWidth = clientWidth，是动画瞬时状态。
- 关闭状态 `<details>` 内的「重叠」和「控件没有名称」：Tab 跳不到，elementFromPoint 也拿不到这些元素。
- 「旧版回放不支持」提示：DOM 里有，但 `hidden`，用户看不到。
- 页脚链接被挡：只是视觉上重叠，点击测试还能点到。已经写进 N5。
