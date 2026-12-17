# Neeko Final Mile 阶段 5 报告（PHASE_5_REPORT）

> 针对 **pixel-world-engine** 项目；基线 `main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）。

- **报告时间**：2026-12-17；**0 行生产代码改动**；新增 `docs/final-mile/phase-5/**`（含只读模型检查脚本与实际运行输出）。

## 阶段门禁结论：`PASS WITH GAPS`

**通过依据**：
1. 7 类交付物全部落盘：`INVARIANT_CATALOG.md`（26 条不变量）、`STATE_MACHINE_MODELS/`（2 份：存档版本生命周期、回放与拆帧）、`PROOF_ARTIFACTS/`（可重复运行的 `check_save_version_model.mjs` + 实际运行输出 JSON/TXT + README）、`COUNTEREXAMPLES/`（CE-01…CE-05 + 索引）、`INVARIANT_TEST_MAPPING.md`、`USER_EXECUTION_TASKS.md`（3 条）、本报告。
2. **模型检查已实际执行**（Node v22.23.2，2026-12-17）：8 状态 / 7 边（1→2→…→8）；`everyVersionReachesV8=true`、`acyclic=true`、`uniqueSuccessor=true`、`v8Absorbing=true`、`singlePathPerVersion=true`。
3. 不变量统计：19 `TESTED_BUT_NOT_PROVEN`、1 `MODEL_VERIFIED_BOUNDED`（INV-005）、5 `COUNTEREXAMPLE_FOUND`（INV-003/016/020/021/022）、1 `ASSUMPTION_ONLY`（INV-025）。
4. 本轮既有防线实跑：`npm test` 2797 tests / 2787 pass / 0 fail / 10 skipped；`test:meta` 115/115；`fixture:check` 195 断言；`audit:docs` 全绿；`audit-palette --strict` 0 越界；`pytest` 全绿。

**为什么不是无条件 `PASS`**：
1. **5 条开放反例**：CE-01 拆帧确定性缺口（特征测试钉住）、CE-02 回溯事实约 60% 缺失、CE-03 渲染峰值 33,445 > 设计目标 30,000（硬闸内债务）、CE-04 `window.Oracle` 生产可达、CE-05 未接线模块/死字段/死数据；均未修复。
2. **模型 ≠ 实现证明**：仅 8 状态存档版本模型做了有界穷举；未用 TLA+/Alloy 等；回放拆帧反例是经验性的（特征测试），不是模型产物。
3. **多数不变量仅固定样例测试**：19 条 `TESTED_BUT_NOT_PROVEN`；性质测试（`replay-property` 3 条）只跑固定流/固定拆帧，未随机化。
4. **浏览器侧不变量未本轮复跑**：渲染预算闸、`?art=0` 无外部请求、`window.Oracle` 门控（目前无门控）需按 P5-UET-03 / P2-UET-01 复验。

## 关键结论

1. **最可信的隐式不变量**：存档契约冻结（v1–v8 指纹 + 路径全集 + 越界/伪造拒绝 + 变异探针）、判据不静默（meta 115 测试 + 文档审计全绿）、确定性回放同流同态/改流必红。
2. **最确定的开放反例**：拆帧分叉（CE-01，自动断言钉住）；其次是事实留存 60% 缺失（CE-02，账本 + soak 记录）与渲染债务（CE-03）。
3. **隐含安全隐患**：`window.Oracle` 生产可达（CE-04）和 `window.Oracle` 相关浏览器脚本依赖，是后续门控改造的主要回归风险。
4. **工程债反例**：未接线的 `creator/metrics.ts` + `synthesizer.ts`（697 行）与死字段 `worldChangeVersion` 等（CE-05），对应 Phase 3 `P3-B1`/`P3-B2` 提案。

## 协议合规自检

- [x] 模型脚本真实运行并保存原始输出（`PROOF_ARTIFACTS/model_check_output.json`）。
- [x] 未把测试通过夸大成形式化证明；每条不变量标注状态与边界。
- [x] 反例全部保持 OPEN，未擅自改生产代码“修掉”。
- [x] 长任务/需批准项写入 `USER_EXECUTION_TASKS.md`。
- [x] 0 行生产代码改动、未新增/删除测试；仅新增 `docs/final-mile/**`。
