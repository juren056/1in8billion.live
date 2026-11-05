# 三种出生开场与开关状态发布记录

用户明确授权“按照计划执行，并测试验证后自动部署上线”。使用现有 Cloudflare Workers 发布链；没有 Git push、PR、合并、DNS、密钥或数据库修改。此前保留 ORDERS 现网绑定的授权继续适用。

- 源提交：86f16b9d8dad504edc3d0146d8c00651d3b502a7，含控件修复4fe8ff2和三种开场86f16b9。
- Worker：1in8billion-live；版本：61951925-f736-4a12-8d6e-0c3aefeb54ff。
- 活动部署：3c65ded4-5ca0-48cc-aef3-ad39432a0189，100%流量。
- 生效时间：2026-11-05T22:19:10.235664+08:00（上海）。
- 主域名：https://1in8billion.live/zh-cn/ ，游戏：https://1in8billion.live/zh-cn/play/ 。
- 前一实际活动版本06ca0fd0-1619-4bf6-9f61-110a9def6940仍可作为代码回退目标，未执行回滚；代码回退不恢复历史订单数据。

## 发布验证

上传时重新执行完整verify，171项通过、0失败，预算通过。发布前17个出生浏览器案例、33个11语言响应式控制案例、5个既有Playwright回归和1008本地URL检查通过，见BIRTH-EFFECTS-ACCEPTANCE.md及对应原始记录。

上传前确认最新上传版本与活动版本一致。临时配置只将ORDERS设为unsafe inherit；上传后对所有绑定名称、类型、D1 ID及五个公开变量逐项比较，相同。秘密只核对名称，不读取值。原wrangler.jsonc未改，临时配置与原始API临时文件在发布后移除。

上传：npx wrangler versions upload -c wrangler.release.tmp.jsonc --keep-vars --strict --tag rewrite-v2-86f16b9 --message "Owner-authorized three birth openings and switch states 86f16b9; retain bindings"。

激活：npx wrangler versions deploy 61951925-f736-4a12-8d6e-0c3aefeb54ff@100 -c wrangler.release.tmp.jsonc --message "Owner-approved three birth openings and audio state UI 86f16b9; retain bindings" --yes。

## 线上抽查与边界

真实Chrome访问/release.json确认源提交；首页声音面板显示音乐关、音效开，对应状态/aria-pressed一致，柔和模式为关；游戏页两种节奏、可用开始按钮及已有继续人生入口正常。没有更改用户音乐偏好、清空/导入存档或新开人生。三种动画完整播放在隔离的本地浏览器验收，未在站主Chrome覆盖现有人生反复开局，不将其写作生产三种动画全流程实测。

本轮命令行GET /release.json的实际结果见checks/release-effects-http.json；若403，它不是正常生产状态码证据，不宣称生产全站HTTP gate通过。无安全挑战绕过、广告点击、真实付款、生产Lighthouse或压力测试。

证据：checks/release-effects-{before,versions-before,bindings-before,bindings-after,after,http,smoke}.json；checks/release-effects-verify.txt。完整上传/激活日志留在本地忽略的.log文件。报告提交只保存证据，不重复部署。

之前CONTROL-STATE-REVIEW.md中的“本地未部署”已被本次发布覆盖。游戏规则、出生概率与已有记录保持；GSC/IndexNow、GitHub推送和A13人工验收仍未在本轮执行。
