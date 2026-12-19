# SEO 版式定稿（SEO-LAYOUT-FINAL）

> **状态：冻结（frozen），2026-11-04 定稿，黄总已于 2026-11-04 16:30（Asia/Shanghai）确认冻结。改动需要黄总书面签字（owner sign-off）。**
> 本文件对网址、索引规则和页面结构有最终决定权：AGENTS.md、README、CHECKLIST、`docs/方案.md`、`docs/seo-audit-report.md` 与本文件冲突时，**以本文件为准**。
> 机器可读版：`seo/layout-final.json`（冻结清单 + 预留模式）、`seo/country-slugs.csv`（国家 slug 表）、`seo/redirects.json` / `seo/redirects-map.csv`（每个旧网址的去向）。`tools/check-urls.mjs` 逐条执行本文件，冻结清单的 SHA-256 写死在闸门里。

## 0. 冻结的含义和改动流程

- **冻结的内容**：§1 的 85 个网址（只增不删、不改名、不搬家）、§1.3 的预留模式、§2 每个旧网址的去向、§4 的索引规则、§3 每种页面的结构（模板、标题层级、必备区块、内链、JSON-LD 类型）、§5 社交标签规则、§6 性能预算、§7 统计和验证标签。
- **不冻结的内容**：`seo/meta-copy.csv` 里标题、描述、H1 的**措辞**。母语审校或黄总可以改，但必须在 §3 的模板和 AGENTS.md §10.1 的长度和关键词规则之内，先改 CSV 再改页面。正文内容、数据和对比页事实也可以更新。
- **不需要签字的新增**：在 §1.3 预留模式下新增页面（国家、对比、指南、同类游戏对比）。新增时要同时做到：写进 `redirects.json` 的 `newPages` 和 `hreflangClusters`、补上 2 条规范化规则、在 meta-copy 加一行、进入该语言的 sitemap。闸门会核对，模式之外的新网址一律判失败。
- **需要签字的改动**：任何冻结网址的删除、改名或改状态，新增预留模式，修改本文件的规则。流程：黄总书面同意 → 改 `seo/layout-final.json` → 把 `tools/check-urls.mjs` 里的 `FROZEN_SHA256` 改成新值 → 在本文件末尾的变更记录里写一行。

## 1. 最终网址清单

### 1.1 通用规则

| 规则 | 定稿 |
|---|---|
| 协议和主机 | 只用 `https://1in8billion.live`（不带 www）。http 和 www 的处理见 §4.5 |
| 语言前缀 | 英文在根目录，**没有 `/en/`**。其他 10 种语言：`/zh-cn/ /zh-tw/ /ja/ /ko/ /es/ /pt-br/ /fr/ /de/ /ru/ /th/`。前缀永远小写，hreflang 和 `<html lang>` 写法见下表 |
| 大小写和字符 | 路径只用小写 ASCII 字母、数字和 `-`。不用中文路径，不用编码字符，不用下划线。大写写法一律 404（Cloudflare 区分大小写，不做大小写跳转） |
| 结尾斜杠 | 每个页面都以 `/` 结尾。不带斜杠的写法和 `…/index.html` 都要一次 301 到带斜杠的写法（`redirects.json` 里的 normalize 规则） |
| 扩展名 | 页面没有 `.html`。只有固定文件带扩展名（§1.4） |
| slug | 每种语言都用**同一个英文 slug**，不做本地化（例如 `/ja/countries/japan/`，不写 `/ja/kuni/nihon/`） |
| 查询参数 | 只有 `/{p}/play/?country={slug}`、`/{p}/play/?seed={code}` 和 `/{p}/?edu=1`。带参数的网址 canonical 一律去掉参数，也不进 sitemap。其他参数照常打开，canonical 同样不带参数 |
| 分页 | **没有分页**。不用 `?page=`，不用 `/page/2/`。目录页（预留的 hub）在一页里列出全部条目 |
| 内容路由 | 内容不用 `#` 片段路由。片段只用于页内锚点 |
| x-default | 每组 hreflang 的 x-default = 这组里的英文（根目录）页面。每组必须有英文页面（闸门检查） |

| 前缀 | hreflang / `<html lang>` | og:locale | 语言 sitemap |
|---|---|---|---|
| （根目录） | `en` | `en_US` | `/sitemap-en.xml` |
| `zh-cn` | `zh-CN` | `zh_CN` | `/sitemap-zh-cn.xml` |
| `zh-tw` | `zh-TW` | `zh_TW` | `/sitemap-zh-tw.xml` |
| `ja` | `ja` | `ja_JP` | `/sitemap-ja.xml` |
| `ko` | `ko` | `ko_KR` | `/sitemap-ko.xml` |
| `es` | `es` | `es_ES` | `/sitemap-es.xml` |
| `pt-br` | `pt-BR` | `pt_BR` | `/sitemap-pt-br.xml` |
| `fr` | `fr` | `fr_FR` | `/sitemap-fr.xml` |
| `de` | `de` | `de_DE` | `/sitemap-de.xml` |
| `ru` | `ru` | `ru_RU` | `/sitemap-ru.xml` |
| `th` | `th` | `th_TH` | `/sitemap-th.xml` |

**以后加语言**：前缀用小写 BCP 47 写法（例如 `it`、`vi`、`id`、`zh-hk`、`pt-pt`），hreflang 用规范大小写（`zh-HK`），新加一个 `/sitemap-{前缀}.xml`。已有前缀永远不改，英文永远留在根目录。加语言属于新增模式，需要签字。

### 1.2 冻结的 85 个页面（全部 200）

7 种核心页面 × 11 种语言 = 77 个，加上 8 个同类游戏对比页（alternatives）= **85 个**。这 85 个页面今后只增不减。

| 语言 | home | play | codex | passport | about | privacy | terms | alternatives |
|---|---|---|---|---|---|---|---|---|
| en | `/` | `/play/` | `/codex/` | `/passport/` | `/about/` | `/privacy/` | `/terms/` | `/alternatives/1in8b/` |
| zh-CN | `/zh-cn/` | `/zh-cn/play/` | `/zh-cn/codex/` | `/zh-cn/passport/` | `/zh-cn/about/` | `/zh-cn/privacy/` | `/zh-cn/terms/` | `/zh-cn/alternatives/1in8b/` |
| zh-TW | `/zh-tw/` | `/zh-tw/play/` | `/zh-tw/codex/` | `/zh-tw/passport/` | `/zh-tw/about/` | `/zh-tw/privacy/` | `/zh-tw/terms/` | —（可选，预留 `/zh-tw/alternatives/1in8b/`） |
| ja | `/ja/` | `/ja/play/` | `/ja/codex/` | `/ja/passport/` | `/ja/about/` | `/ja/privacy/` | `/ja/terms/` | `/ja/alternatives/` |
| ko | `/ko/` | `/ko/play/` | `/ko/codex/` | `/ko/passport/` | `/ko/about/` | `/ko/privacy/` | `/ko/terms/` | —（可选，预留 `/ko/alternatives/1in8b/`） |
| es | `/es/` | `/es/play/` | `/es/codex/` | `/es/passport/` | `/es/about/` | `/es/privacy/` | `/es/terms/` | `/es/alternatives/1in8b/` |
| pt-BR | `/pt-br/` | `/pt-br/play/` | `/pt-br/codex/` | `/pt-br/passport/` | `/pt-br/about/` | `/pt-br/privacy/` | `/pt-br/terms/` | `/pt-br/alternatives/1in8b/` |
| fr | `/fr/` | `/fr/play/` | `/fr/codex/` | `/fr/passport/` | `/fr/about/` | `/fr/privacy/` | `/fr/terms/` | `/fr/alternatives/1in8b/` |
| de | `/de/` | `/de/play/` | `/de/codex/` | `/de/passport/` | `/de/about/` | `/de/privacy/` | `/de/terms/` | `/de/alternatives/1in8b/` |
| ru | `/ru/` | `/ru/play/` | `/ru/codex/` | `/ru/passport/` | `/ru/about/` | `/ru/privacy/` | `/ru/terms/` | `/ru/alternatives/1in8b/` |
| th | `/th/` | `/th/play/` | `/th/codex/` | `/th/passport/` | `/th/about/` | `/th/privacy/` | `/th/terms/` | —（可选，预留 `/th/alternatives/1in8b/`） |

共 85 页。hreflang 分组（`redirects.json` → `hreflangClusters`）：7 组核心页面，每组 11 种语言 + x-default = 12 条 alternate；1 组 alternatives，8 种语言 + x-default（`/alternatives/1in8b/`）= 9 条。冻结清单的 SHA-256：`7b95a1e6d0c670d3658a7d09912e2a12e0a71b792a067c288b2dea4ecdcaf93b`。

### 1.3 预留模式（以后新增内容只能放在这里）

`{p}` = 语言前缀（英文为空）。正则以 `seo/layout-final.json` 的 `reservedPatterns` 为准。这些模式都沿用 live 已经在用的结构，所以以后启用时**不用新增任何跳转**。

| 类型 | 网址模式 | slug 规则 | 现在的状态 |
|---|---|---|---|
| 国家页 | `{p}/countries/{slug}/` | 只能用 `seo/country-slugs.csv` 里的 slug（来自 live `/data/countries.json` 的 172 个国家和地区，规则是英文短名转成小写，非字母数字换成 `-`，例如 `united-states`、`south-korea`、`cote-d-ivoire`）。表外的新国家用同样的规则，从 ISO 3166-1 英文短名生成，先加进 csv。国家改名也**不改 slug** | 没有页面。旧的 6 个国家 × 7 种语言 = 42 个网址在 301 → `{p}/play/?country={slug}`（见 §2） |
| 国家目录 | `{p}/countries/` | — | 没有页面。旧网址在 301 → `{p}/play/` |
| 国家对比 | `{p}/compare/{a}-vs-{b}/` | a 和 b 都来自 country-slugs.csv，a ≠ b。**第一次上线时用的顺序就是永久顺序**，反过来的顺序永远不做页面（闸门检查）。新的对比页按字母顺序排（旧的 6 组保留 live 的原顺序，例如 `south-korea-vs-japan`） | 没有页面。旧的 6 组 × 7 种语言 = 42 个网址一跳到同语言 `{p}/about/#{a}-vs-{b}`，保留两国次序并列出各自的开局入口 |
| 对比目录 | `{p}/compare/` | — | 没有页面。旧网址在 301 → `{p}/play/` |
| 指南 | `{p}/guides/{slug}/` | 英文、小写 ASCII、≤ 60 字符，各语言同一个 slug | 旧玩法指南一跳到同语言 `{p}/about/#{slug}`。选型与数据类指南沿用原规则 |
| 指南目录 | `{p}/guides/` | — | 旧网址一跳到 `{p}/about/#guides` |
| 同类游戏对比 | `{p}/alternatives/{slug}/` | slug = 被比较的那个网站（现在是 `1in8b`），各语言同一个 slug | 8 个在线（§1.2）。zh-tw、ko、th 以后可以加 `/{p}/alternatives/1in8b/`，加入同一组 hreflang |

**收回规则（reclaim）**：旧网址如果正好落在预留模式里（例如 `/countries/japan/`、`/fr/compare/japan-vs-united-states/`、`/guides/quick-play/`），以后做了同一主题的新页面，就**在原网址直接改成 200**，同时删掉这个旧网址的 3 条规则（本身、不带斜杠、index.html），补上 2 条规范化规则。网址本身不变，所以这不算改网址。收回后不能再改回 301。有 2 类例外**永远保持 301**：`{p}/guides/choosing-a-life-simulator/`（它的意图已经由同类游戏对比页承接）和 §2.3 里所有不在预留模式里的旧网址。

**目录页（hub）的门槛**：`{p}/countries/`、`{p}/compare/`、`{p}/guides/` 只有在该语言至少有 3 个子页面时才能上线（避免薄内容）。上线后在一页里列出全部子页面，不分页。**同类游戏对比永远没有目录页**（见 §1.5 和 §8 第 5 条）。

### 1.4 固定文件（200，不是页面，不进 sitemap）

`/robots.txt`、`/sitemap.xml`（sitemap index）、`/sitemap-{en|zh-cn|zh-tw|ja|ko|es|pt-br|fr|de|ru|th}.xml`、`/ads.txt`、`/llms.txt`、`/routes.json`、`/release.json`、`/yandex_5a1d54042883dd6c.html`、`/favicon.ico`、`/manifest.json`、`/sw.js`、`/analytics-config.js`、`/data/countries.json`、`/LICENSE`、`/public-assets/*`（图标、`og.png`，文件名不变）、`/assets/*`（带哈希的 JS/CSS/图片）、IndexNow 密钥 `/{32 位十六进制}.txt`、Worker 的 `/api/*`。这些路径也冻结：只能换内容，不能改名。

### 1.5 禁止的路径（永远不能返回 200）

`/en/` 和 `/en/…`；`/ja/alternatives/1in8b/`（日语对比页永远是 `/ja/alternatives/`）；`/alternatives/` 和每种语言的 `/{p}/alternatives/` 目录（日语例外，见上）。它们都返回真正的 404（闸门检查）。

### 1.6 唯一的历史例外：`/ja/alternatives/`

live 的日语对比页地址是 `/ja/alternatives/`，不是 `/ja/alternatives/1in8b/`。它在 GSC 里是第 4 大流量页（https 24 次点击 + http 14 次），所以**原网址永久保留**，作为 alternatives/1in8b 这组 hreflang 里的 ja 成员。以后日语如果要加别的对比页，放在 `/ja/alternatives/{slug}/`，`/ja/alternatives/` 的内容永远是和 1in8b 的对比，不改成目录页。

## 2. 每个旧网址的去向

### 2.1 总数

旧站 sitemap 里共 258 个页面：**39 个原网址保留 200**（10 个首页、7 种语言的 about/privacy/terms 共 21 个、8 个同类游戏对比页），**219 个一次 301**（目标：play 62、about 137、passport 10、alternatives 8、home 2）。没有一个 301 指向另一个 301，也没有 404。另有 17 个特殊地址（文件、参数、旧跳转），见附录 A。

| 规则 | 数量 |
|---|---|
| 双国对比 → 关于页两国数据与开局入口 | 42 |
| 国家页 → 游玩页并预设该国 | 42 |
| 玩法类指南 → 关于页对应操作说明 | 34 |
| 关于/隐私/条款：同网址保留，内容重写 | 21 |
| 玩法/概率页 → 关于页 | 20 |
| 数据方法类指南 → 关于页 | 17 |
| 来源/联系 → 并入关于页 | 14 |
| 首页：同网址换成新首页 | 10 |
| 国家目录 → 游玩页 | 10 |
| 对比目录 → 游玩页 | 10 |
| 指南目录 → 关于页指南区 | 10 |
| 纪念册 → 人生护照 | 10 |
| 选游戏指南 → 同语言同类游戏对比页 | 8 |
| 同类游戏对比页：同网址保留，内容重写 | 8 |
| 选游戏指南 → 首页（该语言没有同类游戏对比页） | 2 |

`redirects.json` 共 843 条静态规则（Cloudflare 上限 2000）：legacy-page 219、legacy-page-no-slash 219、legacy-page-index-html 219、normalize-index-html 85、normalize-trailing-slash 84、legacy-support-noindex 10、legacy-undefined 6、asset 1。

[旧指南与国家对照表](../seo/intent-proposals.csv) 记录 86 项迁移。`current_destination` 保留变更前地址，`proposed_destination` 是采用的目标，`mapped` 表示已写入规则。带斜杠、不带斜杠及 `index.html` 三种旧网址直接跳到同一个答案。片段只标识当前页面中的位置，canonical、hreflang 和 sitemap 继续指向不带片段的页面。

### 2.2 高流量旧网址（GSC 2026-10-19 至 11-01，见 `seo/gsc-2026-11-04.md`）

| 旧网址 | 点击 / 展示 | 去向 | 有没有失去专属落地页 |
|---|---|---|---|
| `/` | 126 / 2130 | 200 原网址 | 没有 |
| `/alternatives/1in8b/` | 29 / 292 | 200 原网址（内容改成如实对比） | 没有 |
| `/fr/` | 24 / 201（http 版另有 14 / 183） | 200 | 没有 |
| `/ja/alternatives/` | 24 / 63（http 版另有 14 / 61） | 200 | 没有 |
| `/ru/` | 22 / 343 | 200 | 没有 |
| `/guides/` | 10 / 424 | 301 → `/about/#guides` | 英语指南区 |
| `/about/` | 10 / 385 | 200 | 没有 |
| `/how-it-works/` | 9 / 218 | 301 → `/about/` | **失去**：内容并入 `/about/` 的「怎么玩 / 出生概率怎么算」区块。不在预留模式里，永久 301 |
| `/zh-tw/` `/ja/` `/de/` `/ko/` | 9 / 135、9 / 110、5 / 105、5 / 66 | 200 | 没有 |
| `/fr/how-it-works/` | 8 / 129 | 301 → `/fr/about/` | **失去**：同 `/how-it-works/` |
| `/ru/guides/` | 6 / 70 | 301 → `/ru/about/#guides` | 俄语指南区 |
| `/fr/alternatives/1in8b/` | 5 / 63 | 200 | 没有 |

### 2.3 永久 301（不在预留模式里，以后也不能收回）

`{p}/how-it-works/`、`{p}/birth-odds/`、`{p}/sources/`、`{p}/contact/` → `{p}/about/`；`{p}/keepsake/` → `{p}/passport/`；`{p}/support/` → `{p}/about/`；`{p}/guides/choosing-a-life-simulator/` → 同语言对比页（ko 和 zh-tw 暂时 → 首页；以后这两种语言加了对比页，就把目标改成新对比页，仍然是一跳）；`/og.png` → `/public-assets/og.png`；`/undefined/*` 的 6 条。根目录以后不再加新的页面名称，新内容只能放在 §1.3 的模式下。

## 3. 每种页面的结构

所有页面的标题都是 `{带关键词的钩子} · {品牌} | 1in8billion.live`（zh-cn 和 zh-tw 的品牌是「此生」，其他语言是 This One Life）。钩子宽度 ≤ 50，整个标题宽度 15–80（中日韩和全角字符算 2）。描述长度窗口和关键词规则见 AGENTS.md §10.1。每个页面的具体文案以 `seo/meta-copy.csv` 为准。每页只有一个 `<h1>` 和一个 `<main>`。正文由服务端渲染，不靠 JS。

### 3.1 冻结的页面类型

| 类型 | 标题模板（钩子） | H1 | 标题层级（H2 顺序） | 必须回答的意图（首屏，服务端渲染） | 内链 | JSON-LD |
|---|---|---|---|---|---|---|
| home `{p}/` | 问题 + 该语言主关键词（例如 Birth Lottery: Where Would You Be Born?） | CSV 的 h1：品牌 + 主关键词 + 问题 | 怎么玩（3 步）· 婴儿出生在哪里（带出处的出生占比）· 常见问题 · 独立声明 | 会发生什么（按真实出生占比决定出生国，然后过 7 章人生）、快速约 3 分钟 / 完整约 30 分钟、开始按钮、免费 · 不用注册 · 进度存在本机 | `<main>` 里：开始 → `{p}/play/`；codex、passport、about；8 种有对比页的语言还要链到本语言对比页（独立声明里点名 1in8b.life，保住「1 sur 8 milliards」这类搜索的相关性） | `WebSite`（name `1in8billion.live`，alternateName 品牌，inLanguage）+ `FAQPage`（只放页面上看得到的问题） |
| play `{p}/play/` | Play Now: Be Born at Random… 的本地化写法 | 本地化的「开始此生」类标题 | 怎么玩（快速 / 完整）· 节奏和存档 · 分享和 `?seed=` 挑战链接 · 出生占比和人口占比 · 精选出生国 | 游戏的开始界面（模式 + 开始） | about、codex、passport；7 个 `?country=` 链接 | `VideoGame`（可加 `WebApplication`）+ `BreadcrumbList` |
| codex `{p}/codex/` | Endings Codex… | 本地化 | 结局分类 · 人物 · 线索 · 国家 | 图鉴是什么；空状态显示「还没有结局」+ 开始按钮 | `{p}/play/` | `BreadcrumbList` |
| passport `{p}/passport/` | Life Passport… | 本地化 | 怎么导出和导入 · 重置 | 护照是什么；一句话说明导出 / 导入；空状态 + 开始按钮 | `{p}/play/` | `BreadcrumbList` |
| about `{p}/about/` | How It Works: Birth Odds, Data & FAQ | 本地化 | 怎么玩 · 出生概率怎么算 · 数据来源（表格）· 虚构声明 · 独立声明 · 常见问题 · 联系方式 | 一段话回答「出生地是怎么决定的？」（出生占比 vs 人口占比；「这个版本有 30 个国家，占全部出生的 X %」，X 来自有出处的数据） | `{p}/play/`；`/LICENSE` | `BreadcrumbList` + `FAQPage` |
| privacy `{p}/privacy/` | Privacy: What We Store and Why | 本地化 | 存了什么 · 统计（GA4、Clarity）· 广告（AdSense）· 你的选择 | 用大白话说明存了什么、存在哪 | `{p}/play/` | `BreadcrumbList` |
| terms `{p}/terms/` | Terms of Use | 本地化 | 规则 · 内容和数据 · 免责声明 | 用大白话说明规则 | `{p}/play/` | `BreadcrumbList` |
| alternatives `/alternatives/1in8b/`、`/ja/alternatives/`、`/{p}/alternatives/1in8b/` | 竞品名 + alternative / 似たゲーム / 类似的游戏（CSV） | CSV 的 h1，包含主关键词 | 比较了哪些网站 · 对比表（玩法、时长、数据来源、价格、语言）· 在哪里玩 · 常见问题 · 独立声明 | 如实对比 1in8b.life、1in8b.app 和本站（事实在发布当天重新核对）；页面上写明核对日期 `<time datetime>`；「本站与 1in8b.life 无关」；开始按钮 | `{p}/play/`、`{p}/about/`；外链到被比较网站的官网 | `BreadcrumbList`（`ItemList` 和 `FAQPage` 可选，只能放页面上看得到的内容）；**不加** `Review` 或评分 |

竞品名称（80亿分之一 / 80億分の1 / 1in8b / 1 in 8 Billion / 1 sur 8 milliards / 1 из 8 миллиардов）**只能出现在对比页**的标题和描述里（指名、如实），首页和其他页面的标题和描述不能用（闸门检查）。

### 3.2 预留页面类型（启用时的模板，现在就定下来）

| 类型 | 标题钩子 | H1 | H2 顺序 | 必须回答的意图 | 内链 | JSON-LD |
|---|---|---|---|---|---|---|
| 国家页 `{p}/countries/{slug}/` | 「出生在{国家}？出生概率和那里的一生」的本地化写法 | 出生在{国家}的概率 | 出生占比（带出处）· 那里的一生（指标表，只用 §11 的出处）· 从{国家}开始一局 · 相关对比 | 「在{国家}出生的概率是多少」：一个数字 + 出处 + 年份；开始按钮 → `{p}/play/?country={slug}` | `{p}/play/?country={slug}`、国家目录（上线后）、相关的 compare 页面 | `BreadcrumbList` |
| 国家目录 `{p}/countries/` | 「各国出生概率」的本地化写法 | 本地化 | 按地区分组的完整列表 | 全部国家页在一页里，不分页 | 每个国家页 | `BreadcrumbList` + `ItemList` |
| 国家对比 `{p}/compare/{a}-vs-{b}/` | 「出生在{a}还是{b}」的本地化写法 | 本地化 | 两国对比表（带出处）· 从 a 或 b 开始一局 | 同一套指标的并排对比 | 两个国家页、`{p}/play/?country=` | `BreadcrumbList` |
| 对比目录 `{p}/compare/` | 本地化 | 本地化 | 完整列表 | 全部对比页在一页里 | 每个对比页 | `BreadcrumbList` + `ItemList` |
| 指南 `{p}/guides/{slug}/` | 问题式钩子 | 本地化 | 按主题 | 第一段直接回答标题里的问题 | `{p}/play/`、指南目录（上线后）、`{p}/about/` | `BreadcrumbList`（可加 `Article`，要有真实的 `datePublished` 和 `dateModified`） |
| 指南目录 `{p}/guides/` | 本地化 | 本地化 | 完整列表 | 全部指南在一页里 | 每篇指南 | `BreadcrumbList` + `ItemList` |

预留页面也按 3.1 的规则：每页一行 CSV 文案、一个 H1、最少正文字数（≥ 80 词 / 160 字符）、`<main>` 里链到 `{p}/play/`、hreflang 只连同一 slug 的各语言版本，并且必须先有英文版（x-default）。

### 3.3 全站内链

- **导航**：正好 4 项：Play / Codex / Passport / About，加上语言切换。语言切换是普通的 `<a href>` 链接，指向本页在该语言的版本（属于同一组 hreflang）；该语言没有这一页时，指向该语言的首页。
- **面包屑**：首页以外的每一页都有看得见的面包屑，和 `BreadcrumbList` 一一对应。第一项是本语言首页，最后一项是本页 canonical。预留子页面的中间一项是目录页（目录页上线后才加）。
- **页脚（每页一样）**：Play、Codex、Passport、About、Privacy、Terms。8 种有对比页的语言再加本语言对比页。不放外部竞品链接。
- **跨语言**：只通过语言切换和 hreflang，不在正文里互相链接其他语言的页面。
- **规定**：内链只能指向 §1 清单里的页面或 §1.4 的固定文件，**不能指向会 301 的旧网址**（闸门逐页检查 `<a href>`）。

## 4. 索引规则

### 4.1 canonical

每页一个，指向自己，用绝对地址 `https://1in8billion.live{path}`（预览环境也一样），不带查询参数。`og:url` = canonical。

### 4.2 hreflang

`<head>` 里放本页所在那一组的全部 alternate：核心页面 11 种语言 + x-default = 12 条，对比页 8 种语言 + x-default = 9 条。每组互相指向，href 都用绝对 https 地址。x-default 指向英文版。sitemap 里的 `xhtml:link` 和 `<head>` 完全一样。

### 4.3 sitemap

- `/sitemap.xml` 是 **sitemap index**（网址不变，GSC 和 Yandex 已经提交的就是这个地址），列出 11 个语言 sitemap：`/sitemap-en.xml`、`/sitemap-zh-cn.xml` …… `/sitemap-th.xml`。每条都带 `<lastmod>`。
- 每个语言 sitemap 是 `<urlset>`，**只列这种语言的页面**（现在每种语言 7 或 8 个，合计 85 个），每条有 `<loc>`、`<lastmod>` 和这一组的全部 `xhtml:link`。不列 301、404、noindex 页面和带参数的网址。不写 `priority` 或 `changefreq`。
- **lastmod 规则**：页面的 lastmod = 生成这页的模板、i18n 和内容文件的最新 git 提交时间（`git log -1 --format=%cI -- <files>`，ISO 8601 带时区）；没有 git 历史时才用构建日期。index 里每个语言 sitemap 的 lastmod = 它里面最新的那条。只改了构建时间、没有改内容时，lastmod 不变。
- 单个文件上限 50,000 个网址或 50 MB；接近上限时按类型再拆成 `/sitemap-{前缀}-{类型}.xml`，挂在同一个 index 下（index 地址永远不变）。

### 4.4 robots.txt（定稿，逐字）

```
User-agent: *
Allow: /

Sitemap: https://1in8billion.live/sitemap.xml
```

不屏蔽 `/api/`、`/assets/` 或广告脚本（Google 渲染页面时要用到）。闸门会核对每一行（忽略空行）。

### 4.5 http、www 和跳转

- `http://1in8billion.live/*`、`http://www.1in8billion.live/*`、`https://www.1in8billion.live/*` → **一次 301** 到 `https://1in8billion.live` + 同一路径和查询参数。这由 Cloudflare 完成（Always Use HTTPS + 现有的 www 规则），是黄总的设置，Codex 不改。2026-11-04 实测：live 已经是一次 301（`http://1in8billion.live/fr/` → `https://1in8billion.live/fr/` → 200；www 同样）。
- 旧网址的 http 版要两跳（Cloudflare 先 http→https，再由 `_redirects` 301 到新页面），因为 Cloudflare 在 Worker 之前处理 http。这是唯一允许的两跳；GSC 里所有 http 高流量网址（`/fr/`、`/ja/alternatives/`、`/ja/`、`/zh-tw/`、`/`）都是保留 200 的页面，所以它们都只有一跳。
- 站内所有跳转都是 **301**（不用 302、307 或 308），都是一跳，目标直接返回 200，没有跳转链（闸门检查）。
- 不加 HSTS，除非黄总决定（CHECKLIST 待决事项）。

### 4.6 404

未知网址、`/en/…`、大写写法、§1.5 的禁止路径都返回**真正的 404 状态码**，显示 `404.html`（带 `noindex`，不进 sitemap）。没有软 404，也不把未知网址 301 到首页。

### 4.7 noindex

85 个页面都不能有 noindex。只有 404 页面带 noindex。不用 `X-Robots-Tag` 屏蔽 HTML。

## 5. og 和 twitter 标签（每页）

`og:type` = `website`；`og:title` 和 `og:description` 与 `<title>` 和描述相同；`og:url` = canonical；`og:site_name` = `1in8billion.live`；`og:locale` 按 §1.1 的表；`og:locale:alternate` = **本页那一组里其他语言**的 locale（核心页面 10 个，对比页 7 个）；`og:image` = `https://1in8billion.live/public-assets/og.png`（V1，1200×630，11 种语言共用一张），并带 `og:image:width` 1200、`og:image:height` 630 和本地化的 `og:image:alt`；`twitter:card` = `summary_large_image`；`twitter:image` 与 og:image 相同。不加 `twitter:site`（没有官方账号）。

## 6. 和 SEO 相关的性能预算

| 指标 | 实验室（Lighthouse 移动端、模拟限速，屏蔽第三方脚本） | 实际用户（CrUX 或 GA4 web-vitals，p75，上线后 28 天） |
|---|---|---|
| LCP | ≤ 2.5 s | ≤ 2.5 s |
| CLS | ≤ 0.05（不屏蔽第三方时也要 ≤ 0.05：广告位预留高度） | ≤ 0.1 |
| INP | TBT ≤ 200 ms（实验室替代指标） | ≤ 200 ms |
| TTFB | — | ≤ 0.8 s |
| HTML | 每页 ≤ 50 KB gzip（解压后 ≤ 150 KB） | — |
| JS | 首页首屏 ≈ 18 KB gzip（目标），每页合计 ≤ 60 KB gzip（硬上限），音效引擎在第一次交互后才加载 | — |
| CSS | 合计 ≤ 30 KB gzip | — |
| 图片和字体 | LCP 图片 ≤ 100 KB，要有 width/height 和 `fetchpriority="high"`，不懒加载；字体合计 ≤ 100 KB（优先系统字体） | — |
| 首次加载总量 | 屏蔽第三方时 ≤ 500 KB | — |
| Lighthouse | Performance ≥ 90、SEO = 100、Accessibility ≥ 95、Best Practices ≥ 95 | — |

测量方法和不能为了跑分去掉广告的规定，见 AGENTS.md §13.3。

## 7. 保留的统计和验证标签

| 项目 | 值 | 位置 |
|---|---|---|
| GA4 | `G-NKD2PNDL3P` | `/analytics-config.js`，每页加载 |
| Microsoft Clarity | `z10y02dkut` | 每页 |
| AdSense | `<meta name="google-adsense-account" content="ca-pub-2031710024449901">`，内容广告位 `9459958473`，现有的同意和地区逻辑 | 每个非 noindex 页面；隐私和条款页不加载广告 SDK |
| ads.txt | `google.com, pub-2031710024449901, DIRECT, f08c47fec0942fa0` | `/ads.txt` |
| Yandex 验证 | `/yandex_5a1d54042883dd6c.html`，字节不变，直接返回 200 | 根目录 |
| Google Search Console | 域名资源 `sc-domain:1in8billion.live`，用 DNS 验证；**不加** google-site-verification meta（live 也没有） | DNS（黄总） |
| Bing | 上线后从 GSC 导入（黄总），不需要验证文件或 meta | — |
| IndexNow | `/{key}.txt` + `scripts/indexnow.mjs`（Codex 只写，不运行） | 根目录 |

## 8. 自查：哪些决定以后可能逼我们改网址，以及怎么解决的

| # | 风险 | 解决（已经定下来） |
|---|---|---|
| 1 | 国家页 slug 用英文名、ISO 代码还是本地化写法，以后要统一时得全部改名 | 沿用 live 已经在用的英文 slug（`japan`、`united-states`、`south-korea`），固定在 `seo/country-slugs.csv`（172 个，来自 live 数据；live 数据里 ALB 和 SWZ 两条的名字写成了代码，已改用 ISO 短名 `albania`、`eswatini`）。国家改名也不改 slug |
| 2 | 以后想做本地化 slug（例如 `/ja/kuni/`） | 不做。所有语言都用同一个英文 slug（§1.1） |
| 3 | 英文以后想加 `/en/` | 不加。英文永远在根目录，`/en/` 永远 404 |
| 4 | 中文前缀想改成 `zh-hans` / `zh-hant` | 不改。沿用 live 的 `zh-cn` / `zh-tw`。以后加繁体香港版就用新前缀 `zh-hk` |
| 5 | 日语对比页 `/ja/alternatives/` 和其他语言的 `/{p}/alternatives/1in8b/` 不一致，以后想统一或者做对比目录 | 定为唯一的历史例外，永久保留（GSC 第 4 大流量页）。`/ja/alternatives/1in8b/` 和所有 `/{p}/alternatives/` 目录列为禁止路径；对比页永远不做目录页，所以不会有冲突 |
| 6 | 指南、国家、对比的旧网址现在 301，以后想重新做这些页面 | 预留模式和 live 结构完全一样，用「收回规则」在原网址改回 200，不新增网址，也不新增跳转 |
| 7 | 收回时 301 改成 200，会不会出现跳转链 | 收回时删掉这个网址的 3 条旧规则，补 2 条规范化规则；闸门检查「规则的来源不能是新页面」和「没有跳转链」 |
| 8 | 对比页 `a-vs-b` 和 `b-vs-a` 两种顺序重复 | 第一次上线的顺序永久有效，反过来的顺序永远不做页面（闸门检查） |
| 9 | 结尾斜杠和大小写 | 定为带斜杠、全小写；不带斜杠和 index.html 一次 301；大写 404 |
| 10 | 游玩状态以后想放进路径（例如 `/play/japan/`） | 不放。永远用 `?country=` 和 `?seed=`，canonical 去掉参数；以国家为主题的内容放 `/countries/{slug}/` |
| 11 | sitemap 现在是单个文件，以后网址变多要拆分，提交的地址就得换 | 现在就把 `/sitemap.xml` 做成 index，下面挂语言 sitemap；再拆也挂在同一个 index 下，提交地址永远不变 |
| 12 | how-it-works 和指南目录失去专属落地页 | 已经接受：内容并入 `/about/` 和 `/play/` 的 H2 区块。how-it-works 永久 301；指南目录预留，可以收回 |
| 13 | ko 和 zh-tw 的选游戏指南只能 301 到首页 | 这两种语言没有更接近的页面。以后加了 `/ko/alternatives/1in8b/` 或 `/zh-tw/alternatives/1in8b/`，就把目标改成新页面（仍然一跳，网址不变） |
| 14 | 竞品网站以后改名或关站 | 对比页留在原网址，更新内容和核对日期，不删除。slug `1in8b` 不变 |
| 15 | zh-tw、ko、th 以后要加对比页 | 用预留模式 `/{p}/alternatives/1in8b/`，加入同一组 hreflang（例外只有 ja） |
| 16 | Cloudflare `_redirects` 静态规则上限 2000，现在用了 843 | 每新增一个页面多 2 条规范化规则，还能加约 570 页；如果不够，就把规范化规则换成按模式写的动态规则（例如 `/countries/:slug` → `/countries/:slug/`，11 种语言 × 4 个模式 × 2 = 88 条，低于 100 条的动态上限），网址不变 |
| 17 | 以后要加语言 | 前缀规则见 §1.1；已有前缀不变；新语言的页面加进已有的各组 hreflang |
| 18 | 标题和品牌调整 | 只改 CSV 文案，不动网址 |
| 19 | http 旧网址两跳 | 只出现在旧网址的 http 版；GSC 里的 http 高流量网址都是保留 200 的页面，只有一跳。如果黄总想要旧网址的 http 版也只有一跳，可以在 Cloudflare 加 Bulk Redirects（可选，属于黄总的操作，见 CHECKLIST） |
| 20 | AMP、移动子域名、`m.` | 永远不用 |
| 21 | 新静态资源的路径 | 放在 `/assets/` 下，文件名带哈希；`/public-assets/` 的旧文件名永不改 |

自查结论：**没有剩下需要以后再决定、而且会导致改网址的事项**。剩下的待决事项（HSTS、ko/zh-tw/th 对比页、以后什么时候做国家页和指南页）都不会改动已有网址。

## 9. 闸门怎么执行（`tools/check-urls.mjs`）

- **离线检查**：`seo/layout-final.json` 的 frozenPages 的 SHA-256 必须等于闸门里写死的值，并且正好 85 个；每个冻结页面都必须在 `newPages` 里；`newPages` 里不在冻结清单的页面必须符合预留模式（国家和对比的 slug 必须在 csv 里，a ≠ b，反过来的顺序不存在）；路径必须是小写、带结尾斜杠，不能是禁止路径；每组 hreflang 都有英文页面；每页都有 2 条规范化规则；meta-copy 的 page 类型只能是冻结或预留的类型。
- **在线检查**：`/sitemap.xml` 必须是 index，正好列出 11 个语言 sitemap，合计正好列出 `newPages`；robots.txt 逐字一致；禁止路径不能返回 200；每页的 `<a href>` 只能指向清单里的页面或固定文件；http 和 www 一次 301（`--origins-301`）。
- **自检**（`tools/check-urls-selftest.mjs`）：模拟站点埋了 12 个缺陷，必须报出 15 行失败；另有 3 个离线篡改测试：在模式外加页面 → 失败，删掉冻结页面 → 失败，在预留模式下正确地加页面 → 通过。

## 变更记录

| 日期（Asia/Shanghai） | 改动 | 签字 |
|---|---|---|
| 2026-11-04 | 定稿：85 个页面，7 个预留模式，843 条规则，sitemap index | 黄总已确认冻结（2026-11-04 16:30，Asia/Shanghai） |


## 附录 A：每个旧网址的去向（由 `seo/redirects-map.csv` 生成）

| 旧网址 | 去向 | 规则 |
|---|---|---|
| `/` | 200 原网址 | 首页：同网址换成新首页 |
| `/how-it-works/` | 301 → `/about/` | 玩法/概率页 → 关于页 |
| `/birth-odds/` | 301 → `/about/` | 玩法/概率页 → 关于页 |
| `/countries/` | 301 → `/play/` | 国家目录 → 游玩页 |
| `/ja/` | 200 原网址 | 首页：同网址换成新首页 |
| `/ja/how-it-works/` | 301 → `/ja/about/` | 玩法/概率页 → 关于页 |
| `/ja/birth-odds/` | 301 → `/ja/about/` | 玩法/概率页 → 关于页 |
| `/ja/countries/` | 301 → `/ja/play/` | 国家目录 → 游玩页 |
| `/ko/` | 200 原网址 | 首页：同网址换成新首页 |
| `/ko/how-it-works/` | 301 → `/ko/about/` | 玩法/概率页 → 关于页 |
| `/ko/birth-odds/` | 301 → `/ko/about/` | 玩法/概率页 → 关于页 |
| `/ko/countries/` | 301 → `/ko/play/` | 国家目录 → 游玩页 |
| `/zh-tw/` | 200 原网址 | 首页：同网址换成新首页 |
| `/zh-tw/how-it-works/` | 301 → `/zh-tw/about/` | 玩法/概率页 → 关于页 |
| `/zh-tw/birth-odds/` | 301 → `/zh-tw/about/` | 玩法/概率页 → 关于页 |
| `/zh-tw/countries/` | 301 → `/zh-tw/play/` | 国家目录 → 游玩页 |
| `/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/sources/` | 301 → `/about/` | 来源/联系 → 并入关于页 |
| `/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/contact/` | 301 → `/about/` | 来源/联系 → 并入关于页 |
| `/compare/` | 301 → `/play/` | 对比目录 → 游玩页 |
| `/ja/compare/` | 301 → `/ja/play/` | 对比目录 → 游玩页 |
| `/ko/compare/` | 301 → `/ko/play/` | 对比目录 → 游玩页 |
| `/zh-tw/compare/` | 301 → `/zh-tw/play/` | 对比目录 → 游玩页 |
| `/compare/japan-vs-united-states/` | 301 → `/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/compare/south-korea-vs-japan/` | 301 → `/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/compare/india-vs-united-states/` | 301 → `/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/guides/choosing-a-life-simulator/` | 301 → `/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/guides/quick-play/` | 301 → `/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/guides/birth-share-vs-population-share/` | 301 → `/about/` | 数据方法类指南 → 关于页 |
| `/guides/replay-links/` | 301 → `/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/guides/` | 301 → `/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/ja/guides/quick-play/` | 301 → `/ja/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/ja/guides/birth-share-vs-population-share/` | 301 → `/ja/about/` | 数据方法类指南 → 关于页 |
| `/ja/guides/replay-links/` | 301 → `/ja/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/ja/guides/choosing-a-life-simulator/` | 301 → `/ja/alternatives/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/ja/guides/` | 301 → `/ja/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/ko/guides/quick-play/` | 301 → `/ko/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/ko/guides/birth-share-vs-population-share/` | 301 → `/ko/about/` | 数据方法类指南 → 关于页 |
| `/ko/guides/replay-links/` | 301 → `/ko/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/ko/guides/choosing-a-life-simulator/` | 301 → `/ko/` | 选游戏指南 → 首页（该语言没有同类游戏对比页） |
| `/ko/guides/` | 301 → `/ko/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/zh-tw/guides/quick-play/` | 301 → `/zh-tw/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/zh-tw/guides/birth-share-vs-population-share/` | 301 → `/zh-tw/about/` | 数据方法类指南 → 关于页 |
| `/zh-tw/guides/replay-links/` | 301 → `/zh-tw/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/zh-tw/guides/choosing-a-life-simulator/` | 301 → `/zh-tw/` | 选游戏指南 → 首页（该语言没有同类游戏对比页） |
| `/zh-tw/guides/` | 301 → `/zh-tw/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/guides/model-experiment/` | 301 → `/about/` | 数据方法类指南 → 关于页 |
| `/countries/japan/` | 301 → `/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/countries/india/` | 301 → `/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/countries/united-states/` | 301 → `/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/countries/south-korea/` | 301 → `/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/countries/china/` | 301 → `/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/countries/nigeria/` | 301 → `/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/ja/alternatives/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/guides/auto-mode/` | 301 → `/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/guides/speed-controls/` | 301 → `/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/compare/china-vs-united-states/` | 301 → `/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/compare/taiwan-vs-japan/` | 301 → `/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/compare/nigeria-vs-united-states/` | 301 → `/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/keepsake/` | 301 → `/passport/` | 纪念册 → 人生护照 |
| `/ja/keepsake/` | 301 → `/ja/passport/` | 纪念册 → 人生护照 |
| `/ko/keepsake/` | 301 → `/ko/passport/` | 纪念册 → 人生护照 |
| `/zh-tw/keepsake/` | 301 → `/zh-tw/passport/` | 纪念册 → 人生护照 |
| `/zh-cn/` | 200 原网址 | 首页：同网址换成新首页 |
| `/zh-cn/how-it-works/` | 301 → `/zh-cn/about/` | 玩法/概率页 → 关于页 |
| `/zh-cn/birth-odds/` | 301 → `/zh-cn/about/` | 玩法/概率页 → 关于页 |
| `/zh-cn/countries/` | 301 → `/zh-cn/play/` | 国家目录 → 游玩页 |
| `/zh-cn/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/zh-cn/sources/` | 301 → `/zh-cn/about/` | 来源/联系 → 并入关于页 |
| `/zh-cn/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/zh-cn/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/zh-cn/contact/` | 301 → `/zh-cn/about/` | 来源/联系 → 并入关于页 |
| `/zh-cn/compare/` | 301 → `/zh-cn/play/` | 对比目录 → 游玩页 |
| `/zh-cn/compare/japan-vs-united-states/` | 301 → `/zh-cn/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/compare/south-korea-vs-japan/` | 301 → `/zh-cn/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/compare/india-vs-united-states/` | 301 → `/zh-cn/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/guides/choosing-a-life-simulator/` | 301 → `/zh-cn/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/zh-cn/guides/quick-play/` | 301 → `/zh-cn/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/zh-cn/guides/birth-share-vs-population-share/` | 301 → `/zh-cn/about/` | 数据方法类指南 → 关于页 |
| `/zh-cn/guides/replay-links/` | 301 → `/zh-cn/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/zh-cn/guides/` | 301 → `/zh-cn/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/zh-cn/guides/model-experiment/` | 301 → `/zh-cn/about/` | 数据方法类指南 → 关于页 |
| `/zh-cn/countries/japan/` | 301 → `/zh-cn/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/countries/india/` | 301 → `/zh-cn/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/countries/united-states/` | 301 → `/zh-cn/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/countries/south-korea/` | 301 → `/zh-cn/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/countries/china/` | 301 → `/zh-cn/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/countries/nigeria/` | 301 → `/zh-cn/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/zh-cn/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/zh-cn/guides/auto-mode/` | 301 → `/zh-cn/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/zh-cn/guides/speed-controls/` | 301 → `/zh-cn/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/zh-cn/compare/china-vs-united-states/` | 301 → `/zh-cn/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/compare/taiwan-vs-japan/` | 301 → `/zh-cn/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/compare/nigeria-vs-united-states/` | 301 → `/zh-cn/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/zh-cn/keepsake/` | 301 → `/zh-cn/passport/` | 纪念册 → 人生护照 |
| `/es/` | 200 原网址 | 首页：同网址换成新首页 |
| `/es/how-it-works/` | 301 → `/es/about/` | 玩法/概率页 → 关于页 |
| `/es/birth-odds/` | 301 → `/es/about/` | 玩法/概率页 → 关于页 |
| `/es/countries/` | 301 → `/es/play/` | 国家目录 → 游玩页 |
| `/es/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/es/sources/` | 301 → `/es/about/` | 来源/联系 → 并入关于页 |
| `/es/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/es/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/es/contact/` | 301 → `/es/about/` | 来源/联系 → 并入关于页 |
| `/es/compare/` | 301 → `/es/play/` | 对比目录 → 游玩页 |
| `/es/compare/japan-vs-united-states/` | 301 → `/es/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/es/compare/south-korea-vs-japan/` | 301 → `/es/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/es/compare/india-vs-united-states/` | 301 → `/es/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/es/guides/choosing-a-life-simulator/` | 301 → `/es/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/es/guides/quick-play/` | 301 → `/es/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/es/guides/birth-share-vs-population-share/` | 301 → `/es/about/` | 数据方法类指南 → 关于页 |
| `/es/guides/replay-links/` | 301 → `/es/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/es/guides/` | 301 → `/es/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/es/guides/model-experiment/` | 301 → `/es/about/` | 数据方法类指南 → 关于页 |
| `/es/countries/japan/` | 301 → `/es/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/es/countries/india/` | 301 → `/es/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/es/countries/united-states/` | 301 → `/es/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/es/countries/south-korea/` | 301 → `/es/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/es/countries/china/` | 301 → `/es/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/es/countries/nigeria/` | 301 → `/es/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/es/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/es/guides/auto-mode/` | 301 → `/es/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/es/guides/speed-controls/` | 301 → `/es/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/es/compare/china-vs-united-states/` | 301 → `/es/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/es/compare/taiwan-vs-japan/` | 301 → `/es/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/es/compare/nigeria-vs-united-states/` | 301 → `/es/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/es/keepsake/` | 301 → `/es/passport/` | 纪念册 → 人生护照 |
| `/pt-br/` | 200 原网址 | 首页：同网址换成新首页 |
| `/pt-br/how-it-works/` | 301 → `/pt-br/about/` | 玩法/概率页 → 关于页 |
| `/pt-br/birth-odds/` | 301 → `/pt-br/about/` | 玩法/概率页 → 关于页 |
| `/pt-br/countries/` | 301 → `/pt-br/play/` | 国家目录 → 游玩页 |
| `/pt-br/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/pt-br/sources/` | 301 → `/pt-br/about/` | 来源/联系 → 并入关于页 |
| `/pt-br/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/pt-br/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/pt-br/contact/` | 301 → `/pt-br/about/` | 来源/联系 → 并入关于页 |
| `/pt-br/compare/` | 301 → `/pt-br/play/` | 对比目录 → 游玩页 |
| `/pt-br/compare/japan-vs-united-states/` | 301 → `/pt-br/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/compare/south-korea-vs-japan/` | 301 → `/pt-br/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/compare/india-vs-united-states/` | 301 → `/pt-br/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/guides/choosing-a-life-simulator/` | 301 → `/pt-br/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/pt-br/guides/quick-play/` | 301 → `/pt-br/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/pt-br/guides/birth-share-vs-population-share/` | 301 → `/pt-br/about/` | 数据方法类指南 → 关于页 |
| `/pt-br/guides/replay-links/` | 301 → `/pt-br/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/pt-br/guides/` | 301 → `/pt-br/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/pt-br/guides/model-experiment/` | 301 → `/pt-br/about/` | 数据方法类指南 → 关于页 |
| `/pt-br/countries/japan/` | 301 → `/pt-br/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/pt-br/countries/india/` | 301 → `/pt-br/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/pt-br/countries/united-states/` | 301 → `/pt-br/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/pt-br/countries/south-korea/` | 301 → `/pt-br/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/pt-br/countries/china/` | 301 → `/pt-br/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/pt-br/countries/nigeria/` | 301 → `/pt-br/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/pt-br/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/pt-br/guides/auto-mode/` | 301 → `/pt-br/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/pt-br/guides/speed-controls/` | 301 → `/pt-br/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/pt-br/compare/china-vs-united-states/` | 301 → `/pt-br/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/compare/taiwan-vs-japan/` | 301 → `/pt-br/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/compare/nigeria-vs-united-states/` | 301 → `/pt-br/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/pt-br/keepsake/` | 301 → `/pt-br/passport/` | 纪念册 → 人生护照 |
| `/fr/` | 200 原网址 | 首页：同网址换成新首页 |
| `/fr/how-it-works/` | 301 → `/fr/about/` | 玩法/概率页 → 关于页 |
| `/fr/birth-odds/` | 301 → `/fr/about/` | 玩法/概率页 → 关于页 |
| `/fr/countries/` | 301 → `/fr/play/` | 国家目录 → 游玩页 |
| `/fr/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/fr/sources/` | 301 → `/fr/about/` | 来源/联系 → 并入关于页 |
| `/fr/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/fr/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/fr/contact/` | 301 → `/fr/about/` | 来源/联系 → 并入关于页 |
| `/fr/compare/` | 301 → `/fr/play/` | 对比目录 → 游玩页 |
| `/fr/compare/japan-vs-united-states/` | 301 → `/fr/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/fr/compare/south-korea-vs-japan/` | 301 → `/fr/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/fr/compare/india-vs-united-states/` | 301 → `/fr/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/fr/guides/choosing-a-life-simulator/` | 301 → `/fr/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/fr/guides/quick-play/` | 301 → `/fr/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/fr/guides/birth-share-vs-population-share/` | 301 → `/fr/about/` | 数据方法类指南 → 关于页 |
| `/fr/guides/replay-links/` | 301 → `/fr/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/fr/guides/` | 301 → `/fr/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/fr/guides/model-experiment/` | 301 → `/fr/about/` | 数据方法类指南 → 关于页 |
| `/fr/countries/japan/` | 301 → `/fr/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/fr/countries/india/` | 301 → `/fr/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/fr/countries/united-states/` | 301 → `/fr/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/fr/countries/south-korea/` | 301 → `/fr/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/fr/countries/china/` | 301 → `/fr/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/fr/countries/nigeria/` | 301 → `/fr/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/fr/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/fr/guides/auto-mode/` | 301 → `/fr/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/fr/guides/speed-controls/` | 301 → `/fr/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/fr/compare/china-vs-united-states/` | 301 → `/fr/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/fr/compare/taiwan-vs-japan/` | 301 → `/fr/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/fr/compare/nigeria-vs-united-states/` | 301 → `/fr/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/fr/keepsake/` | 301 → `/fr/passport/` | 纪念册 → 人生护照 |
| `/de/` | 200 原网址 | 首页：同网址换成新首页 |
| `/de/how-it-works/` | 301 → `/de/about/` | 玩法/概率页 → 关于页 |
| `/de/birth-odds/` | 301 → `/de/about/` | 玩法/概率页 → 关于页 |
| `/de/countries/` | 301 → `/de/play/` | 国家目录 → 游玩页 |
| `/de/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/de/sources/` | 301 → `/de/about/` | 来源/联系 → 并入关于页 |
| `/de/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/de/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/de/contact/` | 301 → `/de/about/` | 来源/联系 → 并入关于页 |
| `/de/compare/` | 301 → `/de/play/` | 对比目录 → 游玩页 |
| `/de/compare/japan-vs-united-states/` | 301 → `/de/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/de/compare/south-korea-vs-japan/` | 301 → `/de/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/de/compare/india-vs-united-states/` | 301 → `/de/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/de/guides/choosing-a-life-simulator/` | 301 → `/de/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/de/guides/quick-play/` | 301 → `/de/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/de/guides/birth-share-vs-population-share/` | 301 → `/de/about/` | 数据方法类指南 → 关于页 |
| `/de/guides/replay-links/` | 301 → `/de/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/de/guides/` | 301 → `/de/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/de/guides/model-experiment/` | 301 → `/de/about/` | 数据方法类指南 → 关于页 |
| `/de/countries/japan/` | 301 → `/de/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/de/countries/india/` | 301 → `/de/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/de/countries/united-states/` | 301 → `/de/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/de/countries/south-korea/` | 301 → `/de/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/de/countries/china/` | 301 → `/de/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/de/countries/nigeria/` | 301 → `/de/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/de/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/de/guides/auto-mode/` | 301 → `/de/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/de/guides/speed-controls/` | 301 → `/de/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/de/compare/china-vs-united-states/` | 301 → `/de/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/de/compare/taiwan-vs-japan/` | 301 → `/de/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/de/compare/nigeria-vs-united-states/` | 301 → `/de/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/de/keepsake/` | 301 → `/de/passport/` | 纪念册 → 人生护照 |
| `/ru/` | 200 原网址 | 首页：同网址换成新首页 |
| `/ru/how-it-works/` | 301 → `/ru/about/` | 玩法/概率页 → 关于页 |
| `/ru/birth-odds/` | 301 → `/ru/about/` | 玩法/概率页 → 关于页 |
| `/ru/countries/` | 301 → `/ru/play/` | 国家目录 → 游玩页 |
| `/ru/about/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/ru/sources/` | 301 → `/ru/about/` | 来源/联系 → 并入关于页 |
| `/ru/privacy/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/ru/terms/` | 200 原网址 | 关于/隐私/条款：同网址保留，内容重写 |
| `/ru/contact/` | 301 → `/ru/about/` | 来源/联系 → 并入关于页 |
| `/ru/compare/` | 301 → `/ru/play/` | 对比目录 → 游玩页 |
| `/ru/compare/japan-vs-united-states/` | 301 → `/ru/about/#japan-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/ru/compare/south-korea-vs-japan/` | 301 → `/ru/about/#south-korea-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/ru/compare/india-vs-united-states/` | 301 → `/ru/about/#india-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/ru/guides/choosing-a-life-simulator/` | 301 → `/ru/alternatives/1in8b/` | 选游戏指南 → 同语言同类游戏对比页 |
| `/ru/guides/quick-play/` | 301 → `/ru/about/#quick-play` | 玩法指南 → 同语言操作说明 |
| `/ru/guides/birth-share-vs-population-share/` | 301 → `/ru/about/` | 数据方法类指南 → 关于页 |
| `/ru/guides/replay-links/` | 301 → `/ru/about/#replay-links` | 玩法指南 → 同语言操作说明 |
| `/ru/guides/` | 301 → `/ru/about/#guides` | 玩法指南 → 同语言操作说明 |
| `/ru/guides/model-experiment/` | 301 → `/ru/about/` | 数据方法类指南 → 关于页 |
| `/ru/countries/japan/` | 301 → `/ru/play/?country=japan` | 国家页 → 游玩页并预设该国 |
| `/ru/countries/india/` | 301 → `/ru/play/?country=india` | 国家页 → 游玩页并预设该国 |
| `/ru/countries/united-states/` | 301 → `/ru/play/?country=united-states` | 国家页 → 游玩页并预设该国 |
| `/ru/countries/south-korea/` | 301 → `/ru/play/?country=south-korea` | 国家页 → 游玩页并预设该国 |
| `/ru/countries/china/` | 301 → `/ru/play/?country=china` | 国家页 → 游玩页并预设该国 |
| `/ru/countries/nigeria/` | 301 → `/ru/play/?country=nigeria` | 国家页 → 游玩页并预设该国 |
| `/ru/alternatives/1in8b/` | 200 原网址 | 同类游戏对比页：同网址保留，内容重写 |
| `/ru/guides/auto-mode/` | 301 → `/ru/about/#auto-mode` | 玩法指南 → 同语言操作说明 |
| `/ru/guides/speed-controls/` | 301 → `/ru/about/#speed-controls` | 玩法指南 → 同语言操作说明 |
| `/ru/compare/china-vs-united-states/` | 301 → `/ru/about/#china-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/ru/compare/taiwan-vs-japan/` | 301 → `/ru/about/#taiwan-vs-japan` | 双国对比 → 两国数据与开局入口 |
| `/ru/compare/nigeria-vs-united-states/` | 301 → `/ru/about/#nigeria-vs-united-states` | 双国对比 → 两国数据与开局入口 |
| `/ru/keepsake/` | 301 → `/ru/passport/` | 纪念册 → 人生护照 |

特殊地址（17 行，`lang` 为空）：

| 地址 | 状态 | 去向 | 规则 |
|---|---|---|---|
| `/support/` | 301 | {lang}/about/ | support(noindex) → 同语言关于页 |
| `/yandex_5a1d54042883dd6c.html` | 200 | （原样） | 验证文件原样保留 |
| `/ads.txt` | 200 | （原样） | AdSense ads.txt 原样 |
| `/robots.txt` | 200 | （重建） | 同路径重建 |
| `/sitemap.xml` | 200 | （重建） | 同路径重建，只列新站 85 页 |
| `/llms.txt` | 200 | （重建） | 同路径保留 |
| `/favicon.ico` | 200 | （原样） | 图标原样 |
| `/manifest.json` | 200 | （原样路径） | PWA 清单同路径 |
| `/sw.js` | 200 | （新版） | 发布清缓存+自注销版 sw.js |
| `/public-assets/og.png` | 200 | （原样路径） | 分享图同路径 |
| `/og.png` | 301 | /public-assets/og.png | 修复外站引用的 404 |
| `/?edu=1` | 200 | /?edu=1 | 首页参数，首页识别即可 |
| `/undefined/ 等6条` | 301 | 见 seo/redirects.json（6 条，目标改成最终新页面） | 保留现有 legacy 301，但目标改为最终页，避免二跳 |
| `/index.html, /zh-cn/index.html 等` | 301 | 对应目录 /、/zh-cn/ …（见 seo/redirects.json） | 307 改为 301 |
| `/data/countries.json` | 200 | （保留，内容可换成新的有出处数据） | 同路径保留 200（AGENTS.md §8 必须保留；SEO-LAYOUT-FINAL 固定文件） |
| `/api/keepsake/*, /api/stripe/webhook` | worker | （Worker） | Worker 路由照常保留（AGENTS.md §4） |
| `/release.json` | 200 | （新版） | 可改 |
