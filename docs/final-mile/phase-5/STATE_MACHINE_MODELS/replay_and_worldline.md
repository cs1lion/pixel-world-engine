# 状态机模型 02 — 回放输入流与拆帧（Replay / Frame-split）

- **来源**：`world-client/test/replay-property.test.ts`（三条性质测试）与 `world-client/src/world/simulation.ts` 固定步长循环；`world-client/src/world/history/`（worldline patch 相关，提交 `ce05c85`/`4f77f36`）。

## 1. 回放模型

- 定义：`ReplayStream = [ (deltaMs_i, commands_i) ]`；总时长 `ΣdeltaMs`、命令序列 `commands_*`。
- 三条被声明/验证的性质：
  1. **P1 同流同态**：对同一初始世界与同一 `ReplayStream`，重放两次的语义哈希相等 → ✅ `replay-property.test.ts` 通过。
  2. **P2 改流必现红**：流中引入一处真语义分叉（改命令/顺序）→ 语义哈希必变化 → ✅ 通过。
  3. **P3 拆帧不变性**：两个流若命令集合/顺序与总时长相同、仅 `deltaMs` 拆帧不同，则语义哈希应相等 → ❌ **反例存在**（测试标题：`同总时长、不同拆帧：语义哈希分叉（特征测试——这是已知缺口，不是回归）`）。见 `COUNTEREXAMPLES/CE-01-frame-split-divergence.md`。

## 2. 为什么 P3 会失败（机制解释）

- 当前 `Simulation` 以“帧/拍”推进，命令在某拍被消费；`deltaMs` 的拆法改变了命令落入哪一拍以及该拍内世界推进的先后（命令落拍与帧率耦合）。
- 因此“同一段真实时间内的同一操作”在 16ms 帧与 33ms 帧下会落在不同世界拍，导致语义哈希分叉。修复需要“命令落拍与帧率解耦”的 ADR/设计变更（不是纯测试问题）。

## 3. Worldline patch replay 模型

- 状态：`{ baseSnapshot, patches[] }`；操作包括 keyed-array append 等；历史反例：no-op append 操作破坏了 patch replay（HB-019，提交 `ce05c85` 修复，带 `scene-history.test.ts` 变更）。
- 不变量：对任意合法操作序列，重放 `baseSnapshot + patches` 结果等于逐步应用结果；空操作不得改变状态（修复后由 `scene-history.test.ts` 与 worldline 测试覆盖；未做形式化模型检查）。
