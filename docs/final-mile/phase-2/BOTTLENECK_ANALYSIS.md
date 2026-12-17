# Phase 2 — 瓶颈分析（BOTTLENECK_ANALYSIS）

- **证据来源**：本轮 `build.log`/`test.log` 输出与实测耗时；仓库已有性能脚本注释与 `eval/ledger.json`；`docs/V2_RENOVATION.md` 遗留项。未运行 CPU Profiler/Chrome Tracing，因此结论标注为“实测输出 + 静态证据”，不冒充采样剖析。

## 1. 瓶颈排序（当前最有价值的 6 项）

| # | 瓶颈 | 证据 | 量级 | 影响面 | 建议下一步 |
| --- | --- | --- | --- | --- | --- |
| B-1 | 前端单 chunk 过大（`index-*.js` 2,100.90 kB / gzip 592.70 kB） | `build.log`：>500kB chunk 告警；`INEFFECTIVE_DYNAMIC_IMPORT`：`src/world/creator/debug-bridge.ts` 被动态 import 但也被 `src/ui/sensory-probe.ts` 静态 import，动态拆包失效 | 单文件 > 2MB | 首屏 JS 解析/下载、移动端内存 | 移除 debug-bridge 的静态引用或改条件注入；`manualChunks` 拆 phaser / world / ui；把重型调试面板延迟加载 |
| B-2 | 渲染绘制指令峰值仍高于设计目标（p50 33,445 vs 目标 30,000，天花板 33,488） | `eval/ledger.json`；`check-render-budget.mjs` 头注释（当前按债务记账，峰值超目标约 11.5%） | 约 3.4k 指令债务 | 每帧批处理、低端机帧率 | 针对晨+雨+灯全开峰值场景减少常驻 Graphics/灯层数量；逐项降到 30k 后再下棘轮 |
| B-3 | 全量测试 66.4s + meta 28.7s（开发者反馈周期 ~95s） | `_raw/test.log`、`_raw/test-meta.log`；11 个 meta 测试中 `audit-references.test.ts` 676L | 分钟级 | 开发迭代速度、CI 成本 | meta 用 `--test-concurrency` 并行；把静态审计脚本合并为一次 AST/文本扫描；分离 nightly |
| B-4 | `SandboxScene.ts`（约 6.5–6.8k 行）/ `simulation.ts`（约 5.1–5.3k 行）/ `memory/world.ts`（约 3.5–3.7k 行）单文件巨型化 | `ACTUAL_ARCHITECTURE.md`、`V2_RENOVATION.md`「未切分的大文件」 | 3 个文件合计 ~15k 行 | 维护/编译增量/改动冲突；也放大单测 build/启动开销 | 按 `docs/V2_RENOVATION.md` 建议分控制器/子系统逐步外移（不要机械切） |
| B-5 | 浏览器 lane 未自动化到本轮验证（117 个脚本 / 36,798 行，人工跑） | `world-client/scripts` 目录规模；`RESUME.md` 列出未跑 lane | 117 文件脚本维护成本 | 回归覆盖与 CI 时长 | 汇总为少量入口脚本 + 复用已构建产物；删/并重复一次性脚本 |
| B-6 | 记忆回溯事实原句 60% 缺失（20 日） | `eval/ledger.json` `facts.missingPct.day20=0.6`；`docs/BUGS_FOUND.md` soak BUG-5 | 约 60% | 回溯体验、评测可信度 | 修压缩/归档保留原句引用；补留存率指标 |

## 2. 非瓶颈（已排除）

- **调色板**：源码层 0 越界、无 token 丢弃；审计耗时秒级，不是运行瓶颈。
- **服务端测试**：25 文件全绿、TestClient 级耗时远低于前端套件；不是当前瓶颈。
- **确定性指纹**：save-fingerprint 等单测正常；功能正确性瓶颈不在此（性能上只占测试时长的小部分）。

## 3. 剖析缺口（未做，需用户/后续）

- 未采集 Chrome Performance trace（主线程 long tasks、GC、Layout/Recalc）。
- 未采集 Node 侧模拟 step CPU profile。
- 未采集真实网络环境下 prod bundle 的下载/解析时间。
- 已写入 `USER_EXECUTION_TASKS.md` P2-UET-02/03。
