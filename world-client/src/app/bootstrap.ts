/**
 * 启动装配：解析 URL 设定集 → 读档 → 建世界 → 起 Phaser → 绑定全部面板。
 *
 * 顺序是契约的一部分：
 * - 读档必须在建世界 / 起 Phaser 之前，有档按存档 buildings 顺序重放网格；
 * - `SaveStore` 的 `tryBuildWorld` 必须与真正开工用的是同一个 `buildWorldFor`；
 * - 面板在 `game.scene.add(...)` 之后绑定，它们等 `window.Oracle` 挂上即可。
 */

import { SandboxScene } from '../scenes/SandboxScene.ts';
import { SaveStore } from '../ui/save-store.ts';
import { utterancePlaceholder } from '../ui/oracle-panel.ts';
import { selectSetting } from '../settings/index.ts';
import { createGame } from './game.ts';
import { buildWorldFor } from './world-factory.ts';
import { installDebugSeed } from './debug-seed.ts';
import { bindPanels } from './panels.ts';

export function bootstrap(): void {
  installDebugSeed(window.location.search);

  // 读档必须在建世界/起 Phaser 之前：有档按存档 buildings 顺序重放网格（ADR_SAVE §1.2）。
  const saveNotices: string[] = [];
  const pack = selectSetting(window.location.search);
  const saveStore = new SaveStore({
    storageKey: pack.saveKey,
    // 世界多大：读档时按它查「坐标在不在世界里」。递的是这一套设定集的 grid——
    // 一份从别的地图搬过来的存档，坐标在这张图上越界，那也是越界。
    bounds: { width: pack.grid.width, height: pack.grid.height },
    // 落位放不放得进网格：也在这儿查，同样是真建一次。不查的话 `buildWorldFor`
    // 抛的 `WorldSetupError` 在模块顶层没有人接——页面一片空白，只留一条 console
    // 错误，玩家连「存档有问题」都看不见。递进来的就是下面开工要用的那个函数，
    // 所以检查的与建造的不可能是两套。
    tryBuildWorld: (save) => {
      try {
        buildWorldFor(pack, save);
        return null;
      } catch (error) {
        return error instanceof Error ? error.message : String(error);
      }
    },
    onWarning: (message) => saveNotices.push(message),
  });
  const loadedSave = saveStore.read();

  document.title = `${pack.name} · 像素世界`;
  const worldTitle = document.querySelector<HTMLElement>('#world-title');
  if (worldTitle !== null) worldTitle.textContent = pack.name;
  const brand = document.querySelector<HTMLElement>('#topbar .brand');
  if (brand !== null) brand.textContent = pack.name;
  const world = buildWorldFor(pack, loadedSave.ok ? loadedSave.save : null);

  /**
   * 输入框里的例子必须在这张图上真能办到。
   *
   * `index.html` 写死的是「建一间工坊」——那是莞尔镇的模板。灯潮界没有工坊，
   * 照抄这句就是给用户一个注定被拒的例子。
   *
   * **一个都没剩下的时候不能就不管了。** 世界拒绝「同一种铺子建第二栋」，
   * 所以每种铺子都落位之后这张图上一栋新楼也建不出来；这时留着的那个例子
   * 仍然是「建一间工坊」，比原来更糟——它连模板名都不是这张图上的。
   * 换成一个不靠建造也能办的例子。
   *
   * 喂给 `utterancePlaceholder` 的是**建成之后的世界**（读档时是存档里那批楼），
   * 不是包里的静态声明。
   */
  const utterance = document.querySelector<HTMLInputElement>('#utterance');
  if (utterance !== null) {
    utterance.placeholder = utterancePlaceholder(
      pack.blueprints,
      new Set(world.buildings.map((building) => building.prefabId)),
    );
  }

  const game = createGame();
  // 场景配置要等 Game 建好之后才能 add：payload 在 init 里读。
  game.scene.add('SandboxScene', SandboxScene, true, {
    world,
    blueprints: pack.blueprints,
    villagerName: pack.villagers[0]?.name ?? '莞尔',
    pack,
    saveStore,
    save: loadedSave.ok ? loadedSave.save : null,
    saveNotice: loadedSave.ok ? saveNotices[0] ?? null : loadedSave.message,
  });

  // 按钮等场景 create() 挂上 window.Oracle；期间点击直接忽略。
  bindPanels({ saveStore });
}