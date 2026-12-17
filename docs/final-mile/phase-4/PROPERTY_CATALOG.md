# Phase 4 — 属性目录（PROPERTY_CATALOG）

- **状态**：已有部分性质测试（`replay-property.test.ts` 3 条、`save-fingerprint` 冻结指纹、`creator-functional-determinism`）；其余属性给出生成器/oracle/shrink 设计，未新增测试文件（本轮只读文档）。
- **图例**：`DIRECT_TEST`（已有具名/性质测试）· `INDIRECT_TEST`（邻接断言）· `NO_TEST`（未定位）· `PLANNED`。

## 1. 总览

| ID | 属性（对任意输入成立） | 源 bug | 状态 | 优先级 |
| --- | --- | --- | --- | --- |
| PROP-01 | **同流必同态**：同一初始世界 + 同一输入流 `[deltaMs, commands]` 重放两次，语义哈希逐位一致 | 确定性支柱 | DIRECT_TEST（`replay-property.test.ts` test 1） | P0 |
| PROP-02 | **改流必现红**：流中改一处真分叉，语义哈希必变化（哈希非空转） | 防假绿 | DIRECT_TEST（test 2） | P0 |
| PROP-03 | **拆帧不变性**：同总时长不同拆帧语义哈希一致 | 已知缺口 | **CONTRADICTED / 特征测试记录分叉**（test 3） | P0（修复后转绿） |
| PROP-04 | **存档版本链**：任意 v1–v8 样例经迁移链可达 v8 并通过当前校验，且迁移不丢数据、不增删未预期路径 | 存档 v1–v8 演进 BUG/迁移 | DIRECT_TEST（`save-fingerprint.test.ts` 473L：v1–v8 冻结指纹、路径全集、v5→v8、v4→v8、v3→v8、v2→v8、v1→v8、越界拒绝、伪造 meta 拒绝） | P0 |
| PROP-05 | **未知字段拒绝**：顶层/world/meta/数组元素多一个字段必须拒绝并指名越界路径 | 存档伪造/兼容 | DIRECT_TEST（`save-fingerprint.test.ts` P2 断言） | P0 |
| PROP-06 | **变更操作幂等/无损坏**：Worldline patch 的 keyed-array no-op append 等操作不得损坏回放 | HB-019（`ce05c85`） | DIRECT_TEST（`scene-history.test.ts`） | P1 |
| PROP-07 | **熔断降级单调不升**：任意等级 L0–L4 触发降级后 `newLevel <= oldLevel`（尤其 L0 停 L0） | HB-002（`f58179d`） | DIRECT_TEST，见 `creator-functional-l3.test.ts:315` | P0 |
| PROP-08 | **0 分母 = not_measured**：覆盖率/冲突分母 ≤0 时返回 `null` 且门禁记 `not_measured`，不得记 0 分 | HB-001（`f58179d`） | DIRECT_TEST，见 `creator-functional-l3.test.ts:130` | P0 |
| PROP-09 | **外环存档往返**：`world.autonomy` 导出/导入后等级、窗口、世界日计数、熔断态一致 | HB-014（A2 v7 存档） | DIRECT_TEST（`autonomy-save-roundtrip.test.ts` 4/4、`save-*.test.ts` 81/81） | P1 |
| PROP-10 | **神谕写作边界**：任意输入长度/控制字符被限制/拒绝且不破坏状态 | HB-003 | INDIRECT（`interact-l*`、`oracle-*` 测试） | P1 |
| PROP-11 | **长按取消**：单位移动导致面板触发条件失效后不得弹出面板 | HB-004 | DIRECT_TEST（`interact-*`） | P1 |
| PROP-12 | **异步拒收不丢原句**：上游异步拒收/失败时用户原句保持可编辑/不丢 | HB-006 | DIRECT_TEST（`interact-*`） | P1 |
| PROP-13 | **记忆预算/压缩非空转**：30 日纯日常世界压缩/晋升/归档计数 >0；legend ≤120；存档占比 <100% | HB-007/008/009/010 | DIRECT_TEST（`save-quota.test.ts`、memory 测试、`eval/ledger.json` 约束）+ soak 复测（外部） | P1 |
| PROP-14 | **回溯时间轴完整**：任意历史日期重放时间轴缺失 = 0；事实留存率目标 ≥95%（当前 40%） | HB-011（部分修） | PARTIAL（`timeline.missing=0` 账本；事实缺失 0.6 为反例） | P1 |
| PROP-15 | **调色板预算**：世界源色 ≤24、UI 源色 ≤9，超预算或丢弃 token 即退出 1 | 视觉约束 | DIRECT_TEST（`audit-palette --strict`、`palette-budget.test.ts`） | P1 |
| PROP-16 | **判据自证/不静默**：扫描根缺失、基线字段缺失、基线过期、取不到读数都必须判红而非归零 | HB-041/042/043/045/046/047/048/052 | DIRECT_TEST（`test/meta/audit-*.test.ts`、`check-setting-scale-probe.test.ts`、`red-first-lib.test.ts`） | P1 |
| PROP-17 | **白名单规则**：任意模型输出经 `server/rules` 校验后只能产生白名单命令；非法输出拒绝并带原因 | CLM-02 | DIRECT_TEST（`test_rules_schema.py` 47、`test_prompt_whitelist_agreement.py` 8） | P0 |
| PROP-18 | **记忆导入守卫**：伪造/不可验证条目被降级/剪枝， witnessed 条目保留 | CLM-03 | DIRECT_TEST（`eval/ledger.json` importGuard 指标 + `test_memory_*.py` 110） | P1 |
| PROP-19 | **API 信封契约**：v2 所有成功/失败响应符合 `{ok,data|error,meta{api_version,server_version,request_id}}`，v1 响应逐字节不变 | CLM-09 | DIRECT_TEST（`test_api_v2.py` 9 tests） | P1 |
| PROP-20 | **无模型可运行**：无 LLM key/服务时世界继续跑，v2 intent 返回 503 `model_unavailable` | CLM-10 | INDIRECT（`test_api_v2.py`、内核离线单测） | P1 |

## 2. 关键属性详述

### PROP-03 拆帧不变性（当前 OPEN 反例）

- **性质**：对任意固定语义输入序列（命令总集合与总时长相同），按不同 `deltaMs` 拆帧（如 16ms×N vs 33ms×M）推进后，语义哈希必须一致。
- **生成器**：随机选择 1–5 条命令，随机总时长 1–10 秒，随机拆帧策略（固定 16ms / 33ms / 随机抖动 + 随机合并）。
- **Oracle**：`replay` 语义哈希相等。**现状**：`replay-property.test.ts` 第三条断言“分叉”（即反例存在）；修复方向是“命令落拍与帧率解耦”（需 ADR）。
- **Shrink**：最小命令集/最小时长/最简单拆帧。

### PROP-04/05 存档不可变性（已有最强防线）

- 冻结 v1–v8 样例：`save-fingerprint.test.ts` 逐个常量校验叶子路径数（99/114/121/122/123/124/125）与指纹；`v8 路径全集 = v7 全集 + 一条`；变异探针保证“字段变了但版本没升 → 指纹变化测试必红”。
- 仍缺：对随机合法/非法存档的生成式 fuzz（PROP-04 扩展，列入 PLANNED）。

### PROP-16 判据/审计不静默（本项目特色防线）

- 已有 meta 测试（`test/meta` 11 文件 / 115 测试）覆盖 `audit-claims`、`audit-references`、`audit-citations`、`audit-sections`、`audit-ports`、`check-types`、`red-first-lib` 等。本轮 `npm run test:meta` 115/115 通过。

## 3. 落地方案（执行阶段）

- 新增 `world-client/test/properties/*.test.ts`：使用简单 PRNG（无新依赖）+ 固定 seed 输出 + shrink 重试循环；先补 PROP-03 修复后的正向断言、PROP-13/14 数据不变量、PROP-19 随机请求/响应 schema 验证。
