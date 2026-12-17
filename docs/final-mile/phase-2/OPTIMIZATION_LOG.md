# Phase 2 — 优化日志（OPTIMIZATION_LOG）

本阶段在协议 §4 纪律下：**不改生产代码**，仅汇总/核对已落地优化（含 v2 翻新带来的结构性收益）与待批准提案。每项记录变更、收益、风险与验证。

## 1. 已落地并随本基线验证的优化

| 编号 | 变更 | 证据/Commit | 收益（真实读数） | 风险/未决 |
| --- | --- | --- | --- | --- |
| OPT-01 | 渲染烘焙：地形+迷雾大 Graphics → 烘焙纹理；雾改 3 张烘焙纹理 + 18 Image | 提交 `3a3f553`（建筑静态层逐层烘焙）与 `check-render-budget.mjs` 注释；`eval/ledger.json` | 绘制指令从 770k → ~33.7k（约 **23x** 单一指标，历史记录）；峰值 52,125 → 33,741 | 仍高于 30k 目标；fps 断言已降级 |
| OPT-02 | v2 入口/样式拆分：`index.html` 1650→约 264 行、`main.ts` 356→17 行、样式拆 8 个 CSS（约 1,718 行含 index） | `docs/V2_RENOVATION.md`、`docs/adr/ADR_V2_RENOVATION.md`、当前文件实测 | 降低入口与样式单文件复杂度（主文件 -84%/-95%）；`npm run check` 0/0；`test` 2797/2787 pass；`audit-palette --strict` 0 越界 | 无独立性能基准证明字节/启动收益；视觉改动需产品验收 |
| OPT-03 | 内核契约抽出 `simulation-types.ts`（约 430 行）并保持 re-export | `V2_RENOVATION.md`、当前文件 | 改善类型边界与可读性；行为等价由 2797 tests + 115 meta 全绿验证 | 未减少总行数；`simulation.ts` 仍 5k+ 行 |
| OPT-04 | 历史雾/灯光/建筑烘焙等渲染降本（由既有一个提交完成，非本轮） | `check-render-budget.mjs` 与 `docs/evidence/gate-frame-progress/` | 见 OPT-01 | 本轮未重跑浏览器 lane |

## 2. 本轮未执行但已排序的优化提案（待用户批准后实施）

| 提案 ID | 变更 | 预期收益 | 风险 | 验证计划 | 状态 |
| --- | --- | --- | --- | --- | --- |
| P2-OPT-1 | 消除 `debug-bridge.ts` 静态+动态双引入（改为仅动态/条件），并按 `manualChunks` 拆 `phaser`、`src/world`、`src/ui` | 首包 JS 显著下降（当前 2,100.90 kB / gzip 592.70 kB；目标主 chunk < 800 kB 需实测） | 中：可能改变加载顺序/懒加载失败路径 | `npm run build` 体积对比 + Playwright `pageerror=0` + 全量测试 | 提案，未批准 |
| P2-OPT-2 | 进一步削减峰值绘制指令 33.4k → ≤30k（统计雨天/灯全开场景的各层指令占比后逐层合批） | 达到设计目标；消掉债务 | 中：可能影响像素观感 | `test:render-budget` 与截图对照 | 提案，需浏览器 lane |
| P2-OPT-3 | meta 审计合并/并行化（11 文件 28.7s） | 缩短开发者反馈 ~20s | 低 | `test:meta` 耗时对比与 115/115 保持 | 提案 |
| P2-OPT-4 | 拆分 `SandboxScene.ts` 四块控制器（input/creation/worldline/interior） | 编译/维护成本下降 | 高：生命周期与私有字段耦合 | 逐块搬迁 + 全量测试 + 夹具 | 提案，不建议本阶段动 |
| P2-OPT-5 | 事实回溯原句修复（BUG-5 剩余 60% 缺口） | 回溯体验与评测数据完整性 | 中：改动记忆压缩/归档格式 | soak 复现 + 新增事实留存断言 | 提案，需设计 ADR |

## 3. 纪律说明

- 不把“预计收益”写成实测；未执行的提案保持 `PROPOSED`。
- 所有已落地优化均以本轮实跑（test/test:meta/fixture/audit/build/pytest）为正确性保护；没有为了性能改变测量口径或删除测试。
