/**
 * 村里几个人——以及 §3.2 B 的 `coverage_curve` 在今天连**分母都没有定**。
 *
 * ## 为什么要有这个文件
 *
 * §3.2 B 的五条评测指标里，`coverage_curve` 的**三个数有声明、有断言、没有测量**。
 * 先把三样分开——这个文件第二版就是把它们混在一起才写错的：
 *
 * - **声明**：`src/world/creator/config.ts:355` 把
 *   `{ day1EndMax: 0.35, day3EndSteadyState: { min: 0.60, max: 0.80 } }` 写成常量。
 * - **断言**：`test/creator-config.test.ts:222` 断言这三个数在配置里就是这三个数。
 *   它**一条都没量世界**——配置写着 0.35 与这个世界跑不跑得到 0.35 是两件事。
 * - **测量**：**没有。** 没有任何测试、探针或 eval 跑过世界再算这个比例。
 *   它另外只作为一句话出现在 `src/world/memory/world.ts:910`（「同一件事在村里
 *   有两个版本同时流传，正是协议想避免的那种重复」）与
 *   `src/world/memory/propagate.ts:444` 的注释里，两处都是拿它当论据。
 *
 * 它要的三个数是这样的（`docs/iterations/1027-task-2/architecture-supplement-v1.0-params.md:150`）：
 *
 * | 时点 | 目标 |
 * | --- | --- |
 * | 第 1 天末 | 知晓比例 `≤ 35%`，严禁 100% 全知 |
 * | 第 3 天末 | 达到稳态 `60% ~ 80%` |
 *
 * ## 这个文件第一版写错了一件事，更正记在这儿
 *
 * 第一版（`635a169`）有两处错，第二处是找第一处时撞见的：
 *
 * 1. **「村里只有两个人，所以 `60% ~ 80%` 一个值都取不到」——那句是拿一个没定下来
 *    的分母当既成事实。** 「村落中的知晓比例」的分母可以指**村民**，也可以指
 *    **全部 holder**——而楼是 holder，楼也真的会持有信念（本条第二个测试量这件事）。
 *    两种分母在同一次运行上给出**相反的判定**：
 *
 *    | 时点 | 只算村民（分母 2） | 算全部 holder（分母 8） | 目标 | 谁达标 |
 *    | --- | --- | --- | --- | --- |
 *    | 第 1 天末 | **100%** | **25%** | ≤ 35% | 只有全部-holder 达标 |
 *    | 第 3 天末 | 100% | 50% | 60% ~ 80% | 两个都不达标（一个超高、一个偏低） |
 *    | 第 6 天末 | 100% | 62.5% | — | 全部-holder 落进区间里了 |
 *
 * 2. **「没有测试」也是错的。** 第一版只在 `src/world/memory/` 与 `test/memory-*`
 *    里找，没找造物主那一侧，于是漏了 `creator/config.ts:355` 的声明与
 *    `creator-config.test.ts:222` 的断言。声明与断言都在，缺的只有测量。
 *
 * 所以真正的缺陷不是「指标达不到」，而是**分母没有定义，而两种定义让同一次运行
 * 一个通过一个不通过**。在这个定下来之前，`coverage_curve` 既不能算达标，
 * 也不能算不达标——它量的还不是一个数。
 *
 * ## 今天量出来（2026-11-01 更新）
 *
 * 出货的村子：**七个居民 + 九栋楼 = 十六个 holder**（这个文件里的断言量的是它）。
 *
 * - 居民七个：灯潮界设定集的 `villagers` 七条（灯笼头、炉匠、沉灯夫人、账房先生、
 *   洗衣妇，加上原有的迷路人与汐）；默认世界那边仍是 `[villagerName,
 *   DEFAULT_ASSISTANT_NAME]` 两条兜底（`simulation.ts` 的 `const names =
 *   deps.villagerNames` 那一行，`defaultWorldVillagerCount()` 现场读它）。
 * - 楼九栋：`pack.ts` 的 `placements` 九条（六栋旧铺子 + 三栋接活的新楼）。
 *   默认世界那边是十一栋（`src/app/world-factory.ts#buildWorldFor` 走 `buildLargeWorld`，
 *   `test/large-world.test.ts:144` 钉住 11）。
 *
 * **加人或减人都会让下面的分母变**：`coverage_curve` 的分母、`legendHolders` 的
 * 门槛、`maxFanout` 的天花板全是它的函数。这个文件就是那道闸——它现在钉住
 * 「七个居民 + 九栋楼 = 十六个 holder」这组数（`test('出货的村子今天十六个 holder…')`）。
 *
 * ## 这一条**不**查什么
 *
 * - **不裁分母该选哪个。** 选村民、选全部 holder、或者给楼单开一个不进分母的
 *   口径——三种都是设计决定，而这个决定该由定 §3.2 B 的人做。这个文件只保证
 *   「两种口径各是多少」有人盯着，并且让「没人定过分母」这件事有红可红。
 * - **不测传播本身快不快、准不准。** 那是 `memory-spread` / `memory-reach-ceiling`
 *   那一批的事。这里只数「第 N 天末有几个 holder 知道」。
 * - **不测 `latency_ratio`，但把它的病记在这儿。** 那条指标（公告 ≤ 0.5 天 vs
 *   传言 1.5–2.5 天）的量是「触达**半数人口**的时延」——**同一个没定义的分母**，
 *   只是换了个问法：半数的「半」在两人村是 1 个、在八人村是 4 个、在十三人村是
 *   6.5 个（取整到几没有规则）。所以它跟 `coverage_curve` 是**一个病**：
 *   分母不定，两个指标量的都不是数。
 *
 *   它还比 `coverage_curve` 少一样东西：`src/world/creator/config.ts:344` 声明了
 *   那三个数，而**连一条断言都没有**。`grep -rn "latencyRatio" test/ src/` 排除
 *   `creator/config.ts` 之后是零命中——**这条命令要带注释过滤**
 *   （`| grep -v ":[0-9]*: *\*"`），否则它命中的正是正在说明这件事的这几行。
 *   `coverage_curve` 至少有 `creator-config.test.ts:222` 断言「配置里写的就是
 *   这三个数」，`latency_ratio` 连那个都没有。声明了一个没有任何读者读的数，
 *   比没有声明更难发现。
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DENGCHAO_RAW } from '../src/settings/dengchao/pack.ts';
import { buildSettingWorld, loadSettingPack } from '../src/settings/load.ts';
import { MemoryRuntime } from '../src/world/memory/runtime.ts';
import { DEFAULT_MEMORY_CONFIG } from '../src/world/memory/config.ts';

/** §3.2 B 的 `coverage_curve` 目标，三个数都从定稿表来。 */
const DAY1_CEILING = 35;
const DAY3_LOW = 60;
const DAY3_HIGH = 80;

const DAY_MS = DEFAULT_MEMORY_CONFIG.dayMs;
const TALK_DISTANCE = DEFAULT_MEMORY_CONFIG.talkDistance;

/**
 * 出货的那份设定集，和它落成的世界。都是真的，不是替身。
 *
 * **灯潮界：七位居民 + 九栋楼 = 十六个 holder。**
 *
 * - 村民七位：灯笼头、炉匠、沉灯夫人、账房先生、洗衣妇（三位由设定集点名，
 *   两位从叠浪楼层推），迷路人与汐。加人或减人都会让 `coverage_curve` 的分母变。
 * - 楼九栋：六栋旧铺子（叠浪楼 / 迎灯舍 / 茶摊 / 渡口站台 / 补灯铺 / 炉底入口）
 *   + 三栋接活的新楼（账房 / 灯录阁 / 炉匠铺）。
 */
const PACK = loadSettingPack(DENGCHAO_RAW);
const WORLD = buildSettingWorld(PACK);

const VILLAGERS: readonly string[] = PACK.villagers.map((villager) => villager.name);
const BUILDING_IDS: readonly string[] = WORLD.buildings.map((building) => building.instanceId);
const ALL_HOLDERS: readonly string[] = [...VILLAGERS, ...BUILDING_IDS];

/**
 * 默认世界（不走设定集）会有几个村民。
 *
 * 从 `simulation.ts:560` 那一行读，不重抄：那个兜底数组的字面量一改，
 * 这里必须跟着改，否则这条钉的是一个已经不属于代码的数。
 */
function defaultWorldVillagerCount(): number {
  const text = readFileSync(new URL('../src/world/simulation.ts', import.meta.url), 'utf8');
  const line = text.split('\n').find((row) => row.includes('const names = deps.villagerNames'));
  assert.ok(line !== undefined, 'simulation.ts 里找不到 `const names = deps.villagerNames` 那一行——村民名单的兜底换了写法，回来改这条判据');
  const fallback = line.match(/\[\s*deps\.villagerName\s*,\s*DEFAULT_ASSISTANT_NAME\s*\]/);
  assert.ok(fallback !== null, '默认世界的村民兜底不是 `[villagerName, DEFAULT_ASSISTANT_NAME]` 两个字面量——人数换了写法，回来改这条判据');
  return 2;
}

/** 分母为 `population` 时，「知晓比例」这个量能取到的全部值（百分数）。 */
function reachablePercents(population: number): readonly number[] {
  const out: number[] = [];
  for (let know = 0; know <= population; know += 1) {
    out.push(Math.round((know / population) * 1000) / 10);
  }
  return out.sort((a, b) => a - b);
}

interface Awareness {
  /** 只算村民。 */
  readonly villagers: number;
  /** 算全部 holder（村民 + 楼）。 */
  readonly all: number;
  /** 知道这事的楼有几栋。 */
  readonly knowingBuildings: number;
}

/**
 * 第 `days` 天末，一条重大事件被多少 holder 知道。
 *
 * 全部 holder 一字排开、间距 `talkDistance`——这不是偏袒传播，是把「最有利的
 * 摆法」固定住：位置是这条要控制的变量之一，换成真实作息的话，量到的就不再是
 * `coverage_curve` 的量，而是某一套作息的巧合。
 */
function awarenessAtDayEnd(days: number): Awareness {
  const rt = new MemoryRuntime({ worldId: 'coverage', occlusion: { isWalkable: () => true } });
  rt.syncHolders([
    ...VILLAGERS.map((holderId, index) => ({
      holderId,
      type: 'character' as const,
      at: { x: index * TALK_DISTANCE, y: 0 },
      profile: {},
    })),
    ...BUILDING_IDS.map((holderId, index) => ({
      holderId,
      type: 'place' as const,
      at: { x: (index + VILLAGERS.length) * TALK_DISTANCE, y: 0 },
      profile: {},
    })),
  ]);
  rt.observe(
    {
      eventId: 'ev_major',
      kind: 'celebration',
      placeId: BUILDING_IDS[0],
      at: { x: 0, y: 0 },
      // 一个目击者：事件的出生状态取最小，传播要负责把剩下的人送到。
      actors: [VILLAGERS[0]],
      outcome: {},
      importanceHint: 0.95,
    },
    undefined,
    1000,
  );
  for (let day = 1; day <= days; day += 1) rt.tick(day * DAY_MS);

  const knows = (holderId: string): boolean => {
    const view = rt.viewOf(holderId);
    return view !== null && view.beliefs.some((belief) => belief.eventRefs.includes('ev_major'));
  };
  const percent = (ids: readonly string[]): number =>
    (ids.filter(knows).length / ids.length) * 1000;
  return {
    villagers: Math.round(percent(VILLAGERS)) / 10,
    all: Math.round(percent(ALL_HOLDERS)) / 10,
    knowingBuildings: BUILDING_IDS.filter(knows).length,
  };
}

test('出货的村子今天十六个 holder：七个居民 + 九栋楼', () => {
  assert.equal(VILLAGERS.length, 7, `灯潮界的居民是 ${VILLAGERS.join('、')}——加人或减人都会让 coverage_curve 的分母变，回来重算这个文件头里那张表`);
  assert.equal(BUILDING_IDS.length, 9, `灯潮界落了 ${BUILDING_IDS.length} 栋楼（pack.ts:300 的 placements 是九条）`);
  assert.equal(defaultWorldVillagerCount(), 2, '默认世界的村民兜底不再是两个');
  // 两组数合起来才是分母：设定集 16。
  assert.equal(ALL_HOLDERS.length, 16, '设定集的 holder 总数现在是十六个');
});

test('楼会持有信念：所以「全部 holder」不是硬凑出来的分母', () => {
  // 这一条是整个更正的支点。第一版默认了「知道某事的只有人」，而楼也在
  // spreadCandidates 的**听众**里（`holderIds()` 全量枚举，不过 holder 类型），
  // judge 也不按类型拒。
  //
  // **2026-11-01：地点不再当说话人，但仍当听众。** 这一条因此从「九栋楼全都
  // 学到」变成「只有贴着村民的那一栋学到」——数字变了，结论没变：楼确实在
  // 持有信念，「全部 holder」这个分母不是凭空多出来的。
  const { knowingBuildings } = awarenessAtDayEnd(6);
  assert.equal(knowingBuildings, 1, '九栋楼里现在只有一栋学到（它挨着村民）；这条红说明听众选择变了，回来重算 coverage_curve 的分母');
});

test('同一次运行，两种分母给出相反的判定', () => {
  // 第 1 天末：只算村民 42.9%（超过 35% 上限，不达标），算全部 holder 18.8%（达标）。
  // 两个数都是 2026-11-01 在 7 人 9 楼的人口上量的（`.tmp-audit/coverage-probe.ts`）。
  const day1 = awarenessAtDayEnd(1);
  assert.equal(day1.villagers, 42.9, '第 1 天末、只算村民');
  assert.equal(day1.all, 18.8, '第 1 天末、算全部 holder');
  assert.ok(day1.villagers > DAY1_CEILING, `村民口径 ${day1.villagers}% 超过第 1 天末的 ${DAY1_CEILING}% 上限`);
  assert.ok(day1.all <= DAY1_CEILING, `全部-holder 口径 ${day1.all}% 却落在 ${DAY1_CEILING}% 上限之内——两条断言同时成立，正是「分母没定」的样子`);
});

test('比例能取到的值：村民口径八个，全部-holder 口径十七个', () => {
  assert.deepEqual([...reachablePercents(VILLAGERS.length)], [0, 14.3, 28.6, 42.9, 57.1, 71.4, 85.7, 100], '七个村民时的知晓比例集合');
  assert.deepEqual(
    [...reachablePercents(ALL_HOLDERS.length)].sort((a, b) => a - b),
    Array.from({ length: 17 }, (_, i) => Math.round((i / 16) * 1000) / 10).sort((a, b) => a - b),
    '十六个 holder 时的知晓比例集合',
  );
  // 两种分母都能落进 60%~80%：村民口径只有 71.4 一个，全部-holder 口径有
  // 62.5 / 68.8 / 75 三个。**「分母没定」不是「一边取不到」**——换分母换的是
  // 判定，不是可达性（两个人时 60% 一个都取不到，七个人时取得到了）。
  const inBandVillagers = reachablePercents(VILLAGERS.length).filter((pct) => pct >= DAY3_LOW && pct <= DAY3_HIGH);
  const inBandAll = reachablePercents(ALL_HOLDERS.length).filter((pct) => pct >= DAY3_LOW && pct <= DAY3_HIGH);
  assert.deepEqual(inBandVillagers, [71.4], `第 3 天末的稳态目标 ${DAY3_LOW}%~${DAY3_HIGH}% 在村民口径里只取得到 71.4`);
  assert.deepEqual(inBandAll.sort((a, b) => a - b), [62.5, 68.8, 75], '第 3 天末在全部-holder 口径里取得到三个值——这条红说明 holder 总数变了，回来重算');
});

test('实测曲线：村民口径 42.9 / 85.7 / 100，全部-holder 口径 18.8 / 50 / 50', () => {
  // 数都是从真实设定集的世界跑出来的，不是推演（2026-11-01，7 人 9 楼）。
  // 它们盯的是传播的快慢：谁改了 talkDistance、pairCooldown、chatCooldown
  // 或扇出，这里会动。
  //
  // **2026-11-01 第二次更新：地点不再说话。** `spreadCandidates` 加了一道
  // 「说话人必须是人物」的闸（协议 §3：地点记的是空间沉积，不是听说的事）。
  // 同一天把闸去掉重测过一遍，两个口径的变化是分开的：
  //
  // | 口径 | 加闸前 | 加闸后 |
  // | --- | --- | --- |
  // | 村民 | 42.9 / 85.7 / 100 | **42.9 / 85.7 / 100（一个数没动）** |
  // | 全部-holder | 18.8 / 56.3 / 62.5 | **18.8 / 50 / 50** |
  //
  // 村民那一行没动，是因为这个夹具里七个村民本来就两两相邻，楼从来不是他们的
  // 中转站。全部-holder 那一行掉下去，掉的是**楼与楼之间的互相转述**：
  // 从前九栋楼里最后有三栋学到，现在只有一栋（贴着村民的那栋）。
  //
  // 所以这张表要说的话变了：全部-holder 口径**再也进不了 60~80% 的稳态带**，
  // 它量的已经主要是「楼会不会把闲话传给隔壁的楼」——而那不是
  // 「单一重大事件在村落中的知晓比例」。村民口径才是那句话的读法，它在本夹具
  // 里第 3 天末就 100%（摆得太密，最利于传播的摆法），**超出 80% 的上限**。
  // 两条都不达标，而这个夹具本来就不该拿来判达标——它固定的是传播的**形状**，
  // 判达标要看真实作息下的曲线（`docs/SETTING_DENGCHAO.md`）。
  const villagers = (n: number): number => awarenessAtDayEnd(n).villagers;
  const all = (n: number): number => awarenessAtDayEnd(n).all;
  assert.equal(villagers(1), 42.9, '第 1 天末、只算村民');
  assert.equal(villagers(3), 100, '第 3 天末、只算村民');
  assert.equal(all(1), 18.8, '第 1 天末、算全部 holder');
  assert.equal(all(3), 50, '第 3 天末、算全部 holder');
  assert.equal(all(6), 50, '第 6 天末、算全部 holder——稳态，不再涨');
  assert.ok(all(6) < DAY3_LOW, `全部-holder 口径第 6 天末 ${all(6)}% 仍在 ${DAY3_LOW}% 之下——地点不说话之后它到不了稳态带，这是它的现状，不是回归`);
});
