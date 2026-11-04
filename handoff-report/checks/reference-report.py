from pathlib import Path
import json,re
root=Path('handoff-report');checks=root/'checks'
browser=json.loads((checks/'reference-browser.json').read_text(encoding='utf-8'))
matrix=json.loads((checks/'reference-matrix.json').read_text(encoding='utf-8'))
active=json.loads((checks/'reference-active-axe.json').read_text(encoding='utf-8'))
life=json.loads((checks/'reference-lifecycle.json').read_text(encoding='utf-8'))
lh=json.loads((checks/'reference-lighthouse.json').read_text(encoding='utf-8'))
assert len(lh)==8
for r in lh:
 assert r['scores']['accessibility']>=95 and r['scores']['seo']==100 and r['cumulative-layout-shift']<=.05,r
 if r['run']=='b':assert r['scores']['performance']>=90 and r['scores']['best-practices']>=95 and r['largest-contentful-paint']<=2500 and r['total-blocking-time']<=200,r
assert not browser['errors'] and not matrix['errors'] and not life['errors']
assert all(not r['violations'] for r in browser['axe'])
assert len(active)==9 and all(not r['violations'] for r in active)
verify=(checks/'reference-verify.txt').read_text(encoding='utf-8-sig');assert re.search(r'pass 148',verify) and re.search(r'fail 0',verify)
assert (checks/'reference-url-gate.txt').read_text(encoding='utf-8-sig').strip().endswith('PASS')
table='| Run | Page | P | A | BP | SEO | LCP ms | TBT ms | CLS |\n|---|---|---:|---:|---:|---:|---:|---:|---:|\n'
for r in lh:
 s=r['scores'];table+=f"| {r['run']} | {r['page']} | {s['performance']} | {s['accessibility']} | {s['best-practices']} | {s['seo']} | {r['largest-contentful-paint']:.0f} | {r['total-blocking-time']:.0f} | {r['cumulative-layout-shift']:.4f} |\n"
pairs=[('01-home','home'),('02-birth-reveal','birth'),('03-chapter-title','chapter-title'),('04-chapter-reader','chapter-reader'),('05-chapter-hook','chapter-hook'),('06-ending','ending'),('07-codex','codex'),('08-passport','passport'),('08b-passport-stamps','passport-stamps')]
images='| Design screen | Mobile evidence | Desktop evidence |\n|---|---|---|\n'
for source,actual in pairs:
 for locale in ['zh-cn','en']:
  mobile=f'screenshots/reference/{actual}-390-{locale}.png';desktop=f'screenshots/reference/{actual}-1280-{locale}.png'
  assert (root/mobile).exists() and (root/desktop).exists()
  images+=f'| `handoff/images/key-screens/{source}-mobile.png` / `-desktop.png` · {locale} | [{actual} 390]({mobile}) | [{actual} 1280]({desktop}) |\n'
doc='''# ui-v4 设计还原与本地技术验收

2026-11-05 · 本地 `rewrite/v2`；本次视觉修改尚未部署。

## 依据与实现

以 `handoff/AGENTS.md`、冻结的 `handoff/docs/SEO-LAYOUT-FINAL.md`、`handoff/design/ui-v4/` 和 `handoff/images/key-screens/` 为依据。复用最终原型的 HTML 组件结构、样式、图形和交互；现有游戏引擎提供实际状态与数据。

- 首页：原型中的滚轮、星尘地球、底部操作区和模式选项；首页开始入口直接进入出生动画。
- 出生：三张命运牌依次揭晓，姓名展开；完成后隐藏跳过按钮，主按钮回到原稿位置。
- 小说：全屏章节标题与章末钩子、纸面读页、按实际年龄定位的纵向河流、三选项、人物/记忆/数据页签。650 ms 长按、取消、滑动预览、键盘操作继续有效。
- 结局：原稿的星座变河流海报、愿望回顾、解锁卡、如果当时、下一生接力和底部分享操作。
- 护照：横向纸面护照、九枚真实记录印章、封蜡、机读区；正常模式依次盖章，柔和模式直接显示。详情保留结束年份、结局、评分、回放入口和家族来源。
- 图鉴：原稿的左右标题区、点阵、三个主要页签、国家选择、已解锁大卡和未走过的剪影。已解锁卡优先显示。首屏结构服务端输出，避免读取本地进度时大幅跳动。

原型 `tokens.css`、`app.css`、`codex.css` 的源样式与当前对应文件逐字节相同；V1 图标、声音 V2 与冻结重定向数据也逐字节核对。详情：`checks/reference-provenance.json`。图鉴专用样式独立构建，避免其 `.slot` 规则污染首页滚轮。

## 按交接文件替换的示意内容

- 原型的 172 国、12,408 人、示意寿命和示意因果比例，分别使用当前 30 个精选出生地、实际本地收藏、实际剧情结束年龄和已记录事件比例。
- 「今日同命」按 MVP 规划仍未开放；原稿同位置保留紫色操作卡，入口为真实可用的图鉴，没有模拟在线人数。
- 标题、描述、首页 H1、85 个网址、843 个重定向、多语言、数据来源、存档、API、统计和广告接入沿用交接约定。冻结首页 H1 作为可见小标题保留，原稿大字滚轮另行显示。
- 截图中的三本护照来自实际操作完成的三段人生，没有注入原型示意存档。人物、国家、名称、年份与文案随真实游戏状态变化。
- 顶栏收纳了必须保留的四个站点入口、语言及独立音乐/音效控制；视觉小按钮保留原稿尺寸，扩展实际点击区域。

## 技术验收

- `npm run verify`：148 / 148，通过；资源预算通过。
- 冻结网址检查：offline PASS；本地 1002 项 PASS；门禁自测 SELFTEST PASS。
- 4 次完整人生 + 8 次速览：390 / 1280，中英文；另行验证回溯、家族接力、海报 PNG 540×960、挑战复制、导出、损坏代码拒绝与重置后导入完全一致。
- 85 个页面全部检查；补充 320 / 360 / 768 的 15 次读页操作；正常出生动画、滚轮和独立音量操作通过。没有记录到页面运行异常。
- 11 个截图状态及全部 9 个游戏状态 axe 检查无违规。
- Lighthouse 只测试本地。a 为原样；b 为屏蔽指定第三方广告/统计请求；b 的五个独立阻断匹配项保存在原始报告中。a 中的第三方 Chrome Issues 影响 BP 分数，按计划分别列出。

'''+table+'''
## 逐屏对照证据

'''+images+'''
另有愿望页、选择卡及实际下载的海报，位于 `screenshots/reference/`。本报告不把示意内容不同的截图宣称为像素完全相同；位置、层级、颜色、字体尺度和交互按最终原型落实。

## 仍需人工完成

A13：真实阅读计时、安卓真机体验、母语与文化审校仍待人工验收。模拟器尺寸测试不等同于真机；自动检查不替代这些项目。本次未发布，历史 ORDERS 数据库问题也未改动。
'''
(root/'DESIGN-PARITY.md').write_text(doc,encoding='utf-8')
report=root/'REPORT.md';text=report.read_text(encoding='utf-8');text=re.sub(r'^Next:.*$', 'Next: A13 — owner real-reader timing, physical Android and native/cultural review of the local ui-v4 revision. Local technical acceptance passed; this revision is not deployed. Original ORDERS recovery remains separate; Git push/PR remain owner steps.',text,count=1,flags=re.M)
text+='''
### 2026-11-05 ui-v4 reference parity follow-up (current local revision)

Restored supplied reference component structure/styles across home, birth, wish, chapter title/reader/hook, ending, passport and codex. SSR collection geometry fixes the measured codex CLS regression (about 0.754 before repair). Preserved deterministic rules, actual records, frozen SEO/i18n, V1 icons, sound V2 and API bindings. No deployment or remote mutation in this follow-up.

Evidence and all 18 reference screenshot mappings: [DESIGN-PARITY.md](DESIGN-PARITY.md).

Latest verification: 148 tests pass; offline/live/selftest pass (1002 local URL checks); 4 Full + 8 Quick lives; 85 pages and 15 additional narrow/tablet reader runs; nine active story states and eleven screenshot states have zero axe violations; poster/challenge/rewind/family relay/reset/import verified. Raw logs and JSON: `checks/reference-*`; screenshots: `screenshots/reference/`; Lighthouse: `lighthouse/reference/`.

'''+table+'\nA13 human timing, physical Android and native/cultural acceptance remains pending. This local visual revision is not deployed.\n'
report.write_text(text,encoding='utf-8')
print('All required local thresholds passed; DESIGN-PARITY.md and REPORT.md updated.')
