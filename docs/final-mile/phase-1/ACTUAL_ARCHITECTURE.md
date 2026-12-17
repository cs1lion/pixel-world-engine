# Phase 1 — 真实架构（ACTUAL_ARCHITECTURE）

- **审计基线**：仓库 `D:\project\pixel-world-engine` · 分支 `main` · HEAD `98955ac81c8032280ba74540a3298164c18669ed`（`98955ac`）
- **工作树状态**：dirty —— 包含 v2 翻新全部未提交改动（`world-client/src/app/`、`src/styles/`、`ui/command-palette.ts|toast.ts|help-sheet.ts`、`world/simulation-types.ts`、`server/api_v2/`、新测试、文档与截图）；本地回滚 tag `archive/pre-v2-renovation-20261217` 指向同一提交 `98955ac`
- **本地环境**：Windows NT 10.0.26300.0 · AMD Ryzen 7 8845H · 31.31 GB RAM · Node `v22.23.2` · npm `10.9.8` · Python `3.12.4`（anaconda）· git `2.56.1.windows.2`
- **代码规模（本次实测）**：
  - `world-client/src`：264 文件 / 80,689 行（ts/tsx/css/html）
  - 测试：350 个 `.test.ts` / 71,265 行（顶层 336、meta 11、nightly 3）
  - `server/`（不含 tests）：48 个 `.py` / 9,446 行；`server/tests`：25 文件 / 8,084 行 / 494 个 test 函数
  - `world-client/scripts`：117 文件 / 36,798 行；根 `scripts/`：6 文件 / 1,809 行
  - 全部 `docs/` Markdown：130 文件 / 26,481 行

## 1. 系统是什么（真实组成）

```
浏览器（world-client/，TypeScript + Vite 8 + Phaser 4.2.1）
├── index.html            语义结构 + 外链 src/styles/index.css（v2：1650→约 264 行）
├── src/main.ts           17 行入口，仅调用 app/bootstrap
├── src/app/              v2 装配层：bootstrap / game / world-factory / panels / commands / save-io / debug-seed（7 文件）
├── src/styles/           v2 样式体系：tokens(9 色唯一源) / base / shell / hud / panels / overlays / responsive + index
├── src/world/            确定性模拟内核（132 文件 / 39,763 行）：simulation.ts、simulation-types.ts、save.ts、setup.ts、memory/、creator/、villager 等；不依赖 Phaser API
├── src/render/           Phaser 4 渲染（67 文件 / 17,060 行）：瓦片、建筑、村民、光层、art1 图集、位图素材
├── src/scenes/           SandboxScene.ts（约 6.5–6.8k 行，舞台编排器）、另一场景
├── src/ui/               DOM 覆盖层（24 文件 / 6,102 行）：镇志、日历、神谕、单位面板、命令面板、toast、帮助手册
├── src/settings/ 设定集（莞尔镇 / 灯潮界）  src/trace/ 轨迹录制回放  src/creator/ 账本  src/audio/ 动画
└── public/assets/        离线生成的位图素材与 manifest（72 件）

Node/Python 服务端（server/，FastAPI）
├── events/               事件日志、API /api/*（v1 兼容面）与 create_app
├── api_v2/               v2 契约层（v2 新增）：schemas.py / errors.py / router.py，统一信封 + request_id
├── rules/                命令 Schema 与白名单规则校验
├── oracle/               LLM 网关与结构化造物主接口（无模型可离线）
├── memory/               记忆落盘、证据核对、每日快照
├── creation_ledger/      造物账本
├── compiler/             WorldBundle v1 契约 / Lore-to-World 编译器
├── art/                  生图素材管线（抠底 / 裁边 / 缩放 / 清单）
└── scripts/              素材生成 / 实验 / 审计脚本

数据与评测
├── data/creation-ledger/ 账本数据
├── memory/               Markdown + YAML frontmatter 记忆样例（9 文件）
├── eval/ledger.json      25 条已量评测读数（未量写 not_measured，不填 0）
└── world-client/eval/, docs/evidence/（579 文件 / ~41MB 截图与基线）
```

## 2. 核心设计支柱（README/SPEC 宣称 vs 真实实现）

| 宣称 | 实现位置 | 状态 |
| --- | --- | --- |
| 无模型依赖的确定性模拟：固定步长、拔掉 LLM 照常运转 | `world-client/src/world/simulation.ts`、`setup.ts`、`save.ts`；服务端不参与逐帧模拟 | 实现 + 单测覆盖；有确定性回放性质测试（见 `replay-property.test.ts`），但**同总时长不同拆帧会分叉**（已知缺口） |
| 白名单 Schema 约束的 Agent 生成 + 外环熔断 | `server/rules/`、`server/oracle/`、`world-client/src/world/creator/`（engine/fuse/schema/ledger/metrics） | 实现 + 大量测试（creator 25 文件、规则 47 tests）；`metrics.ts` 无生产调用方（OPEN_ISSUES A3/B6） |
| Markdown + YAML Frontmatter 三道关记忆时间线 | `server/memory/`、`memory/`、`world-client/src/world/memory/` | 实现 + memory 相关测试 39 文件；30 日浸泡 BUG-5 事实原句仍约 60% 缺失 |
| 服务端 API v2 统一信封（v2 新增） | `server/api_v2/{schemas,errors,router}.py` 挂载于 `events.api.create_app`；v1 `/api/*` 冻结兼容 | 实现 + `server/tests/test_api_v2.py` 9 条 + v1 契约测试 |
| v2 前端装配层/样式/交互翻新 | `src/app/*`、`src/styles/*`、`src/ui/{command-palette,toast,help-sheet}.ts` | 实现 + 全量测试 + Playwright 实测（记录于 `docs/V2_RENOVATION.md`） |
| 拔掉 LLM 服务端照常运转 | 模拟内核纯函数/类，无网络依赖 | 单测可离线跑通；未做“断网浏览器整轮”实测（列为 USER_EXECUTION_TASKS） |

## 3. 实际与文档的已知差异（DRIFT）

1. **README 徽章 `Tests 240+ Passing`** 与实测 2,797 tests 不一致（旧徽章，低优先）。
2. **`docs/V2_RENOVATION.md` 行号数字**：记录 `index.html` 264 行 / `main.ts` 17 行；按本次 `split('\n')` 统计 `main.ts` 17 行、`index.html` 约 264 行（空白行统计口径差异导致 Measure-Object 显示略小），`simulation.ts` 当前 5,348 行（文档写约 5,310，含 v2 未提交改动演进）。
3. **OPEN_ISSUES A3/B6**：`world-client/src/world/creator/metrics.ts`、`synthesizer.ts` 无生产调用方（读代码易误认为生效规则）。
4. **OPEN_ISSUES B3**：`worldChangeVersion` 是死字段（恒 0）。
5. **OPEN_ISSUES E1**：`window.Oracle` 无条件挂载，生产同样可达（调试面暴露）。
6. **工作树未提交**：v2 翻新尚未 commit/PR；HEAD 的 `98955ac` 仍是翻新前代码。
