# ADR_V2_RENOVATION：v2 全面翻新（前端装配层 / 样式体系 / 交互 / API v2）

- status: aligned
- verified_at: 2026-12-17
- verified_by: agent（用户「把这个项目彻底翻新重构一遍」：代码架构 + 视觉 HUD + 玩法交互 + 服务端契约，允许破坏性翻新，main 工作区就地改）
- evidence: `world-client/src/app/`, `world-client/src/styles/`, `world-client/src/ui/command-palette.ts`, `world-client/src/ui/toast.ts`, `world-client/src/ui/help-sheet.ts`, `world-client/src/world/simulation-types.ts`, `server/api_v2/`, `server/tests/test_api_v2.py`, `world-client/test/command-palette.test.ts`, `docs/V2_RENOVATION.md`
- 日期：2026-12-17
- 范围：`world-client/`（前端全部）、`server/`（新增 API v2 层）、文档与测试基线
- 回滚点：本地 tag `archive/pre-v2-renovation-20261217`（= main@98955ac）

## 背景

v1 经过多轮叠加（美术参考、世界线沙盘、图集管线、11-11 工作台视觉）之后出现了四处集中债务：

1. **入口与样式巨型化**：`src/main.ts` 356 行把启动、读档、Phaser 配置、14 个面板绑定与存档
   I/O 全堆在一处；`index.html` 1650 行里 1400 行是内联 `<style>`。
2. **视觉语言互相打架**：像素硬投影 → 玻璃拟态圆角 → 工作室磨砂卡片三层规则叠在同一个
   `<style>` 里，后写的规则靠覆盖赢；`--muted` 这类变量甚至没有定义。
3. **核心契约与实现同文件**：`world/simulation.ts` 5739 行，前 600 行是命令表 / 依赖面 /
   内核常量，与 188 个方法的 `Simulation` 类混在一起。
4. **服务端契约不统一**：v1 端点各写各的响应形状（camelCase / snake_case 混用、错误各自
   `{"detail": ...}`、无版本化、无响应模型）。

## 决策

### 1. 前端装配层：`src/app/`

- `main.ts` 只保留 `bootstrap()` 一行调用，成为 17 行的入口。
- 新增 `src/app/` 六个模块：`bootstrap.ts`（启动顺序）、`game.ts`（Phaser 配置）、
  `world-factory.ts`（按设定集/存档建世界）、`panels.ts`（全部面板绑定清单）、
  `commands.ts`（命令面板内容表）、`save-io.ts`（存档导入导出）、`debug-seed.ts`（确定性种子）。
- 原有 `ui/*` 绑定函数零改动，只换装配位置。

### 2. 样式体系：`src/styles/`

- 内联 `<style>` 全部迁出，拆成 7 个文件：`tokens.css` / `base.css` / `shell.css` /
  `hud.css` / `panels.css` / `overlays.css` / `responsive.css`，由 `index.css` 按层叠顺序 `@import`。
- **UI 9 色换代为深潮汐色系**：`#f4ecd8 / #1d1a14 / #9aa69c / #12181a / #5e6f6c / #263330 /
  #e3a13c / #070b0c / #d97757`。源色只在 `tokens.css` 定义，其余文件只允许 `color-mix()` 派生
  （旧文件里散落的 `rgba(36,33,27,...)` 字面量已全部清掉）。世界 24 色与 `--amber` 共享关系不变。
- `audit-palette.mjs` / `palette-budget.test.ts` 的 UI 扫描面从 `index.html <style>` 改为
  `src/styles/*.css`；`eval/ledger.json` 两条 palette 读数已重录（见下）。
- 视觉方向：**深潮汐网格底 + 硬边像素角标 + 琥珀刻度 + 纸面社论排版**。去掉玻璃拟态模糊，
  统一为 2px 硬圆角、阶梯硬投影、像素字标签 + 系统无衬线正文 + 宋体纸面。

### 3. 交互升级

- **神谕命令面板**（`Ctrl/Cmd+K`，`ui/command-palette.ts` + `app/commands.ts`）：
  21 条命令分五组（面板 / 神谕 / 时辰 / 神迹 / 系统），纯函数过滤排序（前缀 > 包含 >
  关键词 > 副标题 > 分组），方向键 + Enter + Esc，点击即执行后关闭。
- **观测手册**（`?` 或顶栏 `?`，`ui/help-sheet.ts`）：规则、三步上手、快捷键表、面板直达。
- **通知栈**（`ui/toast.ts`）：订阅 `Oracle.onResult`，右下角最多 3 条，成功琥珀 / 失败陶土。
- **开场指引**改为四步横条（仍在首次提交神谕或首次点画布后收起，不用计时器）。
- 所有既有 DOM id（93 个被代码引用）原样保留，浏览器回归脚本无需改选择器。

### 4. 内核边界：`simulation-types.ts`

- 把 `Simulation` 的契约块（`WorldCommand` / `SettledCommand` / `SimulationDeps` /
  `NewBuilding` / `DecisionRecord` / `SleepRecord` / `MiracleKind` 与 13 个内核常量，共 426 行）
  抽到 `src/world/simulation-types.ts`；`simulation.ts` 通过 `import` + `export type ... from`
  保持全部公开 API 向后兼容。
- 其余巨型文件（`SandboxScene.ts`、`memory/world.ts`）**本轮不做机械切分**：它们的 6k–7k 行
  方法与私有状态高度耦合，硬切只会把风险搬进渲染/记忆两条主路径。边界改为在
  `docs/V2_RENOVATION.md` 登记，后续按子系统（输入 / 造物 / 回溯 / 室内）逐个迁出。

### 5. 服务端 API v2

- 新增 `server/api_v2/`（`schemas.py` / `errors.py` / `router.py`），`events.api.create_app` 里
  `mount_v2(app)` 挂载；`FastAPI(version="2.0.0")`。
- 统一信封：成功 `{ok: true, data, meta}`，失败 `{ok: false, error: {code, message, details}, meta}`；
  `meta` 带 `api_version / server_version / request_id`（支持 `X-Request-Id` 透传）。
- 端点：`GET /api/v2/meta`、`GET /api/v2/events`（snake_case 游标页）、
  `GET /api/v2/world/summary`、`GET /api/v2/memory/entries|entry`、`POST /api/v2/world/intent`。
- 校验错误在 v2 路径下也走错误信封（`RequestValidationError` handler 按前缀分流）；v1 的
  `/api/*` 全部原样保留为兼容面，响应逐字节不变（`test_v1_契约不被_v2_升级改动` 钉住）。

## 影响

- 前端 `npm run check` 0 错；`npm run build` 通过；`npm test` **2797 tests / 2787 pass / 0 fail /
  10 skipped**（需把带 FastAPI/uvicorn 的 anaconda `python` 放在 `PATH` 最前；默认沙箱 python
  缺依赖时 creation-ledger 集成 5 条红，属环境差异）；`test:meta` 115/115；`fixture:check` 195/195。
- 服务端 `pytest` 全绿（含新增 `tests/test_api_v2.py` 9 条）。
- 浏览器实测（Playwright headless，preview 5299）：画布 960×640、Ctrl+K 命令面板 21 项、
  过滤、帮助面板、镇志抽屉、窄屏 420px 无页面级横向溢出、控制台零 pageerror。
- 8 处旧行号引用（`simulation.ts` 与 `main.ts` 的旧行号）随切分更新为
  新行号 / 新模块符号锚点；`test:meta` 里 audit-references 归零。

## 备选与否决

- **新建 `src/v2/` 平行目录**：否决。会造成两套真相；改为就地翻新 + 用归档 tag 兜底。
- **拆分 `SandboxScene.ts`**：本轮否决，理由见上；后续按子系统迁出。
- **把旧 `/api/*` 端点一次性改形**：否决。客户端仍多处消费 v1 形状；v2 先并存，待客户端逐个
  迁到 v2 后再把 v1 标 deprecate。
- **继续用玻璃拟态 / 圆角 12px**：否决。与像素风舞台冲突，且大量 `backdrop-filter` 在低端机
  上代价高；v2 回到硬边 + 阶梯投影的像素语言。