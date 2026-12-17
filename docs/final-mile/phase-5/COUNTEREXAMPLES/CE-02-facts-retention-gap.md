# 反例 CE-02 — 回溯早期日期时事实原句约 60% 缺失

- **编号**：CE-02（对应 OPEN-02 / GAP-02 / soak BUG-5 剩余）
- **状态**：`OPEN / CONFIRMED_BY_LEDGER_AND_SOAK_RECORD`
- **违反不变量**：INV-016（回溯任意日期可还原事实原句，目标留存 ≥95%）
- **证据**：
  - `eval/ledger.json`：`facts.missingPct.day20 = 0.6`（单位 ratio，`facts.aliveRatio.day90 = 0.342`）；
  - `docs/BUGS_FOUND.md` 长周期浸泡 BUG-5：`回溯到早期日期时居民时间轴几乎空白（时间轴已修 / 事实部分修）`，并有三条收尾记录（digests 120 上限、玩家真正看到的字符串、事实原句 60% 缺口判定“部分修”）；
  - `eval/ledger.json`：`timeline.missing.day20/45/60/89 = 0`（时间轴已恢复）。
- **影响**：玩家回看 20 天前居民“说过/记过”的事实原句时 60% 丢失；评测中的事实留存指标与回溯体验主张 `CONTRADICTED`。
- **修复方向（未执行）**：记忆压缩/归档时保留事实原句引用或可回取索引；加自动化断言（当前该缺口无任何自动化测试，`NONE_FOUND`）。
- **关闭条件**：soak 复测 `facts.missingPct.day20` 降至 ≤0.05，并有单元/夹具断言防止回归。
