# 反例 CE-05 — 未接线模块 / 死字段 / 死数据（静态审计）

- **编号**：CE-05（对应 OPEN-03/04/06/07）
- **状态**：`OPEN / CONFIRMED_BY_STATIC_AUDIT_AND_OPEN_ISSUES`
- **违反不变量**：INV-022（`src/` 中的生产代码/字段/数据都可达且有意义）
- **证据**（均来自 `docs/OPEN_ISSUES.md`）：
  - A3/B6：`world-client/src/world/creator/metrics.ts`（336L）与 `synthesizer.ts`（361L）无生产调用方；`runAllGateChecks` 仅测试调用；`relationSymmetryRate` 永远 `null`；
  - B3：`worldChangeVersion` 除初始化/存取外从不递增，恒为 0；
  - B2：`CreatorEngine.executeCommand` 只返回 `allowed/reason`，不执行动作且无生产调用方；
  - B8：`TERRAIN_SPECK` 5 个键全仓无读点（只登记不删）。
- **影响**：读者会把未接线门禁误认为生效规则；死字段进入存档契约增加迁移成本；误导性 API 名称可能被后来者当成执行入口。
- **修复方向（未执行）**：按 Phase 3 `P3-B1`/`P3-B2` 迁移或接线 + 同步测试；死字段留待 v9 迁移决策。
- **关闭条件**：删除或正式接线并补测试；`OPEN_ISSUES` 对应条目关闭。
