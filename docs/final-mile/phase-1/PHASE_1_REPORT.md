# Neeko Final Mile 阶段 1 报告（PHASE_1_REPORT）

> 注：本报告按最终里程碑协议（1–5 阶段）针对 **pixel-world-engine** 项目编写；原协议标题中的 “Neeko” 仅保留格式参考。

- **报告版本**：v1.0（Phase 1 — Prove the System）
- **绑定基线**：仓库 `D:\project\pixel-world-engine` · 分支 `main` · HEAD `98955ac81c8032280ba74540a3298164c18669ed`（`98955ac`）· 本地回滚 tag `archive/pre-v2-renovation-20261217`
- **工作树状态**：dirty —— v2 全面翻新未提交改动（前端装配层/样式/交互/API v2/测试/文档/截图）；本轮**新增仅 `docs/final-mile/**` 文档与 `.eval-results/final-mile/**` 原始日志，未改任何生产代码**
- **本地环境**：Windows NT 10.0.26300.0 · AMD Ryzen 7 8845H · 31.31 GB RAM · Node `v22.23.2` · npm `10.9.8` · Python `3.12.4`（anaconda）· git `2.56.1.windows.2`
- **原始日志**：`docs/final-mile/_raw/`（check/test/test-meta/fixture-check/audit-palette/audit-docs/eval-ledger/build/pytest）

---

## 阶段门禁结论：`PASS WITH GAPS`

**通过依据**：
1. 重建了真实架构与规模画像（前端 264 文件/80,689 行源码、350 测试文件/71,265 行、服务端 48 py/9,446 行 + 25 测试文件/494 test 函数、117 脚本/36,798 行）。
2. 本轮实际复跑并留档：`npm run check` 0/0；`npm test` **2797 tests / 2787 pass / 0 fail / 10 skipped**（66.4s）；`test:meta` 115/115；`fixture:check` 6 夹具/195 断言/0 失败；`audit-palette --strict` 越界 0；`audit:docs` 四件套全绿（引用受查 4820 未解析 0、claims 3/3、adr-schema 28/28）；`eval-ledger` 25 条 ok；`npm run build` 通过（2.10s，JS 2,100.90 kB/gzip 592.70 kB + chunk 告警）；`server pytest` 全绿。
3. 9 份阶段 1 交付文档全部落盘：真实架构、主张证据矩阵（12 条主张）、端到端闭环、风险控制、Eval 资产审计、产品实验目录、用户任务单（4 条）、证明缺口（10 条）、本报告。

**为什么不是无条件 `PASS`（必须公开的缺口）**：
1. **确定性有已知反例**：`replay-property.test.ts` 第三条特征测试明确断言“同总时长不同拆帧 → 语义哈希分叉”（GAP-01）。
2. **记忆回溯事实约 60% 缺失**（soak BUG-5 部分修，GAP-02）；渲染绘制峰值约 33.7k 超设计目标 30,000（GAP-03）。
3. **浏览器级证据本轮未复跑**（GAP-04）；真实 LLM 在环采样未做（GAP-05）；无任何真实用户产品效果实验（GAP-06）。
4. **v2 改动尚未提交**（GAP-08）；`OPEN_ISSUES` 多项设计/工程债未决（GAP-09）。

## 本阶段回答的 8 个问题

1. **当前真实系统是什么？** 浏览器端 TypeScript + Phaser 4 确定性像素世界引擎（v2 装配层/样式/命令面板/帮助/通知栈 + API v2 契约层）；服务端 FastAPI（事件日志、规则白名单、Oracle、记忆、造物账本、编译器、素材管线）；Markdown+YAML 记忆与 25 条评测账本。
2. **设计架构与实际实现的差异？** README 徽章 240+ 与实测 2,797 不一致；v2 文档行数口径与当前文件略有偏差；`creator/metrics.ts`、`synthesizer.ts` 无生产调用方；`worldChangeVersion` 死字段；`window.Oracle` 无条件挂载；v2 改动未提交。
3. **哪些核心链路已端到端验证？** 单测/集成层：确定性回放（同流同态/改流必红）、存档 v1–v8 指纹与迁移、规则白名单、记忆/导入守卫、v1/v2 API 契约、夹具回放（6/195）；浏览器层：有 2026-12-17 Playwright 记录与 5 张 v2 截图，但本轮未重跑。
4. **哪些产品主张已有真实效果证据？** **没有**受试者级产品效果证据；只有功能/截图/历史演示视频。所有体验主张 `NOT_VERIFIED`。
5. **哪些只是实现或测试通过？** 大多数系统主张止于 `UNIT_VERIFIED`；跨组件真实运行仅历史记录。
6. **最危险的反例和发布阻塞项？** 拆帧分叉（GAP-01）、回溯事实 60% 缺失（GAP-02）、浏览器 lane 未复跑（GAP-04）、v2 未提交（GAP-08）；调试面 `window.Oracle` 暴露（E1）需评估。
7. **哪些长时间实验需用户转交？** P1-UET-01 浏览器 EDD 全量复跑；P1-UET-02 真实 LLM 采样；P1-UET-03 90 日浸泡复现；P1-UET-04 用户可用性小样本。
8. **进入性能优化前必须补齐哪些基线？** 固定命令落拍/拆帧口径；记录构建产物体积与 chunk 告警；用 `check-render-budget.mjs` 复测峰值/Graphics 数；跑一遍带时间戳的性能基线并固定机器与浏览器版本（见 Phase 2）。

## 交付文件

`ACTUAL_ARCHITECTURE.md` / `CLAIM_EVIDENCE_MATRIX.md` / `END_TO_END_CLOSURE.md` / `RISK_CONTROL_AUDIT.md` / `EVAL_BENCHMARK_AUDIT.md` / `PRODUCT_EXPERIMENT_CATALOG.md` / `USER_EXECUTION_TASKS.md` / `PROOF_GAPS.md` / `PHASE_1_REPORT.md`
