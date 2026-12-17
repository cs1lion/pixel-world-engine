# UI/UX 升级证据：世界优先观测台（2026-12-17）

来源：`feat/uiux-world-first`，基于 `main@640a973`。

## 截图

| 文件 | 视口 | 说明 |
| --- | --- | --- |
| `home.png` | 1280×900 | 升级后的默认首页：单行顶栏、画布顶到首屏、左下角可收起上手指引浮卡、底部神谕坞（状态行 + 主输入 + 快捷神谕 + 回执）、画布底部居中的取景/沉浸胶囊 |
| `immersive.png` | 1280×900 | 沉浸模式静止态：只留居中画布与右上角「退出沉浸 Esc」 |
| `mobile.png` | 390×844 | 窄屏布局：顶栏动作自动折行、上手指引浮卡移到画布上方可关闭、神谕坞吸底、页面无横向溢出 |

## 关键读数（本地实测）

- 顶栏高度：升级前 94.84px（世界切换/全员大模型被挤到第二行）→ 升级后 52.34px（单行三栏）。
- 画布起始纵坐标：170.84px → 76.34px（上手指引不再占文档流，改为画布内浮层）。
- 1280×900 视口：主画布 + 状态行 + 神谕坞全部落在首屏内（神谕坞底边约 879px）。
- 390px 视口：`documentElement.scrollWidth = 390`，无横向溢出。
- 快捷神谕「下雨」实测：点击后 `#reply` 回执「雨落下来了。」。
- 沉浸模式：`I` / 按钮进入，`Esc` 退出；`body.immersive` 下仅留画布与退出胶囊。

## 验证

- `npm run check`：语法 0 / 语义 0。
- `npm run build`：0 告警。
- `npm test`：2797 tests / 2787 pass / 0 fail / 10 skipped。
- `npm run test:meta`：115/115；`npm run audit:docs` 全绿（含 `palette-budget.test.ts` UI 9 色硬预算）。
- `node scripts/check-interact.mjs`：33/33 通过（升级后 preview 实测）。
- `node scripts/check-oracle-e2e.mjs`：10/10 通过。
- `npm run test:buttons`（dev-live）：两张图共 87 个按钮，0 个一句话都不说，退出码 0。