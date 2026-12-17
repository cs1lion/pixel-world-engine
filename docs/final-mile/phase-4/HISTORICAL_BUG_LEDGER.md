# Phase 4 — 历史 Bug 账本（HISTORICAL_BUG_LEDGER）

- **基线**：`main @ 98955ac` + v2 未提交工作树；本阶段只读审计（未改生产代码）。
- **来源**：`docs/BUGS_FOUND.md`（499 行，含修复前后实测读数）、`docs/OPEN_ISSUES.md`（1,128 行）、`git log` fix 类提交（`--no-merges` 1018 条中 `fix` 前缀 340 条、关键词命中 430 条，跨 2026-10/11）。

## 1. 有完整修复前后读数的历史 Bug（来源 `docs/BUGS_FOUND.md`）

| ID | 缺陷 | 修复/状态 | 回归证据 |
| --- | --- | --- | --- |
| HB-001 | 造物覆盖率分母为 0 时 `creationCoverage` 返回 0 而非 `null`（把“没测”误报成 0 分） | 已修，提交 `f58179d` | `creator-functional-l3.test.ts:130` `[L3] creationCoverage 在 0 分母时给 null...`；同文件 `[L3] 覆盖率分母为 0：账本记 not_measured，不是 0/1` |
| HB-002 | L0 熔断「降级」把角色升到 L1（`triggerDowngrade` 无条件写 L1） | 已修，提交 `f58179d`，改 `Math.min(oldLevel, L1)` | `creator-functional-l3.test.ts:315` `[L3] 熔断降级不能把 L0 升成 L1`；`creator-fuse.test.ts` 原有 L1/L2 断言 |
| HB-003 | 神谕写作没有长度/控制字符校验 | 已修（func-interact BUG-1） | `interact-l1/l2/l3`、`check-interact.mjs`（文档记录） |
| HB-004 | 长按期间单位自己走开，500ms 后仍弹出面板 | 已修（func-interact BUG-2） | `interact-*` 用例 |
| HB-005 | 两指捏合不缩放世界 | 已修（func-interact BUG-3） | `interact-*` 用例 |
| HB-006 | 上游异步拒收时，原句已被清空 | 已修（func-interact BUG-4） | `interact-*` 用例 |
| HB-007 | 纯日常世界 30 日关系账本恒为 0 | 已修（soak BUG-1） | soak 复测记录（外部证据树） |
| HB-008 | 记忆压缩层空转：摘要/晋升/归档全为 0 | 已修（soak BUG-2） | soak 复测；记忆相关单测 39 文件 |
| HB-009 | 传说碑文（legend 层）没有预算上限 | 已修（soak BUG-3），上限 120 | `eval/ledger.json` `legend.count.day90=120` |
| HB-010 | 存档随事件线性膨胀，30 天撞上 2MB 导入上限 | 已修（soak BUG-4） | `eval/ledger.json` `save.percent90=0.794/0.768`、`save.slopeKBPerDay=2.93/1.75`；`save-quota.test.ts` |
| HB-011 | 回溯到早期日期时居民时间轴几乎空白（事实部分仍缺 60%） | **时间轴已修 / 事实部分修**（soak BUG-5，仍 OPEN 部分） | `eval/ledger.json` `timeline.missing.day* = 0` 但 `facts.missingPct.day20 = 0.6`；`docs/BUGS_FOUND.md` 三条收尾记录 |
| HB-012 | 相位切换时旧辉光未清（MAT-G7） | 已修并登记缺陷 | `docs/OPEN_ISSUES.md` MAT-G7 |
| HB-013 | 关键帧/谱系图：`schemaPassRate` 口径被质疑（A1） | 已定：改名/文档说明不改字段，防玩家手滑误熔断 | `creator-a1-semantics.test.ts` 4/4；ADR_SCHEMA_PASS_RATE_SEMANTICS |
| HB-014 | 外环状态不进存档（刷新回 L0）（A2） | 已修：存档升 v7 新增 `world.autonomy` | `save-*.test.ts` 81/81、`autonomy-save-roundtrip.test.ts` 4/4、`creator-engine.test.ts` 往返 1 条 |
| HB-015 | `memory-witnessed-corroboration` 测试直接改写已跟踪证据文件（E8） | 已修 2026-11-07（G1 关闭） | `docs/OPEN_ISSUES.md` E8 |
| HB-016 | `扫描：木框立柱 X（= 墙高）` 判据只写 ADR 代码从未比较（E10） | 已修 2026-11-08 | `check-setting-scale` 相关测试 |
| HB-017 | `setting-scale-after.png` 量测输入与运行产物同名同址，重拍静默换基线（E13） | 已修 2026-11-09 | 基线字节自证提交 `dbd6a22` |
| HB-018 | 旧 `setting-scale-after` 基线出自落后 350 提交的构建（E14） | 已重拍 2026-11-08 | 提交 `3b68819`/`6386299` |

## 2. Git 提交中的代表性修复（可回溯 hash）

| ID | commit | 日期 | 摘要 | 测试文件 |
| --- | --- | --- | --- | --- |
| HB-019 | `ce05c85` | 2026-11-21 | keyed-array no-op append ops 破坏 patch replay | `world-client/test/scene-history.test.ts` |
| HB-020 | `d787cac` | 2026-11-20 | metric delta label 字段改名 `title` 以过 pack-owns-world-data guard | 无（脚本/守卫） |
| HB-021 | `dd6ba16` | 2026-11-20 | phase_shift token 存原始 currPhase | `worldline-tree` 相关测试 |
| HB-022 | `ef50bb5` | 2026-11-20 | 移除 detectTurnpoints 残留 label 属性 | 同 worldline 测试 |
| HB-023 | `5540011` | 2026-11-20 | atlasManifestOf 运行时校验必填字段 | art1 冒烟/相关测试 |
| HB-024 | `2297e59` | 2026-11-20 | createAtlasLayerView rebuild 重算 plan/cells | art1 测试 |
| HB-025 | `f99d5c1` | 2026-11-20 | 强制单锁定屋顶，造物时重置 locked roofs | 造物相关测试 |
| HB-026 | `e3eb43a` | 2026-11-21 | CI browser-filter 守卫让 docs-only PR 跳过浏览器 lane | `.github/workflows`（CI） |
| HB-027 | `4c2ad31` | 2026-11-15 | 对齐 main 的 actorDepth，清理 villagerDepthAt 残留引用 | 无 |
| HB-028 | `80d1b60` | 2026-11-11 | stripComments 测试改动态 import（base 无该导出） | `red-first-lib.test.ts` |
| HB-029 | `da5817a` | 2026-11-11 | red-first 识别“只改注释”的测试文件 | `red-first-lib.test.ts` |
| HB-030 | `055eba7` | 2026-11-10 | PR #38 三条闸门真红：补依赖、重录夹具、烘焙冒烟程序化 | 无（CI/脚本） |
| HB-031 | `36793fa` | 2026-11-09 | code review P1/P2：截断、未跟踪提示、断言与读数 | 4 个测试文件 |
| HB-032 | `1f60880` | 2026-11-09 | 基线指纹按文本/二进制分开算，修跨平台误红 | 1 个测试 |
| HB-033 | `dbd6a22` | 2026-11-09 | 基线字节自证（E13），换基线必须显式 | 1 个测试 |
| HB-034 | `9cccdcc` | 2026-11-08 | 小径保持草地（不动潮位格冻结值）；flower_bed 不另起一行 | 相关快照/ADR |
| HB-035 | `f514303` | 2026-11-08 | check-ground-shadow 镜头钉在 free + 世界钟正面判据 | 无 |
| HB-036 | `a476fb1` | 2026-11-08 | claims markers 5→4 按证据刷新基线，测试不写死数字 | `test/audit-claims.test.ts` |
| HB-037 | `c740324` | 2026-11-08 | pins.hero 缺失时判红点名 | 无 |
| HB-038 | `b5f8d3f` | 2026-11-08 | red-first 把 Cannot find module 锚到行首 | `red-first-lib.test.ts` |
| HB-039 | `96e0fd2` | 2026-11-08 | base 上红落回断言 + red-first 补诊断现场 | `audit-references.test.ts` |
| HB-040 | `b1fd9d1` / `9d2fee8` | 2026-11-08 | 迟到答复验证等到落地再收手、收尾回执参与比较（#6） | 脚本 |
| HB-041 | `872e474` | 2026-11-08 | check-ground-shadow 缺读数判红不静默放行 | 无 |
| HB-042 | `5d3d2eb` | 2026-11-08 | palette 解析不出的 token 计数并报，不静默丢弃 | `test/palette-tokens.test.ts` |
| HB-043 | `98d392d` | 2026-11-08 | claims 扫描根缺失判红，不静默归零 | `test/audit-claims.test.ts` |
| HB-044 | `7842356` | 2026-11-08 | check-lamp-pool 纯黑不给色温；区分预期零光与前提不成立 | 无 |
| HB-045 | `0f0f6dd` | 2026-11-08 | shot-output 确认不了已跟踪文件就抛，不当“没有” | `test/shot-output.test.ts` |
| HB-046 | `05c4511` | 2026-11-08 | 扫描基线缺 threshold 字段判红并打印缺字段 | `audit-references.test.ts` |
| HB-047 | `aaed290` | 2026-11-08 | 刷新扫描面基线 + 基线过期判据（STALE_RATIO=20%） | `audit-references.test.ts` |
| HB-048 | `fc1e397` | 2026-11-08 | setting-scale 补自洽判据红证、断点容差记账 | `check-setting-scale-probe.test.ts` |
| HB-049 | `9ceb952` | 2026-11-08 | 墙高改容错色带口径 + 自查守卫；更正 E9 归因（木纹刺） | `check-setting-scale-probe.test.ts` |
| HB-050 | `6386299` | 2026-11-08 | 并排图改基线必须图上标注；旧 after 基线落后 350 提交 | `check-setting-scale-probe.test.ts` |
| HB-051 | `a326930` | 2026-11-08 | before 例外锁进 JSON，消费方拒绝基线常量做差 | `check-setting-scale-probe.test.ts` |
| HB-052 | `ef413db` | 2026-11-08 | 拿不到 debugSettingScale 就判红，不许基线常量冒充读数 | `check-setting-scale-probe.test.ts` |
| HB-053 | `e274c5d` | 2026-11-08 | revert check-shot-actor-pin 接线（CI 随机红根因未证） | CI |
| HB-054 | `654610a` | 2026-11-08 | 引用存在性审计忽略判定改问 git，删手写 .gitignore 解析器 | `audit-citations.test.ts` |
| HB-055 | `0fe7522` | 2026-11-16 | 评测探针步长回归 1000ms/拍，补道路增量账目 | 无 |
| HB-056 | `79c8b92` | 2026-11-17 | eval-rewind 自动补 debug=1 并等桥挂载 | 无 |
| HB-057 | `54e625c` | 2026-11-12 | 走路四帧循环 + 身体起伏（修复步态） | 1 个测试 |
| HB-058 | `1ed63c8` | 2026-11-14 | creator P0 收敛：删三套平行实现，评测改认生产真值 | 2 个测试 |
| HB-059 | `7b65234` 等历史评审修复 | — | 历次 PR review W1/W2/W4/W5 | 视提交 |

## 3. 仍未关闭的缺陷/债（需进入 Phase 5 反例或用户决策）

| ID | 问题 | 状态 | 来源 |
| --- | --- | --- | --- |
| OPEN-01 | 拆帧确定性缺口（同总时长不同拆帧语义分叉） | OPEN（特征测试钉住） | `replay-property.test.ts` |
| OPEN-02 | 回溯早期日期事实原句约 60% 缺失（soak BUG-5 剩余） | OPEN（部分修） | `BUGS_FOUND.md`、`eval/ledger.json` |
| OPEN-03 | `creator/metrics.ts`、`synthesizer.ts` 无生产调用方、`relationSymmetryRate` 永为 null | OPEN（待拍板） | `OPEN_ISSUES` A3/B6 |
| OPEN-04 | `worldChangeVersion` 死字段 | OPEN | `OPEN_ISSUES` B3 |
| OPEN-05 | `window.Oracle` 无条件挂载（生产可达） | OPEN | `OPEN_ISSUES` E1 |
| OPEN-06 | `executeCommand` 只返回建议不执行 | OPEN | `OPEN_ISSUES` B2 |
| OPEN-07 | `TERRAIN_SPECK` 5 键无读点 | OPEN | `OPEN_ISSUES` B8 |
| OPEN-08 | 渲染峰值 33.4k > 30k 设计目标（债务记账） | OPEN | `check-render-budget.mjs`、`eval/ledger.json` |
| OPEN-09 | `terrain`/UI 等历史 ADR 遗留设计边界（D1–D7、F1–F2、O1–O4 等） | OPEN/已登记 | `OPEN_ISSUES` |

> 统计：本账本录入 59 条具名历史修复 + 9 条开放项；`BUGS_FOUND.md` 的 creator 2 条、interact 4 条、soak 5 条、MAT-G7 1 条均有修复前后读数；其余 git 提交修复以 hash 可回溯。
