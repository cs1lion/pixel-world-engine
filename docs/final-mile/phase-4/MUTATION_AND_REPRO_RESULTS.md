# Phase 4 — 变异与复现结果（MUTATION_AND_REPRO_RESULTS）

- **状态**：本轮**未执行变异测试**（需改生产代码/隔离分支，属未批准改动）；已有复现证据为仓库现有单测/夹具与本轮全量测试运行结果。
- **已执行验证**：`npm test` 2797 tests / 2787 pass / 0 fail / 10 skipped（含 `replay-property`、`save-fingerprint`、`creator-functional-*`、`scene-history` 等）；`test:meta` 115/115；`fixture:check` 195 断言；`audit:docs` 全绿；`pytest` 全绿。上述作为“现有防线仍能捕获其覆盖的行为”的间接证据，不等于变异实验。

## 1. 已有“复现即测试”的强证据

| Bug/属性 | 复现测试（真实标题/文件） | 证据强度 |
| --- | --- | --- |
| HB-001 | `creator-functional-l3.test.ts:130`：`[L3] creationCoverage 在 0 分母时给 null，落地门禁与计数器都记 not_measured` | 高（修复前后读数 + 具名用例） |
| HB-002 | `creator-functional-l3.test.ts:315`：`[L3] 熔断降级不能把 L0 升成 L1` + `creator-fuse.test.ts` 回归 | 高 |
| HB-019 | `scene-history.test.ts`（提交 `ce05c85` 同提交带测试） | 中-高 |
| PROP-01/02 | `replay-property.test.ts`：`同一条流重放两次，语义状态逐位一致`、`流里改一处真分叉，语义哈希必须变红` | 高 |
| PROP-03 | `replay-property.test.ts`：`同总时长、不同拆帧：语义哈希分叉（特征测试——这是已知缺口，不是回归）` | 高（记录反例） |
| PROP-04/05 | `save-fingerprint.test.ts` 30+ 断言（v1–v8 冻结、路径全集、P2 越界/伪造拒绝、迁移链、变异探针“字段变了版本没升→指纹变红”） | 高 |
| PROP-07/08 | 同 HB-001/002 | 高 |
| PROP-17 | `server/tests/test_rules_schema.py` 47 tests、`test_prompt_whitelist_agreement.py` 8 | 高 |
| PROP-19 | `server/tests/test_api_v2.py` 9 tests（含 v1 契约不变） | 高 |

## 2. 变异测试计划（待用户批准，隔离分支执行）

方法：在隔离 worktree 重新引入历史缺陷（等价变异），跑对应测试，期望失败；若仍通过 → 防线不足，补属性/测试。

| 变异 ID | 目标 bug | 变异 | 期望被杀死的防线 | 现状 |
| --- | --- | --- | --- | --- |
| MUT-01 | HB-001 | `creationCoverage` 0 分母返回 0 而非 null | `creator-functional-l3.test.ts:130` | 待执行 |
| MUT-02 | HB-002 | `triggerDowngrade` 无条件置 L1 | `creator-functional-l3.test.ts:315` | 待执行 |
| MUT-03 | HB-019 | keyed-array no-op append 重新损坏 patch | `scene-history.test.ts` | 待执行 |
| MUT-04 | PROP-01 | 在 replay 注入非确定性（如用 Math.random 影响结果） | `replay-property.test.ts` test 1 | 待执行 |
| MUT-05 | PROP-02 | 让语义哈希恒等于常量 | `replay-property.test.ts` test 2 | 待执行 |
| MUT-06 | PROP-04 | 改 v8 样例字段但不改指纹常量 | `save-fingerprint.test.ts` 变异探针 | 待执行 |
| MUT-07 | PROP-05 | 允许未知字段通过校验 | `save-fingerprint.test.ts` P2 断言 | 待执行 |
| MUT-08 | PROP-17 | 放宽规则 schema 允许未知命令 | `test_rules_schema.py` 等 47+8 | 待执行 |
| MUT-09 | PROP-19 | 改 v1 响应形状/去掉 v2 `meta.request_id` | `test_api_v2.py` 9 tests | 待执行 |
| MUT-10 | 视觉预算 | 在 CSS 加一个越界色值 | `audit-palette --strict` 退出 1 + `palette-budget.test.ts` | 待执行 |
| MUT-11 | OPEN-02 | 引入事实原句丢失 | 无自动化断言 → 预期存活，需补测试 | 待执行（已知缺口） |
| MUT-12 | OPEN-05 | 去掉 `window.Oracle` 挂载 | 无门控测试 → 预期存活，需补测试 | 待执行（已知缺口） |

## 3. 未执行原因与关闭条件

- 变异需修改生产代码（隔离 worktree 除外），按协议 §2 需用户批准；见 `USER_EXECUTION_TASKS.md` `P4-UET-01`。
- 关闭条件：12 个变异中至少 MUT-01…10 被杀死；存活项（预计 MUT-11/12）补测试并复测。

## 4. 结论

**`NOT_EXECUTED`（计划 + 现有复现证据映射）**：仓库在确定性回放、存档指纹、creator 熔断等重灾区已有真实的高质量回归/性质测试，本轮全量跑通；但变异矩阵尚未执行，不能宣称“每个历史 bug 都已被永久防御”。
