# Phase 3 — 依赖精简评估（DEPENDENCY_REDUCTION）

- **基线**：`main @ 98955ac` + v2 工作树；本轮未修改任何 `package.json` / `requirements.txt` / lock 文件。

## 1. 前端依赖（`world-client/package.json`）

| 类型 | 依赖 | 版本 | 使用证据 | 结论 |
| --- | --- | --- | --- | --- |
| runtime | `phaser` | `4.2.1` | `src/render`、`src/scenes/SandboxScene.ts` 等 67+ 文件引用 | 必需；**不可删**。升级需单独 ADR（`docs/OPEN_ISSUES` F1/F2 记载 Phaser 4 升级遗留） |
| dev | `@playwright/test` | `^1.61.1` | `world-client/scripts/check-*.mjs`、`smoke.mjs` 等浏览器脚本 | 必需（浏览器 lane） |
| dev | `@types/node` | `^24.19.2` | 类型声明（隐式） | 保留 |
| dev | `typescript` | `5.9.3` | `scripts/check-types.ts` 等工具链 | 保留 |
| dev | `vite` | `8.3.4` | dev/build 工具链 | 保留 |

- **可删 runtime 依赖**：**0**。前端 runtime 只有 Phaser 一个，已最小化。

## 2. 根依赖治理

- 根 `package.json` 仅声明 5 个仓库手续脚本（`check:hooks`、`audit:orphan-gates`、`worktrees:audit`、`ci:attempt1`、`audit:branches`），无 dependencies 字段（纯脚本入口）。
- 无 `pnpm-workspace`/多包锁文件漂移问题；前端为单包 `world-client`。

## 3. 服务端依赖（`server/requirements.txt`，静态查看）

- 运行期：FastAPI / uvicorn / httpx / pydantic 等（与 `server/tests` 25 文件 494 test 函数对应）；测试期：pytest 等（anaconda Python 3.12.4 环境运行通过）。
- 本轮未做逐条 import 扫描（无改动需求）；建议后续用 `pipreqs`/import 静态扫描核对 `requirements.txt` 是否有未使用包（列入 P3-B5 附录）。**当前不建议改动**，避免破坏 pytest 环境。

## 4. 内部重复代码/依赖方向

- 前端：`world/` 不依赖 Phaser（模拟内核独立），`render/` 依赖 Phaser；v2 `app/` 作为装配层依赖两边；`simulation-types.ts` 成为契约真源（`simulation.ts` re-export）。
- 服务端：`api_v2` 依赖 `events`（EventLog/Writer）与既有 memory/oracle；v1 `/api/*` 保持冻结，无反向依赖。
- 精确重复文件仅 3 个空 `__init__.py`（不构成维护成本）。

## 5. 结论

依赖面无冗余可删；精简重点在未接线模块、巨型文件与一次性脚本（见 `REDUCTION_CANDIDATES.md`），而非 npm/pip 依赖树。
