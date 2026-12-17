# Phase 5 反例索引（COUNTEREXAMPLES）

| 编号 | 文件 | 违反不变量 | 证据类型 | 状态 |
| --- | --- | --- | --- | --- |
| CE-01 | `CE-01-frame-split-divergence.md` | INV-003 | 现有特征测试（`replay-property.test.ts` test 3）+ 本轮 `npm test` 通过记录 | OPEN / CONFIRMED_BY_CHARACTERIZATION_TEST |
| CE-02 | `CE-02-facts-retention-gap.md` | INV-016 | `eval/ledger.json` `facts.missingPct.day20=0.6` + `docs/BUGS_FOUND.md` soak BUG-5 | OPEN / CONFIRMED_BY_LEDGER_AND_SOAK_RECORD |
| CE-03 | `CE-03-render-budget-debt.md` | INV-020 | `eval/ledger.json` `render.drawCalls.static.p50=33445` > 目标 30000（< 天花板 33488） | OPEN / CONFIRMED_BY_LEDGER_AND_GATE_COMMENTS |
| CE-04 | `CE-04-window-oracle-exposed.md` | INV-021 | `docs/OPEN_ISSUES.md` E1 + 浏览器脚本依赖 | OPEN / CONFIRMED_BY_STATIC_AUDIT_AND_OPEN_ISSUES |
| CE-05 | `CE-05-dead-modules-and-fields.md` | INV-022 | `docs/OPEN_ISSUES.md` A3/B6/B2/B3/B8 | OPEN / CONFIRMED_BY_STATIC_AUDIT_AND_OPEN_ISSUES |

> 所有反例均为 OPEN，本轮按协议未改生产代码；`CE-01` 是唯一有可执行测试钉住的确定性反例。
