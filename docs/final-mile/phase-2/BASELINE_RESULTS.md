# Phase 2 — 性能基线结果（BASELINE_RESULTS）

- **采样时间**：2026-12-17（本机 Windows，Ryzen 7 8845H / 31.31GB RAM / Node v22.23.2 / npm 10.9.8 / Python 3.12.4）
- **基线代码**：`main @ 98955ac` + v2 未提交工作树
- **原始日志**：`docs/final-mile/_raw/`（`check.log`、`build.log`、`test.log`、`test-meta.log`、`fixture-check.log`、`audit-palette.log`、`eval-ledger.log`、`pytest.log`）

## 1. 本轮实测读数

| 指标 | 实测值 | 命令/来源 | 备注 |
| --- | ---: | --- | --- |
| 类型检查 | 语法 0 / 语义 0 | `npm run check`（`world-client`） | 无耗时记录（秒级） |
| 生产构建耗时 | **2.10 s** | `npm run build` | vite 8 / rolldown |
| JS 产物体积 | **2,100.90 kB**（gzip **592.70 kB**） | 同上 | 有 >500kB chunk 告警 |
| CSS 产物体积 | 38.65 kB（gzip 7.74 kB） | 同上 | |
| HTML 产物体积 | 16.59 kB（gzip 5.40 kB） | 同上 | |
| 全量单测 | 2797 tests / 2787 pass / 0 fail / 10 skipped；**66.42 s** | `npm test` | 需 anaconda python 在 PATH |
| Meta 自检 | 115 tests / 115 pass；**28.65 s** | `npm run test:meta` | |
| 夹具回放 | 6 夹具 / 195 断言 / 0 失败；**1,540.8 ms** | `npm run fixture:check` | 逐夹具：build-demolish-rebuild 237.9ms、memory-decay-20d 489.6ms、timetable-daily-markers 347.0ms、timetable-night-close 424.1ms 等 |
| 调色板审计 | 源码色引用世界 840 / UI 237；越界 0 | `node scripts/audit-palette.mjs --strict` | 秒级 |
| 评测账本校验 | 25 条 ok；23.63 ms | `node scripts/eval-ledger.ts` | |
| 服务端测试 | 25 文件 / 494 test 函数全绿（含 1 skipped 点） | `python -m pytest` | 无耗时记录 |
| 渲染绘制指令（账本） | p50 **33,445**（设计目标 30,000 / 硬天花板 33,488） | `eval/ledger.json` `render.drawCalls.static.p50` | 历史浏览器实测；本轮未跑 |
| 确定性指纹 | 4 个指纹相等 | `eval/ledger.json` `determinism.fingerprints.equal=4` | |
| 存档占用 | 90 日 p90 = 0.794 / 0.768（分母 2,097,152 B） | `eval/ledger.json` `save.percent90.*` | 外部 soak 证据 |
| 存档日增量 | 2.93 KB/day（seed-a）、1.75 KB/day（seed-b） | `eval/ledger.json` | 外部 soak |
| 事实存活率（90 日） | 0.342 | `eval/ledger.json` `facts.aliveRatio.day90` | |
| 事实原句缺失（20 日） | 0.6（60% 缺失） | `eval/ledger.json` `facts.missingPct.day20` | soak BUG-5 部分修 |

## 2. 历史基线（来自仓库文档/脚本注释，非本轮重跑）

- 渲染绘制指令：早期地形+迷雾大 Graphics 每帧 **~770,000** 指令、87% 在屏幕外 → 烘焙纹理后目标 < 30,000；2026-11-06 实测峰值 52,125（昏+雾+灯全开）→ 雾改 3 张烘焙纹理 + 18 Image 后降到 **33,741**（晨+雨+灯全开，帧 635）；后 `eval/ledger.json` 记 p50 **33,445**、硬天花板 **33,488**（来源：`world-client/scripts/check-render-budget.mjs` 头注释）。
- fps：本地协议（`scripts/fps-protocol.mjs`）两轮中位 **59.9 / 59.9**、极差 0（脚本注释记录）；共享 runner 上 fps 断言已降级为只记录。
- 30 日浸泡：存档随事件线性膨胀曾撞 2MB 导入上限（soak BUG-4）；修复后 90 日 p90 占比 ~0.79；legend 预算上限 120 条。

## 3. 不可比/缺失项（诚实声明）

- 未采集冷启动首屏时间（需浏览器 lane）；未采集模拟步进每拍耗时；未采集服务端 API 延迟/并发；未采集内存 RSS/GC。
- 未做优化前后同机同轮 A/B（本轮只测 v2 工作树当前状态）。
- 上述缺失项列入 `USER_EXECUTION_TASKS.md` 的 P2-UET-01/02。
