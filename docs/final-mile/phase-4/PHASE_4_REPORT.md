# Neeko Final Mile 阶段 4 报告（PHASE_4_REPORT）

> 针对 **pixel-world-engine** 项目；基线 `main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）。

- **报告时间**：2026-12-17；**0 行生产代码改动**（未新增/删除测试）。

## 阶段门禁结论：`PASS WITH GAPS`

**通过依据**：
1. 七份交付文档全部落盘：历史 Bug 账本（HB-001…HB-059 + OPEN-01…OPEN-09，共 68 条）、来源覆盖（10 类来源）、属性目录（PROP-01…PROP-20）、回归防线矩阵、变异/复现结果、用户任务单（3 条）、本报告。
2. 账本基于真实来源：`docs/BUGS_FOUND.md`（creator/interact/soak/材质共 12 条有修复前后实测读数）、`docs/OPEN_ISSUES.md`（1,128 行逐节标题）、git 历史（no-merges 1,018 条，`fix` 前缀 340、关键词命中 430，选入 41 条代表性修复）。
3. 现有防线实跑强化：本轮 `npm test` 2797 tests / 2787 pass / 0 fail / 10 skipped、`test:meta` 115/115、`fixture:check` 195 断言、`pytest` 全绿；核心确定性/存档/API/规则均有具名性质或契约测试。
4. 每个账本条目给出处置/证据/状态；开放缺陷单独列出（OPEN-01…09）。

**为什么不是无条件 `PASS`**：
1. **非全量 bug 史**：340 条 `fix` 前缀提交仅抽样 41 条入账；`docs/iterations`（17）、`docs/adr`（28）、`docs/evidence`（579 文件）、GitHub Issue/PR 未通读/拉取（S5–S9 = GAP）。
2. **未执行变异测试**：`MUTATION_AND_REPRO_RESULTS.md` 为 `NOT_EXECUTED`（计划 + 现有复现证据映射），不能宣称“每个历史 bug 都已转成永久防御”。
3. **部分历史修复没有具名自动化测试**：约半数条目只有脚本/外部 soak 证据树/人工读数；`OPEN-02` 事实留存 60% 缺失无任何自动化断言（NONE_FOUND）。
4. **未补写新的属性测试**：PROP-03 仍是“断言分叉”的特征测试；PROP-04/13/14/19 的生成式扩展列入 `USER_EXECUTION_TASKS` P4-UET-02。

## 关键发现

1. **项目已有高质量 bug 纪律**：`BUGS_FOUND.md` 记录修复前后读数与用例行号；`creator-functional-l3`、`save-fingerprint`、`replay-property`、`test/meta/audit-*` 是真正的防线骨架。
2. **最强属性是存档不可变性与确定性回放**：v1–v8 指纹冻结 + 越界拒绝 + 变异探针；同流同态/改流必红性质。
3. **最突出的开放反例**：拆帧分叉（OPEN-01）、回溯事实 60% 缺失（OPEN-02）、渲染峰值超 30k（OPEN-08）、`window.Oracle` 生产可达（OPEN-05）。
4. **判据“不静默”是该仓库的特色工程文化**：大量历史 fix 都是让审计/脚本在缺读数、缺字段、基线过期时判红而不是归零（HB-041–HB-052），meta 测试 115 条守卫。

## 交付文件

`HISTORICAL_BUG_LEDGER.md` / `BUG_SOURCE_COVERAGE.md` / `PROPERTY_CATALOG.md` / `REGRESSION_DEFENSE_MATRIX.md` / `MUTATION_AND_REPRO_RESULTS.md` / `USER_EXECUTION_TASKS.md` / `PHASE_4_REPORT.md`
