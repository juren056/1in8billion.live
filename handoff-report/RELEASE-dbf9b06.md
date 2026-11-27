# 2026-11-27 剩余自动任务发布

- 生产地址：https://1in8billion.live
- 应用源：dbf9b06584c304020e40ab5049aff5697b644218（本记录为后续文档提交，不重复部署）
- 生效：2026-11-27 15:51:25 Asia/Shanghai，100%
- Worker：e210135a-a141-446a-9b5a-303aafcc6c8f
- Deployment：ce5f6b8f-11ad-432b-b30f-756fc66ed481
- 前一版本/实际可回滚目标：3e218167-d35a-4867-8eea-33ac3862a3ec

## 改动与验收

地球投影缓存、删除重复首帧及30fps画布重绘上限。177项完整测试、SEO/资源预算通过；新增5000组投影等价检查。WebKit14项行为、194项布局及9个axe案例通过；Chromium14项UX回归、两语言键盘完整流程和两引擎地球动态检查通过。完整细节见 [REMAINING-20261127.md](REMAINING-20261127.md)。

发布前后全部12个绑定深比较一致，继承ORDERS，没有创建或替换数据库、DNS或secret。保持原有Worker版本发布机制，没有Git推送。临时发布配置已删除。

生产验收：release.json精确匹配应用源；85页HTTP200、canonical/description一致，11份站点地图精确一致；CSS/game/collection/shell/globe资源精确匹配构建。隔离Chrome中英日完整Quick、长按、结局分组、护照导出和图鉴过滤刷新均成功。

证据：checks/release-remaining-20261127-{before,upload,after,http,browser}.json；remaining-20261127/screenshots/live-ending-{en,zh-cn,ja}.png。上传完整日志留本地忽略提交。

## 未完成项

本地最终TBT214–230ms，仍未稳定低于200ms；地球CPU较本轮两次基线减少约45%，不代表整体实验室得分提高或真实CWV通过。真实设备、阅读计时、母语文化审校和人工读屏仍待验收，用户要求本轮先做自动项目。GSC当前85页的65个未收录项须等待新抓取/报告；CrUX已核实无足够真实访问数据。没有宣称上述项目通过。
