# 状态机模型 01 — 存档版本生命周期（v1 → v8）

- **来源**：`world-client/src/world/save.ts` 的存档版本与迁移链；`world-client/test/save-fingerprint.test.ts`（v1–v8 冻结样例、`v1→v8`/`v2→v8`/`v3→v8`/`v4→v8`/`v5→v8` 迁移测试、越界与伪造 meta 拒绝）。
- **模型边界**：只抽象“版本号 + 单步迁移”控制流；不建模字段内容/迁移函数细节（由 `save-fingerprint.test.ts` 473 行测试覆盖）。

## 1. 状态与转移

- 状态：`v1, v2, v3, v4, v5, v6, v7, v8`（8 个；v8 为当前版本）。
- 转移：`vN → v(N+1)`（N=1..7），无跳级边；`v8` 无出边（吸收）。
- 迁移链：v1→v2→v3→v4→v5→v6→v7→v8。

## 2. 被检查的不变量（`PROOF_ARTIFACTS/check_save_version_model.mjs` 实际运行）

| 编号 | 不变量 | 结果 |
| --- | --- | --- |
| INV-S1 | 任一历史版本都能到达 v8 | ✅ true（`everyVersionReachesV8=true`；`perVersionReach` 逐版本列出可达集合） |
| INV-S2 | 版本只增不减（无环） | ✅ true（`acyclic=true`，所有边 `n > v`） |
| INV-S3 | 每个非当前版本恰有一个后继（确定性迁移） | ✅ true（`uniqueSuccessor=true`，7 条边） |
| INV-S4 | v8 为吸收态（无出边） | ✅ true（`v8Absorbing=true`） |
| INV-S5 | 任一版本到 v8 路径长度唯一 = `8 - v` | ✅ true（`singlePathPerVersion=true`） |

## 3. 未证明/外部依赖

- 模型不证明迁移函数是“无损/不增删路径”（由 `save-fingerprint.test.ts` 的路径全集断言验证：v5 122 条、v6 123 条、v7 124 条、v8 125 条，且 `v8 = v7 + 1`）。
- 模型不覆盖未知字段拒绝与伪造 meta（由 `save-fingerprint.test.ts` P2 断言验证）。
- 模型不覆盖运行时写入原子性（`localStorage`/导入导出，未做故障注入）。
