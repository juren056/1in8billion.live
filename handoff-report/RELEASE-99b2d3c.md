# 首页地球范围修复发布

沿用用户修复及上线授权、现网ORDERS绑定授权。仅本地rewrite/v2提交；未push、开PR、修改DNS/数据库/密钥/广告策略。

- 应用源：99b2d3cfd7dcb5f8c183aaab8d49548e8c8f57ce。
- Worker：1in8billion-live；版本：21e05535-1164-4400-8ed7-d635fa47d8f6。
- 部署：227595ac-3f84-4fee-b370-b51d32355c02，100%流量。
- 上海时间：2026-11-06T07:43:50.930134+08:00。
- 首页：https://1in8billion.live/zh-cn/ 。
- 前一实际活动版本a5ab2bf4-dae8-4c88-a964-9679cb905bd9保留作代码回退目标；未执行回滚，不代表历史订单数据恢复。

## 修复及验证

详见GLOBE-SCOPE-FIX.md。首页画布仅在首页可见，离开首页立即隐藏并暂停；其他页面柔和模式切换不会恢复首页动画，出生独立地球保留。

本地完整verify176项通过；85生成页检查通过；中英文390/1280尺寸24直接访问与同文档切页案例通过，验证隐藏、停止绘制、柔和切换、返回恢复和独立出生地球。发布上传再次完整verify176通过、0失败，构建预算通过。未对无关功能扩大测试或改变设计。

当前上传前最新版本与现网活动一致；临时发布配置只将ORDERS设为inherit，上传后12绑定名称/类型/ID与5公开变量一致，秘密仅比较名称。上传一次、激活一次，原wrangler.jsonc保持不变。

真实Chrome确认release.json修订为99b2d3c；首页#globe为hidden=false/display=block，实际点击护照入口同文档跳转后为hidden=true/display=none。未新开人生覆盖站主存档、改变偏好、点击广告或付款。停止绘制计数和出生保留在隔离本地浏览器实测，不冒充生产动态插桩。未执行生产压力/全站gate或绕过安全挑战。A13人工验收维持待办。

证据：checks/release-globe-{before,versions-before,bindings-before,bindings-after,after,smoke}.json及release-globe-verify.txt。完整发布日志在本地忽略.log。临时配置/API元数据清理，报告提交不再部署。
