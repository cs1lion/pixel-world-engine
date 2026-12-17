# Phase 4 — 需用户转交/批准的验证任务单（USER_EXECUTION_TASKS）

- **状态标记**：`USER_EXECUTION_REQUIRED`
- **绑定基线**：`main @ 98955ac` + v2 工作树；产物放 `.eval-results/user-handoff/<ID>/`

---

## P4-UET-01：历史 bug 变异矩阵（MUT-01…MUT-12）

1. **实验编号与主张**：P4-UET-01 —— 验证 `PROPERTY_CATALOG` 与 `REGRESSION_DEFENSE_MATRIX` 中“现有测试能杀死历史缺陷变异”的主张。
2. **为什么需要转交**：需在隔离 worktree 修改生产源码并本地提交变异（不 push）；约 30–60 分钟，0 费用。
3. **环境/Commit/配置**：基线同上；Node v22.23.2 + anaconda python 在 PATH；隔离 worktree 建议 `git worktree add ..\pwe-mutation-lab -b chore/mutation-lab`。
4. **启动步骤**：
   ```powershell
   git worktree add ..\pwe-mutation-lab -b chore/mutation-lab
   # 对每个 MUT-xx：应用最小变异 -> 运行目标测试 -> 记录 pass/fail -> git checkout -- .
   cd ..\pwe-mutation-lab\world-client
   npm test -- --test-name-pattern="<目标用例>" 2>&1 | Tee-Object "<handoff>/MUT-xx.log"
   ```
5. **前置检查/权限/数据**：批准创建临时 worktree/分支；不修改主工作区；每次变异前 `git status` 干净。
6. **需保留日志/指标**：每个变异的 diff 补丁、命令、退出码、失败断言摘要；汇总 击杀矩阵结果文件（运行后生成）。
7. **成功/失败/中止条件与产物**：MUT-01…10 预期被杀（测试失败）；若存活且非已知缺口（MUT-11/12）则登记防线缺口；产物放 handoff 目录。
8. **安全停止/清理/恢复**：`git worktree remove ..\pwe-mutation-lab`、`git branch -D chore/mutation-lab`，确认主工作区未变。
9. **结果回传与复核**：回传 kill-matrix；Agent 更新 `MUTATION_AND_REPRO_RESULTS.md` 与 `REGRESSION_DEFENSE_MATRIX.md`。

---

## P4-UET-02：新增属性测试实现与多种子长跑（PROP-03 修复后 + PROP-04/13/14/19）

1. **实验编号与主张**：P4-UET-02 —— 为 PROP-03（拆帧不变性，待修复）、PROP-04（随机存档 fuzz）、PROP-13/14（记忆压缩与事实留存）、PROP-19（API 信封随机请求）落地生成式属性测试并多种子跑。
2. **为什么需要转交**：需新增测试文件并跑长轮次；PROP-03 还依赖先完成“命令落拍与帧率解耦”ADR。
3. **环境/Commit/配置**：基线同上；新增 `world-client/test/properties/*.test.ts`（无新依赖，用内置 PRNG + seed env `PROP_SEED`）；每组 ≥10,000 迭代或 ≥3 个种子。
4. **启动步骤**：
   ```powershell
   cd world-client
   $env:PROP_SEED=101; npm test -- --test-name-pattern="PROP-" 2>&1 | Tee-Object "<handoff>/prop-101.log"
   ```
5. **前置检查/权限/数据**：批准新增测试文件（不改生产）；先确保全量基线全绿。
6. **需保留日志/指标**：每种子的通过/失败、最小反例（输入+期望/实际）、迭代数、耗时。
7. **成功/失败/中止条件与产物**：全部通过 → 记录覆盖度；任一种子出现反例 → 停止并输出最小反例（写入 Phase 5 反例候选），不得顺手改生产代码。
8. **安全停止/清理/恢复**：清除 `PROP_SEED`；测试文件按 PR 评审。
9. **结果回传与复核**：回传日志与反例；Agent 更新 `PROPERTY_CATALOG.md` 与 `PHASE_4_REPORT.md`。

---

## P4-UET-03：补采未覆盖缺陷来源（docs/iterations、docs/adr、evidence README、GitHub Issue/PR）

1. **实验编号与主张**：P4-UET-03 —— 补齐 `BUG_SOURCE_COVERAGE` 的 S5–S9 盲区（GATE_CALIBRATION、ENGINEERING_DISCIPLINE、28 份 ADR、17 份 iterations、docs/evidence README、gh issue/PR）。
2. **为什么需要转交**：`gh` 需要网络与认证；文档共 45+ 份需人工判断采信范围。
3. **环境/Commit/配置**：基线同上；约 30–45 分钟，0 费用（只读）。
4. **启动步骤**：
   ```powershell
   gh issue list --state all --limit 200 --json number,title,state,labels,closedAt > "<handoff>/issues.json"
   gh pr list --state all --limit 200 --json number,title,mergedAt,files > "<handoff>/prs.json"
   ```
   另人工抽取 `docs/iterations/*`、`docs/adr/*`、`docs/evidence/*/README.md` 中的故障/偏差记录为 文本摘录备注文件（运行后生成）。
5. **前置检查/权限/数据**：确认私有仓库读取权限；不导出 token。
6. **需保留日志/指标**：issues/prs JSON 与 text-notes（脱敏）。
7. **成功/失败/中止条件与产物**：新增/核对 ≥15 条缺陷线索并去重入账（HB-060+）；`gh` 未认证超限则停止并记录。
8. **安全停止/清理/恢复**：仅本地保存；可删。
9. **结果回传与复核**：Agent 将线索并入 `HISTORICAL_BUG_LEDGER.md` 与 `BUG_SOURCE_COVERAGE.md`。
