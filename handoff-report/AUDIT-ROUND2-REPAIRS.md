# 第二轮复查修复与本地验收

本轮依据原始《复查报告》和《CODEX-修复指令》执行。工作目录 `E:\GitHub\1in8billion.live-rewrite-v2`，本地分支 `rewrite/v2`，包含指定的线上源提交 `6b7db850fc77bf55789ad771e2e5abc27085c058`。全部修复分别本地提交；未 push、未创建 PR、未部署，也未更改 Cloudflare 后台、DNS、GSC、AdSense、GA4、Stripe 或数据库。

## 逐项提交

| 项目 | 本地提交 | 实施结果 |
|---|---|---|
| N1 | ecadb97 | Worker 入口合并连续斜杠并保留 query，301 指向规范域名；/404 和 /404.html 直接 404/noindex。 |
| N2 | d6caad3 | 错误模板移除 canonical、alternate/hreflang 和 BreadcrumbList，gate 拒绝 404 canonical。 |
| N3 | 9ab5e92、bb8c8a4 | 11 语言原生 UI 与英语故事按来源标注；许愿标题和说明统一故事语言；补齐出生 kicker、解释与 Echo 标签。 |
| N4 | d11d534 | 11 语言 Sound 和语言按钮辅助名称包含可见文字。 |
| N5 | 21958e1、04fcebb | 动态测量固定栏高度，为页脚留白；护照 CTA 不折行；规则只作用护照栏，保留出生/愿望按钮宽度。 |
| 第一轮 #4 lastmod | 966f301 | 逐页核验真实 Git 依赖日期，子 sitemap 使用其最新日期；排除纯 CSS 依赖。 |
| N6 | 732f1d4 | 顶栏、结局与海报共用最大余数整数百分比函数，1000 组正输入合计 100。 |
| N8 / D8 | 5112b94 | 图鉴只保留精选出生地统计行，移除重复世界卡片统计。 |
| N7 | d704154 | 11 语言新增 compare.featureCol；8 个对比页面使用独立项目表头。 |

N1 仅在本地 Wrangler 配置启用 Worker-first 路由，使 Assets 之前的规范化能生效。原 vars 和 D1 绑定保留。没有执行远程 Wrangler 操作。

## 验收证据

- `checks/r2-final-verify.txt`：完整 build、数据/SEO/资源预算检查、169 项单元测试通过，无跳过。
- `checks/r2-live-gate.txt`、`checks/r2-selftest.txt`：离线检查、本地 1008 项 URL 检查和故障注入 selftest 通过。冻结的 85 个新 URL、843 条重定向保持。
- `checks/r2-http-variants.json`：4 个重复斜杠路径直接 301；两个错误别名及中文不存在路径直接 404/noindex、没有 canonical 和 Location。
- `checks/r2-playwright.txt`、`r2-playwright.json`：`npx playwright test` 的 5 项通过。覆盖日文 Quick 从出生到结局文本节点最近 lang、完整英语许愿、百分比总和、en/de 1280 与 zh-cn 390 页脚不被遮挡、CTA 高度及愿望确认按钮宽度、辅助名称和单一图鉴统计。
- `checks/r2-language-findings.json`：最终违规列表为空。首次遍历发现的原生解释/标签问题已在 N3 后续提交修复。
- `checks/r2-matrix.txt`：85 页面、15 额外窄屏/平板案例、正常出生动画、独立手势音频通过。音频测试等待延迟加载模块解锁后操作，未修改声音引擎。
- `checks/r2-full-flow.txt`：4 Full + 8 Quick、章节/回看/海报/挑战/家庭传递等回归通过。
- `checks/r2-native.txt`：9 种故事 fallback 语言 × 320/390/1280，共 27 次原生 UI/提示检查通过。
- `checks/r2-active-axe.txt`：9 个真实游戏状态无 axe 违规；全流程的 11 个截图状态同样无违规。
- `checks/r2-provenance.json`：22 个交付设计/图标/音频源文件与对应拷贝仍字节一致。
- `screenshots/round2/`：本轮日文出生/愿望/结局、中文图鉴、三个页脚几何场景截图。

Playwright 使用本机 npm 缓存中的测试工具，不添加应用依赖；实际 Chromium 浏览器运行在本地预览。

## lastmod 为何仍相同

`checks/r2-lastmod-provenance.json` 核对全部 85 页精确依赖文件的 Git 日期及提交，以及 11 个子 sitemap 的索引日期。当前各页日期 `2026-11-05T10:37:45+08:00` 来自真实提交 `bb8c8a45325bb94d6590a3a196d95b9ad046b8a8`：该提交更新了全部语言依赖字典。日期相同有 Git 证据，不是构建时钟，也没有人为编造不同日期。

## 剩余范围

文件第 10 节三个可选项（按前缀本地化错误页、大写路径规范化、2 倍海报）本轮未实施。人工阅读计时、安卓真机、母语及文化人工审核仍未验收，自动浏览器检查不代替这些项目。

按指令，GitHub push/PR/合并、生产部署、线上重跑 URL gate、GSC/IndexNow 及安全头决策由站长处理。本轮本地修复没有上线；最近有记录的生产发布源仍为 `6b7db85`。

## Lighthouse 最终结果

本地报告位于 `lighthouse/round2/`，结构化摘要 `checks/r2-lighthouse.json`。a 保留第三方脚本，b 屏蔽约定的广告/统计域名以测量本站基线；未改网站广告或隐私配置。

| 组 | 路径 | P | A | BP | SEO | LCP ms | TBT ms | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| a | / | 95 | 100 | 77 | 100 | 929 | 250 | 0.0000 |
| a | /play/ | 99 | 100 | 77 | 100 | 944 | 118 | 0.0000 |
| a | /zh-cn/codex/ | 97 | 100 | 77 | 100 | 935 | 190 | 0.0030 |
| a | /zh-cn/ | 93 | 100 | 77 | 100 | 954 | 303 | 0.0000 |
| b | / | 100 | 100 | 100 | 100 | 930 | 58 | 0.0000 |
| b | /play/ | 100 | 100 | 100 | 100 | 945 | 0 | 0.0000 |
| b | /zh-cn/codex/ | 100 | 100 | 100 | 100 | 936 | 0 | 0.0030 |
| b | /zh-cn/ | 100 | 100 | 100 | 100 | 945 | 15 | 0.0000 |

全部 8 次 `label-content-name-mismatch` 得分为 1，通过；包含指定 `/zh-cn/codex/`。a 组 BP 77 的失败项为第三方 cookies 与 Chrome Issues，不宣称其为 100；b 组四页 P/A/BP/SEO 均 100，LCP<2500ms、TBT<200ms，所有 CLS<0.05，符合本地基线门槛。
