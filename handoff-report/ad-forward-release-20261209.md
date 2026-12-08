# 广告位调整发布验收

- 生产地址：https://1in8billion.live/
- 发布代码：6b91aeb3a7bcaefe3423182878a191291c986565
- Worker 版本：02bbdf9f-20f8-4fca-a9a5-13f72594ea99，流量 100%。
- 部署：9a4fe505-438f-4ae3-8d45-5e5797a2ca03。
- 上一可回滚版本：669c78b9-ade6-4017-ae1a-43512feefa71。
- 构建及测试：183 项通过，0 失败；12 项服务绑定保持一致。
- 线上验收：release.json 匹配发布代码；85 页、11 个 sitemap、15 个资源及真实 404 检查通过。
- 简体中文代表页广告位：首页 3、图鉴 2、护照 2、游戏 1、关于 2、对比 2，前移标记符合预期。
- 本次未修改 AdSense 后台；广告位存在不代表每次都获得 Google 填充。
- 限制：上一轮浏览器复测超时，未完成最终手机端视觉复核。此次线上验收为 HTTP、HTML 和资源检查，不能替代真实广告素材的视觉验收。

证据见 checks/release-ad-forward-20261209-*.json 和 checks/ad-forward-live-placements.json。
