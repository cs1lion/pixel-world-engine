/** Phaser 游戏实例的构造：逻辑分辨率 30×20 格 ×16px，固定 2 倍放大。 */

import Phaser from 'phaser';
import { TILE_PX } from '../world/setup.ts';
import { paletteFor } from '../world/theme.ts';

/** 画布尺寸：只显示世界的一小块，靠相机移动看其余部分。 */
export const VIEW_WIDTH = 30 * TILE_PX;
export const VIEW_HEIGHT = 20 * TILE_PX;

export function createGame(): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'app',
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT,
    backgroundColor: paletteFor().ink,
    pixelArt: true,
    roundPixels: true,
    // 逻辑分辨率保持 480×320（30×20 格 ×16px），只放大画布显示尺寸。非整数缩放会让像素边缘渗色，
    // 所以固定 2 倍，不跟随窗口。
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: 2,
      autoCenter: Phaser.Scale.CENTER_HORIZONTALLY,
    },
    scene: [],
  });
}