# Phase 3 — 删除/合并提案（DELETION_PROPOSALS）

- **状态**：本轮除 v2 翻新已完成的结构简化外，**未执行新的大规模删除**（协议 §6：需 owner 审批后分批执行）；以下全部为 `PROPOSED`，每项含范围/证据/等价假设/验证/回滚。

## 已执行（v2 翻新，工作树内，非本轮新增改动）

| ID | 改动 | 量级 | 验证结果 | 回滚 |
| --- | --- | --- | --- | --- |
| V2-RED-01 | `world-client/index.html` 去内联 1400 行 `<style>` → 外链 `src/styles/*.css`（8 文件 1,718 行，含 tokens/base/shell/hud/panels/overlays/responsive/index） | index.html 1650 → 约 264 行 | `npm run check` 0/0、`audit-palette --strict` 0 越界、`npm test` 2797/2787 pass、`test:meta` 115/115、截图 5 张 | tag `archive/pre-v2-renovation-20261217` |
| V2-RED-02 | `world-client/src/main.ts` 356 → 17 行，装配逻辑外移 `src/app/` 7 模块（607 非空行） | 主入口 -95%，逻辑未丢 | 同上一并验证；Playwright 实测记录于 `V2_RENOVATION.md` | 同上 |
| V2-RED-03 | `simulation.ts` 契约抽到 `simulation-types.ts`（约 430 行）+ re-export 保持兼容 | 原 5739 → 约 5.3k | 全量测试通过 | 同上 |
| V2-RED-04 | 新增 `server/api_v2/`（4 文件约 259 行）替代无版本契约；v1 保留冻结 | 新增而非删除 | `pytest` 全绿（含 `test_api_v2.py` 9） | 同上 |

> 诚实注：v2 对 tracked 文件的净变化为 **+444 / −2,411 行（净减少约 1,967 行）**，同时新增未跟踪的样式/装配/API v2/测试/文档文件，因此总源码行数仍约 80,689 行——v2 是结构重排+外观换代，不是一次性大幅削减代码总量。

## 待批准提案

### P3-B1 未接线 creator 模块处置（RC-01，约 697 行）

- **范围**：`world-client/src/world/creator/metrics.ts`（336L）、`synthesizer.ts`（361L），`creator/index.ts` 中相关 re-export。
- **证据**：`OPEN_ISSUES` A3/B6：`runAllGateChecks` 无生产调用方；`relationSymmetryRate` 永远 `null`；只有测试在调用。
- **选项**：A) 从 `src/` 移到 `world-client/experiments/creator-metrics/` 并删除生产导出（-697 行）；B) 正式接线到生产门禁并删除旧 `fuse.qualityGatesFor` 重复规则（需语义设计）。
- **行为等价假设**：生产行为零变化（当前无调用方）；测试若引用需同步迁移。
- **受影响测试**：`creator-*.test.ts`（25 个文件中的相关断言，执行前 grep `metrics`/`synthesizer`）。
- **验证**：`npm run check`、`npm test`（2797/2787）、`test:meta`。
- **风险**：低-中；回滚：单提交 revert。

### P3-B2 死字段/死数据清理（RC-02/03/04，约 10–30 行）

- **范围**：`worldChangeVersion`（需 v9 迁移决策）、`TERRAIN_SPECK` 5 键、`engine.executeCommand`。
- **风险**：`worldChangeVersion` 动存档契约属中高风险，必须走迁移链与 `save-fingerprint` 更新；其余低风险。
- **验证**：`save-fingerprint.test.ts`、`save-validate.test.ts`、全量 `npm test`、`fixture:check`。

### P3-B3 `window.Oracle` 门控（RC-05，安全相关，非删代码）

- **范围**：调试全局挂载改为仅在 `?debug=1` 或显式开关时挂载；同步更新依赖 `window.Oracle` 的 Playwright 脚本（脚本 URL 统一带 `?debug=1`）。
- **风险**：中（会影响浏览器 EDD 脚本入口）；需按 P1-UET-01 复跑全部 browser lane 后再合入。

### P3-B4 巨型文件拆分（RC-06，高风险/分阶段）

- **范围**：`SandboxScene.ts`、`simulation.ts`、`memory/world.ts`。
- **策略**：不做机械切分；先抽纯函数/只读查询，再抽控制器；每步保持全量测试 + 夹具 + 关键浏览器 lane 通过。
- **预期**：不追求行数下降（可能略增），目标是降低耦合与编译增量；**本阶段不执行**。

### P3-B5 脚本与文档债清理（RC-07/08）

- **范围**：`world-client/scripts` 117 文件做“被 package.json/测试/git 历史引用”清单，归档未引用一次性脚本到 `scripts/archive/`（不直接删除）；同步更新 README 徽章。
- **风险**：低（先归档+保留历史），验证：`npm run check`、`npm test`、`audit:docs`。

## 执行纪律

- 每个批次独立提交、可单独 revert；不混格式化与逻辑删改；不删测试、不降阈值、不缩小数据集。
