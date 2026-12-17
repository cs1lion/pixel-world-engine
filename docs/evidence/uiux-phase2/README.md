# UI/UX 升级证据 第二阶段：统一右侧观测抽屉 + 观测工作台（2026-12-17）

来源：`feat/uiux-phase2`，基于 `main@a220576`。

## 截图

| 文件 | 视口 | 说明 |
| --- | --- | --- |
| `workbench.png` | 1280×900 | 观测工作台展开：左侧只读侧栏显示时辰/天气摘要、居民列表（点行镜头跟随并打开右侧居民视图）、在手任务、世界快照与镇志/日历/手册快捷入口；画布与神谕坞为侧栏让位，不相互遮挡 |
| `drawer.png` | 1280×900 | 统一右侧观测抽屉（居民视图）：外壳标签栏「观测 · 镇志 / 日历 / 居民 · 关闭」，同一时刻只展示一个视图；上下文视图（居民/楼/碑）仅在激活时出现在标签栏 |

## 实现要点

- `src/ui/obs-drawer.ts`：监听五个既有面板（`#chronicle` / `#daycard` / `#villager-panel` / `#building-panel` / `#stele-panel`）的 `hidden` 变化，不改各模块状态机；外壳显隐、标签 `aria-selected`/`disabled` 与「只留最后打开的一个」由它统一收敛。
- 外壳头部提供常驻「镇志 / 日历」标签与统一「关闭」按钮；旧面板内部关闭钮保留 DOM 与 `.click()` 语义（供测试与 resetPanels 使用），仅视觉收起。
- 镇志原有「贴左 / 贴右 / 还原 + 拖边调宽」保留：外壳通过 `:has(#chronicle.docked)` 变成整列停靠栏，`body.dock-left/right` 仍让画布让位。
- 窄屏（≤720px）观测抽屉改为底部抽屉，避免与吸底神谕坞叠压。
- `src/ui/workbench-rail.ts`：默认收起的左侧只读工作台；`W` 键、画布底部「工作台」按钮、命令面板「切换观测工作台」（第 23 条命令）三处同一路径。数据只读 `window.Oracle.view()` 与 `onStatus`；居民行点击调用 `lookAtVillager`（镜头跟随 + 右侧抽屉居民视图）；快捷入口复用 `#chronicle-open` / `#daycard-open` / `#help-open`。
- `tokens.css` UI 9 色硬预算保持不变；新增样式全部使用既有变量与 `color-mix()` 派生。

## 实测读数

- 1280×900 工作台展开：侧栏 `x=12..242`（宽 230），画布 `x=280.5..1243.5`，间距 38.5px；`W` 收起后画布回到 `x=158.5..1121.5`。
- 标签切换：点「日历」→ `#chronicle.hidden=true`、`#daycard.hidden=false`、抽屉保持可见；点「关闭」→ 五个视图全部隐藏、外壳 `hidden=true`。
- 点击工作台居民行：右侧抽屉打开并选中「居民」标签，显示对应角色与「派活 / 给一盏灯 / 问一句」动作条。

## 验证

- `npm run check`：语法 0 / 语义 0；`npm run build`：0 告警。
- `npm test`：2797 tests / 2787 pass / 0 fail / 10 skipped；`npm run test:meta`：115/115；`npm run audit:docs` 全绿。
- `node scripts/check-interact.mjs`：33/33 通过。
- `node scripts/check-oracle-e2e.mjs`：10/10 通过。
- `npm run test:buttons`（dev-live）：两张图共 89 个按钮，0 个一句话都不说，退出码 0。