# Phase 2 — 性能目标与工作负载定义（PERFORMANCE_TARGETS）

- **基线**：`main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）；环境 Windows / Ryzen 7 8845H / 31.31GB RAM / Node 22.23.2。
- **“快 100 倍”口径**：协议挑战目标 ≠ 硬性指标；不得通过选择性基准/缩口径制造达标。本项目将“100x”拆成可测量子目标，并如实报告未达项。

## 1. 工作负载定义

| 负载 ID | 场景 | 触发方式 | 关键测量 |
| --- | --- | --- | --- |
| WL-01 | 冷启动 + 首屏加载（world-client dist） | `vite preview` 加载页面到 `window.Oracle` 可用 | 加载时间（ms）、JS/CSS 传输体积（kB / gzip）、首屏绘制指令峰值 |
| WL-02 | 大世界渲染帧成本（8 个时相/天气组合逐帧） | `scripts/check-render-budget.mjs` | 每帧绘制指令峰值（draw calls）、顶层 Graphics 对象数、pageerror |
| WL-03 | 确定性模拟推进（固定存档 + 固定输入流） | `Simulation` 步进（单测/夹具回放） | 每拍/每千拍耗时、语义哈希、GC/内存（未测） |
| WL-04 | 夹具回放 | `npm run fixture:check`（6 条夹具） | 回放总耗时、断言通过数 |
| WL-05 | 全量测试套件 | `npm test`（2797 tests） | 墙钟耗时、CPU 噪声、稳定性 |
| WL-06 | Meta/文档审计 | `npm run test:meta`、`npm run audit:docs` | 耗时、退出码 |
| WL-07 | 服务端 API（v1/v2） | `server/tests` FastAPI TestClient | 请求耗时未测；仅正确性 |
| WL-08 | 30 日/90 日浸泡 | 外部 `pwe-soak`（脚本未入库） | 存档占比/日增量/事实存活 |

## 2. 目标与阈值（来自仓库既有硬约束，不得擅改）

| 指标 | 目标 | 硬阈值/现状 | 依据 |
| --- | --- | --- | --- |
| 渲染每帧绘制指令峰值 | ≤ 30,000（设计目标，意图不许动） | 硬天花板 `MAX_COMMANDS_CEILING = 33_488`；超出按 `MAX_COMMANDS_DEBT` 记账；实测峰值曾 52,125 → 33,741（2026-11-06 脚本注释），账本 `render.drawCalls.static.p50 = 33445` | `world-client/scripts/check-render-budget.mjs:71,106`；`eval/ledger.json` |
| 顶层 Graphics 对象 | < 40（硬闸） | 未在本轮浏览器复测 | `check-render-budget.mjs` 注释 |
| 后台降频 | `back < front` 且 (`back <= front/3` 或 `back <= 12`） | 判据为纯函数已测（`render-budget-threshold.ts`） | `render-budget-threshold.ts` |
| 调色板越界 | 0（世界 24 色 / UI 9 色） | 本轮实测 0 越界 | `audit-palette.mjs --strict` |
| 生产构建 | 成功且体积可追踪 | 本轮 2.10s；JS 2,100.90 kB / gzip 592.70 kB；>500kB chunk 告警 | `_raw/build.log` |
| 全量测试 | 0 fail | 本轮 2797 tests / 2787 pass / 0 fail / 10 skipped / 66.4s | `_raw/test.log` |
| 确定性 | 同流重放语义一致 | 性质测试通过；**拆帧分叉已知缺口** | `replay-property.test.ts` |
| 100x 加速 | 挑战目标 | **未达，也无单一口径可定义为 100x**；本轮仅建立基线并记录已有大幅优化（770k→~33.7k draw calls ≈ 23x 单一指标历史收益） | 本文件 §1–2 |

## 3. 不在本轮范围

- 不改变既有阈值（如把 30,000 调高）；不把 fps 绝对 16.6ms 当硬断言（仓库已明确降级为记录项）；不做真实生产环境网络延迟基准（列为 USER_EXECUTION）。
