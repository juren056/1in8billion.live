# ui-v4 生产发布与验收记录

## 项目、范围与授权

- 此生 / This One Life，浏览器人生游戏，主域名 https://1in8billion.live 。本轮发布已验收的 ui-v4 和后续八项修复，不新增设计。
- 工作区 `E:/GitHub/1in8billion.live-rewrite-v2`，本地分支 `rewrite/v2`；发布源 `c03ba12c3a91d82501b67f104c76f4359c029cc8`，开始时工作区干净。
- Cloudflare Workers 项目 `1in8billion-live`；`npm run verify` → `dist`，Worker 入口 `src/worker.js`。
- 本轮用户明确要求“部署上线”，覆盖该次发布的本地禁令；沿用会话已授权的 ORDERS 继承方式。未推送 Git、未开 PR、未修改 DNS、密钥、数据库或公开变量。
- Git 自动发布未配置/改动；使用当前既有 Wrangler 版本上传→检查→激活流程。

## 任务与进度

| 工作 | 状态 / 证据 |
|---|---|
| 核对身份、工作区、活动版本 | 完成；旧活动与最近上传均为 f1772f43，保存 before / versions-before 元数据 |
| 既定内容、UI、图标与 SEO | 保留；本轮无应用修改，22 组来源字节一致检查见上一轮报告 |
| 本地构建 | 上传时重新执行 verify，150 测试通过、0 失败，资产预算通过 |
| 上传、绑定比较 | 完成；全部绑定名称/类型/ID 及五个公开变量前后一致 |
| 上线与线上游戏抽查 | 完成；release.json 源码一致，中文开局→出生→愿望→章节→正文→首次选择结果与保存通过 |
| 移动/语言 | 真实 Chrome 390 宽视口：法语提示可命中、无横向溢出；不等于安卓真机 |
| 图鉴/护照 | 保留的已完成人生正确加载，1 本护照、9 枚真实章；未删除或导入记录 |
| 跳转/未找到页 | how-it-works 到 about；不在冻结清单的 zh-hans 显示未找到页；仅导航观察，不声称独立测得 HTTP 301/404 |
| 搜索/统计 | 沿用；本轮未操作 GSC/Bing/GA4，不新增收录或接收声明 |
| 竞品研究、生图、推广、收费测试 | 不适用：本轮为既定版本发布，不扩大范围 |

## 发布与回退目标

- 产品版本 `2.0.0`；线上 `/release.json` 显示完整源提交 `c03ba12c3a91d82501b67f104c76f4359c029cc8`。
- 新 Worker 版本 `c0e2e80a-b983-40df-8d2f-f84434f69696`。
- 活动部署 `f522d165-8dad-417d-a10c-735849f628ff`，100% 流量。
- 生效时间 2026-11-04 18:07:16 UTC / **2026-11-05 02:07:16 上海时间**。
- 上一可回退代码版本仍为 `f1772f43-3c73-4319-a72a-324e31fb4056`，未执行回滚。回退代码不会恢复历史缺失数据库。
- 原始 `wrangler.jsonc` 未改。临时配置仅将 ORDERS 声明为 inherit，上传及激活后已删除；没有创建、替换、重绑数据库。
- 命令：`npx wrangler versions upload -c wrangler.release.tmp.jsonc --keep-vars --strict --tag rewrite-v2-c03ba12 --message "Owner-authorized ui-v4 release c03ba12; preserve current ORDERS and vars"`，随后 `npx wrangler versions deploy c0e2e80a-b983-40df-8d2f-f84434f69696@100 -c wrangler.release.tmp.jsonc --message "Owner-approved ui-v4 c03ba12 production release; retain bindings" --yes`。
- 第一次临时配置用了不受识别的扩展名，CLI 在上传前拒绝；改为 jsonc 后成功。无额外版本或流量切换。
- 官方依据：[版本上传与部署](https://developers.cloudflare.com/workers/wrangler/commands/workers/)、[绑定继承说明](https://developers.cloudflare.com/workers/observability/errors/)。继承前确认最近上传就是原活动版本，上传后再次比较。

## 证据与边界

`checks/release-c03ba12-{before,versions-before,bindings-before,bindings-after,after,smoke}.json`；完整构建与上传、激活日志在本地忽略的 `checks/release-c03ba12-{upload,activate}.log`。截图：`screenshots/release-c03ba12-{home,reader,mobile-fr}.png`。

线上为真实域名的 Chrome 抽查，不是生产全站压力/门禁测试。没有点击广告、进行真实付款或声称广告填充成功。A13 真人阅读计时、安卓真机、母语与文化审校仍未签字；历史缺失 ORDERS 数据未恢复。

此前报告“本轮 ui-v4 未部署”的段落均为本次发布前的历史状态，由本记录覆盖。后续报告提交仅保存证据，不再部署相同应用。
