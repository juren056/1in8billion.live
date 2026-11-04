# 本地 Codex 用法 / Running Codex locally

Codex 在**黄总自己的电脑上**运行（Codex CLI 或 IDE 插件），直接改本地仓库。Codex 只在本地分支 `rewrite/v2` 上提交：不 push、不开 PR、不发布。做完后由您自己检查、push、开草稿 PR、上传预览。

Codex runs on the owner's own computer, in his local clone. It commits only on the local branch `rewrite/v2`. It never pushes, never opens a PR and never deploys; the owner does those steps.

## A. 开始前您要做的准备（只做一次）

1. 打开终端，进入您电脑上的仓库目录 `juren056/1in8billion.live`。确认没有没提交的改动：`git status`。

2. 新建本地分支，基于线上分支 `codex/playback-ux`，不是 main：

   ```bash
   git fetch origin
   git checkout -b rewrite/v2 origin/codex/playback-ux
   # 如果以前已经建过本地 rewrite/v2，改用：git checkout rewrite/v2
   ```

3. 把**两个分卷**解压到**同一个**临时文件夹，会合并成一个 `1in8billion-codex-handoff/` 文件夹：
   - `1in8billion-handoff-1-核心资料.zip`
   - `1in8billion-handoff-2-示例图片.zip`

   也可以只用完整版 `1in8billion-codex-handoff.zip`。然后把这个文件夹**里面的全部内容**复制到仓库根目录的 `handoff/`。如果 `handoff/` 里已经有旧版本，先删掉再复制。

   macOS / Linux（zip 放在「下载」文件夹时）：

   ```bash
   rm -rf /tmp/h && mkdir -p /tmp/h
   unzip -o ~/Downloads/1in8billion-handoff-1-核心资料.zip -d /tmp/h
   unzip -o ~/Downloads/1in8billion-handoff-2-示例图片.zip -d /tmp/h
   mkdir -p handoff && cp -R /tmp/h/1in8billion-codex-handoff/. handoff/
   ls handoff/AGENTS.md handoff/CODEX-PROMPT.md handoff/images/key-screens | head
   ```

   Windows PowerShell：

   ```powershell
   Remove-Item "$env:TEMP\h" -Recurse -Force -ErrorAction SilentlyContinue
   Expand-Archive "$HOME\Downloads\1in8billion-handoff-1-核心资料.zip" -DestinationPath "$env:TEMP\h" -Force
   Expand-Archive "$HOME\Downloads\1in8billion-handoff-2-示例图片.zip" -DestinationPath "$env:TEMP\h" -Force
   New-Item -ItemType Directory -Force handoff | Out-Null
   Copy-Item "$env:TEMP\h\1in8billion-codex-handoff\*" handoff -Recurse -Force
   Get-ChildItem handoff
   ```

   复制完应该能看到 `handoff/AGENTS.md` 和 `handoff/images/`。`handoff/` 不用您提交，Codex 在 M0 会提交它。

4. 在**仓库根目录**打开 Codex。推荐用默认的 Auto 权限：`codex --sandbox workspace-write --ask-for-approval on-request`。
   - Codex 可以在仓库里改文件、跑本地命令。
   - 要联网（例如 `npx` 下载工具）或写 `.git`（`git add` / `git commit`）时，它会先问您。
   - 不要用 `--yolo` / `--dangerously-bypass-approvals-and-sandbox`。
   - 弹出 `git add`、`git commit`、`npx wrangler dev`、`npm run …`、`npx lighthouse` 这类命令时可以同意。
   - 看到 `git push`、`wrangler deploy`、`wrangler versions …`、`wrangler secret`、`wrangler login`、`--remote`、`gh …`，一律拒绝。规则本来就禁止 Codex 运行这些命令。

5. 可选，多一层保险：把 `handoff/tools/codex-safety.rules` 复制到 `~/.codex/rules/`（Windows 是 `%USERPROFILE%\.codex\rules\`），然后重启 Codex。这样 push、发布、`gh` 这些命令会被直接拦下。

## B. 粘贴给 Codex 的提示词

第一次粘贴下面方框里的全部文字：

```text
Read handoff/AGENTS.md and execute it milestone by milestone (M0 → M6).
阅读 handoff/AGENTS.md，按里程碑 M0 → M6 逐个执行。

You are running LOCALLY on the owner's computer, in his clone of juren056/1in8billion.live. Follow AGENTS.md §0 (Local workflow) first.
你在黄总自己的电脑上本地运行，先照 AGENTS.md §0（本地工作方式）做。

Step 0 / 第 0 步 (AGENTS.md §0.1):
- Branch must be the local rewrite/v2 based on origin/codex/playback-ux (NOT main). If it does not exist: git fetch origin && git checkout -b rewrite/v2 origin/codex/playback-ux. git fetch is the only remote command you may run.
  分支必须是本地 rewrite/v2（基于 origin/codex/playback-ux，不是 main）。
- handoff/AGENTS.md, handoff/seo/redirects.json and handoff/images/key-screens/ must exist. If handoff/ is missing or incomplete, or the working tree has other uncommitted changes: STOP and ask me. Do not recreate the package.
  handoff/ 不在或不完整、或者有别的未提交改动：停下来问我。

Git and safety rules / 规则 (AGENTS.md §0.2–0.3, §2):
- Commit only locally on rewrite/v2, at least one commit per milestone ("M1: …"). NEVER run git push, never change remotes, never open/comment/merge a PR, never touch codex/playback-ux or main. I push and open the draft PR myself.
  只在本地 rewrite/v2 提交，每个里程碑至少一次。绝不 push、不改 remote、不开或合并 PR。
- This computer may be logged in to Cloudflare and GitHub. NEVER run: wrangler deploy, wrangler versions upload, wrangler versions deploy, wrangler rollback, wrangler secret, wrangler login/logout, wrangler d1 without --local, any command with --remote, any gh command, Stripe CLI. Do not read or print credentials. The only server you run is local: npx wrangler dev --ip 127.0.0.1 --port 8787.
  这台电脑可能已登录 Cloudflare 和 GitHub：除了本地 npx wrangler dev，任何发布、上传、远程、gh 命令都不许运行。
- The preview upload is MY step: write the exact command (npx wrangler versions upload --preview-alias rewrite-v2) into the report, do not run it.
- Never change Cloudflare, DNS, D1, Stripe, AdSense, GA4, Clarity, Search Console or Yandex. Keep src/worker.js and /api/* unchanged (only the additive Yandex fix of AGENTS.md §9.6). D1: use the local D1 of wrangler dev only (AGENTS.md §4).
- docs/SEO-LAYOUT-FINAL.md is FROZEN: exactly 85 URLs, 843 redirect rules in handoff/seo/redirects.json. Titles/descriptions/h1 only from handoff/seo/meta-copy.csv.
  SEO 版式已冻结：85 个网址，不能增删改。
- Real data only: handoff/data/featured-countries-default.csv (default 30 countries, UN WPP 2024) and handoff/data/sources-starter.json. design/ui-v4 is reference only (placeholder data, old sound, no favicon). Assets go where AGENTS.md §12.0 says: V1 icons, sound-v2.js, brand 「此生」 only on /zh-cn/ and /zh-tw/, "This One Life" elsewhere.
  只用有出处的真实数据；原型只作参考。
- Vanilla HTML/CSS/JS, no new npm dependencies. npm install only what package.json already lists. If you have no network, use the in-package data and note what you skipped.
  不加新依赖；没网就用包里的数据，并写明跳过了什么。

Report / 汇报 (AGENTS.md §0.5):
- Create handoff-report/REPORT.md in M0 and update + commit it at every milestone:
  1. Progress table M0–M6 plus a "Next:" line;
  2. check output;
  3. Lighthouse/axe tables (local, indicative);
  4. screenshots in handoff-report/screenshots/;
  5. Open questions;
  6. Owner launch steps;
  7. a ready-to-paste PR title and body.
  在 M0 建 handoff-report/REPORT.md，每个里程碑都更新并提交。
- handoff/ and handoff-report/ must never be copied into dist/.

Every milestone / 每个里程碑 (AGENTS.md §12.1): do its deliverables, then run its acceptance commands, at least:
  npm run verify
  node handoff/tools/check-urls.mjs --offline                      → PASS
  node handoff/tools/check-urls-selftest.mjs                       → SELFTEST PASS
  npx wrangler dev --ip 127.0.0.1 --port 8787, then
  node handoff/tools/check-urls.mjs --base http://127.0.0.1:8787   → PASS (from M1; fully by M6)
  python3 handoff/tools/verify-package.py handoff (optional; needs Pillow + Playwright, skip and say so if missing)
Paste the results into REPORT.md, commit, then go on. Before calling it finished, every item of AGENTS.md §13 must pass against wrangler dev.

If you run out of context: commit, update the Progress table and "Next:" line in REPORT.md, commit again, and stop.
上下文不够时：先提交，更新 REPORT.md 的进度表和 Next 行，再提交，然后停下。

After M6: REPORT.md complete (including the PR title + body and the owner steps), git status clean, nothing pushed. Then stop and tell me it is ready.
M6 做完：REPORT.md 写完整，全部本地提交，不 push，然后停下告诉我。
```

**续做提示词**：Codex 中途停下，或者新开一个会话时，粘贴这一行。

```text
Continue: read handoff/AGENTS.md (§0 first) and handoff-report/REPORT.md, run git status and git log --oneline -15, then continue from the next unfinished milestone (the "Next:" line). Same rules: local commits only, never push, no deploy/upload/remote commands. 继续：读 AGENTS.md 和 REPORT.md，从下一个没做完的里程碑接着做，规则不变。
```

## C. Codex 做完后您要做的（核对清单）

- [ ] 1. **看 `handoff-report/REPORT.md`**：
  - 进度表 M0–M6 都是 done；
  - 验收脚本 `check-urls`（`--offline` 和 `--base http://127.0.0.1:8787`）都是 PASS，自测是 SELFTEST PASS；
  - 看「Open questions」；
  - 看 `handoff-report/screenshots/` 里的截图，可以自己跑 `npx wrangler dev` 点一遍。
- [ ] 2. 确认没问题后推送：`git push -u origin rewrite/v2`
- [ ] 3. 在 GitHub 开**草稿** PR：`rewrite/v2` → `codex/playback-ux`（不是 main），标题和正文复制 REPORT.md 第 7 节
- [ ] 4. 先在 Cloudflare 处理缺失的 D1 数据库 `ORDERS`（见 AGENTS.md §4），再上传预览（不会影响正式站）：`npx wrangler versions upload --preview-alias rewrite-v2`
- [ ] 5. 在预览网址上验收：
  - 跑 `node handoff/tools/check-urls.mjs --base <预览网址>`，结果要是 PASS；
  - 跑 Lighthouse（本地分数只是参考，以预览为准）；
  - 自己在手机和电脑上玩一遍。
- [ ] 6. 确认后合并 PR，切换同一个 Worker 的正式版本（DNS 不动；出问题可回滚 v1.38.0）
- [ ] 7. 上线后（见 README.md「上线前您要做的」和 AGENTS.md §12）：
  - 在 GSC、Yandex、Bing 提交 sitemap；
  - 运行 `scripts/indexnow.mjs`；
  - 刷新 Facebook、LinkedIn 的分享缓存；
  - 跑一次 `node handoff/tools/check-urls.mjs --base https://1in8billion.live --origins-301 http://1in8billion.live,http://www.1in8billion.live,https://www.1in8billion.live`；
  - 4 周后再看一次 GSC。
