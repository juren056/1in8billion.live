# Sitemap 线上开放检查

检查对象：https://1in8billion.live/；检查日期：2026-12-09（北京时间）。

结论：此次检查全部正常，无需修改或重新部署。

- 主索引 sitemap.xml 与 11 个语言子地图全部 HTTP 200，Content-Type 均为 application/xml，XML 均可解析，无 X-Robots-Tag。
- 子地图：en、zh-cn、zh-tw、ja、ko、es、pt-br、fr、de、ru、th。均符合文件体积与 URL 数量限制，lastmod 日期格式有效。
- robots.txt 返回 200，User-agent: * / Allow: /，并声明正确的 Sitemap 地址；所有地图与页面均符合 robots 允许规则。
- 以 Googlebot、bingbot User-Agent 对 12 个地图分别请求，共 24 次，全部 200，未发现挑战页。
- 85 个唯一页面全部 GET 200，无重定向，无 robots meta / X-Robots-Tag noindex，canonical 与地图地址一致；与项目公开路由比对无遗漏。

范围限制：User-Agent 模拟请求不是来自搜索引擎真实 IP 的请求；未据此声称 Google/Bing 已抓取或收录，也未读取 Search Console 的处理状态。

工具说明：技能内置发现工具因本机代理将 DNS 解析为 198.18.0.29，被其 URL 安全校验拒绝。保留该失败记录；以上结论来自直接 HTTP 请求、Python XML 解析和 robots 规则检查，未将工具错误当成站点错误。

证据：checks/sitemap-validation-20261209.json、checks/sitemap-page-validation-20261209.json、checks/sitemap-live-raw.json。
