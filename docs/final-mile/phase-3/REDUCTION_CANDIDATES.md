# Phase 3 — 精简候选清单（REDUCTION_CANDIDATES）

- **基线**：`main @ 98955ac` + v2 未提交工作树（回滚 tag `archive/pre-v2-renovation-20261217`）；本轮只读审计，**0 生产代码改动**（Phase 3 的已执行删减见 `DELETION_PROPOSALS.md §已执行`）。
- **方法**：Node 静态扫描（文件/行数/sha256 精确重复组/文件引用计数）+ 仓库既有清单 `docs/OPEN_ISSUES.md`、`docs/V2_RENOVATION.md`、`docs/BUGS_FOUND.md`。静态引用不建模动态 import/字符串注册表，删除前仍需人工确认。

## 1. 总量画像（before）

| 指标 | 数值 |
| --- | ---: |
| 前端源码 `world-client/src` | 264 文件 / 80,689 行 / 约 3.38 MB |
| 前端测试 `world-client/test` | 350 个 `.test.ts` / 71,265 行 |
| 服务端 `server/`（不含 tests） | 48 个 `.py` / 9,446 行 |
| 服务端测试 `server/tests` | 25 文件 / 8,084 行 / 494 test 函数 |
| 前端脚本 `world-client/scripts` | 117 文件 / 36,798 行（含 26 check-* / 13 audit-* / 12 eval-*） |
| 根脚本 `scripts/` | 6 文件 / 1,809 行 |
| 文档 Markdown `docs/` | 130 文件 / 26,481 行 |
| 素材/证据体积 | `docs/evidence` 579 文件约 41 MB；`world-client/eval` 182 文件约 8.2 MB；根目录未跟踪图片 ~170 MB（用户资产，不动） |
| 非测试代码精确重复组 | 1 组（3 个空 `__init__.py`） |
| 技术债标记（非测试） | TODO 1、FIXME 0、HACK 0、`@ts-ignore` 0、`as any` 0 |

## 2. 精简候选（按价值排序）

| ID | 候选 | 位置/量级 | 证据 | 类型 | 建议 |
| --- | --- | --- | --- | --- | --- |
| RC-01 | 未接线的造物门禁/合成器模块 | `world-client/src/world/creator/metrics.ts`（336L）、`synthesizer.ts`（361L），合计 ~697 行 | `docs/OPEN_ISSUES.md` A3/B6：`runAllGateChecks` 无生产调用方；`relationSymmetryRate` 永远 `null`；`src/` 仅 `creator/index.ts` re-export | 死/未接线代码 | 二选一：接线并补测试，或移出 `src/` 到 `experiments/` 并移除导出。**未执行**（需 owner 拍板） |
| RC-02 | 死字段 `worldChangeVersion` | `world/simulation.ts` 初始化/读写 + `save.ts` schema 校验 | `OPEN_ISSUES` B3：除初始化/存取外从不递增，恒 0 | 存档契约债 | 需 schema 迁移（v9）时随版本清理；静态出现约 4 处，收益小、风险中（存档兼容） |
| RC-03 | 死数据 `TERRAIN_SPECK` 5 键 | `settings/`/`render/` 常量表 | `OPEN_ISSUES` B8：全仓无读点（只登记不删） | 死数据 | 删前确认无外部引用；收益 ~5 常量 |
| RC-04 | `executeCommand` 误导性策略查询 | `world-client/src/creator/engine.ts` | `OPEN_ISSUES` B2：只返回 `allowed/reason`，不执行动作且无生产调用方 | 命名/死入口 | 改名或删除 + 测试同步；**未执行** |
| RC-05 | 调试面无条件暴露 | `window.Oracle` 全局挂载 | `OPEN_ISSUES` E1：生产同样可达 | 安全面/调试债 | 用 `?debug=1` 或构建开关门控；需改前端装配层，**未执行** |
| RC-06 | 巨型文件复杂度 | `SandboxScene.ts`（约 6,821 行含空行统计 6,532 非空）、`simulation.ts`（约 5,348/5,101）、`memory/world.ts`（约 3,756/3,534） | `V2_RENOVATION.md`「未切分的大文件」；合计 > 14k 行 | 结构复杂度 | 按 `input/creation/worldline/interior` 控制器逐步外移；高风险，需 ADR + 逐块回归；**未执行** |
| RC-07 | 一次性/历史脚本与审计脚本膨胀 | `world-client/scripts` 117 文件 / 36,798 行（26 check、13 audit、12 eval、8 soak…） | 目录统计；RESUME 记录多条 lane 已少跑；部分脚本对应历史一次性任务 | 工程脚本债 | 建立脚本清单（入口/被引用/最后使用日期），归档未被 `package.json` 引用的脚本；**需逐条核验**（部分被 `package.json`/测试引用） |
| RC-08 | README 旧徽章/文档数字不一致 | `README.md` `Tests 240+ Passing` vs 2,797 | 本轮实测 | 文档债 | 更新徽章/移除；低风险，**未执行**（本轮仅新增 final-mile 文档） |
| RC-09 | 历史截图标尺/基线体量 | `world-client/eval/screens` 157 PNG（2026-11-07 已选 B 结案不删）；`docs/evidence` 579 文件 41MB | `OPEN_ISSUES` E7/E9/E14 | 仓库体积/维护成本 | 保留作证据；不得为减体积删证据。可在 git LFS/外部归档层面另行讨论 |
| RC-10 | 重复样式/内联样式残留 | v2 已把 `index.html` 约 1,400 行内联 `<style>` 外移到 `src/styles/` 8 文件（1,718 行） | `V2_RENOVATION.md`；`git diff HEAD` tracked 改动 29 文件 +444/−2,411 | 已完成（结构精简） | 无需再删；检查是否存在未用 CSS 选择器需浏览器/静态覆盖分析，未做 |

## 3. 依赖面

- 前端 `world-client/package.json`：1 个 runtime 依赖 `phaser@4.2.1`；devDependencies：`@playwright/test`、`@types/node`、`typescript@5.9.3`、`vite@8.3.4`。**无冗余 runtime 依赖可删**。
- 服务端 `server/requirements.txt`（见 `DEPENDENCY_REDUCTION.md`）：FastAPI/uvicorn/pytest 等；本轮未改。
- 根 `package.json` 仅 5 个仓库手续脚本（`check:hooks` 等），非前端 workspace。

## 4. 明确不做

- 不删除 `docs/evidence`、`world-client/eval` 证据基线、历史 save-v1..v8 样例（指纹测试依赖）。
- 不删除 `server/tests`、`world-client/test` 任何失败或慢测试来“加速”；不改阈值。
- 不动根目录未跟踪素材图片与 `memory/` 用户数据。
