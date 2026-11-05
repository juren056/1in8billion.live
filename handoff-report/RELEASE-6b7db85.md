# 验收修复版发布记录（2026-11-05）

## 项目、范围与授权

此生 / This One Life，Cloudflare Workers 项目 `1in8billion-live`，主域名 https://1in8billion.live 。本轮用户再次明确要求“部署上线”，覆盖本次部署的本地限制，沿用既有 ORDERS 继承授权。工作区 `E:/GitHub/1in8billion.live-rewrite-v2`，分支 `rewrite/v2`，开始时干净。

发布应用源 `6b7db850fc77bf55789ad771e2e5abc27085c058`，含 `ccb0e23` 与 `6b7db85` 的验收修复及独立多语言窗口。未新增应用改动；没有 Git push、PR、合并、数据库迁移／创建／重绑、密钥或 DNS 修改。

## 发布结果

- 新 Worker 版本：`d2e6e603-cebd-4d0d-b597-a2047f35ba62`。
- 活动部署：`3608bd4d-055a-4b30-a68e-78484b353a8c`，100% 流量。
- 生效时间：2026-11-05 01:30:47 UTC / **09:30:47 上海时间**。
- 真实 Chrome 打开主域名 `/release.json`，确认 revision 为 `6b7db850fc77bf55789ad771e2e5abc27085c058`。
- 上一活动且最近上传版本为 `c0e2e80a-b983-40df-8d2f-f84434f69696`，仍为可回退的上一代码版本；未执行回滚。代码回退不恢复历史缺失的订单数据。

## 构建、绑定与动作

上传时重新运行完整 `npm run verify`：158 测试通过、0 失败，预算通过。日志摘要 `checks/release-6b7db85-verify.txt`；完整上传／激活日志为本地忽略的 `checks/release-6b7db85-{upload,activate}.log`。

临时根配置复制原 `wrangler.jsonc`，只将 ORDERS 改为 `inherit`。上传前确认最新上传与活动版本一致；上传后比较全部绑定名称、类型、D1 ID 和五个配置公开变量，完全一致。秘密仅比较绑定名称，从未读取值。原始配置保持不变，临时配置发布后已删除。

命令：`npx wrangler versions upload -c wrangler.release.tmp.jsonc --keep-vars --strict --tag rewrite-v2-6b7db85 --message "Owner-authorized audit repairs 6b7db85; retain existing bindings"`；核对后 `npx wrangler versions deploy d2e6e603-cebd-4d0d-b597-a2047f35ba62@100 -c wrangler.release.tmp.jsonc --message "Owner-approved audit fixes 6b7db85 production release; retain bindings" --yes`。

## 生产抽查

| 检查 | 实际结果 |
|---|---|
| 中文首页与城市 | 新导航、独立语言入口与中文城市名已出现 |
| 语言窗口 | 11 个原生语言名已列出；点击 English 实际进入英文根页 |
| 图鉴 H1 | 初始服务端内容为 Endings Codex；加载后地区统计 9 项、计数单独显示。用户浏览器自动翻译随后将英文界面翻译成中文，未改变浏览器设置 |
| 护照 | 人生护照 H1 独立，已有 1 本护照、9 枚章、1 个出生地正常读取，城市名已本地化 |
| 未完成人生 | 通过继续这一生成功恢复现有阅读页，年龄及保存状态可见；未清除／导入／替换存档，未新开人生或提交故事选择 |
| 手机窗口 | 390 宽模拟视口，11 选项可展开，document scrollWidth 375，没有横向溢出；检查后恢复默认视口 |
| 缓存头 | 命令行对 release、哈希 CSS、OG、图鉴的 HEAD 均收到 403，**未能独立核验生产缓存策略**。本地 29 个原始 HEAD 和门禁已在上一轮通过。403 结果不当作网站正常响应头 |

证据：`checks/release-6b7db85-{before,versions-before,bindings-before,bindings-after,after,http,smoke}.json`；截图 `screenshots/release-6b7db85-{language-window,passport,mobile-language}.png`。

## 保留／未做／后续

- 当前现网已发布本轮修复；[AUDIT-REPAIRS.md](AUDIT-REPAIRS.md) 中“尚未部署”是本次发布前的历史状态。
- 未执行生产全站门禁、Lighthouse 或压力测试；没有广告点击、真实付款或广告填充保证。临时手机视口不等于物理安卓真机。
- 历史 ORDERS 数据缺失未恢复。A13 阅读计时、真机、母语文化签字依然待真实记录。
- GitHub 推送／PR／合并仍按原验收报告交给站主；现网源提交仍可能只在本地。避免以后从旧 GitHub 分支构建覆盖本版。
- 生产缓存原始头及完整生产门禁需在允许的正常网络复核。GSC、IndexNow、安全头决策本轮未操作。
- 报告提交仅保存证据，不重复部署相同应用。
