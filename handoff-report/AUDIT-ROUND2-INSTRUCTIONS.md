# Codex 修复指令（第二轮复查后整合版，一次粘贴即可）

> 把下面「---」之间的内容整段贴给 Codex。

---

你在 1in8billion.live 仓库的本地分支 `rewrite/v2` 上工作。线上版本是 revision `6b7db850fc77bf55789ad771e2e5abc27085c058`，先确认你本地 HEAD 包含这个 commit：`git log --oneline | grep 6b7db85`。没有就停下来报告。

**硬性规则**
- 只在本地 commit。
- 不要 `git push`，不要开 PR，不要 `wrangler deploy` 或 `versions upload`，不要改 Cloudflare、DNS、GSC、AdSense、GA4、Stripe 的任何设置。
- 每修完一项单独 commit，commit 信息用 `fix(audit-r2): N? …`。
- 改完跑下面的验收命令，把结果写进 `handoff-report/REPORT.md` 的「Audit round 2」小节。

请按以下优先级顺序修复：

## 1. N1：双斜杠路径和 `/404.html` 改成 301，不要 307
- 现象：线上 `/about//`、`//about/`、`/play//`、`/zh-cn//codex/` 返回 307，`/404.html` 也返回 307 并跳到 `/404`。这违反 AGENTS §10.6。
- 做法：在 Worker 的 fetch 入口，在 `env.ASSETS.fetch` 之前：
  1. 把 pathname 里连续的 `/` 合并成一个。如果合并后和原路径不同，返回 `301` 到 `https://1in8billion.live` + 规范路径，保留 query。
  2. `/404.html` 和 `/404` 直接返回 404 页面（状态码 404，带 noindex），不要跳转。
- 在 `tools/check-urls.mjs` 里加断言：这些路径必须是单次 301（或 404），出现 307 就判失败。

## 2. N2：404 页面删掉 canonical 和 hreflang
- 现象：404 页面带了 `<link rel="canonical" href="https://1in8billion.live/404.html">` 和 hreflang 链接。
- 做法：error 模板不要输出 canonical 和 alternate/hreflang，只保留 `<meta name="robots" content="noindex">`。
- 在 gate 里加断言：凡是返回 404 的页面，都不能有 canonical。

## 3. N3：故事退回英文时，lang 标注要正确，不要中英混排
- 影响 zh-tw / ja / ko / es / pt-br / fr / de / ru / th 共 9 种语言。
- 做法：
  1. **只有**来自英文 story JSON 的文本节点放进 `lang="en"` 容器；来自 i18n 的界面文字一律用页面语言。现在两边标反了：
     - 出生卡片的 `.birth-caption`、`small.t`、`.b`（「対象となる30の出生地の一つ」）、`.where`、`.muted` 现在被标成 en
     - 许愿页的 `.wish-sub`、`.w-t`（英文）现在被标成页面语言
  2. 「Somewhere in the world, you arrive」这句 kicker 放进 i18n，11 种语言都要有。zh-cn 已经有「世界的某一处，你来了」。
  3. 许愿卡片同一张卡不要中英混排。退回英文时，`.w-t` 和 `.w-d` 都用英文故事里的文案，并且包 `lang="en"`；有完整故事的语言（en、zh-cn）两个都用本语言。
- 加 Playwright 测试：在 `/ja/play/` 开一局速览，遍历 `#game` 里所有文本节点。断言日文字符所在节点最近的 `[lang]` 不是 en，纯 ASCII 句子所在节点最近的 `[lang]` 是 en。

## 4. N4：「声音」和语言按钮的 aria-label 要包含可见文字（WCAG 2.5.3）
- 现象：
  - `<summary aria-label="音乐 / 音效">` 显示的是「声音」
  - en 页面 aria-label 是「Music / Sound effects」，显示「Sound」
  - 语言按钮 aria-label 是「Choose language」，显示「en」
- 做法：aria-label 用可见文字开头，例如「声音：音乐 / 音效」「Sound: music and sound effects」「en · Choose language」。也可以直接去掉 aria-label，让可见文字加上 `.visually-hidden` 的补充文字当作名称。11 种语言都要改。
- 验收：Lighthouse 跑 `/zh-cn/codex/`，`label-content-name-mismatch` 不能再出现。

## 5. N5：护照页底栏不要挡住页脚，按钮文字不要折行
- 现象：
  - 滚到底时，`.dock.pp-dock`（高 108–130px）盖住了全部页脚链接，页脚的 padding-bottom 只有 40px。
  - 1280 宽度下「Start this life」和「Dieses Leben beginnen」折成两行，按钮宽 220px。
- 做法：
  1. 页面里有 `.dock` 时，给 `body` 或 `footer` 加 `padding-bottom: calc(var(--dock-h) + 24px)`。
  2. 底栏按钮改成 `white-space: nowrap; width: auto; min-width: 220px; padding-inline: 28px`。
- 加 Playwright 测试：`/passport/`、`/de/passport/` 在 1280 宽度和 `/zh-cn/passport/` 在 390 宽度下滚到底，任何 footer a 的矩形都不能和 `.dock` 的矩形相交；`.dock .cta` 的高度 ≤ 60px。

## 6. 第一轮 #4：sitemap lastmod 用真实修改日期
- 现象：现在所有 lastmod 都是构建时间 `2026-11-05T08:45:41+08:00`（索引 11 条，sitemap-en 8 条）。
- 做法：按 AGENTS §8 sitemap 条款，每页的 lastmod 取 `git log -1 --format=%cI -- <这个页面用到的模板、i18n、内容文件>`。每个子 sitemap 的 lastmod 取其中最新的一条。
- 加测试：同一个子 sitemap 里，各页的 lastmod 不能全部相同（除非真实提交日期就是相同的，这种情况要在 REPORT 里说明）。

## 7. N6：出身 / 运气 / 选择三个百分比合计必须是 100
- 现象：出现过 13+0+88=101 和合计 99 的情况。
- 做法：用最大余数法取整，顶栏、结局页、海报三处共用同一个函数。
- 加单元测试：随机 1000 组输入，合计都等于 100。

## 8. N8 和 D8 剩余：图鉴统计区删掉重复的一行
- 现象：「1 / 30 · 国家与地区」和「1 / 30 · 精选出生地」连续出现，en 和 de 也一样。
- 做法：只保留一行「x / 30 · 精选出生地」。

## 9. N7：对比表左上角表头
- 现象：`<thead>` 第一个 `<th>` 写的是「Compare the games」，和 caption、aria-label 重复。
- 做法：改成 i18n 键 `compare.featureCol`（en「Feature」、zh-cn「项目」等 11 种语言），8 个对比页都要改。

## 10. 可选（时间够再做）
- 404 页面按路径前缀输出对应语言（状态码仍然是 404）。
- 大写路径（例如 `/EN/`、`/Play/`）301 到小写；如果小写后的路径不存在，仍然返回 404。
- 海报改成 2 倍分辨率（1080×1920 / 1080×1080）。

## 验收命令（全部通过才算完成）
```bash
npm run build && npm test
node tools/check-urls.mjs --offline
npx wrangler dev --port 8787 &   # 本地预览，不上传
node tools/check-urls.mjs --base http://127.0.0.1:8787
# N1
for u in /about// //about/ /play// /zh-cn//codex/; do curl -s -o /dev/null -w "$u %{http_code}\n" "http://127.0.0.1:8787$u"; done   # 期望都是 301
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8787/404.html   # 期望 404
# N2
curl -s http://127.0.0.1:8787/zh-cn/nope-xyz/ | grep -c 'rel="canonical"'   # 期望 0
# N4
grep -o '<summary[^>]*aria-label="[^"]*"' dist/zh-cn/index.html   # aria-label 要以「声音」开头
npx lighthouse http://127.0.0.1:8787/zh-cn/codex/ --only-categories=accessibility --output=json --quiet --chrome-flags=--headless | grep -c label-content-name-mismatch   # 不能有失败项
# N3 / N5 / N6：运行新加的 Playwright 测试
npx playwright test
```

完成后：本地 commit，在 REPORT.md 里列出每一项的 commit 和验收输出，然后**停下来**。不要 push，不要部署。黄总会自己 push、开 PR、合并和部署。

---

## 黄总本人要做的事（Codex 不做）
1. **最优先：** 把本地包含 `6b7db850…` 的分支（`rewrite/v2`）push 到 GitHub，开 PR，合并进 main。现在线上代码已经比 GitHub 新两个版本。
2. 决定要不要加 CSP / X-Frame-Options（或 `frame-ancestors`）/ HSTS。
3. Codex 修完后自己部署。然后在正常网络下跑一次：
   ```
   node tools/check-urls.mjs --base https://1in8billion.live --origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live
   ```
4. 在 GSC 重新提交 sitemap.xml，并运行 IndexNow。
