# Phase 1 — Eval / Benchmark 资产审计（EVAL_BENCHMARK_AUDIT）

- **基线**：`main @ 98955ac` + v2 工作树；本轮实跑日志在 `docs/final-mile/_raw/`。

## 1. 资产清单与可信度

| 资产 | 位置 | 规模/读数 | 本轮执行 | 可信度/限制 |
| --- | --- | --- | --- | --- |
| 单元/集成测试（node:test） | `world-client/test/*.test.ts` + `meta/` + `nightly/` | 350 文件 / 71,265 行；本轮 **2797 tests / 2787 pass / 0 fail / 10 skipped**（66.4s） | ✅ `npm test` | 高：可重复；需 anaconda python 在 PATH 才能通过 5 条 creation-ledger 集成用例 |
| Meta 自检（文档/引用/类型） | `world-client/test/meta` 11 文件 | 本轮 **115/115 pass**（28.7s） | ✅ `npm run test:meta` | 高：守卫文档引用/claims/ADRs/check-types |
| 夹具回放 | `world-client/test/fixtures` + `scripts/fixture-check.ts` | 本轮 **6 夹具 / 195 断言 / 6 通过 0 失败**，回放 1540.8ms | ✅ `npm run fixture:check` | 高：确定性回放基线 |
| 调色板审计 | `world-client/scripts/audit-palette.mjs --strict` | 世界 24 色（840 引用）/ UI 9 色（237 引用）/ 越界 0 / dropped 0 | ✅ 退出 0 | 高（口径限源码源色，不含运行时混合） |
| 文档审计四件套 | `scripts/audit-{references,citations,sections,claims}.ts` | 受查引用 4820 处未解析 0；claims markers=3 passed=3；adr-schema 28/28；sections 全对 | ✅ `npm run audit:docs` | 高（只证明引用存在/节号对，不证明内容正确） |
| 评测账本 | `eval/ledger.json` + `scripts/eval-ledger.ts` | 25 条 metric（含 `not_measured`）；本轮 `metrics=25 ok elapsed=23.63ms` | ✅ `node scripts/eval-ledger.ts` | 中：多条价值来自外部 `pwe-soak` 证据树，`script_sha`/`input_status` 标 `not_measured`；`determinism.fingerprints.equal=4`、`render.drawCalls.static.p50=33445`、`save.percent90.seed-a=0.794`、`facts.aliveRatio.day90=0.342` 等 |
| 服务端测试（pytest） | `server/tests` 25 文件 | 494 个 test 函数；本轮全绿（含 1 skipped 点） | ✅ `pytest` | 高（TestClient 级，非真实反代/并发） |
| 构建产物 | `world-client/dist` | `vite build` 2.10s；JS 2,100.90 kB（gzip 592.70 kB）、CSS 38.65 kB（gzip 7.74 kB）、index.html 16.59 kB | ✅ `npm run build` | 构建通过；>500kB chunk 告警与 `INEFFECTIVE_DYNAMIC_IMPORT` 告警 |
| 浏览器 EDD 脚本 | `world-client/scripts/check-*.mjs`、`smoke.mjs` 等 117 个脚本 / 36,798 行 | 历史 Playwright 实测记录（`docs/V2_RENOVATION.md`、`docs/evidence/*`） | ❌ 本轮未跑（需 dev server + 浏览器） | 历史证据中；依赖真实浏览器与后端代理 |
| 视觉/截图基线 | `world-client/eval/screens`、`docs/evidence`（579 文件 ~41MB） | 157 张 PNG 等（OPEN_ISSUES E7/E9 已登记基线复杂度与截图叠层问题） | ❌ 本轮未跑 | 中：人工维护的基线可能落后（E14 曾记录旧基线落后 350 提交） |
| 30 日浸泡 | `docs/BUGS_FOUND.md` 长周期浸泡（feat/soak-30d）、外部 `pwe-soak` 证据树 | 5 条 BUG 记录（4 已修，BUG-5 部分修） | ❌ 未随仓重跑 | 中：证据树不随仓提交，CI 不可复核 |

## 2. 基准口径问题

1. **浮点/时序断言**：`check-render-budget.mjs` 注明 fps 断言在共享 runner 上不可靠，已降级为只记录；硬闸仅绘制指令峰值/Grahpics 数/无 JS 报错。
2. **`npm test` 环境依赖**：默认沙箱 Python 缺 `fastapi/uvicorn` 时 creation-ledger 集成 5 条失败；需要显式提供带依赖的 Python（本轮用 anaconda PATH 前置后全绿）。
3. **`eval/ledger.json`**：部分指标 value 为 `not_measured`（如 `facts.missingPct.hintHigh.day20`、`legend.reachAgreement.day90`），审计脚本允许，但在阅读汇总时不得当作 0。
4. **README 测试徽章** 仍写 `240+`，与实测 2,797 不一致。

## 3. 本轮实际命令与读数（原始日志见 `docs/final-mile/_raw/`）

- `npm run check` → 语法 0 处 / 语义 0 处
- `npm test` → tests 2797 / pass 2787 / fail 0 / skipped 10 / duration 66.4s / EXIT=0
- `npm run test:meta` → 115/115 pass
- `npm run fixture:check` → 6 夹具 / 195 断言 / 0 失败
- `node scripts/audit-palette.mjs --strict` → 越界 0
- `npm run audit:docs` → 四件套全绿
- `node scripts/eval-ledger.ts` → metrics=25 ok
- `npm run build` → built in 2.10s（含 chunk 告警）
- `server pytest` → 全绿（1 skipped 点）
