# PIXEL WORLD ENGINE v2 翻新报告

> 2026-12-17 · 工作区 `D:/project/pixel-world-engine`（main 工作区就地翻新）
> 回滚点：本地 tag `archive/pre-v2-renovation-20261217`（`98955ac`，翻新前 main HEAD）
> 决策记录：`docs/adr/ADR_V2_RENOVATION.md`

## 一句话

**外壳换代、内核守恒**：前端入口 / 样式 / 交互全部重做（命令面板、观测手册、通知栈、深潮汐视觉），
世界与记忆内核的契约抽到独立模块，服务端新增统一信封的 API v2；确定性内核、存档格式、
世界 24 色与全部既有测试语义保持不变。

## 前后对照

| 指标 | 翻新前 | 翻新后 |
| --- | --- | --- |
| `world-client/index.html` | 1650 行（含 1400 行内联 `<style>`） | 264 行（纯结构，样式外链 7 个 CSS 模块） |
| `world-client/src/main.ts` | 356 行（启动 + 读档 + Phaser + 绑定 + 存档 I/O） | 17 行（只调 `app/bootstrap.ts`） |
| 前端新模块 | — | `src/app/` 7 个 + `src/ui/` 3 个（palette / toast / help） + `src/styles/` 7 个 CSS |
| `world/simulation.ts` | 5739 行（契约与实现同文件） | 约 5310 行；契约抽到 `simulation-types.ts`（426 行） |
| UI 源色 | 9 色（深绿玻璃拟态） | 9 色（深潮汐色系，全部只定义在 `src/styles/tokens.css`） |
| CSS 色字面量 | 混有 `rgba(...)` 与未定义变量 `--muted` | 0 个字面量越界：其余一律 `color-mix()`；无未定义变量 |
| 服务端契约 | `/api/*` 各自成形、无版本、无响应模型 | 新增 `/api/v2/*`：统一信封 + Pydantic 模型 + 错误码 + `request_id` |
| 交互入口 | 只有一条神谕输入框 + 顶栏按钮 | 追加 Ctrl+K 命令面板（21 条命令）、`?` 观测手册、右下角通知栈 |

## 架构地图（翻新后）

```
world-client/
├── index.html                  # 语义结构 + <link rel="stylesheet" href="/src/styles/index.css">
├── src/
│   ├── main.ts                 # 入口：bootstrap()
│   ├── app/                    # v2 装配层
│   │   ├── bootstrap.ts        # 读档 → 建世界 → 起 Phaser → 绑面板
│   │   ├── game.ts             # Phaser 实例配置（pixelArt / roundPixels / 2× 缩放）
│   │   ├── world-factory.ts    # 按设定集 + 存档建世界（校验与开工同源）
│   │   ├── panels.ts           # 全部 DOM 面板的绑定清单 + Oracle 视图读取
│   │   ├── commands.ts         # 命令面板内容表（纯数据，不摸 DOM）
│   │   ├── save-io.ts          # 存档导出 / 导入
│   │   └── debug-seed.ts       # ?debug=1&debugPinSeed=n 的确定性 RNG
│   ├── styles/                 # v2 样式体系（层叠顺序见 index.css）
│   │   ├── tokens.css          # UI 9 色 + 派生表面 + 字体 + 层级（唯一允许写色值的文件）
│   │   ├── base.css            # 重置 / 排版 / 控件 / 可访问性
│   │   ├── shell.css           # 顶栏 / 上手指引 / 舞台 / 神谕台 / 纸面 / 维护条
│   │   ├── hud.css             # 时钟头像条 / 小地图 / 世界 overlay / 通知栈
│   │   ├── panels.css          # 镇志 / 日历 / 平行世界对照报 / 村民 / 碑 / 楼 / 调试
│   │   ├── overlays.css        # 命令面板 / 观测手册
│   │   └── responsive.css      # 窄屏折行、舞台内部横向滚动
│   ├── ui/                     # + command-palette.ts / toast.ts / help-sheet.ts；shell.ts 接快捷键
│   ├── world/simulation-types.ts  # 命令表 + SimulationDeps + 记录形状 + 内核常量
│   └── scenes/SandboxScene.ts  # 舞台编排器（本轮不切分，边界见下）
server/
└── api_v2/                     # v2 契约层
    ├── schemas.py              # ApiSuccess / ApiFailure / EventsPage / ServerMetaData ...
    ├── errors.py               # ApiV2Error + 统一异常处理（仅 /api/v2 前缀）
    └── router.py               # /api/v2/{meta,events,world/summary,memory/*,world/intent}
```

### 未切分的大文件（有意保留）

- `world-client/src/scenes/SandboxScene.ts`（约 6.8k 行）：Phaser 舞台编排器。输入、造物模式、
  世界线回溯、室内外切换共享同一批私有字段；机械外移会把耦合变成隐式 `this` 契约。建议后续
  按 `input/`、`creation/`、`worldline/`、`interior/` 四块逐个抽控制器。
- `world-client/src/world/memory/world.ts`（3.7k 行）：记忆世界模型（传播 / 关系 / 地标 / 账本）。
  领域边界清晰但方法互相调用密集；后续可按 `diffuse` / `bonds` / `landmark` 拆 mixin。
- `world-client/src/world/simulation.ts` 的 `Simulation` 类本体（~5.3k 行）。

## 新交互速查

| 操作 | 入口 | 说明 |
| --- | --- | --- |
| Ctrl / Cmd + K | 全局 | 打开神谕命令面板：21 条命令，五组（面板 / 神谕 / 时辰 / 神迹 / 系统）；支持搜索、↑↓、↵、Esc |
| `?` 或顶栏 `?` | 全局 | 观测手册：规则、三步上手、快捷键表、镇志/日历直达 |
| 神谕回执 | 神谕台 + 右下角通知 | `#reply` 主回执不动；同时压一条 toast，最多 3 条，4.2s 自动消失 |
| 顶栏 | 各按钮 | 镇志 / 日历 / 取景 / 命令 / 帮助；激活态为琥珀描边 |
| 窄屏 | ≤1000px | 画布保持 960×640 不缩放，`#stage` 内部横向滚动，页面不横向溢出 |

## 服务端 API v2

信封（成功 / 失败）：

```json
{ "ok": true,  "data": { }, "meta": { "api_version": "2", "server_version": "2.0.0", "request_id": "..." } }
{ "ok": false, "error": { "code": "invalid_request", "message": "…", "details": null }, "meta": { … } }
```

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v2/meta` | 能力发现：`event_count` / `latest_event_id` / `capabilities` / `limits` |
| GET | `/api/v2/events?since=&limit=` | 蛇形游标页：`events / latest_id / has_more / next_since` |
| GET | `/api/v2/world/summary?width=&height=` | 事件日志投影建筑 + 世界尺寸 |
| GET | `/api/v2/memory/entries` | 记忆目录（`entries / count`） |
| GET | `/api/v2/memory/entry?path=&section=&at=` | 记忆全文 |
| POST | `/api/v2/world/intent` | 意图解释；无模型 503 `model_unavailable`，坏请求 422 `invalid_request` |

v1 的 `/api/*` 仍是兼容面（形状逐字节不变，`tests/test_api_v2.py::test_v1_契约不被_v2_升级改动` 钉住）。
`X-Request-Id`（≤64 可打印字符）会透传到 `meta.request_id`，否则服务端生成 16 位十六进制 id。

## 验证读数（2026-12-17，本机）

| 命令 | 读数 |
| --- | --- |
| `cd world-client && npm run check` | 语法 0 处 / 语义 0 处 |
| `cd world-client && npm run build` | 通过（245 modules；`dist/assets/index-*.js` 2.1MB / gzip 593KB — 见遗留） |
| `cd world-client && npm test` | **2797 tests / 2787 pass / 0 fail / 10 skipped**（`PATH` 前置带 FastAPI/uvicorn 的 anaconda `python`）；默认沙箱 `python` 缺 fastapi/uvicorn 时其中 5 条 creation-ledger 集成用例会红（翻新前既有环境差异，非代码回归） |
| `cd world-client && npm run test:meta` | 115 / 115 pass |
| `cd world-client && npm run fixture:check` | 6 条夹具 / 195 项断言 / 6 通过 0 失败 |
| `node scripts/audit-palette.mjs --strict` | world 24 色（引用 840）/ UI 9 色（引用 237）/ 越界 0 / dropped 0，退出码 0 |
| `node scripts/eval-ledger.ts` | 25 条 ok（palette 两条已重录 `script_sha`） |
| `cd server && python -m pytest` | 全绿（含 `tests/test_api_v2.py` 9 条） |
| 浏览器实测（Playwright headless + `vite preview`） | 画布 960×640；Ctrl+K 面板 21 项、过滤「下雨」→ 1 项；帮助面板开合正常；镇志抽屉正常；420px 视口 `scrollWidth == innerWidth == 420`；pageerror 0 |

新增 / 更新的测试：

实拍截图（Playwright headless，`vite preview` + `?art=0`，2026-12-17）：
`docs/evidence/v2-renovation/home.png`（主界面）、`palette.png`（Ctrl+K 命令面板）、
`help.png`（观测手册）、`chronicle.png`（镇志抽屉）、`debug.png`（`?debug=1` 维护条 + 日报/石板）。

- 新增 `world-client/test/command-palette.test.ts`（7 条：过滤排序、命令表完整性、上下文绑定、DOM 开合）。
- 更新 `palette-budget.test.ts` / `mat-pixel-crisp.test.ts` / `creator-landing-hardening.test.ts`：断言对象
  随文件迁到 `src/styles/*.css`、`src/app/game.ts`。
- 更新 `server/tests/test_value_domains.py`：`MiracleKind` 锚点改指 `simulation-types.ts`。
- 新增 `server/tests/test_api_v2.py`（9 条）。

## 遗留与后续

1. `world-client` 的 `creation-ledger-server.integration.test.ts` 会 `spawn('python', ['-m','uvicorn', ...])`：
   默认沙箱 `python` 缺 fastapi/uvicorn 时报 5 条红；把带依赖的 Python（本机 anaconda）放在 `PATH` 最前即
   6/6 通过、全套 2787 pass / 0 fail。不是代码问题。
2. JS 单块 2.1MB 的 Vite 警告仍在（翻新前 1.53MB → 2.1MB，主要来自契约模块并入同一 chunk 后的
   打包变化）；建议后续把 `SandboxScene` 做动态 import 或 `manualChunks` 拆 Phaser。
3. 旧 `/api/*` 客户端调用（events/intent/memory/ledger）尚未迁到 `/api/v2`；v1 先冻结为兼容面，
   逐个迁移后再标 deprecate。
4. `SandboxScene.ts`、`memory/world.ts` 未切分（见上）。

## 回滚

```bash
git checkout archive/pre-v2-renovation-20261217 -- .
# 或整体回到旧 main：
git switch -c pre-v2 archive/pre-v2-renovation-20261217
```