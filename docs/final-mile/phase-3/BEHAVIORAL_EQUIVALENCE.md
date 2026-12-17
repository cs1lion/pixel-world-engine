# Phase 3 — 行为等价验证策略与结果（BEHAVIORAL_EQUIVALENCE）

## 1. 本轮已执行的等价验证（针对 v2 工作树相对 HEAD `98955ac` 的改动）

| 命令 | 读数 | 覆盖的行为面 |
| --- | --- | --- |
| `npm run check` | 语法 0 处 / 语义 0 处 | 类型/模块解析等价 |
| `npm test` | 2797 tests / 2787 pass / 0 fail / 10 skipped（66.42s） | 前端全量行为（含存档指纹、回放性质、creator/interact/memory 等） |
| `npm run test:meta` | 115/115 pass | 文档引用/claims/ADR/类型检查回归 |
| `npm run fixture:check` | 6 夹具 / 195 断言 / 0 失败（1,540.8ms） | 确定性回放与长周期夹具行为 |
| `node scripts/audit-palette.mjs --strict` | 世界 24 色 / UI 9 色 / 越界 0 | 视觉源码色约束未破坏 |
| `npm run audit:docs` | 引用 4820 未解析 0；claims 3/3；adr-schema 28/28；sections 全对 | 文档/引用完整性 |
| `npm run build` | 通过（2.10s） | 生产打包可用 |
| `server pytest` | 全绿（含 `test_api_v2.py` 9 + v1 契约不变测试） | 服务端 v1/v2 契约与规则/记忆行为 |
| Playwright（2026-12-17 记录，本轮未重跑） | 画布 960×640、Ctrl+Cmd+K 21 项、过滤「下雨」1 项、帮助/镇志开合、420px `scrollWidth==innerWidth`、pageerror 0 | 浏览器交互/布局 |

## 2. 各提案的等价策略（未执行）

| 提案 | 等价判定标准 | 必须跑的验证 | 差分/容差 |
| --- | --- | --- | --- |
| P3-B1 creator 未接线模块迁移 | 生产调用图为 0 → 运行时行为不变 | `npm run check`；`npm test`；`test:meta` | 若测试需改 import，只允许路径变化，断言不变 |
| P3-B2 死字段/死数据 | 存档 v8 指纹不变（除计划中的 v9 迁移） | `save-fingerprint.test.ts`（473L）、`save-validate.test.ts`（480L）、`fixture:check`、全量 `npm test` | 指纹常量必须显式更新并记录迁移；禁止悄悄改值 |
| P3-B3 window.Oracle 门控 | 浏览器端到端行为一致（仅暴露面变化） | 全部 browser lane（`test:browser`、`test:interact`、`test:oracle-e2e`、`test:phases`、`test:persistence` 等） | Playwright 脚本统一给 URL 加 `?debug=1`；任何 pageerror=0 失败即回滚 |
| P3-B4 巨型文件拆分 | 所有既有断言 + 夹具 + 关键浏览器 lane 逐字节/语义等价 | 全量 `npm test`、`test:meta`、`fixture:check`、浏览器 lane；必要时新增特征测试 | 每步一个纯搬迁提交；不得顺手改行为 |
| P3-B5 脚本归档/README | 不进入运行时 | `git grep` 确认 0 引用（package.json/测试/工作流/文档）后移动；`audit:docs` 全绿 | 归档而非删除，保留 git 历史与回滚 |

## 3. 禁止的“假精简”

- 不删除失败/慢测试以制造全绿；不调高渲染/调色板阈值；不删 `docs/evidence` 基线；不用“测试跳过”代替行为等价；不在同一提交混入大规模格式化。
