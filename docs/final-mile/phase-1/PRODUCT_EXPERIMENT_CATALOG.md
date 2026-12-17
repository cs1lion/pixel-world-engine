# Phase 1 — 产品效果实验目录（PRODUCT_EXPERIMENT_CATALOG）

本目录区分**已做过的实验/证据**、**可立即做的小实验**、与**需要用户转交的长实验**。当前仓库内没有任何 A/B 或受试者研究能证明“用户更喜欢/更懂/更愿留存”，故产品效果类主张统一为 `NOT_VERIFIED`。

## 1. 已有实验/证据资产

| 编号 | 目的 | 资产/证据 | 结论与限制 |
| --- | --- | --- | --- |
| E-01 | 交互闭环真实浏览器演示 | `docs/evidence/interaction-eval/`（README 四格图 + `demo-interaction.mp4` 约 12s）；`interact-l1.test.ts`、`interact-l2.test.ts`、`interact-l3.test.ts`、`interaction-eval.test.ts` | 证明一次“点开记忆面板→派活→给东西→问一句”链路可跑通；非用户研究 |
| E-02 | v2 UI 截图证据 | `docs/evidence/v2-renovation/{home,palette,help,debug,chronicle}.png` + `V2_RENOVATION.md` Playwright 读数 | 证明新 HUD/命令面板/帮助/镇志/debug 模式实际渲染；无受试者可理解性数据 |
| E-03 | 造物功能 L1/L2/L3 测试与 BUG 记录 | `creator-functional-*.test.ts`、`docs/BUGS_FOUND.md`（BUG-1/2 修复前后读数） | 功能正确性证据（EDS/红灯先行），不是体验效果 |
| E-04 | 30 日浸泡（soak-30d） | `docs/BUGS_FOUND.md` 浸泡 BUG-1..5、`eval/ledger.json`（`save.percent90=0.794/0.768`、`facts.aliveRatio=0.342`、`timeline.missing.day89=0`、`legend.count=120`、`facts.missingPct.day20=0.6`） | 证明长周期数据退化与部分修复；证据来自外部 `pwe-soak` 分支，输入不随仓固定 |
| E-05 | 记忆导入守卫评测 | `eval/ledger.json` `memory.importGuard.*`、`docs/evidence/eval-import-guard/` | 证明伪造条目会被降级；覆盖有限 |
| E-06 | 世界线回溯 QA | `eval/ledger.json` `rewind.qa.passed=40`、`test/rewind-trajectory-eval.test.ts` | 断言级通过，非用户效果 |
| E-07 | 意图/提示词规则评测 | `server/tests/test_intent_api.py` 49、`test_intent_experiment.py` 44、`docs/INTENT_EXPERIMENT.md` | 规则/接口级证据，真实 LLM 在环效果未验 |

## 2. 建议的小规模对照/消融实验（低成本、本机可跑，未执行）

| 编号 | 假设 | 设计 | 测量 | 预算/限制 |
| --- | --- | --- | --- | --- |
| EXP-01 | `?art=1` 位图素材比 `?art=0` 程序化更易让新玩家认出“建筑/村民” | 同一存档、同一脚本在 `art=0/1` 两条件跑；用固定视角截图与点击热区命中率（脚本自动统计） | 识别准确率（脚本标注或 5 人小测）、渲染指令峰值、加载时间 | 本机 + 5 名同事；0 成本；仅内部效度 |
| EXP-02 | Ctrl+K 命令面板降低完成“打开镇志/切换时辰”的操作步数 | 有/无命令面板两种交互路径的任务完成时间（浏览器脚本模拟+人工） | 操作步数（脚本可数）、任务完成时间 | 需先跑浏览器 lane |
| EXP-03 | 观测手册（`?`）提升首次使用完成率 | 新手引导 4 步 vs 手册直达；5–10 人 | 上手时间、求助次数、SUS 简版 | 需真实受试者（USER_EXECUTION） |
| EXP-04 | 拆帧不影响语义（修复确定性缺口后的回归） | 固定输入流按 16ms/33ms/随机抖动拆帧 | 语义哈希是否一致 | 依赖先实现“命令落拍与帧率解耦” |

## 3. 必须由用户转交的长实验（`USER_EXECUTION_REQUIRED`）

- 真实用户可用性研究（5–12 人、任务脚本、同意书）——见 `USER_EXECUTION_TASKS.md` `P1-UET-04`。
- 90 日 soak 复现（固定 `pwe-soak` 脚本哈希与输入树）——`P1-UET-03`。
- 真实 LLM provider 在环的意图白名单采样——`P1-UET-02`。

## 4. 诚实结论

当前所有“世界更有生命力/新 UI 更好用/玩家更愿意探索”等产品效果主张均 **NOT_VERIFIED**；仓库提供的是功能测试、夹具回放、截图与历史浸泡数据，可用于下一步实验基线与验收脚本，但不能替代用户实验。
