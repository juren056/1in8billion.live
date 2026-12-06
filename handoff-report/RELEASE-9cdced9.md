# 当前预览版上线：2026-12-06

- 网站：https://1in8billion.live （中文：https://1in8billion.live/zh-cn/）
- 用户指令：将刚预览的本地版本部署上线。
- 源码目录：E:/GitHub/1in8billion.live-rewrite-v2，分支rewrite/v2。
- 应用提交：9cdced9c798cc2f7f04350090cc44406784039d2。
- 活动Worker版本：3c966f5d-9b94-47b9-a864-ef8e0101f4d9。
- 部署：eb3b999a-83cc-4d53-b361-b29d9025fe85。
- 生效：2026-12-06 11:39:06 Asia/Shanghai，100%流量。
- 回滚目标：前一活动版本e210135a-a141-446a-9b5a-303aafcc6c8f。

## 本轮范围

发布用户预览的172国模拟器、新首页、图鉴/护照、剧情资料与配套元信息。沿用现有Worker版本上传/激活流程；没有Git推送，没有数据库、DNS或secret改动。全部12个绑定发布前后深比较一致，继承ORDERS原绑定。临时配置已清理。

## 验证

完整npm run verify通过：182测试，0失败；85页、843重定向、172国资料、SEO及资源预算通过。发布上传构建再次执行同一完整门禁。首页初始JS9493B gzip，最坏JS68579B gzip，CSS7380B gzip，保守首载200208B。

本地Ego Lite Chromium：中文首页国家分布10行、出生、人生推进、自动抉择、75岁自然终章、档案及护照保存通过。正式域名：release.json精确匹配源码；85页HTTP200及canonical/description/page-config、11份站点地图精确匹配；14个核心资源及JS传递依赖字节匹配；不存在地址HTTP404。中文线上键盘流程到81岁自然终章并保存护照，导航后记录仍在。

**限制与已发现余项**：线上第三方Advertisement iframe拦截“开启这一生”的鼠标点击。没有点击广告链接，也没有改变生产广告设置；使用键盘激活后完整流程通过，不能据此宣称鼠标体验无问题。需要后续处理广告遮挡。原有真人阅读、实体设备及母语审校证据仍非本轮验收结论；此次没有重新查询GSC或CrUX。

证据：checks/release-preview-20261206-{before,upload,after,http,browser,local}.json。完整verify/upload日志本地保留且忽略提交。本文是发布后记录，不重复部署。
