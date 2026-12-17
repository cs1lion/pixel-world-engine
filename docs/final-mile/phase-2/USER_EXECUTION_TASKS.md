# Phase 2 — 需用户转交执行的长时间/外部性能任务单（USER_EXECUTION_TASKS）

- **状态标记**：`USER_EXECUTION_REQUIRED`
- **绑定基线**：`main @ 98955ac` + v2 工作树；产物放 `.eval-results/user-handoff/<ID>/`

---

## P2-UET-01：浏览器渲染预算与首屏/帧率基线复测

1. **实验编号与主张**：P2-UET-01 —— 验证 WL-01/WL-02：v2 后绘制指令峰值、顶层 Graphics 数、首屏时间与 fps 记录。
2. **为什么需要转交**：需启动 dev server + Chromium（Playwright）；预计 10–15 分钟，0 费用。
3. **环境/Commit/配置**：Windows/Linux；基线同上；Node v22.23.2；固定浏览器版本（Playwright 自带 Chromium）；URL `http://127.0.0.1:5211/?art=0`。
4. **启动步骤**：
   ```powershell
   # 终端 A
   cd D:\project\pixel-world-engine\world-client; npm run dev
   # 终端 B
   $out="D:\project\pixel-world-engine\.eval-results\user-handoff\P2-UET-01"; New-Item -ItemType Directory -Force $out | Out-Null
   $env:PIXEL_WORLD_URL="http://127.0.0.1:5211/?art=0"
   npm run test:render-budget 2>&1 | Tee-Object "$out/render-budget.log"
   node scripts/fps-protocol.mjs 2>&1 | Tee-Object "$out/fps-protocol.log"
   ```
5. **前置检查/权限/数据**：关闭重负载程序；勿设 `RENDER_BUDGET_FORCE_COMMANDS`（仅反例用）；不得改基线截图。
6. **需保留日志/指标**：每个 PEAK_STATES 峰值与帧号、顶层 Graphics 数、pageerror、fps 两轮中位与极差、页面加载到 `window.Oracle` 可用时间。
7. **成功/失败/中止条件与产物**：峰值 ≤ 33,488 且 Graphics <40 且无 JS 报错为硬闸通过；记录是否达到 30,000 目标；超天花板/报错立即中止并保留日志；产物放 handoff 目录。
8. **安全停止/清理/恢复**：Ctrl+C 关闭 dev server；不改写任何仓库文件。
9. **结果回传与复核**：回传日志；Agent 对比 `eval/ledger.json` 与 `BOTTLENECK_ANALYSIS.md`，更新 `REGRESSION_RESULTS.md`。

---

## P2-UET-02：Chrome Performance + 模拟步进 CPU 剖析

1. **实验编号与主张**：P2-UET-02 —— 定位 WL-01 首屏与 WL-03 模拟步进的真实 CPU/GC 热点，验证 P2-OPT-1/2/4 的收益上限。
2. **为什么需要转交**：需真实浏览器 + 录制 trace（数百 MB）与 Node `--cpu-prof` 长跑；约 30–60 分钟，0 费用。
3. **环境/Commit/配置**：同上；另 Node 启动参数 `--cpu-prof --cpu-prof-dir=.eval-results/user-handoff/P2-UET-02`；固定测试存档与输入脚本。
4. **启动步骤**：
   ```powershell
   # Chrome DevTools Performance 录制首屏 + 30s 空闲/交互，导出 trace.json 到 handoff 目录
   # Node profile 一个固定步数（例如 10,000 拍）的模拟脚本；若暂无现成入口，用 warm-up 后的测试夹具驱动
   node --cpu-prof --cpu-prof-dir=.eval-results/user-handoff/P2-UET-02 <模拟基准脚本.ts>
   ```
5. **前置检查/权限/数据**：确认磁盘 ≥ 500MB 放 trace；不要在 CI runner 上做 fps 结论；记录浏览器与 OS 版本。
6. **需保留日志/指标**：trace.json、CPU profile、主线程 long tasks、JS heap 峰值、每千拍耗时与 GC 次数。
7. **成功/失败/中止条件与产物**：得到可读 Top-10 热点列表且与 `BOTTLENECK_ANALYSIS.md` 对照；若 trace 过大无法分析则停止并改 30s 截取。
8. **安全停止/清理/恢复**：关闭浏览器；压缩/删除原始 trace（保留摘要）。
9. **结果回传与复核**：回传热点摘要与 profile 文件；Agent 据此修订 Phase 2 瓶颈排序。

---

## P2-UET-03：包体与首屏优化后 A/B 实测（P2-OPT-1/2 获批后）

1. **实验编号与主张**：P2-UET-03 —— 验证拆包（消除 debug-bridge 双引入 + `manualChunks`）后主 chunk 体积与首屏可用时间收益，且行为无回归。
2. **为什么需要转交**：需改 `vite.config.ts`（生产配置）与跑浏览器回归；属需批准的生产改动。
3. **环境/Commit/配置**：批准后在独立分支实现 P2-OPT-1；同机同浏览器对比优化前后 `dist` 与预览加载。
4. **启动步骤**：
   ```powershell
   npm run build 2>&1 | Tee-Object "$out/build-after.log"
   # 对优化前后分别运行 P2-UET-01 的 render-budget / 首屏记录
   ```
5. **前置检查/权限/数据**：记录优化前基线（已有 `_raw/build.log`）；一次只改一个变量。
6. **需保留日志/指标**：各 chunk 体积（raw/gzip）、模块数、首屏到 `window.Oracle` 可用时间、测试/浏览器回归结果。
7. **成功/失败/中止条件与产物**：主 chunk 下降且 `pageerror=0`、全量测试 0 fail、峰值不上升为通过；任一回归立即回滚。
8. **安全停止/清理/恢复**：`git revert` 优化提交；保留 A/B 日志。
9. **结果回传与复核**：回传前后读数；Agent 更新 `OPTIMIZATION_LOG.md` 的收益列与 `BOTTLENECK_ANALYSIS.md`。
