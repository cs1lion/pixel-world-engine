# 断点续跑

## 当前断点

- 最后同步的远端基线：`a14f85a`（origin/main，已含 PR #82 设计决策段 + PR #83 RPG 行走动画 / 世界切换器 / 实时 LLM 快捷条）；本地 v2 翻新 + Final Mile 文档已提交并推送到远端（2026-12-17）。
  翻新前状态已打本地 tag `archive/pre-v2-renovation-20261217`（同一 commit）；要整批回退：
  `git checkout archive/pre-v2-renovation-20261217 -- .` + 清理新增文件（或从 tag 拉分支）。
- 本轮已提交内容：v2 全面翻新（详见 `docs/V2_RENOVATION.md`、`docs/adr/ADR_V2_RENOVATION.md`）+ Final Mile 五阶段审计（`docs/final-mile/`）——
  前端装配层 `src/app/`、样式体系 `src/styles/`、命令面板 / 观测手册 / 通知栈、
  内核契约 `simulation-types.ts`、服务端 `api_v2/`、对应测试与文档。
  主仓根目录原有的 15 个未跟踪图片 / JSON 资产原样保留未动。
- 已跑闸门（2026-12-17）：
  - `world-client`：`npm run check` 0/0；`npm run build` 通过；`npm test` **2797 tests /
    2787 pass / 0 fail / 10 skipped**（`PATH` 前置 anaconda python；默认沙箱 python 缺 fastapi/uvicorn
    时 creation-ledger 集成 5 条会红，属环境差异）；`npm run test:meta` 115/115；
    `npm run fixture:check` 6 条 195 项全过；`audit-palette.mjs --strict` world 24（引用 840）/
    UI 9（引用 237）/ 越界 0；`eval-ledger.ts` 25 条 ok；`npm run audit:docs` 全绿。
  - `server`：`python -m pytest` 全绿（含新增 `tests/test_api_v2.py` 9 条；需用带 pytest 的解释器，
    本机为 `C:\Users\18712\anaconda3\python.exe`）。
  - 浏览器实测（Playwright headless + preview）：画布 960×640、Ctrl+K 21 项、过滤、帮助、镇志、
    420px 视口无页面级横向溢出、pageerror 0。
- 未跑：依赖真实后端代理的浏览器 lane（phases / persistence / render-budget / art-assets /
  eval-interaction 等）；Nightly 层（`npm run test:nightly`）；`audit:docs` 四件套的 strict 输出；
  `worktrees:audit`（历史 worktree 仍按旧台账，未清）。
- 下一步命令：
  1. `git status --short` 核对改动面；
  2. 若要提交：从 main 拉分支（或按仓库规矩 PR）把 `world-client/`、`server/`、`docs/`、`eval/ledger.json`、
     `README.md`、`CLAUDE.md` 一并提交；
  3. 起 `server/main.py` + `world-client` dev 后补跑浏览器 lane 与 `pytest` 以外的 e2e；
  4. 按 `docs/final-mile/phase-5/USER_EXECUTION_TASKS.md` 处理开放反例与待批准项。

## 读数口径（沿用）

- 三套 EDD 的 URL 不通用：`eval-sensory.mjs` 用 `?world=dengchao`，`eval-rewind.mjs` 必须默认莞尔镇；
  显式传 `--url http://127.0.0.1:5211/?art=0...`。
- 帧节奏阈值不做绝对 16.6ms 断言，`check-art1-smoke.mjs` 用同轮相对对照。
- v2 起 `audit-palette.mjs` 的 UI 扫描面是 `src/styles/*.css`（不再是 `index.html <style>`），
  `test/meta/audit-references.test.ts` 的行号引用对 `simulation.ts` / `main.ts` 已按新结构更新。

## v2 翻新后必知

- UI 9 色只在 `src/styles/tokens.css` 定义（深潮汐色系）；其余 CSS 只用 `var()` / `color-mix()`。
- `main.ts` 17 行；Phaser 配置在 `src/app/game.ts`；面板绑定清单在 `src/app/panels.ts`；
  快捷键在 `src/ui/shell.ts`（Ctrl+K → 命令面板、`?` → 手册、Esc 关浮层）。
- 内核契约 `WorldCommand` 等在 `world/simulation-types.ts`，`simulation.ts` re-export 保持旧 import 兼容。
- 服务端 `/api/v2/*` 为统一信封；`/api/*` 是冻结的 v1 兼容面，不要改它的响应形状。
## Final Mile（2026-12-17）

- 五阶段交付在 `docs/final-mile/`（45 个文件，含原始日志与可运行模型检查）；总览见 `README.md` 的「最终里程碑（Final Mile）」段。
- 五个阶段门禁均为 `PASS WITH GAPS`；5 条开放反例：拆帧确定性分叉、回溯事实约 60% 缺失、渲染峰值超 30k 设计目标、`window.Oracle` 生产可达、未接线模块/死字段。
- 远端同步：PR #82/#83 已合入 origin/main；本地 v2 + Final Mile 提交以本次推送后的 `origin/main` 为准。
