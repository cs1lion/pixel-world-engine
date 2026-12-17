# Phase 5 — 需用户转交/批准的长时间证明与搜索任务单（USER_EXECUTION_TASKS）

- **状态标记**：`USER_EXECUTION_REQUIRED`
- **绑定基线**：`main @ 98955ac` + v2 工作树；产物放 `.eval-results/user-handoff/<ID>/`

---

## P5-UET-01：拆帧不变性修复方案（CE-01 的根因与 ADR）

1. **实验编号与主张**：P5-UET-01 —— 验证 INV-003：实现“命令落拍与帧率解耦”后，同一语义输入流在不同拆帧下语义哈希一致。
2. **为什么需要转交**：涉及 `Simulation` 核心推进语义（生产代码架构改动），必须先写 ADR 并经用户批准；设计评审 + 实现预计 2–4 小时。
3. **环境/Commit/配置**：基线同上；隔离分支 `feat/frame-rate-decoupling`；Node v22.23.2。
4. **启动步骤**：批准后写 ADR（一份帧率解耦 ADR（批准后创建））；改 `Simulation` 命令落拍逻辑；将 `replay-property.test.ts` 第三条断言从“分叉”翻为 `assert.equal`；补 16ms/33ms/随机抖动拆帧性质用例。
5. **前置检查/权限/数据**：确认不改存档 v8 契约；确认全量测试基线全绿（已有 `_raw/test.log`）。
6. **需保留日志/指标**：修复前后 `replay-property` 3 条结果；全量 `npm test` 2797/2787 不变差；`fixture:check` 195 断言全过。
7. **成功/失败/中止条件与产物**：拆帧性质测试通过 + 全量测试 0 fail + 夹具 0 失败为成功；若任一既有阈值测试失败则回滚；产物为 ADR + PR + 日志。
8. **安全停止/清理/恢复**：`git revert` 修复提交；保留回滚 tag。
9. **结果回传与复核**：回传测试日志与哈希对比；Agent 更新 CE-01 为 CLOSED、INV-003 状态改为 TESTED。

---

## P5-UET-02：回放/存档随机化属性搜索（10,000 例 × 3 种子）

1. **实验编号与主张**：P5-UET-02 —— 对 INV-001/004/006 扩展参数空间：随机生成合法/非法存档、随机回放流，检验指纹/校验拒绝/同流同态无死角。
2. **为什么需要转交**：需新增测试文件并允许较长运行（10–20 分钟）；不改生产代码。
3. **环境/Commit/配置**：基线同上；`world-client/test/properties/` 新测试（PRNG + seed 环境变量 `PROP_SEED`）。
4. **启动步骤**：
   ```powershell
   cd D:\project\pixel-world-engine\world-client
   foreach ($seed in 101,202,303) { $env:PROP_SEED=$seed; npm test -- --test-name-pattern="PROP-" 2>&1 | Tee-Object ".eval-results/user-handoff/P5-UET-02/prop-$seed.log" }
   ```
5. **前置检查/权限/数据**：批准新增测试文件；固定测试世界规格（生产大世界 `LARGE_WORLD_SPEC`）。
6. **需保留日志/指标**：每个 seed 的迭代数、通过/失败、最小反例、耗时。
7. **成功/失败/中止条件与产物**：3 种子全通过 → 记录覆盖分布；出现反例 → 停止并写入 `COUNTEREXAMPLES/`，不得改生产。
8. **安全停止/清理/恢复**：清除 `PROP_SEED`；测试文件走 PR。
9. **结果回传与复核**：回传日志；Agent 更新 `INVARIANT_TEST_MAPPING.md` 与 `INVARIANT_CATALOG.md`。

---

## P5-UET-03：浏览器端到端不变量复验（INV-020 渲染预算 / INV-021 门控后 / INV-025 离线无外部请求）

1. **实验编号与主张**：P5-UET-03 —— 验证渲染峰值 ≤ 33,488 且记录是否 ≤30,000；验证 `?art=0` 下无外部图片请求；验证 `window.Oracle` 门控后非 debug 不可达。
2. **为什么需要转交**：需 dev server + Chromium + 网络请求监听；约 15–25 分钟，0 费用。
3. **环境/Commit/配置**：基线同上；`http://127.0.0.1:5211/?art=0`（门控修复后同时测无 `?debug=1` 的 URL）。
4. **启动步骤**：
   ```powershell
   cd D:\project\pixel-world-engine\world-client; npm run dev
   # 另一终端：
   $env:PIXEL_WORLD_URL="http://127.0.0.1:5211/?art=0"
   npm run test:render-budget 2>&1 | Tee-Object ".eval-results/user-handoff/P5-UET-03/render-budget.log"
   # 用 Playwright 脚本/DevTools 监听 request 事件，统计非 127.0.0.1 图片请求数量；记录 window.Oracle 类型
   ```
5. **前置检查/权限/数据**：关闭重负载程序；勿设 `RENDER_BUDGET_FORCE_COMMANDS`。
6. **需保留日志/指标**：PEAK_STATES 各峰值与帧号、Graphics 数、pageerror 数、外部图片请求数（期望 0）、`typeof window.Oracle`（非 debug 期望 `undefined`）。
7. **成功/失败/中止条件与产物**：硬闸全过、外部请求 0、非 debug 下 `window.Oracle` 不可达为成功；任一失败保留日志并停止；产物放 handoff 目录。
8. **安全停止/清理/恢复**：Ctrl+C 停止 dev server；不改写截图基线。
9. **结果回传与复核**：回传日志；Agent 更新 CE-03/CE-04 与 INV-020/021/025。
