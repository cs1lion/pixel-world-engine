# Phase 4 — Bug 来源覆盖（BUG_SOURCE_COVERAGE）

- **基线**：`main @ 98955ac` + v2 未提交工作树；本阶段只读审计。

## 1. 来源盘点

| # | 来源 | 采集方式 | 规模 | 覆盖状态 | 说明 |
| --- | --- | --- | --- | --- | --- |
| S1 | `docs/BUGS_FOUND.md` | 通读并抽取 BUG-1..5 等章节 | 18 条具名 BUG/边界读数（creator 2、interact 4、soak 5、材质 1 等） | **COVERED** | 有修复前后实测读数与用例行号，质量最高 |
| S2 | `docs/OPEN_ISSUES.md` | 抽取 A1–A3、B1–B14、C1–C3、D1–D7、E1–E14、F1–F2、G1–G5、H1、MAT-G1..G7、J1、K、L、M、N、O0–O4 等标题/处置 | 1,128 行、约 70+ 条目 | **COVERED（作为开放项/设计边界）** | 大量条目已“只追加”处置（如 A1/A2/E8/E10/E13/E14） |
| S3 | Git 提交历史 | `git log --no-merges --grep=fix\|bug\|hotfix\|修复\|correct\|revert --name-only` 与 `fix` 前缀统计 | 总提交（no-merges）1,018；`fix` 前缀 340；关键词命中 430（含 feat/chore 误捕） | **COVERED（抽样入账）** | 账本选入 41 条代表性 commit；其余 fix 提交未逐条读 diff |
| S4 | 现有性质/确定性测试 | 读取 `replay-property.test.ts`、`save-fingerprint.test.ts`、`creator-functional-determinism.test.ts` 标题 | 3 条回放性质；30+ 指纹断言 | **COVERED（作为防御）** | `replay-property` 第三条为特征测试（钉缺口） |
| S5 | `docs/GATE_CALIBRATION.md`、`docs/ENGINEERING_DISCIPLINE.md` | 仅登记存在（464L/369L），未逐条抽取 | 2 份 | **GAP** | 含判据校准/纪律历史，可能还有门禁缺陷线索 |
| S6 | `docs/adr/*`（28 份） | 未逐份读；审计脚本确认 28/28 schema 有效 | 28 份 | **GAP（部分）** | 多数为设计决策非缺陷 |
| S7 | `docs/iterations/*`（17 份） | 未读 | 17 份 | **GAP** | 迭代记录 |
| S8 | GitHub Issues / PR 评论 | 未调用 `gh`（离线） | 未知 | **GAP** | PR 编号在提交中出现（如 #38/#48/#52/#81），未拉取评论 |
| S9 | `docs/evidence/` 579 文件 | 仅列目录 | ~41MB | **GAP** | 其中 README 可能记录失败/纠错 |
| S10 | v2 翻新改动 | 本轮 `npm test`/meta/fixture/audit 全绿；历史 Playwright | — | **COVERED（本轮）** | 未引入失败；新增 `command-palette.test.ts` 7 条 |

## 2. 量化

- 账本条目 **68** 条（HB-001…HB-059 + OPEN-01…OPEN-09）。
- 有修复前后实测读数：**12 条**（creator 2、interact 4、soak 5、MAT-G7 1）来自 `BUGS_FOUND.md`。
- 可回溯到 git hash 的修复：**≥41 条**。
- 有具名测试文件线索的修复：约 **30 条**（其余靠脚本/证据树/手工验证）。
- 开放缺陷/债：**9 条**（OPEN-01…OPEN-09）。

## 3. 未覆盖风险

- 340 条 `fix` 前缀提交中的大多数（早期美术/光照/判据校准/CI 修复）未逐条入账；它们多为过程性修复，但在“每个修过的 bug 都转成永久回归”的字面标准下是明确缺口。
- 未拉取 PR/Issue 评论；`docs/iterations`、`docs/adr`、`docs/evidence` 未通读。
- 因此本账本不能宣称“全量历史 bug”，只能宣称“高质量重灾区（creator/interact/soak/判据校准/世界线历史）+ 代表性门禁修复已入账”。
