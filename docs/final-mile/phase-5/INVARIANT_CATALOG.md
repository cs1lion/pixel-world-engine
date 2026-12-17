# Phase 5 — 不变量目录（INVARIANT_CATALOG）

- **基线**：`main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）；本轮只读审计 + 运行既有测试，未改生产代码。
- **状态图例**：`TESTED_BUT_NOT_PROVEN`（有固定样例或性质测试，无形式化证明）· `MODEL_VERIFIED_BOUNDED`（有限抽象模型内穷举成立）· `COUNTEREXAMPLE_FOUND`（已定位反例，见 `COUNTEREXAMPLES/`）· `ASSUMPTION_ONLY`（仅依赖假设/外部保证）。

## 1. 总表

| ID | 不变量（一句话） | 状态 | 证据 |
| --- | --- | --- | --- |
| INV-001 | 同流必同态：同一初始世界 + 同一回放输入流重放两次，语义哈希逐位一致 | TESTED_BUT_NOT_PROVEN | `replay-property.test.ts` test 1（本轮全量通过） |
| INV-002 | 改流必现红：流中改一处真分叉，语义哈希必变化（哈希非空转） | TESTED_BUT_NOT_PROVEN | `replay-property.test.ts` test 2 |
| INV-003 | 拆帧不变性：同命令集与总时长、仅 `deltaMs` 拆帧不同的流语义哈希一致 | **COUNTEREXAMPLE_FOUND** | `replay-property.test.ts` test 3 明确断言分叉；CE-01 |
| INV-004 | 存档版本契约不可变：v1–v8 冻结样例的叶子路径数与指纹固定；未知字段/越界值/伪造 meta 必拒绝 | TESTED_BUT_NOT_PROVEN | `save-fingerprint.test.ts`（473L，含 P2 断言与变异探针）、`save-validate.test.ts`（480L） |
| INV-005 | 存档迁移链：任一历史版本 v1–v8 可到达当前 v8，迁移单步、单调、v8 吸收 | MODEL_VERIFIED_BOUNDED + TESTED | `check_save_version_model.mjs` 实际输出（8 状态/7 边，5 个不变量全 true）；`save-fingerprint.test.ts` 的 v1→v8…v5→v8 迁移用例 |
| INV-006 | 存档配额/导入边界：导入 ≤2MB、配额与越界字段拒绝、v8 迁移不丢数据 | TESTED_BUT_NOT_PROVEN | `save-quota.test.ts`（134L）、`save-import.test.ts`（247L）、`save-bounds.test.ts`（413L） |
| INV-007 | 熔断降级只降不升：任意等级 L0–L4 触发降级后 `newLevel <= oldLevel`（L0 停 L0） | TESTED_BUT_NOT_PROVEN | `creator-functional-l3.test.ts:315`、`creator-fuse.test.ts`（提交 `f58179d`） |
| INV-008 | 0 分母 = not_measured：覆盖率/冲突分母 ≤0 返回 `null`，门禁记 `not_measured` 而非 0 分 | TESTED_BUT_NOT_PROVEN | `creator-functional-l3.test.ts:130`（提交 `f58179d`） |
| INV-009 | Worldline patch 重放正确：空操作（no-op append 等）不得破坏 patch replay | TESTED_BUT_NOT_PROVEN | `scene-history.test.ts`（提交 `ce05c85`）、worldline 相关测试 |
| INV-010 | 调色板预算：世界源色 ≤24、UI 源色 ≤9；超预算或丢弃 token 时 `--strict` 退出 1 | TESTED_BUT_NOT_PROVEN | 本轮 `audit-palette --strict` 世界 24/840、UI 9/237、越界 0；`palette-budget.test.ts`、`mat-pixel-crisp.test.ts` |
| INV-011 | 神谕写作边界：长度/控制字符校验生效，非法输入被拒/限制 | TESTED_BUT_NOT_PROVEN | `interact-l1.test.ts`、`interact-l2.test.ts`、`interact-l3.test.ts`、`oracle-*` 测试 |
| INV-012 | 长按取消：单位移动导致长按条件失效后不再弹面板 | TESTED_BUT_NOT_PROVEN | `interact-*` 测试（`BUGS_FOUND.md` interact BUG-2） |
| INV-013 | 异步拒收不丢原句：上游异步拒收/失败时用户原句仍可编辑 | TESTED_BUT_NOT_PROVEN | `interact-*` 测试（interact BUG-4） |
| INV-014 | 记忆预算与压缩有效：30 日纯日常世界关系账本/摘要/晋升/归档非空转；legend ≤120；悬空引用 0 | TESTED_BUT_NOT_PROVEN（部分外部 soak） | `eval/ledger.json` `legend.count.day90=120`、`memory.danglingRefs.afterDelete=0`；`save-quota.test.ts`、memory 39 测试文件 |
| INV-015 | 回溯时间轴完整：任意历史日期时间轴缺失 = 0 | TESTED_BUT_NOT_PROVEN | `eval/ledger.json` `timeline.missing.day20/45/60/89=0`；`rewind-trajectory-eval.test.ts`、`eval/ledger.json` `rewind.qa.passed=40` |
| INV-016 | 事实留存：回溯任意日期可还原事实原句（目标 ≥95% 留存） | **COUNTEREXAMPLE_FOUND** | `facts.missingPct.day20=0.6`、`facts.aliveRatio.day90=0.342`、`BUGS_FOUND.md` soak BUG-5；CE-02 |
| INV-017 | 白名单规则：任意模型输出经 `server/rules` 校验后只能产生白名单命令，非法输出拒绝带原因 | TESTED_BUT_NOT_PROVEN | `test_rules_schema.py` 47、`test_prompt_whitelist_agreement.py` 8、`test_prompt_hygiene.py` 14（本轮 pytest 全绿） |
| INV-018 | API 契约：v2 成功/失败响应统一信封 + `meta.request_id`；v1 响应形状逐字节不变 | TESTED_BUT_NOT_PROVEN | `test_api_v2.py` 9 tests（含 `test_v1_契约不被_v2_升级改动`） |
| INV-019 | 判据不静默：扫描根缺失/基线字段缺失/基线过期/取不到读数必须判红，不得归零放行 | TESTED_BUT_NOT_PROVEN | `test/meta` 115/115（`audit-citations/references/sections/claims`、`red-first-lib`、`check-setting-scale-probe`、`shot-output` 等）；本轮 `audit:docs` 全绿（引用 4820 未解析 0、claims 3/3、ADR 28/28） |
| INV-020 | 渲染预算：每帧绘制指令峰值 ≤ 设计目标 30,000（硬天花板 33,488），顶层 Graphics < 40，无 JS 报错 | **COUNTEREXAMPLE_FOUND（超设计目标，硬闸内）** | `eval/ledger.json` p50 33445；`check-render-budget.mjs` 债务记账；CE-03 |
| INV-021 | 调试/控制面只在显式调试模式暴露（`?debug=1`），生产默认不可达 | **COUNTEREXAMPLE_FOUND** | `OPEN_ISSUES` E1：`window.Oracle` 无条件挂载；CE-04 |
| INV-022 | 生产源码/字段/数据皆可达且有意义（无未接线模块、无死字段/死数据） | **COUNTEREXAMPLE_FOUND** | `OPEN_ISSUES` A3/B6/B2/B3/B8；CE-05 |
| INV-023 | 外环状态存档往返：等级/指标窗口/世界日计数/熔断态导出导入一致 | TESTED_BUT_NOT_PROVEN | `autonomy-save-roundtrip.test.ts` 4/4、`save-*.test.ts` 81/81、`creator-engine.test.ts` 往返 |
| INV-024 | 无模型可运行：无 LLM key/服务时世界继续跑；v2 intent 无模型返回 503 `model_unavailable` | TESTED_BUT_NOT_PROVEN（间接） | `test_api_v2.py` 503 用例；内核单测离线；未做断网浏览器整轮实测 |
| INV-025 | 离线素材边界：`?art=0` 不发起外部图片请求、全程序化绘制 | ASSUMPTION_ONLY（部分） | 调色板审计口径注释；缺浏览器网络请求断言 |
| INV-026 | v2 文档/引用一致性：引用存在、节号对、claims 3/3、ADR schema 28/28 | TESTED_BUT_NOT_PROVEN | 本轮 `npm run audit:docs` 全绿；`test:meta` 115/115 |

## 2. 统计

- 共 **26** 条不变量：
  - `TESTED_BUT_NOT_PROVEN`：**19 条**（INV-001/002/004/006–015/017–019/023/024/026）；
  - `MODEL_VERIFIED_BOUNDED`：**1 条**（INV-005，另有测试）；
  - `COUNTEREXAMPLE_FOUND`：**5 条**（INV-003、016、020、021、022）；
  - `ASSUMPTION_ONLY`：**1 条**（INV-025）。

## 3. 重点说明

- **模型验证 ≠ 实现证明**：INV-005 的模型只抽象版本号迁移链，不证明迁移函数实现；实现层证据来自 `save-fingerprint.test.ts` 的冻结断言。
- **本项目最强的隐式不变量在“判据不静默”与“存档不可变”**：115 条 meta 测试 + 473 行 save-fingerprint 测试是本仓库最可信的防线。
- **5 条反例均为 OPEN**，未因写文档而关闭；其中 CE-01 是唯一被自动化特征测试钉住的确定性反例，其余为运行账本/静态审计/开放问题清单证据。
- **未做形式化证明**：除 8 状态存档版本模型外，没有使用 TLA+/Alloy/Coq 等工具。
