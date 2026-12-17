# Phase 4 — 回归防线矩阵（REGRESSION_DEFENSE_MATRIX）

- **口径**：历史 bug → 当前测试/防线映射；`DIRECT` = 有同语义具名断言（已核对文件或用例标题），`INDIRECT` = 仅邻接/脚本/外部证据，`NONE_FOUND` = 未定位，`N/A` = 非代码/过程项。
- **限制**：基于测试标题与提交文件的静态检索，未逐条读断言体、未跑变异（见 `MUTATION_AND_REPRO_RESULTS.md`）。

| 缺陷簇（HB） | 现有防线（真实文件/用例） | 等级 |
| --- | --- | --- |
| HB-001/002 creator 覆盖率 0 分母 / 熔断降级升层 | `test/creator-functional-l3.test.ts:130`（`[L3] creationCoverage 在 0 分母时给 null...`）、`:315`（`[L3] 熔断降级不能把 L0 升成 L1`）；`test/creator-fuse.test.ts` | DIRECT |
| HB-003/004/005/006 交互四项（神谕写作校验、长按面板、捏合缩放、异步拒收） | `test/interact-l1.test.ts`（265L）、`interact-l2.test.ts`（329L）、`interact-l3.test.ts`（445L）；`scripts/check-interact.mjs`；`docs/BUGS_FOUND.md` 记录修复前后读数 | DIRECT（标题未逐一抽取） |
| HB-007/008/009/010 浸泡：关系账本/记忆压缩/legend 预算/存档膨胀 | `test/save-quota.test.ts`（134L）、`save-bounds.test.ts`（413L）、memory 39 文件；`eval/ledger.json` 固定读数（`legend.count.day90=120`、`save.percent90=0.794/0.768`、`memory.danglingRefs.afterDelete=0`） | DIRECT（部分靠外部 soak 证据树） |
| HB-011 回溯时间轴/事实缺失 | `test/rewind-trajectory-eval.test.ts`（244L）、`eval-rewind-qa.test.ts`、`eval/ledger.json` `timeline.missing.day*=0`、`rewind.qa.passed=40`；**事实 60% 缺失无自动化断言** → OPEN | INDIRECT（部分 DIRECT；事实留存 GAP） |
| HB-013 `schemaPassRate` 语义（A1） | `test/creator-a1-semantics.test.ts` 4/4 | DIRECT |
| HB-014 外环状态入档（A2 v7） | `test/autonomy-save-roundtrip.test.ts` 4/4、`save-*.test.ts` 81/81、`creator-engine.test.ts` 往返 | DIRECT |
| HB-015 E8 测试改写已跟踪证据文件 | `docs/OPEN_ISSUES.md` 记录关闭 2026-11-07；`test/memory-witnessed-corroboration` 相关测试（未直接读取断言） | INDIRECT |
| HB-016/017/018 判据/基线自证（E10/E13/E14） | `test/check-setting-scale-probe.test.ts`、`scripts/check-setting-scale.mjs`、`docs/adr/*`、`audit:docs` 四件套（本轮全绿） | DIRECT |
| HB-019 Worldline keyed-array patch replay | `test/scene-history.test.ts`（221L）；`test/worldline-tree`、`test/worldline-diff` 等 worldline 相关测试 | DIRECT（提交 `ce05c85` 带测试变更） |
| HB-021/022 Turnpoint phase_shift/detectTurnpoints | `worldline-tree` 单元测试（`c10c099` 加入）、`test/worldline-diff` | DIRECT（邻接） |
| HB-020/023/024/025 art1/造物锁屋顶/数据守卫 | `pack-owns-world-data` guard、art1 冒烟脚本、`creator` 测试、`test/mat-*`/`building-*` 等 | INDIRECT（提交多未带测试，靠脚本冒烟） |
| HB-026/030/053 CI/闸门修复 | `.github/workflows`、`audit:docs`、`npm run test:meta`（115 测试） | INDIRECT（CI 逻辑非单测） |
| HB-027–HB-056 工具/判据/审计脚本修复（约 30 条） | `test/meta/audit-citations.test.ts`（255L）、`audit-claims.test.ts`、`audit-references.test.ts`（676L）、`audit-sections.test.ts`（269L）、`red-first-lib.test.ts`（265L）、`shot-output.test.ts`、`palette-tokens.test.ts`、`check-setting-scale-probe.test.ts` | DIRECT（脚本/判据层有单测） |
| HB-057 走路步态 | 提交 `54e625c` 带 1 测试；`test/anim-*`（3 个 anim 测试文件） | INDIRECT |
| HB-058 creator P0 收敛（删三套平行实现） | 提交 `1ed63c8` 带 2 测试；`creator-eval.test.ts`、`creator-functional-*` | INDIRECT |
| 开放性缺陷 OPEN-01 拆帧分叉 | `replay-property.test.ts` 第三条**特征测试**（明确断言分叉） | 记录型防线（非修复） |
| OPEN-02 回溯事实 60% 缺失 | 无自动化断言；仅 ledger `facts.missingPct.day20=0.6` | **NONE_FOUND** |
| OPEN-03/04/06/07 未接线模块/死字段/死数据 | 无测试防止它们被误用/被删；`OPEN_ISSUES` 登记 | NONE_FOUND |
| OPEN-05 `window.Oracle` 生产可达 | 无门控测试；Playwright 脚本依赖它 | NONE_FOUND |
| OPEN-08 渲染峰值 >30k | `scripts/check-render-budget.mjs` 硬闸（≤33,488）+ 债务记账 | DIRECT（债务非零） |
| 通用防线（非单一 bug） | `replay-property.test.ts` 3 性质；`save-fingerprint.test.ts` 473L（v1–v8 冻结）；`creator-functional-determinism.test.ts` 100L；`server/tests` 494 test 函数；`test/meta` 115 | DIRECT |

## 防线强度小结

- **强**：存档指纹/迁移、creator 熔断与指标、交互三项、判据/审计 meta 测试、白名单规则、API 契约——本轮全量回归（2797 tests + 494 server tests + 115 meta）全绿。
- **弱/缺口**：回溯事实留存（OPEN-02，无断言）、未接线模块与死字段（OPEN-03/04/06/07，无防线）、`window.Oracle` 暴露（OPEN-05，无门控测试）、拆帧分叉（OPEN-01，仅特征测试记录）。
- **过程性缺口**：约一半历史 `fix` 提交无专门测试或只靠脚本/证据树，未逐条建属性防御。
