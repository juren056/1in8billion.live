# GSC 与 Bing sitemap / 收录复查

检查日期：2026-12-11，北京时间。通过已有登录会话读取真实后台。未配置 GSC API 凭据，未新增账号授权。

## GSC

- 资源：sc-domain:1in8billion.live。
- 主地图 2026-12-06 提交，2026-12-10 最后读取，状态成功，发现 85 页。
- 展开全部 11 个语言子地图，均成功；中文子地图最近读取 12-11，繁体中文 12-09。
- 主地图筛选后的索引报告更新日期 12-07：19 页已编入索引；53 页已抓取尚未编入索引；13 页已发现尚未编入索引。
- 中文首页 URL Inspection：未索引，原因已抓取尚未索引；Googlebot 智能手机版上次抓取 12-11 17:55:27，抓取成功、允许抓取和索引；用户 canonical 与 Google 所选均为所检查的中文首页。
- URL Inspection 的 sitemap 字段显示“临时处理错误”，但 sitemap 专门报告已成功读取全部 85 页。两项分别记录，不把该字段误判为当前 XML 故障。
- 发起中文首页“请求编入索引”，曾显示实际 URL 可索引测试，但未捕获最终成功回执，因此不能声称已进入优先抓取队列。未使用仅适用于特定内容类型的 Indexing API，也未宣称未收录状态已经修复。

## Bing

- 站点：https://1in8billion.live/。
- 检查前主地图提交与最后抓取为 12-06，成功，发现 31 个 URL，无 sitemap 错误或警告。
- 已执行主地图“重新提交”，上次提交变为 12-11，状态“正在处理”；最后抓取及该行 URL 数仍为 12-06 / 31，等待 Bing 更新。页面汇总曾显示 2 / 62，但只有一条主地图行，不将汇总数字解释为唯一页面覆盖增长。
- Site Explorer 显示索引 255、错误 0、警告 1、排除 94、URL 总数 350。该视图含旧路由和参数 URL，不等于当前 sitemap 中 85 页的收录数。“具有准则问题的网址”筛选没有数据，不能据此推断该警告原因或已经清除。
- 中文首页 URL Inspection 明确显示“已成功编制索引”“未找到 SEO/GEO 问题”。

## 当前站点技术复核

- 主索引及全部 11 个子地图 HTTP 200。
- 地图内 85 页全部 HTTP 200，canonical 与地图地址一致，无 robots meta / X-Robots-Tag noindex。
- robots.txt 为 User-agent: * / Allow: /，并正确声明主地图。
- 本轮没有发现需要改动网站代码的 sitemap、HTTP、robots、noindex 或 canonical 故障，因此没有重新部署或删改正常 sitemap。

## 尚未完成的搜索引擎处理

Google 的 66 页未收录及 Bing 主地图重新处理仍待搜索引擎决定。不能以 HTTP 200、重提地图或点击请求按钮作为已收录证据。若后续持续不收录，应逐页评估内容价值、模板相似度与站内链接；本轮样本未提供足以直接认定这类原因的证据。

证据：checks/gsc-sitemap-all-20261211.txt、gsc-index-20261211.txt、gsc-zh-home-inspect-20261211.txt、bing-sitemaps-before-20261211.txt、bing-sitemaps-latest-20261211.txt、bing-siteexplorer-20261211.txt、bing-zh-home-inspect-20261211.txt、search-live-20261211.json。
