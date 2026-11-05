# 第二轮复查修复版上线记录

本轮用户明确要求“自动部署上线”，覆盖此次发布的仅本地限制；沿用此前保留现网 ORDERS 绑定的明确授权。使用 site-launch-operator 发布流程。无 Git push、PR、合并、DNS 修改、数据库创建/迁移/重绑、密钥值读取或变更。

## 发布结果

- 源提交：`bd203f9a94a52badc119496b40012c18cfa29fca`，本地 `rewrite/v2`。
- Worker：`1in8billion-live`；新版本：`06ca0fd0-1619-4bf6-9f61-110a9def6940`。
- 活动部署：`803547f1-72aa-4ca9-98f3-9d4fd1d4c016`，100% 流量；时间：`2026-11-05T03:00:35.138222Z`。
- Chrome 实际访问主域名 `/release.json` 确认上述源提交。
- 前一实际活动版本 `d2e6e603-cebd-4d0d-b597-a2047f35ba62` 保留，可用作代码回退目标；未执行回滚。代码回滚不恢复历史订单数据。

## 构建与配置

上传过程重新运行完整 `npm run verify`，169 项通过、0 失败，构建/数据/SEO/资源预算均通过，见 `checks/release-r2-verify.txt`。

临时配置复制原配置，只把本地 ORDERS 声明替换为 unsafe inherit；发布后移除临时文件。上传前最新上传版本与活动版本一致。上传后逐项比较所有绑定名称/类型/D1 ID 和五个公开变量，完全相同；秘密仅比较绑定名称，不读取值。N1 的 Worker-first 路由随本次代码生效。原 wrangler.jsonc 保持不变。

上传命令：`npx wrangler versions upload -c wrangler.release.tmp.jsonc --keep-vars --strict --tag rewrite-v2-bd203f9 --message "Owner-authorized round-two audit repairs bd203f9; retain current bindings"`。

激活命令：`npx wrangler versions deploy 06ca0fd0-1619-4bf6-9f61-110a9def6940@100 -c wrangler.release.tmp.jsonc --message "Owner-approved audit round two bd203f9 production release; retain bindings" --yes`。

## 生产抽查

真实 Chrome 核对：中文图鉴只剩一行精选出生地统计，声音/语言辅助名称包含可见文字；德文护照已保留 1 本护照、9 枚章，滚到底页脚与固定栏无交叠，CTA 高 56px；错误页地址保持 /404.html，robots noindex，canonical/hreflang 均为零。未清除用户存档，未新开人生、选择剧情或触发付款。

命令行对 release、图鉴、错误页、重复斜杠路径均返回 403。此网络不能提供可靠生产状态码/缓存头证据，因此不宣称生产全站 HTTP gate 通过；相应要求已在本地 1008 URL gate 和浏览器测试验证。未绕过安全挑战。

证据：`checks/release-r2-{before,versions-before,bindings-before,bindings-after,after,http,smoke}.json`。完整上传/激活日志为本地忽略的 `checks/release-r2-{upload,activate}.log`。

## 当前状态

第二轮必修修复已上线，取代 AUDIT-ROUND2-REPAIRS.md 的发布前“未部署”状态。GitHub 仍未推送，由站长后续处理。GSC/IndexNow、安全头决策、三个可选修复及 A13 人工阅读计时/安卓真机/母语文化审核未在本轮执行。
