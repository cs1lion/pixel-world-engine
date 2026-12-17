# Phase 1 — 风险控制与故障路径审计（RISK_CONTROL_AUDIT）

- **基线**：`main @ 98955ac` + v2 工作树；证据来源：源码、`docs/BUGS_FOUND.md`、`docs/OPEN_ISSUES.md`、测试用例标题。

## 1. 风险清单

| ID | 风险 | 现有控制 | 测试/证据 | 残余风险 |
| --- | --- | --- | --- | --- |
| R-01 | 模型输出越权/非法命令改世界 | 白名单 Schema（`server/rules/`）+ 前端命令契约（`simulation-types.ts`）+ creator 熔断 | `test_rules_schema.py` 47、`test_prompt_whitelist_agreement.py` 8、`test_prompt_hygiene.py` 14、`creator-fuse.test.ts` | 真实 LLM 采样覆盖未做；外环 `metrics.ts` 未接线（A3） |
| R-02 | 存档损坏/越界/伪造元数据 | 版本指纹（`schemaFingerprint`）、未知字段拒绝、迁移链 v1→v8、导入上限 2MB、配额 | `save-fingerprint.test.ts` 473L、`save-validate.test.ts` 480L、`save-import/quota/bounds` | 真实旧存档样本少；死字段 `worldChangeVersion`（B3） |
| R-03 | 记忆被伪造/投毒证据污染 | 三道关记忆 + import guard（降级/拒绝/剪枝不可验证条目） | `eval/ledger.json` `memory.importGuard.fabricatedDowngraded=1`、`downgraded.soak90d=0`、`prunedUnverifiable.soak90d=12`；`server/tests/test_memory_*.py` 110 tests；`docs/evidence/eval-import-guard/` | 回溯事实 60% 缺口（BUG-5） |
| R-04 | 确定性破坏导致回放/存档分叉 | 语义哈希、冻结指纹、`replay-property.test.ts` 性质测试 | 本轮全量 2790 通过（含 skipped 10）；`fixture:check` 195 断言 | **同总时长不同拆帧会分叉**（已知特征测试）；`window.Oracle` 无条件挂载（E1）便于脚本但也暴露调试面 |
| R-05 | 渲染失控/性能退化 | `check-render-budget.mjs` 硬闸（峰值 ≤ 33,488、Graphics < 40、无 JS 报错）；调色板审计 | `audit-palette --strict` 本轮 0 越界；`eval/ledger.json` `render.drawCalls.static.p50=33445` | 峰值已超设计目标 30,000；fps 断言降级为只记录；本轮未跑浏览器预算闸 |
| R-06 | v2 翻新引入回归 | 全量测试 + meta 测试 + 契约测试 + 文档审计 + 回滚 tag | 本轮 `test` 2797/2787 pass 0 fail、`test:meta` 115/115、`audit:docs` 全绿、`check` 0/0、`build` 通过 | v2 改动未提交；大文件 `SandboxScene.ts`/`simulation.ts`/`memory/world.ts` 未切分，后续改动仍易冲突 |
| R-07 | 浏览器/交互真实行为偏差 | 历史 Playwright 实测与截图；`interact-l1/l2/l3`；`docs/BUGS_FOUND.md` 修复记录 | 历史记录：画布 960×640、Ctrl+K 21 项、420px 无溢出、pageerror 0 | 本轮未复跑浏览器 lane；无真实移动端真机/无障碍实测 |
| R-08 | 服务端契约漂移（v1/v2） | v2 独立路由 + v1 冻结测试 + Pydantic 模型 | `test_api_v2.py` 9 tests（含 v1 契约不变）；本轮 `pytest` 全绿 | 未做真实代理/并发/超时压测 |
| R-09 | 运维/证据链造假 | `audit:docs` 四件套（引用存在性 4820 处 0 未解析、claims markers=3 passed=3、adr-schema 28/28、sections 全对）、`eval/ledger.json` 未量写 `not_measured`、`fixture:check` | 本轮 `audit:docs` 全绿；`eval-ledger` 25 条 ok | `OPEN_ISSUES` 多项人工判据仍依赖维护者判断（如 E9/E11） |

## 2. 故障路径审计

- **服务端无模型/超时**：模拟内核与前端主循环不依赖服务端；v2 `/api/v2/world/intent` 无模型返回 `503 model_unavailable`（`test_api_v2.py` 覆盖）；v1 兼容面保留。
- **缓存/临时目录**：`audit:docs` 自报 15 处未判定（运行期产物不入仓），无被跟踪但忽略文件（0 个）。
- **调试面**：`?debug=1` 维护条 + 调试面板为显式参数；但 `window.Oracle` 无条件挂载（OPEN_ISSUES E1）是已知残余暴露，未在本轮修改。
- **回滚**：v2 全部改动可通过本地 tag `archive/pre-v2-renovation-20261217` 回退；无数据库迁移（存档 v8 未改）与外部服务副作用。
