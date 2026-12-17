# Phase 2 — 回归验证结果（REGRESSION_RESULTS）

- **验证时间**：2026-12-17；基线 `main @ 98955ac` + v2 工作树；原始日志 `docs/final-mile/_raw/`。

## 1. 正确性回归（本轮全部实跑）

| 检查 | 命令 | 结果 | 退出码 |
| --- | --- | --- | --- |
| 类型检查（语法+语义） | `npm run check` | 语法 0 处 / 语义 0 处 | 0 |
| 全量单测 | `npm test` | **2797 tests / 2787 pass / 0 fail / 10 skipped**（66.42s） | 0 |
| Meta 自检 | `npm run test:meta` | **115/115 pass**（28.65s） | 0 |
| 夹具回放 | `npm run fixture:check` | 6 夹具 / **195 断言** / 6 通过 0 失败（1,540.8ms） | 0 |
| 调色板严格审计 | `node scripts/audit-palette.mjs --strict` | 世界 24 色 / UI 9 色 / 越界 0 / dropped 0 | 0 |
| 文档审计四件套 | `npm run audit:docs` | 引用受查 4820 未解析 0；claims 3/3；adr-schema 28/28；sections 全对 | 0 |
| 评测账本 | `node scripts/eval-ledger.ts` | metrics=25 ok（23.63ms） | 0 |
| 生产构建 | `npm run build` | 通过（2.10s；JS 2,100.90kB/gzip 592.70kB；CSS 38.65kB；HTML 16.59kB；含 chunk 告警） | 0 |
| 服务端测试 | `python -m pytest` | 25 文件 / 494 test 函数全绿（含 1 skipped 点） | 0 |

## 2. 性能回归结论

- **无未解释的性能回归证据**：本轮未改动生产代码，测量读数与 `docs/V2_RENOVATION.md` 2026-12-17 记录一致（2797 tests/2787 pass/0 fail/10 skipped；check 0/0；audit-palette 0）。
- 构建产物从 v2 报告记录为 245 modules、JS 2.1MB / gzip 593KB；本轮 2,100.90 kB / gzip 592.70 kB —— 一致（无新增膨胀）。
- **新发现的可优化点（非回归）**：构建告警 `INEFFECTIVE_DYNAMIC_IMPORT`：`src/world/creator/debug-bridge.ts` 同时被静态与动态 import；`>500kB` chunk 告警（见 `BOTTLENECK_ANALYSIS.md` B-1）。
- **未复跑项**：浏览器 `test:render-budget`、`test:browser`、`test:interact`、`test:persistence`、`test:phases`、`test:art-assets`、`test:buttons`、`test:setting`、nightly 层——列 `USER_EXECUTION_TASKS.md`；这些项在 Phase 1 中已标 GAP-04，本阶段不宣称已回归。
- **确定性/正确性边界**：`replay-property.test.ts` 的拆帧分叉特征测试仍按预期通过（即缺口存在但被钉住）；不属于本轮引入的回归。

## 3. 失败/中止记录

本轮所有执行命令最终均退出 0；一次 `Select-Object -End` 参数错误是本机脚本笔误（与项目无关）；无生产或测试失败需要处理。
