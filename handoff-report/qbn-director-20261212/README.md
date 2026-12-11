# QBN 动态人生导演与 11 语言本地化交付

工作目录：`E:/GitHub/1in8billion.live-rewrite-v2`；分支：`rewrite/v2`。
本次仅本地修改、构建、测试和提交，不部署、不推送 GitHub。

## 实现

- 接入六条路线的累计与主导路线、条件筛选、确定性加权导演、属性/兴趣/路线选项锁定、概率成败分支、延迟续集队列与危机卡。
- 保留全部原有 23 张剧情卡，合并蓝图实际给出的 15 张新卡，共 38 张。蓝图标题的“14 张”与实际 JSON 数量不符，以完整 JSON 为准。逐字段比较确认 15 张卡原有条件、数值、分支与公式完全保留。
- 新增 11 个语言包，覆盖游戏界面、剧情、事件、职业、兴趣、生命纹理、徽章、场景说明、海报和图表。启动并行加载语言包与游戏数据，语言包请求失败时回退英文；国名使用本地化地区名称。
- 同步首页今日入口与图鉴、护照的词典加载及存档展示，保留旧归档格式、既有人生记录、每日成绩与继承机制。
- 修复图鉴页窄屏表格撑宽页面的问题；护照卡片与长语言文案可在 320px 视口换行，表格只在自身容器内滚动。
- 决策弹窗显示锁定原因、解锁标记、成功率、危机标题和成败提示；身份卡增加路线胶囊。移动端长文案换行，锁定项禁止点击及数字键执行，保留 Esc 关闭与按钮焦点提示。
- 截图验证发现程序化聚焦标题仍可能触发红框，在蓝图样式之外增加了仅作用于弹窗标题的焦点修复；交互按钮的键盘焦点样式保留。
- 为避免现有内容哈希构建器递归处理 engine/events 循环依赖，将纯导演数学与 RNG 放入 `sim-director.js`，从 `sim-engine.js` 保持相同导出；函数体、计算顺序与数值不变。
- 构建输出带内容哈希的语言 JSON，各语言页面注入本语言及英文回退地址。资源预算现在计入语言包和剧情包，未放宽任何预算阈值。

## 验证

- 11 个语言包：完整键结构、非空、占位符及英文残留阈值校验，0 错误。
- 导演专项：12 项通过，包含 11 语言玩法数值一致性、完整人生及全部提取键的解析。
- 上一轮玩法回归：11 项通过；完整 Node 测试：210 项通过，0 失败。
- Playwright/Chrome：27 项通过，覆盖 11 语言移动端完整人生、首页/图鉴/护照已有存档加载、320px 锁定与键盘拒绝、桌面解锁、成败提示、英文回退及无浏览器脚本错误。
- 构建：85 个 SEO 页面、843 个重定向、172 个国家；数据、严格 SEO、资源预算均通过。
- 最坏 JS：77,163 B gzip；CSS：12,725 B gzip；首页初始 JS：15,186 B gzip；计入词典和剧情包的首载估算：265,058 B，均低于现有阈值。

完整输出（最终 `npm run verify` 全流程通过）：

- [最终验证全输出](verification.txt)
- [构建、数据、SEO 与预算](build-and-checks.txt)
- [导演与玩法专项测试](director-gameplay-tests.txt)
- [全部 210 项测试](unit-tests.txt)
- [浏览器测试](browser-tests.txt)
- [浏览器检查记录与截图](browser/checks.json)

浏览器验证使用桌面 Chrome 的移动视口模拟，没有替代真人设备验收。新增非英文文案经过机器翻译、繁体转换与自动化校验，尚未经过母语人工审校。

## 变更文件

- `content/data/story-locales/de.json`
- `content/data/story-locales/en.json`
- `content/data/story-locales/es.json`
- `content/data/story-locales/fr.json`
- `content/data/story-locales/ja.json`
- `content/data/story-locales/ko.json`
- `content/data/story-locales/pt-br.json`
- `content/data/story-locales/ru.json`
- `content/data/story-locales/th.json`
- `content/data/story-locales/zh-cn.json`
- `content/data/story-locales/zh-tw.json`
- `content/data/story-pack.json`
- `handoff-report/qbn-director-20261212/README.md`
- `handoff-report/qbn-director-20261212/browser-tests.txt`
- `handoff-report/qbn-director-20261212/browser/checks.json`
- `handoff-report/qbn-director-20261212/browser/ending-en.png`
- `handoff-report/qbn-director-20261212/browser/ending-ja.png`
- `handoff-report/qbn-director-20261212/browser/ending-zh-cn.png`
- `handoff-report/qbn-director-20261212/browser/locked-320px.png`
- `handoff-report/qbn-director-20261212/browser/unlocked-desktop.png`
- `handoff-report/qbn-director-20261212/build-and-checks.txt`
- `handoff-report/qbn-director-20261212/director-gameplay-tests.txt`
- `handoff-report/qbn-director-20261212/unit-tests.txt`
- `handoff-report/qbn-director-20261212/verification.txt`
- `package.json`
- `scripts/asset-budget-v2.mjs`
- `scripts/build-v2.mjs`
- `scripts/test-sim-director-ui.py`
- `scripts/validate-sim-locales.mjs`
- `site/css/game.css`
- `site/js/collection-ui.js`
- `site/js/home-ui.js`
- `site/js/shell.js`
- `site/js/sim-art.js`
- `site/js/sim-charts.js`
- `site/js/sim-data.js`
- `site/js/sim-director.js`
- `site/js/sim-engine.js`
- `site/js/sim-events.js`
- `site/js/sim-i18n.js`
- `site/js/sim-shared.js`
- `site/js/sim-ui.js`
- `tests/sim-dynamic-director.test.mjs`
