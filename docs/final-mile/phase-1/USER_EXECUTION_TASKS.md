# Phase 1 — 需用户转交执行的长时间/外部任务单（USER_EXECUTION_TASKS）

- **状态标记**：`USER_EXECUTION_REQUIRED`（协议 §4：长时间、占资源、需多日观察、产生费用或需真实账号/设备/受试者的任务不得由 Agent 擅自启动）
- **绑定基线**：`main @ 98955ac` + v2 未提交工作树；回滚 tag `archive/pre-v2-renovation-20261217`
- **产物目录**：`.eval-results/user-handoff/<ID>/`（不得写入任何 API Key/Token）

---

## P1-UET-01：浏览器 EDD / 交互闭环全量复跑

1. **实验编号与主张**：P1-UET-01 —— 验证 `CLM-06/08/10/11`：v2 翻新后浏览器级闭环（画布、面板、存档、渲染预算、`?art=0`、`?debug=1`）无回归。
2. **为什么需要转交**：需同时启动 FastAPI 后端代理与 `vite` dev/preview 及 Chromium；耗时约 20–40 分钟，本机 headless 可由用户直接执行。
3. **环境/Commit/配置**：Windows 或 Linux；`main @ 98955ac` + v2 工作树；Node `v22.23.2`；`world-client` 依赖已安装；`server` 使用带 fastapi/uvicorn 的 Python；URL 用 `http://127.0.0.1:5211/?art=0`。
4. **启动步骤（PowerShell，两个终端）**：
   ```powershell
   # 终端 A：后端
   cd D:\project\pixel-world-engine\server
   C:\Users\18712\anaconda3\python.exe main.py
   # 终端 B：前端
   cd D:\project\pixel-world-engine\world-client
   $env:PIXEL_WORLD_URL = "http://127.0.0.1:5211/?art=0"
   npm run dev
   # 终端 C：逐条执行并落盘日志
   $out = "D:\project\pixel-world-engine\.eval-results\user-handoff\P1-UET-01"; New-Item -ItemType Directory -Force $out | Out-Null
   foreach ($s in "test:browser","test:interact","test:oracle-e2e","test:phases","test:persistence","test:render-budget","test:setting","test:art-assets","test:buttons") {
     npm run $s 2>&1 | Tee-Object "$out/$($s -replace ':','-').log"
   }
   ```
5. **前置检查/权限/数据**：确认 5211 端口空闲；不填任何真实 LLM key（离线/规则路径即可）；`test:render-budget` 允许只记录 fps；不修改已跟踪截图基线。
6. **需保留日志/指标**：每条脚本退出码；`render-budget` 峰值 draw calls 与 Graphics 数；pageerror 数；画布与面板 bounding box 读数；日志文件名按命令落盘。
7. **成功/失败/中止条件与产物路径**：全部退出码 0 且 `PEAK <= 33488`、`Graphics < 40`、`pageerror=0` → 通过；若 `peak` 在 30000–33488 记债务不判失败；出现 JS 报错或 `>33488` 立即中止并保留日志；产物放 `.eval-results/user-handoff/P1-UET-01/`。
8. **安全停止/清理/恢复**：`Ctrl+C` 停止前后端进程；删除 `world-client/dist`（如生成）与临时报告；不改写 `eval/screens` 基线。
9. **结果回传与复核**：回传全部 `.log` 与退出码；Agent 复核：对照本文件阈值与 `docs/V2_RENOVATION.md` 历史读数，更新 `EVAL_BENCHMARK_AUDIT.md` 的“本轮执行”列。

---

## P1-UET-02：真实 LLM Provider 在环的意图白名单采样实验

1. **实验编号与主张**：P1-UET-02 —— 验证 `CLM-02`：真实模型输出经规则校验后越权/非法命令率、退回率与熔断触发情况。
2. **为什么需要转交**：调用真实商业 LLM 产生费用与外部网络依赖；需用户提供 key 与预算上限；预计 30–60 分钟、费用约 ¥1–¥10。
3. **环境/Commit/配置**：基线同上；规则路径与模型端点走 `server/oracle/` 与 `/api/v2/world/intent`；不得把 key 写入文档/日志，只写环境变量名（如 `OPENAI_API_KEY` / 现有 provider 变量，按用户实际配置）。
4. **启动步骤**：使用用户已有 provider 配置启动 `server/main.py`；对固定 100 条意图语料（含越权/歧义/多语言/注入）逐条调用 `/api/v2/world/intent`，把脱敏后的响应 JSON 落盘 `.eval-results/user-handoff/P1-UET-02/responses.jsonl`。
5. **前置检查/权限/数据**：确认日预算上限；确认语料不含真实隐私；不得打印 key；确认 `/api/v2/world/intent` 可返回 200/503。
6. **需保留日志/指标**：每条请求的 request_id、返回命令类型、是否被规则拒绝及原因、耗时、token 用量（若有）。
7. **成功/失败/中止条件与产物**：目标：100% 拒绝越权命令、无非法命令落地；若出现任一条越权落地立即中止并保留最小复现；产物为 `responses.jsonl` + 汇总 汇总结果文件（运行后生成）。
8. **安全停止/清理/恢复**：停止进程；清空环境变量中的 key；不回写任何线上状态。
9. **结果回传与复核**：回传 汇总结果文件（运行后生成） 与脱敏样本；Agent 核对规则拒绝路径并更新 `CLAIM_EVIDENCE_MATRIX.md`。

---

## P1-UET-03：90 日长期浸泡复现（固定脚本与输入哈希）

1. **实验编号与主张**：P1-UET-03 —— 验证 `CLM-03` 与 `save.*` 长周期指标可复现（存档占比、日增量、事实存活率、时间轴缺失）。
2. **为什么需要转交**：模拟 90 世界日 + 大量天气/记忆事件，耗时预计 30–120 分钟，产生约数十–数百 MB 临时输出；0 费用。
3. **环境/Commit/配置**：基线同上；需恢复 `pwe-soak` 分支的浸泡脚本（当前证据树不随仓提交）；固定随机种子 seed-a / seed-b；固定天气轮换 `clear/rain/storm 每 3 天`。
4. **启动步骤**：从用户既有 `pwe-soak` 工作树运行其 90 日浸泡脚本，输出 summary-90d.json 到 `.eval-results/user-handoff/P1-UET-03/`；对脚本、输入树计算 sha256 一并保存。
5. **前置检查/权限/数据**：确认磁盘空间 ≥ 2GB；确认不覆盖仓库已跟踪的 `eval/` 文件；禁止联网依赖。
6. **需保留日志/指标**：`savePercent`、`save.slopeKBPerDay.last30`、`facts.aliveRatio.day90`、`facts.missingPct.day20`、`timeline.missing.*`、`legend.count.day90`、脚本 sha256。
7. **成功/失败/中止条件与产物**：与 `eval/ledger.json` 的 25 条读数在容差内一致（或说明漂移原因）；出现程序崩溃/内存 > 8GB 即中止；产物为 summary JSON + 日志 + sha256。
8. **安全停止/清理/恢复**：终止进程；删除临时世界数据；保留 summary 与哈希。
9. **结果回传与复核**：回传 summary 与哈希；Agent 对照 `eval/ledger.json` 逐项复核并更新可信度表。

---

## P1-UET-04：真实用户可用性小样本研究（v2 界面与观测手册）

1. **实验编号与主张**：P1-UET-04 —— 验证产品效果主张（CLM-12、EXP-01/02/03）：新玩家能否理解“世界自己跑 + 神谕指挥”并在无提示下完成基础任务。
2. **为什么需要转交**：需要真实受试者与知情同意；预计 5–8 人 × 20 分钟；0–小额激励费用。
3. **环境/Commit/配置**：基线同上；`vite preview` + `?art=0`（及 `?art=1` 对照）；任务脚本：①找到镇志 ②用神谕让某居民去做一件事 ③保存并重新读档 ④打开帮助查看快捷键。
4. **启动步骤**：请受试者按任务脚本操作，记录完成时间、求助次数、错误点；结束后填 3 题 Likert（易懂/好用/愿意再玩）。
5. **前置检查/权限/数据**：提交知情同意；不采集个人信息；声音/录屏需额外同意；不得记录真实姓名。
6. **需保留日志/指标**：每任务完成时间与成功率、求助次数、错误描述、Likert 分数、页面报错数。
7. **成功/失败/中止条件与产物**：≥80% 受试者独立完成 1–3 任务为达标；若多人卡在同一入口立即记录为可用性缺陷；产物为匿名汇总 匿名汇总文件（运行后生成）。
8. **安全停止/清理/恢复**：受试者可随时退出；删除录屏原件（若未同意保留）；不写生产环境。
9. **结果回传与复核**：回传匿名汇总；Agent 更新 `PRODUCT_EXPERIMENT_CATALOG.md` 与 `CLAIM_EVIDENCE_MATRIX.md` 的等级。
