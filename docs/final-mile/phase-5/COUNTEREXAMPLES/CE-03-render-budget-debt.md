# 反例 CE-03 — 渲染绘制指令峰值高于设计目标（债务记账）

- **编号**：CE-03（对应 OPEN-08 / GAP-03）
- **状态**：`OPEN / CONFIRMED_BY_LEDGER_AND_GATE_COMMENTS`
- **违反不变量**：INV-020（每帧绘制指令峰值 ≤ 设计目标 30,000）
- **证据**：
  - `eval/ledger.json`：`render.drawCalls.static.p50 = 33445`（单位 draw-calls）；
  - `world-client/scripts/check-render-budget.mjs:71` `MAX_COMMANDS = 30_000`（设计目标）与 `:106` `MAX_COMMANDS_CEILING = 33_488`（硬天花板，超出按 `MAX_COMMANDS_DEBT` 记账）；
  - 脚本注释：2026-11-06 峰值 52,125 → 雾改 3 张烘焙纹理 + 18 Image 后降到 33,741（晨+雨+灯全开，帧 635）。
- **性质**：属于“硬闸内但超设计目标”的开放债务反例，不是硬闸失败；本轮未跑浏览器预算 lane 复验。
- **影响**：每帧批处理开销高于目标；fps 断言已降级为只记录，故性能小幅退化在 CI 不可见（阈值放宽的已知代价）。
- **关闭条件**：在 `P2-UET-01`/`test:render-budget` 复测中 `PEAK <= 30,000` 并同步下棘轮 `MAX_COMMANDS_CEILING`。
