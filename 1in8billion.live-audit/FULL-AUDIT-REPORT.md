# 全站 SEO 审计与修复 — 2026-11-27

> 发布状态更新：用户随后授权部署，已于2026-11-27 14:03（上海）上线到100%流量。85页、11份sitemap及中英文游戏开局验证通过，见 [发布记录](../handoff-report/RELEASE-62cce05.md)。下文“尚未部署”描述的是初次审计完成时的状态，由本更新覆盖。

## 范围与版本

审计对象是当前正式站 https://1in8billion.live 的 85 个 canonical 页面、11 种语言、11 个语言 sitemap，以及新版源码 `E:/GitHub/1in8billion.live-rewrite-v2`。原目录 `E:/GitHub/1in8billion.live` 为旧版 258 页，不能用其构建产物发布新版。

全部 85 页均公开 GET 核验，不是抽样。`pages-live.json` 提供逐 URL 状态、canonical、description、主要标签数量和 JSON-LD 检查；`pages-local.json` 提供全部本地页面的资源、锚点、重复 ID、图片和结构化数据检查。未运行生产 gate、压力测试或 Lighthouse。

## 已发现并修复

| 优先级 | 影响 | 证据与修复 |
|---|---|---|
| High | 11 个 About 页 | 原 description 声称使用 WHO/世界银行数据；实际出生数据及当前来源表仅使用 UN WPP 2024。直接更新元数据 CSV 为真实的 2023 年出生数据、30 国条件抽样、虚构说明和保存信息。保持标题、网址、索引规则不变。 |
| Medium | 11 个 Play 页 | 国家列表显示全球出生占比，游戏实际按30国出生数重新归一化。复用现有本地化 dataIntro，明确73.2%覆盖率、抽样范围和概率分母；内容直接出现在 HTML，不依赖 JS。 |
| Medium | 11 个 Play 页首屏 | 初始化游戏时重建已绘制的标题，导致LCP延迟。保留原静态标题节点，仅更新其余控件；本地移动LCP从3.45秒降至1.20秒。 |
| Medium | 构建检查 | 旧 SEO 检查主要断言字符串存在；增加唯一 meta/title/canonical/robots、字符编码位置、重复 ID、资源、图片尺寸/alt、JSON-LD、全部 sitemap URL 精确覆盖及 alternate、来源和概率解释断言。 |

元描述改动在权威文案源 `handoff/seo/meta-copy.csv` 中完成；`SEO-LAYOUT-FINAL.md` §0 明确文案措辞不属于冻结范围。85 URL 清单、843重定向和 hreflang 分组均未修改。

## 全站检查结果

- 85/85 正式页面返回 200，canonical 与公开 URL 一致；无请求失败。
- 本地85页没有缺失资源、失效锚点、重复 ID、缺失图片 alt/尺寸或无效 JSON-LD。
- sitemap 根索引和11个子 sitemap 与85个规范网址一一对应，hreflang 与页面分组一致。
- 843 个重定向的目标和无链关系通过现有契约测试。公开抽测 HTTP、www、无尾斜杠、index.html、旧指南均为301；未知页面为404。并未声称逐个在线访问843条旧网址。
- 全85页元描述按语言唯一；主要标题结构没有跳级；可见 FAQ 与 FAQPage 内容一致。保留 FAQ 语义，不承诺获得 Google 富结果。
- 来源、联系、隐私、虚构声明存在；没有添加虚假作者、评论或评分。
- 图鉴和护照有静态说明和空状态；个人进度依赖本地存储，不伪造可抓取的个人内容。
- robots 允许抓取；llms.txt、语义 HTML 和真实链接可供代理读取。本次未运行 Lighthouse Agentic Browsing，未声称 WebMCP 或完整代理就绪分数通过。

## 验证

`npm run verify` 全通过：构建、数据、严格 SEO、资源预算和176项测试（0失败）。URL gate `--offline` 与 gate selftest 均通过；没有把离线自测当成线上所有重定向验收。

22 个受影响页面 × 390/1280 两种宽度，共44个无 JavaScript 浏览器检查通过：H1可见、无横向溢出、概率解释直接可读；见 `browser.json` 和4张截图。另有中英文2项JS回归确认标题节点保持不变且速读开局正常。

85页资源预算：最坏 JS 54,703 B gzip，CSS 20,027 B gzip，首页初始 JS 13,198 B gzip，保守首载249,159 B，均在现有预算内。

本地 Lighthouse 只抽测 `/` 和 `/play/`，移动模拟、屏蔽第三方域名，SEO均为100。首页性能96、LCP1.20秒、CLS0、TBT232毫秒；游玩页修复前性能91/LCP3.45秒，修复后性能100/LCP1.20秒/CLS0/TBT0。首页单次TBT仍略高于200毫秒参考值，需后续重复与真实环境测量，未声称其通过该项阈值；完整数值见 `lighthouse-home.json`、`lighthouse-play.json`。本地开发服务器还会移除统计标记，因此这些数据仅代表第一方实验室环境，不能替代生产广告性能或 CrUX。没有测量真实用户INP。

## 分数与限制

已执行的本地自动检查通过率为100%；这不等于全站搜索质量100分。未生成混合真实与估算的总健康分：缺少 GSC、GA4、CrUX、外链和完整生产 CWV 证据，无法可靠量化排名、收录及权威性。

未取得 Google Search Console 或分析账号数据，未核验每页实际收录、流量、关键词和外链。未验证竞品在2026-11-04快照后是否变更；对比页保留原日期，不伪称本日复核。新增多语言描述仍建议母语人工校对，不将机器检查视为母语审校。

修复已在本地完成，**尚未部署，线上仍可能展示旧文案**。按 `handoff/AGENTS.md` §0.2–0.3，本轮没有 push、发布、修改云配置或提交 GSC/IndexNow。上线由站长执行。

检查依据包括 Google Search Essentials：https://developers.google.com/search/docs/essentials 。满足技术条件不保证抓取、收录或排名。
