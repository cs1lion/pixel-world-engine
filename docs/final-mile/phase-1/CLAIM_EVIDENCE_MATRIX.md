# Phase 1 — 主张与证据矩阵（CLAIM_EVIDENCE_MATRIX）

- **基线**：`main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）
- **证据等级**：`IMPLEMENTED` / `UNIT_VERIFIED` / `INTEGRATION_VERIFIED` / `LIVE_VERIFIED` / `PRODUCT_EFFECT_VERIFIED` / `NOT_VERIFIED` / `CONTRADICTED`。每个等级注明证据范围与限制。

| ID | 产品/系统主张 | 证据 | 等级 | 限制 / 缺口 |
| --- | --- | --- | --- | --- |
| CLM-01 | 固定步长确定性模拟：同一输入同一存档在任何机器跑出同一世界 | `world-client/test/replay-property.test.ts`（同流重放两次语义逐位一致；改流哈希必变）；`save-fingerprint.test.ts` 473 行历史冻结指纹（v1–v8）；`creator-functional-determinism.test.ts`；`eval/ledger.json` `determinism.fingerprints.equal=4` | UNIT_VERIFIED（部分性质测试） | 同总时长**不同拆帧**会分叉（特征测试明确断言“分叉”，已知设计缺口）；跨机器实机对照未做 |
| CLM-02 | LLM 只能输出白名单内结构化命令，非法动作碰不到世界状态 | `server/tests/test_rules_schema.py`（47 tests）、`test_prompt_whitelist_agreement.py`（8）、`test_prompt_hygiene.py`（14）、`test_orchestrator.py`（29）；`world-client` creator/fuse 测试 | UNIT_VERIFIED | 真实 LLM provider 在环的采样实验未做（模型未接真实 key） |
| CLM-03 | 三道关记忆时间线（Markdown + frontmatter、证据核对、压缩/晋升/归档） | `server/tests/test_memory_*.py`（合计 110 tests）、world-client memory 测试 39 文件；`eval/ledger.json` `memory.importGuard.*`、`legend.count.day90=120`、`memory.danglingRefs.afterDelete=0` | UNIT_VERIFIED | 30 日浸泡报告 `docs/BUGS_FOUND.md` BUG-5：回溯事实原句约 60% 缺失（部分修）； soak 证据树未随仓提交 |
| CLM-04 | 存档契约 v1–v8 向后兼容且不可伪造 | `test/save-fingerprint.test.ts`（类型指纹、字段越界、伪造 meta、v1→v8 迁移链）、`save-validate.test.ts`、`save-import.test.ts`、`save-quota.test.ts` | UNIT_VERIFIED | 历史冻结样例外无真实线上旧存档大规模抽样 |
| CLM-05 | 造物外环 L0–L4 自治爬梯 + 熔断降级只降不升 | `test/creator-engine.test.ts`、`creator-fuse.test.ts`、`creator-functional-l1.test.ts`、`creator-functional-l2.test.ts`、`creator-functional-l3.test.ts`；`docs/BUGS_FOUND.md` BUG-1/2（已修，f58179d） | UNIT_VERIFIED | `creator/metrics.ts` 未接线（A3）；外环等级已入 v7 存档但导演历史未入档 |
| CLM-06 | 渲染预算受控：绘制指令峰值不失控 | `scripts/check-render-budget.mjs`（硬闸：峰值 ≤ `MAX_COMMANDS_CEILING=33_488`、顶层 Graphics < 40、无 JS 报错；设计目标 30,000）；`eval/ledger.json` `render.drawCalls.static.p50=33445`；`docs/evidence/render-budget-threshold/` | UNIT/PARTIAL（脚本存在，本机本轮未跑浏览器 lane） | 当前峰值超设计目标 30,000（债务记账）；fps 断言已降级为只记录；需 USER_EXECUTION 复跑 |
| CLM-07 | 像素调色板约束：世界 24 色、UI 9 色 | `scripts/audit-palette.mjs --strict`（本轮实测：世界 24/引用 840、UI 9/引用 237、超出 0、退出码 0）；`test/palette-budget.test.ts`、`test/mat-pixel-crisp.test.ts` | UNIT_VERIFIED | 只统计源码源色值；不模拟运行时 alpha/光照叠加 |
| CLM-08 | v2 交互：Ctrl+K 命令面板 21 条、观测手册、通知栈、窄屏无横向溢出 | `test/command-palette.test.ts`（7 条）；Playwright 实测记录（`docs/V2_RENOVATION.md`：画布 960×640、面板 21 项、过滤「下雨」1 项、420px 视口 scrollWidth==innerWidth、pageerror 0）；截图 `docs/evidence/v2-renovation/*.png` | INTEGRATION_VERIFIED（本机 headless）/ LIVE 未做真实用户 | 未做真实用户可用性实验；非 headless 浏览器/移动端真机未验 |
| CLM-09 | 服务端 API v2 统一信封、Pydantic 校验、v1 契约逐字节不变 | `server/tests/test_api_v2.py`（9 tests，含 `test_v1_契约不被_v2_升级改动`）；`server/api_v2/*`；本轮 `pytest` 全绿 | UNIT_VERIFIED（FastAPI TestClient） | 未做真实反向代理/并发压测 |
| CLM-10 | 离线可跑：无外部图片请求、`?art=0` 全程序化；无模型可运行 | `audit-palette` 口径说明；`world-client/eval`、`docs/evidence` 基线；模拟内核无网络依赖 | IMPLEMENTED + 单测 | 未做断网浏览器整轮端到端实测 |
| CLM-11 | 浏览器端到端：建世界→神谕→镇志/日历/存档→回放链路 | `docs/evidence/interaction-eval/demo-interaction.mp4`、README 四格图；`interact-l1.test.ts`、`interact-l2.test.ts`、`interact-l3.test.ts`（约 1039 行）；本轮未跑浏览器 lane | 历史 INTEGRATION_VERIFIED（旧证据）；本轮未复跑 | 需按 USER_EXECUTION_TASKS 复跑 `test:browser` / `test:interact` 等 |
| CLM-12 | 视觉翻新（深潮汐 9 色 + 硬边像素 + 纸面排版） | `src/styles/*`、`docs/evidence/v2-renovation/{home,palette,help,chronicle,debug}.png`、ADR_V2_RENOVATION | IMPLEMENTED + 截图证据 | 主观审美无产品效果实验（无 A/B/用户评分） |

## 结论

- **有真实自动化证据**：CLM-01/02/03/04/05/07/08/09（UNIT_VERIFIED，CLM-08 为本机 INTEGRATION_VERIFIED）。
- **仅有实现或历史证据、本轮未复跑**：CLM-06、CLM-10、CLM-11（浏览器 lane）。
- **无产品效果实验**：所有面向用户观感/可用性的主张（CLM-12、玩家留存/理解成本）均为 `NOT_VERIFIED`，不得在对外文案中宣称已验证。
- **已知反例**：确定性拆帧分叉（replay-property 特征测试）、事实原句约 60% 缺失（soak BUG-5 部分修）、渲染峰值超出 30k 目标（债务记账）。
