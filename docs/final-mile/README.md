# Final Mile — pixel-world-engine 五阶段审计索引

2026-12-17 按五阶段协议完成 pixel-world-engine 的上线前证明与收敛审计。

- **审计基线**：`main @ 98955ac` + v2 翻新工作树（回滚 tag `archive/pre-v2-renovation-20261217`）
- **同步远端后**：`origin/main` 推进到 `a14f85a`（PR #82 设计决策段 + PR #83 RPG 行走动画 / 世界切换器 / 实时 LLM 快捷条），本地 v2 翻新与 Final Mile 文档已与远端合并后重新验证
- **最终验证（合并后重跑）**：`npm test` 2797 tests / 2787 pass / 0 fail / 10 skipped；`test:meta` 115/115；`fixture:check` 6 夹具 / 195 断言 / 0 失败；`npm run check` 0/0；`audit-palette --strict` 0 越界；`audit:docs` 全绿；`npm run build` 通过（2.20s）；`server pytest` 全绿

## 阶段报告

1. [Phase 1 — Prove the System](phase-1/PHASE_1_REPORT.md) — `PASS WITH GAPS`（真实架构、12 条主张证据矩阵、10 个证明缺口）
2. [Phase 2 — Performance 100x](phase-2/PHASE_2_REPORT.md) — `PASS WITH GAPS`（基线 2.10s 构建 / 2,100.90 kB JS、瓶颈排序、未达 100x）
3. [Phase 3 — Codebase Reduction](phase-3/PHASE_3_REPORT.md) — `PASS WITH GAPS`（v2 tracked 净 −1,967 行；未接线模块 697 行等待批准）
4. [Phase 4 — Historical Bugs to Properties](phase-4/PHASE_4_REPORT.md) — `PASS WITH GAPS`（68 条历史 Bug/开放项、20 条属性）
5. [Phase 5 — Invariants & Counterexamples](phase-5/PHASE_5_REPORT.md) — `PASS WITH GAPS`（26 条不变量、5 条开放反例、存档版本模型检查）

## 开放反例

见 [phase-5/COUNTEREXAMPLES/README.md](phase-5/COUNTEREXAMPLES/README.md)：CE-01 拆帧确定性分叉、CE-02 回溯事实约 60% 缺失、CE-03 渲染绘制峰值超 30k 设计目标（硬闸内债务）、CE-04 `window.Oracle` 生产可达、CE-05 未接线模块/死字段。

## 原始证据

- `docs/final-mile/_raw/`：首轮审计（98955ac 基线）的 check/test/test-meta/fixture/audit-palette/audit-docs/eval-ledger/build/pytest 日志
- `phase-5/PROOF_ARTIFACTS/`：可重复运行的模型检查脚本与输出
