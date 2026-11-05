# ui-v4 设计还原与本地技术验收

2026-11-05 · 本地 `rewrite/v2`；本次视觉修改尚未部署。

## 依据与实现

以 `handoff/AGENTS.md`、冻结的 `handoff/docs/SEO-LAYOUT-FINAL.md`、`handoff/design/ui-v4/` 和 `handoff/images/key-screens/` 为依据。复用最终原型的 HTML 组件结构、样式、图形和交互；现有游戏引擎提供实际状态与数据。

- 首页：原型中的滚轮、星尘地球、底部操作区和模式选项；首页开始入口直接进入出生动画。
- 出生：三张命运牌依次揭晓，姓名展开；完成后隐藏跳过按钮，主按钮回到原稿位置。
- 小说：全屏章节标题与章末钩子、纸面读页、按实际年龄定位的纵向河流、三选项、人物/记忆/数据页签。650 ms 长按、取消、滑动预览、键盘操作继续有效。
- 结局：原稿的星座变河流海报、愿望回顾、解锁卡、如果当时、下一生接力和底部分享操作。
- 护照：横向纸面护照、九枚真实记录印章、封蜡、机读区；正常模式依次盖章，柔和模式直接显示。详情保留结束年份、结局、评分、回放入口和家族来源。
- 图鉴：原稿的左右标题区、点阵、三个主要页签、国家选择、已解锁大卡和未走过的剪影。已解锁卡优先显示。首屏结构服务端输出，避免读取本地进度时大幅跳动。

原型 `tokens.css`、`app.css`、`codex.css` 的源样式与当前对应文件逐字节相同；V1 图标、声音 V2 与冻结重定向数据也逐字节核对。详情：`checks/reference-provenance.json`。图鉴专用样式独立构建，避免其 `.slot` 规则污染首页滚轮。

## 按交接文件替换的示意内容

- 原型的 172 国、12,408 人、示意寿命和示意因果比例，分别使用当前 30 个精选出生地、实际本地收藏、实际剧情结束年龄和已记录事件比例。
- 「今日同命」按 MVP 规划仍未开放；原稿同位置保留紫色操作卡，入口为真实可用的图鉴，没有模拟在线人数。
- 标题、描述、首页 H1、85 个网址、843 个重定向、多语言、数据来源、存档、API、统计和广告接入沿用交接约定。冻结首页 H1 作为可见小标题保留，原稿大字滚轮另行显示。
- 截图中的三本护照来自实际操作完成的三段人生，没有注入原型示意存档。人物、国家、名称、年份与文案随真实游戏状态变化。
- 顶栏收纳了必须保留的四个站点入口、语言及独立音乐/音效控制；视觉小按钮保留原稿尺寸，扩展实际点击区域。

## 技术验收

- `npm run verify`：148 / 148，通过；资源预算通过。
- 冻结网址检查：offline PASS；本地 1002 项 PASS；门禁自测 SELFTEST PASS。
- 4 次完整人生 + 8 次速览：390 / 1280，中英文；另行验证回溯、家族接力、海报 PNG 540×960、挑战复制、导出、损坏代码拒绝与重置后导入完全一致。
- 85 个页面全部检查；补充 320 / 360 / 768 的 15 次读页操作；正常出生动画、滚轮和独立音量操作通过。没有记录到页面运行异常。
- 11 个截图状态及全部 9 个游戏状态 axe 检查无违规。
- Lighthouse 只测试本地。a 为原样；b 为屏蔽指定第三方广告/统计请求；b 的五个独立阻断匹配项保存在原始报告中。a 中的第三方 Chrome Issues 影响 BP 分数，按计划分别列出。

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

## 逐屏对照证据

| Design screen | Mobile evidence | Desktop evidence |
|---|---|---|
| `handoff/images/key-screens/01-home-mobile.png` / `-desktop.png` · zh-cn | [home 390](screenshots/reference/home-390-zh-cn.png) | [home 1280](screenshots/reference/home-1280-zh-cn.png) |
| `handoff/images/key-screens/01-home-mobile.png` / `-desktop.png` · en | [home 390](screenshots/reference/home-390-en.png) | [home 1280](screenshots/reference/home-1280-en.png) |
| `handoff/images/key-screens/02-birth-reveal-mobile.png` / `-desktop.png` · zh-cn | [birth 390](screenshots/reference/birth-390-zh-cn.png) | [birth 1280](screenshots/reference/birth-1280-zh-cn.png) |
| `handoff/images/key-screens/02-birth-reveal-mobile.png` / `-desktop.png` · en | [birth 390](screenshots/reference/birth-390-en.png) | [birth 1280](screenshots/reference/birth-1280-en.png) |
| `handoff/images/key-screens/03-chapter-title-mobile.png` / `-desktop.png` · zh-cn | [chapter-title 390](screenshots/reference/chapter-title-390-zh-cn.png) | [chapter-title 1280](screenshots/reference/chapter-title-1280-zh-cn.png) |
| `handoff/images/key-screens/03-chapter-title-mobile.png` / `-desktop.png` · en | [chapter-title 390](screenshots/reference/chapter-title-390-en.png) | [chapter-title 1280](screenshots/reference/chapter-title-1280-en.png) |
| `handoff/images/key-screens/04-chapter-reader-mobile.png` / `-desktop.png` · zh-cn | [chapter-reader 390](screenshots/reference/chapter-reader-390-zh-cn.png) | [chapter-reader 1280](screenshots/reference/chapter-reader-1280-zh-cn.png) |
| `handoff/images/key-screens/04-chapter-reader-mobile.png` / `-desktop.png` · en | [chapter-reader 390](screenshots/reference/chapter-reader-390-en.png) | [chapter-reader 1280](screenshots/reference/chapter-reader-1280-en.png) |
| `handoff/images/key-screens/05-chapter-hook-mobile.png` / `-desktop.png` · zh-cn | [chapter-hook 390](screenshots/reference/chapter-hook-390-zh-cn.png) | [chapter-hook 1280](screenshots/reference/chapter-hook-1280-zh-cn.png) |
| `handoff/images/key-screens/05-chapter-hook-mobile.png` / `-desktop.png` · en | [chapter-hook 390](screenshots/reference/chapter-hook-390-en.png) | [chapter-hook 1280](screenshots/reference/chapter-hook-1280-en.png) |
| `handoff/images/key-screens/06-ending-mobile.png` / `-desktop.png` · zh-cn | [ending 390](screenshots/reference/ending-390-zh-cn.png) | [ending 1280](screenshots/reference/ending-1280-zh-cn.png) |
| `handoff/images/key-screens/06-ending-mobile.png` / `-desktop.png` · en | [ending 390](screenshots/reference/ending-390-en.png) | [ending 1280](screenshots/reference/ending-1280-en.png) |
| `handoff/images/key-screens/07-codex-mobile.png` / `-desktop.png` · zh-cn | [codex 390](screenshots/reference/codex-390-zh-cn.png) | [codex 1280](screenshots/reference/codex-1280-zh-cn.png) |
| `handoff/images/key-screens/07-codex-mobile.png` / `-desktop.png` · en | [codex 390](screenshots/reference/codex-390-en.png) | [codex 1280](screenshots/reference/codex-1280-en.png) |
| `handoff/images/key-screens/08-passport-mobile.png` / `-desktop.png` · zh-cn | [passport 390](screenshots/reference/passport-390-zh-cn.png) | [passport 1280](screenshots/reference/passport-1280-zh-cn.png) |
| `handoff/images/key-screens/08-passport-mobile.png` / `-desktop.png` · en | [passport 390](screenshots/reference/passport-390-en.png) | [passport 1280](screenshots/reference/passport-1280-en.png) |
| `handoff/images/key-screens/08b-passport-stamps-mobile.png` / `-desktop.png` · zh-cn | [passport-stamps 390](screenshots/reference/passport-stamps-390-zh-cn.png) | [passport-stamps 1280](screenshots/reference/passport-stamps-1280-zh-cn.png) |
| `handoff/images/key-screens/08b-passport-stamps-mobile.png` / `-desktop.png` · en | [passport-stamps 390](screenshots/reference/passport-stamps-390-en.png) | [passport-stamps 1280](screenshots/reference/passport-stamps-1280-en.png) |

另有愿望页、选择卡及实际下载的海报，位于 `screenshots/reference/`。本报告不把示意内容不同的截图宣称为像素完全相同；位置、层级、颜色、字体尺度和交互按最终原型落实。

## 仍需人工完成

A13：真实阅读计时、安卓真机体验、母语与文化审校仍待人工验收。模拟器尺寸测试不等同于真机；自动检查不替代这些项目。本次未发布，历史 ORDERS 数据库问题也未改动。


## 后续复核

2026-11-05：模式保存、出生键盘焦点、原生语言回退提示与控件、正文重复回响、长卡触屏滚动及长标题顶栏均已修复并复测。新的 150 项测试及本地性能结果见 [REMAINING-COMPLETION.md](REMAINING-COMPLETION.md)。设计来源副本未改；A13 仍待人工，本轮未部署。


## 上传验收报告后的本地修复

2026-11-05：[AUDIT-REPAIRS.md](AUDIT-REPAIRS.md) 记录描述性 H1、地区／页签／国家计数、城市本地化、出生物件、海报比例、护照与大厅布局，以及独立语言窗口。数据均来自真实记录／规则，原型示意分母未照搬。已通过本地测试及 CLS 门槛，尚未推送或部署。
