# Neeko Final Mile 阶段 3 报告（PHASE_3_REPORT）

> 针对 **pixel-world-engine** 项目；基线 `main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）。

- **报告时间**：2026-12-17；**本阶段 0 行生产代码改动**，仅只读扫描与文档产出（原始日志在 `docs/final-mile/_raw/`）。

## 阶段门禁结论：`PASS WITH GAPS`

**通过依据**：
1. 交付 6 份文档：候选清单（10 个 RC）、分批提案（含已执行的 v2 结构精简 + 5 个待批准批次）、行为等价策略、依赖评估、前后度量、本报告。
2. 基于真实仓库统计：源码 264 文件/80,689 行、测试 350 文件/71,265 行、服务端 48 py/9,446 行、脚本 117 文件/36,798 行；精确重复逻辑文件 0；前端 runtime 依赖仅 `phaser` 1 个。
3. 已用本轮全量回归（`npm test` 2797/2787 pass 0 fail 10 skipped、`test:meta` 115/115、`fixture:check` 195 断言、`audit:docs` 全绿、`audit-palette --strict` 0 越界、`server pytest` 全绿、`build` 通过）作为 v2 结构改动的等价证据。

**为什么不是无条件 `PASS`**：
1. **“删一半”未达成**：v2 tracked 改动净 −1,967 行，但新增未跟踪模块使总源码约 80,689 行持平；未做产品级裁剪。
2. **待批准项未执行**：RC-01 未接线 `creator/metrics.ts`+`synthesizer.ts`（~697 行）、RC-02/03/04 死字段/死数据、RC-05 `window.Oracle` 门控、RC-06 巨型文件拆分均保持 `PROPOSED`；本轮不擅自删除生产代码。
3. **等价验证边界**：浏览器 lane 未在本轮重跑（仅历史 Playwright 记录 + 5 张截图）；文档/脚本体积（`docs/evidence` 41MB、`world-client/eval` 8.2MB）未动。
4. **工作树 dirty**：基线含 v2 未提交改动，任何删除批次应先按用户批准提交冻结。

## 推荐执行顺序（需批准）

1. P3-B1：迁移未接线 `creator/metrics.ts`、`synthesizer.ts`（-697 行，低风险）。
2. P3-B5：脚本盘点与归档 + 更新 README 徽章。
3. P3-B3：`window.Oracle` 门控（改后必须跑浏览器 lane）。
4. P3-B2：死字段/死数据（`worldChangeVersion` 走 v9 迁移）。
5. P3-B4：巨型文件按控制器拆分（高风险、分多个 PR）。

## 交付文件

`REDUCTION_CANDIDATES.md` / `DELETION_PROPOSALS.md` / `BEHAVIORAL_EQUIVALENCE.md` / `DEPENDENCY_REDUCTION.md` / `REDUCTION_METRICS.md` / `PHASE_3_REPORT.md`
