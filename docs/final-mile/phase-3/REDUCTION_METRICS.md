# Phase 3 — 精简度量（REDUCTION_METRICS）

- **基线**：`main @ 98955ac` + v2 未提交工作树；before = 本轮实测（2026-12-17）；after = 本阶段未执行新删除，故与 before 相同（**不是“精简后无变化”，而是“待批准项未执行”**）。

## 1. 规模对照

| 指标 | Before（当前工作树） | After（本轮） | 说明 |
| --- | ---: | ---: | --- |
| `world-client/src` 文件 / 行数 | 264 / 80,689 | 264 / 80,689 | ts/tsx/css/html |
| `world-client/test` `.test.ts` 文件 / 行数 | 350 / 71,265 | 350 / 71,265 | 顶层 336 + meta 11 + nightly 3 |
| `server/` 非测试 py 文件 / 行数 | 48 / 9,446 | 48 / 9,446 | |
| `server/tests` 文件 / 行数 / test 函数 | 25 / 8,084 / 494 | 同左 | |
| `world-client/scripts` 文件 / 行数 | 117 / 36,798 | 同左 | 101 个顶层 `.mjs/.ts/.js` + 子目录 lib 等 |
| `docs/` Markdown 文件 / 行数 | 130 / 26,481 | 同左（另增 final-mile 文档） | final-mile 新增不计入 before |
| 非测试源码精确重复组 | 1（3 个空 `__init__.py`） | 1 | 无逻辑重复文件 |
| 技术债标记 | TODO 1 / FIXME 0 / HACK 0 / `as any` 0 | 同左 | |
| 前端 runtime 依赖 | 1（phaser 4.2.1） | 1 | 无可删 |

## 2. v2 翻新已产生的行数变化（tracked 文件 vs HEAD `98955ac`）

- `git diff --stat HEAD`：**29 files changed, 444 insertions(+), 2,411 deletions(-)**（净 −1,967 行）。
- 其中：`world-client/index.html` 1650 → 约 264 行；`world-client/src/main.ts` 356 → 17 行；`world-client/src/world/simulation.ts` 5739 → 约 5.3k 行（契约抽出 430 行）。
- 同时新增未跟踪模块（`src/app` 7 文件、`src/styles` 8 文件、`src/ui` 新 3 文件、`simulation-types.ts`、`server/api_v2` 4 文件、测试与文档），故总源码规模大致持平（结构复杂度显著下降、单文件体积下降，但非“删一半”）。

## 3. 候选可减量（未执行，估算）

| 提案 | 估算减少 | 风险 |
| --- | ---: | --- |
| P3-B1 creator 未接线模块迁出 `src/` | ~697 行（2 文件） | 低-中 |
| P3-B2 死字段/死数据/死入口 | ~10–30 行 + 1 个存档字段（需 v9） | 中 |
| P3-B5 未引用脚本归档（保守，仅移动） | 行数不减，目录复杂度下降 | 低 |
| P3-B4 巨型文件拆分 | 行数可能略增，耦合下降 | 高 |
| 相对“删一半”（约 40k 行源码） | **未接近**；需要产品级裁剪（如裁掉造物/回溯/记忆子系统之一）才可能，不在本阶段授权内 | — |

## 4. 结论

- v2 已把前端入口/样式/契约的**单文件复杂度**大幅下降并保持全量测试全绿；但**总代码量没有“删一半”**，诚实报告为未达挑战目标。
- 下一步可执行的低风险减量：P3-B1（697 行迁出）+ P3-B5（脚本归档）。
