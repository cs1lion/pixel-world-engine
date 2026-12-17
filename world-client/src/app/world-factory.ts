/**
 * 按设定集与存档建世界。
 *
 * **读档的校验与开工的建造必须走这同一个函数。** 落位放不放得进网格，只有真建一次
 * 才知道（`WorldGrid.place()` 是那套规矩的唯一的住处）。校验时另写一套判据，
 * 就是第二份真相：将来 `place()` 多一条不放行的路子，判据不知道，照旧放行，
 * 然后 `buildWorldFromSave()` 抛在顶层——白屏。
 */

import {
  buildLargeWorld,
  buildWorldFromSave,
  LARGE_ALTAR,
  LARGE_WORLD_SPEC,
  type BuiltWorld,
} from '../world/setup.ts';
import { worldForSetting } from '../settings/index.ts';
import type { SettingPack } from '../settings/types.ts';
import type { WorldSave } from '../world/save.ts';

export function buildWorldFor(pack: SettingPack, save: WorldSave | null): BuiltWorld {
  if (!pack.authored) {
    return save === null
      ? buildLargeWorld(pack.blueprints)
      : buildWorldFromSave(save.world.buildings, pack.blueprints, LARGE_WORLD_SPEC, LARGE_ALTAR);
  }
  // 有设定集的图：显式落位与读档重放都归 `buildSettingWorld`，规格和祭坛都在包里。
  return worldForSetting(pack, save === null ? undefined : save.world.buildings);
}