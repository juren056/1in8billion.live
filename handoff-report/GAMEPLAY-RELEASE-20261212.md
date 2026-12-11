# 核心玩法升级生产发布

- 生产站：https://1in8billion.live/
- 用户本次明确授权发布；北京时间 2026-12-12 完成。
- 源码提交：ee89819d3e67ff0abd539365b7468bf9dcaa46bc。
- Worker：1e4f4728-9e18-4716-9da6-7c82a20b558e；生产流量 100%。
- 部署：1597da17-fb71-4fec-bff3-ae06bb075ad6。
- 上一可回滚 Worker：91038aaa-5c94-430f-8360-c0c47d5e8450。
- 完整构建、数据、SEO、资源检查及 198 项测试通过；12 项生产服务绑定保持一致。
- 主域名 release.json 与源码提交匹配；85 个页面、15 个关键资源、12 个 sitemap、4 个新增剧情节点、国旗数据及真实 404 验收通过。
- 发布传播期间首次验收曾取得旧 HTML 并遇到旧资源 404；后续逐字比对 85 页均与新构建一致，完整资源验收重跑通过。
- IndexNow 自动增量通知实际提交 85 页，返回 200；本轮公共样式及 page-config 中引用的资源哈希变化使全部页面 HTML 摘要发生变化。按内容差异选取，不是无条件全量重提。200 代表已接收，不代表已收录。
- 本地记录的完整视觉/部分交互复验限制仍保留：此次生产检查为 HTTP、HTML、资源和数据验收，不能作为完整手机视觉、子女弹窗键盘操作或 GA4 后台接收已验收的证据。

证据：checks/gameplay-release-http-20261212.json、checks/release-production-ee89819-*.json、checks/indexnow-incremental-latest.json。完整发布构建日志在本地 checks/gameplay-release-20261212.log。
