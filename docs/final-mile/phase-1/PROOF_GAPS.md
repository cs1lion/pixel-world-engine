# Phase 1 — 证明缺口清单（PROOF_GAPS）

| ID | 缺口 | 影响的主张 | 现有最好证据 | 为何未闭环 | 关闭条件 |
| --- | --- | --- | --- | --- | --- |
| GAP-01 | 拆帧确定性缺口：同总时长不同拆帧语义哈希分叉 | CLM-01 | `replay-property.test.ts` 第三条特征测试明确断言“分叉” | 需实现“命令落拍与帧率解耦”（ADR 级设计改动），本轮不改生产 | 改后特征测试翻为 `assert.equal` 并通过；补 16/33ms/随机抖动拆帧性质测试 |
| GAP-02 | 30 日浸泡事实原句仍约 60% 缺失 | CLM-03 | `docs/BUGS_FOUND.md` soak BUG-5（部分修）、`eval/ledger.json` `facts.missingPct.day20=0.6` | 事实数据源本身在压缩/归档时丢句，当前只修了时间轴 | 回溯任意日期可还原事实原句 ≥95%，并由 soak 脚本复测 |
| GAP-03 | 渲染绘制峰值约 33.7k > 设计目标 30,000 | CLM-06 | `check-render-budget.mjs`（债务记账，硬天花板 33,488） | 剩余超出为透明债务，清理需渲染优化；本轮未跑浏览器 lane | 峰值 ≤ 30,000 且硬天花板同步下棘轮 |
| GAP-04 | 浏览器 lane 本轮未复跑（v2 后仅历史记录） | CLM-06/08/10/11 | `docs/V2_RENOVATION.md` 记录 2026-12-17 Playwright 实测 + 截图 | 需并行启动 server/client/浏览器，属于 USER_EXECUTION | P1-UET-01 全绿 |
| GAP-05 | 真实 LLM provider 未在环采样 | CLM-02 | 规则/提示词单测 494 个 server tests 全绿 | 需 API key 与费用/预算 | P1-UET-02 完成且越权落地=0 |
| GAP-06 | 无任何真实用户产品效果实验 | CLM-08/12 | 截图、演示视频、功能测试 | 需受试者与知情同意 | P1-UET-04 完成并达到 ≥80% 完成率或记录缺陷 |
| GAP-07 | 外部 `pwe-soak` 证据树不随仓、script_sha 多 `not_measured` | CLM-03、save.* 指标 | `eval/ledger.json` 已如实标 `not_measured` | 脚本在外部分支未归档 | P1-UET-03 固定脚本 sha256 并把脚本/输入纳入版本管理 |
| GAP-08 | v2 改动未提交、未走 PR/CI | 全部 v2 主张 | 本地测试/meta/audit 全绿 + 回滚 tag | 用户尚未决定提交/PR | 按用户批准提交到分支并跑远端 CI |
| GAP-09 | `OPEN_ISSUES` 多项未闭环（A3/B3/B6/E1、D1–D7 等） | 架构清晰度/安全面 | 已登记在 `docs/OPEN_ISSUES.md` | 需产品/架构拍板，不属 Phase 1 擅自改动 | 逐项决策并标记关闭/延期 |
| GAP-10 | README 徽章 240+ 与真实 2,797 不一致 | 文档可信度 | 本轮实测 2,797 | 低优先文档债 | 更新徽章或移除 |
