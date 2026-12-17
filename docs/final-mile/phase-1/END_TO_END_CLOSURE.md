# Phase 1 — 端到端闭环验证（END_TO_END_CLOSURE）

- **基线**：`main @ 98955ac` + v2 未提交工作树；本轮实际复跑：`npm run check`、`npm test`、`test:meta`、`fixture:check`、`audit-palette --strict`、`audit:docs`、`eval-ledger`、`npm run build`、`server pytest`（日志在 `docs/final-mile/_raw/`）。

## 1. 主闭环：世界自己跑 → 玩家发起 → 世界结算 → 反馈可复核 → 世界继续跑

| 环段 | 实现 | 证据 | 状态 |
| --- | --- | --- | --- |
| 1 世界自己跑 | `world/simulation.ts` 固定步长；`villager-*`、`routine-*`、`weather-*`、`tide` 等子系统 | 单测（simulation 相关多文件）；`test:meta` 115/115；`fixture:check` 6 夹具 195 断言全过（回放 1540.8ms） | UNIT_VERIFIED |
| 2 玩家发起（神谕/面板） | `oracle-panel.ts`、`ui/command-palette.ts`、`app/commands.ts`（21 命令）；服务端 `oracle/` + `rules/` 白名单 | `test/command-palette.test.ts` 7 条；`server/tests/test_intent_api.py` 49 tests、`test_orchestrator.py` 29 tests；本轮 `npm test` 2797 tests / 2787 pass / 0 fail / 10 skipped | UNIT_VERIFIED |
| 3 世界按法则结算 | `Simulation` 命令表 + `simulation-types.ts` 契约；`creator/` 造物落地与熔断 | `test/creator-engine.test.ts`、`creator-functional-l1/l2/l3`、`interact-l1/l2/l3`；`docs/BUGS_FOUND.md` 记录真实交互缺陷与修复 | UNIT_VERIFIED |
| 4 反馈可复核 | 镇志/日历/神谕回执/toast；Trace 录制回放；`server/events` 事件日志 | `trace` 5 测试文件；`replay-property.test.ts`（同流同态、改流必红）；`test/meta/audit-claims*`、`audit:docs` 全绿 | UNIT_VERIFIED |
| 5 存档与继续 | `save.ts` v1–v8 契约 + 迁移；`app/save-io.ts` 导入导出 | `save-fingerprint.test.ts`（v1–v8 冻结指纹 + 越界拒绝 + 迁移链）、`save-validate/import/quota/bounds` 等 7+ 文件；本轮全量通过 | UNIT_VERIFIED |
| 6 浏览器端到端 | Phaser 4 画布 960×640；`?art=0` 程序化退路；面板/抽屉/快捷键 | `docs/V2_RENOVATION.md` 记录 Playwright 实测（画布 960×640、Ctrl+K 21 项、过滤、帮助、镇志、420px 无溢出、pageerror 0）；截图 `docs/evidence/v2-renovation/*.png` | **INTEGRATION_VERIFIED（2026-12-17 记录，本轮未重跑）** |

## 2. 服务端 API 闭环

- v2 端点（`server/api_v2/router.py`）：`GET /api/v2/meta`、`GET /api/v2/events?since=&limit=`、`GET /api/v2/world/summary`、`GET /api/v2/memory/entries`、`GET /api/v2/memory/entry`、`POST /api/v2/world/intent`。
- 统一信封成功 `{ok:true,data,meta}` / 失败 `{ok:false,error:{code,message,details},meta}`；`X-Request-Id` 透传或生成 16 位 hex。
- v1 `/api/*` 冻结兼容：`server/tests/test_api_v2.py` 含 `test_v1_契约不被_v2_升级改动`。
- 本轮 `server pytest` 全绿（25 文件 / 494 个 test 函数；输出含 1 个 skipped 点；日志 `_raw/pytest.log`）。

## 3. 已知断点（是否闭环=否）

1. **拆帧分叉**：`replay-property.test.ts` 第三条特征测试断言“同总时长、不同拆帧 → 语义哈希分叉”，这是**已知缺口**而非回归；尚未实现“命令落拍与帧率解耦”。
2. **记忆回溯事实缺失**：`docs/BUGS_FOUND.md` soak BUG-5：回溯早期日期时事实原句约 **60% 缺失**（时间轴已修，事实部分修）。
3. **渲染峰值超设计目标**：峰值约 33.7k vs 设计目标 30,000（债务记账，低于硬天花板 33,488；本轮未跑浏览器 lane 复测）。
4. **浏览器 lane 未复跑**：依赖真实后端代理的 `test:phases/persistence/render-budget/art-assets/eval-interaction` 与 nightly 本轮未执行（见 USER_EXECUTION_TASKS）。
5. **v2 改动未提交**：HEAD `98955ac` 不含 v2；交付物以工作树为准，回滚点 tag 已建。

## 4. 结论

核心确定性/存档/规则/记忆/API 闭环有可重复自动化证据（本轮全量测试与文档审计全绿）；浏览器级闭环有历史实测记录与截图但本轮未重跑；拆帧分叉与事实缺失是必须公开的未闭环点。
