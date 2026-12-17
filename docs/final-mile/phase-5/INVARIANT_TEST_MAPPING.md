# Phase 5 — 不变量到测试/模型映射（INVARIANT_TEST_MAPPING）

- **口径**：每条不变量一行，列出验证方式（真实文件/用例/脚本/模型字段）与强度；未运行形式化工具。

| ID | 验证类型 | 具体位置 | 强度 |
| --- | --- | --- | --- |
| INV-001 | 性质测试 | `world-client/test/replay-property.test.ts`：`同一条流重放两次，语义状态逐位一致`（本轮 `npm test` 通过） | 固定流性质测试 |
| INV-002 | 性质测试 | `replay-property.test.ts`：`流里改一处真分叉，语义哈希必须变红` | 固定流性质测试 |
| INV-003 | 反例（特征测试） | `replay-property.test.ts`：`同总时长、不同拆帧：语义哈希分叉（特征测试——这是已知缺口，不是回归）`；`COUNTEREXAMPLES/CE-01` | **失败/记录反例** |
| INV-004 | 单测 | `world-client/test/save-fingerprint.test.ts`（473L）：v1–v8 指纹常量、路径全集、P2 未知字段/伪造 meta 拒绝、变异探针；`save-validate.test.ts`（480L） | 强（冻结常量 + 变异探针） |
| INV-005 | 有界模型 + 单测 | `PROOF_ARTIFACTS/check_save_version_model.mjs`（实际输出：`everyVersionReachesV8=true`、`acyclic=true`、`uniqueSuccessor=true`、`v8Absorbing=true`、`singlePathPerVersion=true`）；`save-fingerprint.test.ts` 的 v1→v8、v2→v8、v3→v8、v4→v8、v5→v8 迁移用例 | 有界模型（8 状态）+ 迁移单测 |
| INV-006 | 单测 | `save-quota.test.ts`（134L）、`save-import.test.ts`（247L）、`save-bounds.test.ts`（413L）、`save-terrain-edits.test.ts`、`save-unplaceable.test.ts` | 固定样例 |
| INV-007 | 单测 | `creator-functional-l3.test.ts:315` `[L3] 熔断降级不能把 L0 升成 L1`；`creator-fuse.test.ts` | 固定样例 |
| INV-008 | 单测 | `creator-functional-l3.test.ts:130` `[L3] creationCoverage 在 0 分母时给 null，落地门禁与计数器都记 not_measured` | 固定样例 |
| INV-009 | 单测 | `scene-history.test.ts`（221L，提交 `ce05c85` 带测试）、worldline-tree/diff 测试 | 固定样例 |
| INV-010 | 审计脚本 + 单测 | 本轮 `node scripts/audit-palette.mjs --strict`：世界 24 色/840 引用、UI 9 色/237 引用、越界 0、dropped 0；`palette-budget.test.ts`、`mat-pixel-crisp.test.ts` | 强（严格退出码） |
| INV-011 | 单测/交互 | `interact-l1.test.ts`（265L）、`interact-l2.test.ts`（329L）、`interact-l3.test.ts`（445L）；`oracle` 相关测试 | 固定样例 |
| INV-012 | 单测/交互 | `interact-*`（`BUGS_FOUND.md` interact BUG-2 修复记录） | 固定样例 |
| INV-013 | 单测/交互 | `interact-*`（interact BUG-4） | 固定样例 |
| INV-014 | 单测 + 账本 + 外部 soak | `eval/ledger.json`（`legend.count.day90=120`、`memory.danglingRefs.afterDelete=0`、`save.percent90=0.794/0.768`）；memory 39 测试文件；`save-quota.test.ts` | 中（部分外部证据树） |
| INV-015 | 账本 + 单测 | `eval/ledger.json` `timeline.missing.day20/45/60/89=0`、`rewind.qa.passed=40`；`rewind-trajectory-eval.test.ts`（244L）、`eval-rewind-qa.test.ts` | 中 |
| INV-016 | 反例 | `eval/ledger.json` `facts.missingPct.day20=0.6`；`docs/BUGS_FOUND.md` soak BUG-5；`COUNTEREXAMPLES/CE-02` | **失败（反例）** |
| INV-017 | 服务端单测 | `server/tests/test_rules_schema.py` 47、`test_prompt_whitelist_agreement.py` 8、`test_prompt_hygiene.py` 14、`test_orchestrator.py` 29（本轮 `pytest` 全绿） | 强 |
| INV-018 | 服务端单测 | `server/tests/test_api_v2.py` 9 tests（含 v1 契约冻结断言） | 强 |
| INV-019 | Meta 单测 + 审计 | `world-client/test/meta` 11 文件 / 115 tests（本轮 `npm run test:meta` 115/115）；`npm run audit:docs` 全绿（引用 4820 未解析 0、claims 3/3、adr-schema 28/28） | 强 |
| INV-020 | 反例（账本/硬闸注释） | `eval/ledger.json` `render.drawCalls.static.p50=33445` > 30000（< 33488 硬天花板）；`check-render-budget.mjs:71,106`；`COUNTEREXAMPLES/CE-03` | **超设计目标（债务）** |
| INV-021 | 反例（静态审计） | `docs/OPEN_ISSUES.md` E1；`COUNTEREXAMPLES/CE-04` | **失败（暴露）** |
| INV-022 | 反例（静态审计） | `docs/OPEN_ISSUES.md` A3/B6/B2/B3/B8；`COUNTEREXAMPLES/CE-05` | **失败（死代码/死字段）** |
| INV-023 | 单测 | `autonomy-save-roundtrip.test.ts` 4/4、`save-*.test.ts` 81/81、`creator-engine.test.ts` 往返 1 条 | 固定样例 |
| INV-024 | 服务端单测（间接） | `server/tests/test_api_v2.py` 503 `model_unavailable` 用例；内核单测离线通过；无断网浏览器整轮实测 | 中（间接） |
| INV-025 | 假设 | 调色板审计口径说明（`?art=0` 零外部图片请求）；无网络层断言 | 缺失 |
| INV-026 | Meta 测试 + 审计 | 见 INV-019（`audit:docs` 与本轮 `test:meta` 115/115） | 强 |

## 缺口

- 未做 TLA+/Alloy/模型检查（除 8 状态存档版本模型）；
- `replay-property.test.ts` 的 3 条性质目前只跑固定流/固定拆帧，未随机化（Phase 4 P4-UET-02）；
- `INV-020` 浏览器预算闸本轮未复跑（需 P2-UET-01）；
- `INV-025` 无浏览器网络请求断言。
