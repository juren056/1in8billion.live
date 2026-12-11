# 核心玩法升级：本地改动与验证

后续状态：用户于 2026-12-12 授权部署，本改动已发布；本文件以下“未提交/未部署”是原本地交付时的历史状态。最新生产证据见 [发布验收](GAMEPLAY-RELEASE-20261212.md)。

工作区：`E:/GitHub/1in8billion.live-rewrite-v2`，分支 `rewrite/v2`，修改基于 `727e837`。
执行范围：附件 P0/P1/P2，以及随后补充的 4.5 UI/UX 和第 6 节联动要求。
本轮修改尚未提交、推送或部署；没有执行 deploy 脚本或生产 IndexNow 通知，没有引入 npm 依赖或修改后端/数据库。

## 逐文件改动

| 文件 | 改动 |
| --- | --- |
| `site/js/sim-engine.js` | addBadge/hydrateLife 兼容旧徽章对象，活跃 Set 用 toJSON 保留为数组；年度 family/work/arcs/peers/mortality/event 子随机流；决策独立随机流、因果来源/回响记录；UTC D1 日期种子、个人设置风险隔离、确定性本地影子模拟；迁徙与出生国保留；子女续玩、代数与家系、成年继承一次到账；补上死亡当年继承入账；摘要兼容新增字段。 |
| `site/js/sim-events.js` | 条件取反递归、fx 条件、迁徙资格；新增效果；回响决策优先；里程碑同行者对照、同行者离世状态；十年色块与挑战分享文案。 |
| `site/js/sim-ui.js` | 两个续档入口 hydration；roll 清理旧 seed/country；同行者未读提示；回响横幅及结局列表；每日入口、UTC 倒计时、首次手动成绩、托管标记、60 局本地对照；迁徙/代数胶囊；子女选择模态框；Esc、Tab 焦点约束；四个静默 GA4 事件。新增回响文本转义。 |
| `content/data/story-pack.json` | 新增 emigrate_chance、echo_friend_loan、echo_venture_crossroads、echo_overseas_roots 四节点及三语标题、说明、选项、提示、性格与自动倾向权重。 |
| `site/css/game.css` | 纸质卡片风格、柔和琥珀未读点、85dvh 弹窗、窄屏折行、44px 点击高度、两栏百分位及手机堆叠、低动效规则、子女卡片和备份对话框布局。 |
| `site/js/sim-data.js` | 注册 border_crosser 与 three_generations 三语名称及说明。 |
| `site/js/collection-ui.js` | 新徽章图形/解锁提示；当前模拟器备份提供合并/替换选择，保留新字段与已有每日正式成绩；接受不含每日成绩的旧备份。 |
| `site/js/passport.js` | 历史 CS1 护照可校验、导出、导入可选 dailyRecords；合并同日优先已有记录。未改历史引擎。 |
| `site/js/collection.js` | 历史护照“替换”路径保留已有每日正式成绩。 |
| `site/js/home-ui.js` | 在首页主按钮旁动态追加当天 UTC 同局链接；已完成显示练习；不导入模拟主引擎。 |
| `site/js/sim-art.js` | 分享画面顶部追加 DAILY 日期或家族代数小字角标。 |
| `scripts/prepare-world-countries.mjs` | 基于 iso2 生成国旗，补 ALB/SWZ 简繁中文名称。 |
| `content/data/world-countries.json` | 同步国旗和指定名称；逐字段检查确认出生、人口、PPP、死亡率等模型输入未改。 |
| `scripts/asset-budget-v2.mjs` | 新功能使游戏页总 JS 超过旧 75000B gzip 阈值，仅将 play 页上限更新为 85000B；其他页面 75000B、首页初始 JS 18000B 等约束保留。此为明确预算调整，不是压缩后仍满足旧阈值。 |
| `tests/sim-gameplay-upgrade.test.mjs` | 新增 11 项测试，覆盖徽章往返、流隔离、每日确定性和基准、因果闭环、继承与死亡当年结算、迁徙、同行者/三语/色块、两套护照备份、国旗与中文名称。 |

## 实际执行与结果

1. `node --test tests/sim-gameplay-upgrade.test.mjs`：11 tests / 11 pass / 0 fail。
2. `npm run verify`：构建、数据、SEO、资源预算与完整测试执行成功；198 tests / 198 pass / 0 fail / 0 skipped。
3. `npm run build`：85 SEO pages / 843 redirects / 172-country simulator。
4. SEO：85 页 canonical、hreflang、sitemap、JSON-LD、元信息及资源校验通过。
5. 资源：游戏最大 JS 82760B gzip；CSS 11793B gzip；首页初始 JS 14884B gzip；保守首载 179238B。LCP 未做新的实测，不能以预算结果代替 LCP 结论。
6. `git diff --check`：通过（仅显示仓库 CRLF 转换提示）。
7. 数据前后逐字段比较：国别变化仅限 flag / name_zh / name_tw，抽样与风险输入保留。

完整构建日志：`checks/gameplay-upgrade-verify-20261211.log`（本地忽略文件）。

## 浏览器检查及尚未完成部分

已观察：本地简体中文准备页包含每日日期/打卡/倒计时入口；每日出生流程可进入；构造的 107 岁每日测试存档在死亡结算后写入首次正式记录；结局页显示本地模拟对照和单份因果回响列表。受检页面 DOM 尺寸未发现内容向右溢出。

未完成：截图工具两次 captureScreenshot 超时，后续原生点击和恢复页面也出现 renderer unresponsive，因此没有声称完整手机/桌面视觉验收、子女模态框操作、Esc/焦点、GA4 四事件或所有三语浏览器流程已通过。浏览器中首次托管标记读取早于事件稳定，结果未作为通过证据。

测试只使用本地 127.0.0.1:4186；已备份并恢复该 origin 的原有 cisheng.sim.v1 存档，恢复读回一致。未触及线上用户存档。当前模拟器实际存档键为 cisheng.sim.v1，历史系统 cisheng.v1 也未改名。当前模拟器原有 base64 备份及历史 CS1 格式各自保持，未混用。

## 行为边界

- 同局成绩仅为本地首次手动完局，自动托管不计入；不提供服务端反作弊。
- 百分位来自相同起点的 60 局本地模拟，不是真实玩家排行。
- UTC 00:00 是每日日期边界；旧 D1 链接仍可重玩对应日期。
- 继承使用父母简要快照，避免整棵家谱循环引用和存档无限嵌套。
- 视觉上下文文档仍包含旧版叙述，本轮以用户的 172 国规范和现行构建入口为准，未扩展修改无关设计文档。
