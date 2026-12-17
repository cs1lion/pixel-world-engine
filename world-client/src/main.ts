/**
 * PIXEL WORLD ENGINE v2 · 入口。
 *
 * 入口只做一件事：调用 `app/bootstrap.ts` 的启动装配。
 * 真正的内容都在 `src/app/`：
 * - `bootstrap.ts`  启动顺序（读档 → 建世界 → 起 Phaser → 绑面板）
 * - `game.ts`       Phaser 实例配置（逻辑分辨率 / pixelArt / 2× 缩放）
 * - `world-factory.ts` 按设定集与存档建世界
 * - `panels.ts`     全部 DOM 面板的装配清单
 * - `commands.ts`   神谕命令面板的内容表
 * - `save-io.ts`    存档手动导出 / 导入
 * - `debug-seed.ts` `?debug=1&debugPinSeed=<n>` 的确定性种子
 */

import { bootstrap } from './app/bootstrap.ts';

bootstrap();