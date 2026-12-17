/**
 * 世界内核的契约层：命令表、依赖注入面、快照 / 台账记录形状与内核常量。
 *
 * v2 起从 `simulation.ts` 抽出，形成一个只含类型与常量的边界模块：
 * - 上层（场景 / UI / 测试夹具）只从这里读 `WorldCommand` / `SimulationDeps` / `NewBuilding`；
 * - `simulation.ts` 只保留 `Simulation` 类本身，公开 API 通过 re-export 保持向后兼容；
 * - 本文件不含任何逻辑，因此可以放心被任何层 import（无 Phaser / DOM 依赖）。
 */

import { MILESTONE_POINTS } from './faith.ts';
import type { WorldGrid } from './grid.ts';
import type { IntentModel } from './intent-router.ts';
import type { ParsedIntent } from './intent-schema.ts';
import type { RoutineBeat } from './routines.ts';
import type { OutputDemand, OutputKind } from './site-output.ts';
import type { TaskFoldState } from './task-events.ts';
import { TIDE_OVERRIDE_MAX_MS, type TideOverrideRejection } from './tide.ts';
import type { CarryItem, CarryKind, Facing, GridPoint, NameState, PlacedBuilding, PrefabBlueprint, PropKind, TaskKind, Vec2, VillagerMode, Weather } from './types.ts';
import type { VillagerDecisionModel, VillagerMemoryItem } from './villager-decision-client.ts';
import type { WorldChange } from './world-changes.ts';

/** 三件神迹。纯世界侧动作，不是你的话。 */
export type MiracleKind = 'light' | 'tree' | 'cat';

/** 猫在世界里待多久。到点自己走开，不占位。 */
export const CAT_DWELL_MS = 20_000;

/** 已经就是这个天气时的回执。`ok: false` = 世界没变，不是命令被拒。 */
export const WEATHER_ALREADY: Readonly<Record<Weather, string>> = {
  clear: '天本来就是晴的。',
  rain: '天已经在下雨了。',
  storm: '已经在刮暴雨了。',
  fog: '雾还没散。',
};

/** 三种拒绝各自的说法。分开写是因为用户能改的是不同的东西。 */
export const TIDE_REJECTIONS: Readonly<Record<TideOverrideRejection, string>> = {
  'level-out-of-range': '潮位只能是 0 到 1 之间的一个数。',
  'duration-not-positive': '潮位要拨住多久？给一个正数毫秒。',
  'duration-too-long': `潮水最多拨住 ${TIDE_OVERRIDE_MAX_MS / 60_000} 分钟——再久就成了夺权，不只是拨一下。`,
};

export type WorldCommand =
  /**
   * 一句神谕的原文。世界自己解析，解析结果再落到下面的具体命令上。
   *
   * 只有走这条入口才会进石板：外部 Agent 的 `feed`、上游的 `syncEvents` 都不是
   * 「你对世界说的话」，不该被记成神谕。
   */
  | { readonly kind: 'oracle'; readonly raw: string }
  /**
   * 模型判定的结果，回队结算。
   *
   * 为什么不直接调 `applyIntent`：模型是异步的，回来时世界可能已经走了几拍。
   * 回队让它的时序与玩家同步输入完全一致——石板、事件、排队顺序都不特殊。
   */
  | {
      readonly kind: 'intent';
      readonly intent: ParsedIntent;
      readonly raw: string;
    }
  /**
   * 模型判定的结果，回队结算。**只有 `classifyLater` 产得出这一种。**
   *
   * 与上面的 `intent` 分成两个成员，是为了让「这是从模型回来的」成为类型层面
   * 的事实，而不是一个忘了填就静默失效的可选字段（`owner?: string` 那一版
   * 就是：将来任何一个新的调用点忘了写它，整条保护一声不响地消失，类型不报错、
   * 测试不红）。分开之后，忘了填 `askedAtSeq` 编译不过。
   *
   * 为什么迟到的答复要单独一种：模型的答复要过网络，回来时那一行可能已经归了
   * 别的东西。见 `receiptOwnerSeq`。
   */
  | {
      readonly kind: 'intentFromModel';
      readonly intent: ParsedIntent;
      readonly raw: string;
      /** 发问那一条神谕的入队序号。回执那一行归谁，按它算，不按本条的序号算。 */
      readonly askedAtSeq: number;
    }
  | { readonly kind: 'dispatch'; readonly taskKind: TaskKind; readonly summary: string }
  /**
   * 玩家从村民面板点名派活。与 `dispatch` 的差别：那边由世界自己挑空闲的人，
   * 这边指定了对象，所以「她现在接不了」必须说清原因，不能顺手改派给别人。
   * 走同一个 `startDispatch`，不另造任务系统。
   */
  | { readonly kind: 'assign'; readonly villagerId: string; readonly taskKind: TaskKind; readonly summary: string }
  /**
   * 玩家问某个村民一句。世界按自己此刻的状态答，不调模型、不解析自由文本；
   * `text` 只是把玩家这一问记进日志，让回执有据可查。
   */
  | { readonly kind: 'ask'; readonly villagerId: string; readonly text: string }
  | { readonly kind: 'complete'; readonly target?: string }
  | { readonly kind: 'cancelPending'; readonly id?: string }
  | { readonly kind: 'setWeather'; readonly weather: Weather }
  /**
   * 拨一下潮水：**有期限的**，到期回到潮汐自己的节律。
   *
   * 不是"设潮位"。前者是一次事件，后者是夺权——潮汐同时是世界时钟，
   * 让它被人永久按住，所有依赖它的确定性都会跟着松动。
   */
  | { readonly kind: 'setTideLevel'; readonly level: number; readonly durationMs: number }
  /**
   * 造物。`at` 省略时自动选址（旧行为）；给了就是玩家在造物模式里指定的位置。
   */
  | {
      readonly kind: 'build';
      readonly prefabId: string;
      readonly instanceId: string;
      readonly at?: GridPoint;
      /** 这次建造的来由，写进建筑的来源字段。省略表示"没有来由"。 */
      readonly source?: { readonly taskId: string; readonly summary: string };
    }
  /**
   * 神迹：纯世界侧动作，不是你的话，所以不刻石板。
   *
   * 三件：点灯、种树、召唤猫（猫只做氛围，会自己走开）。
   * `at` 省略时落在祭坛周围；给了就落在指定位置。
   * 指定位置要过三道：在界内、不在迷雾里、格子空着。
   */
  | { readonly kind: 'miracle'; readonly miracle: MiracleKind; readonly at?: GridPoint }
  /**
   * 拆掉一栋楼。
   *
   * 三条拒绝：找不到、正在施工、有人在里面干活。
   * 后者不是为了保护建筑，是为了保护正在干的活——拆了会让那单悬空。
   */
  | { readonly kind: 'demolish'; readonly instanceId: string }
  /**
   * 上游事件流。这是世界接真实工作的**唯一**入口。
   *
   * 传的是调用方已经折叠好的结果（`foldTaskEvents` 的输出），不是原始事件：
   * 折叠是纯函数，世界只负责把结果与自己的任务表对齐。判断全在折叠层，
   * 这里不做业务推理——这条边界让「事件怎么变成活」可以离线单测。
   *
   * `connected: false` 表示这一轮没读到（断网/超时）。世界照常过日子，
   * 只是不更新任何上游状态——**绝不能**把"没读到"当成"全都撤了"。
   */
  | {
      readonly kind: 'syncEvents';
      readonly fold: TaskFoldState;
      readonly connected: boolean;
    }
  /**
   * 抵押或赎回一个角色的名牌。
   *
   * 这是世界侧的状态开关，不是玩家操作：v2 只交付「抵押后不再被派活」这道判定
   * （SPEC_V2 §4.6），欠债的来处留给日后的经济票。没有这条命令，
   * `nameState` 就是一个永远停在 `held` 的死字段。
   */
  | { readonly kind: 'setNameState'; readonly villagerId: string; readonly nameState: NameState }
  /**
   * 把一个角色带着的东西设成 `carries`（灯、鞋）。
   *
   * 渡有仪式的另一半天。区域能要东西了，可没有这条命令，`carries` 就永远是
   * 空数组，每一道门都是一堵永远的墙——那比没有门更糟：世界看着能走，
   * 其实谁都走不动。灯与鞋从哪来交给设定集和日后的票，这里只交付
   * 「她带着什么」这个状态位本身，理由同 `setNameState`。
   *
   * 整体替换而不是增删：白名单命令说出口的必须是完整事实，
   * 「加一双鞋」那种半句会让世界和说话的人对不上账。
   * **说话的人得知道她此刻带着什么，才说得出这个完整事实。**
   * 喂给模型的现状里有 `carries`，模型算得出来；离线规则没有名册也没有
   * 兜里有什么，它算不出来。所以另有一条 `removeCarries`：它说的不是
   * 结果，是动作——世界从她现有的里减。没有它，「收回她的鞋」只能翻成
   * `carries: []`，那会把她手里的灯一起拿走，而用户要的只是一双鞋。
   */
  | { readonly kind: 'setCarries'; readonly villagerId: string; readonly carries: readonly CarryItem[] }
  | { readonly kind: 'removeCarries'; readonly villagerId: string; readonly carries: readonly CarryItem[] }
  /**
   * 洗一件摆件（清洗即还原，SPEC_V2 §4.6）。污浊度归零，露话因此看得见。
   *
   * 与 `setCarries` / `setNameState` 同一条边界：它只存在于客户端的命令表里，
   * 上游收不到、模型也说不出（`IntentKind` 里没有它）。清洗是玩家对世界做的
   * 一件事，不是世界从上游听来的一句话。
   *
   * 不做小游戏、不做物品栏（SPEC_V2 §4.6 明写不加这两样）：一按就干净，
   * 报酬是露出来的那句话。要「搓三下才洗干净」那是另一个票。
   */
  | { readonly kind: 'cleanProp'; readonly propId: string };

/**
 * 不需要特殊仲裁的命令：`apply()` 亲自接走的那两种之外的全部。
 *
 * 排掉 `oracle`（要解析、要发问）与 `intentFromModel`（要按发问那一条的序号
 * 仲裁，不按本条入队的序号）。参数写成这个类型，`applyCommand` 里的 switch
 * 就是穷尽的——给 `WorldCommand` 加一种而那里忘了写，编译不过。
 */
export type SettledCommand = Exclude<
  WorldCommand,
  { readonly kind: 'oracle' } | { readonly kind: 'intentFromModel' }
>;

export interface NewBuilding {
  readonly building: PlacedBuilding;
  readonly road: readonly GridPoint[];
}

export interface SimulationDeps {
  readonly grid: WorldGrid;
  readonly buildings: readonly PlacedBuilding[];
  readonly altar: GridPoint;
  readonly villagerName: string;
  /**
   * 角色名。至少 1 个；省略时是「主角色 + 助手」两人。
   * 传 3 个名字即可扩到 3 人，逻辑不需要再改。
   */
  readonly villagerNames?: readonly string[];
  /** 设定集提供的出生点、作息与开局带的凭证；每项与 villagerNames 对齐。 */
  readonly villagerProfiles?: readonly {
    readonly at: GridPoint;
    readonly routine: readonly RoutineBeat[];
    /** 开局随身凭证（渡有仪式）。省略就是两手空空。 */
    readonly carries?: readonly CarryItem[];
  }[];
  /**
   * 地域 id → 给人看的叫法。喂模型的世界现状要用它说出「叠浪楼要一盏灯」。
   *
   * 网格只记 id 不记叫法（`SettingPack['regions']` 那段写明别让它背显示名），
   * 所以这一份由拿着设定集的调用方给。省略时现状里那道门只说得出 id——
   * 比不说好，但模型看到的是一个英文词。
   */
  readonly regionNames?: ReadonlyMap<string, string>;
  /**
   * 场所 id → 产出物（`SettingSite.output`）。给了才记产出账：
   * 省略时世界照旧过日子，只是没有「今天出了多少」这一项（莞尔镇与旧夹具）。
   *
   * 由拿着设定集的调用方给，引擎不按场所 id 硬编码——换包就换产出。
   */
  readonly siteOutputs?: ReadonlyMap<string, OutputKind>;
  /**
   * 需求方：谁每天要一份什么（`SettingSite.consumes`）。给了才结算需求，
   * 省略时产出只累积——没有需求方的世界不消耗，也不假装消耗过。
   */
  readonly siteDemands?: readonly OutputDemand[];
  /** 场所 id → 显示名（`SettingSite.name`）。事件文案用它，缺省退回 id。 */
  readonly siteNames?: ReadonlyMap<string, string>;
  /** 场所 id → 落点坐标。需求事件的落点用它，缺省退回祭坛。 */
  readonly sitePoints?: ReadonlyMap<string, GridPoint>;
  /**
   * 渡口在哪儿。给了就表示这张图有渡口：潮汐会驱动船班，并按世界时间
   * 每天报三次「潮位多少、船开没开」。
   *
   * 不给就是没有渡口（莞尔镇与所有测试夹具）：快照里的 `harbor` 是 null，
   * 世界照旧过日子，不凭空长出一座码头。
   */
  readonly harborAt?: GridPoint;
  /**
   * 摆件种类 → 它底下的那几句露话（清洗即还原，SPEC_V2 §4.6）。
   *
   * 与 `regionNames` 同一条规矩：**话是谁的就说谁拿着**。引擎不编设定集的
   * 内容，所以这一份由拿着设定集的调用方给。省略（或某个种类缺席）时
   * 那类摆件没有露话，也就没有什么要盖的——于是一件都不脏。
   *
   * 莞尔镇一份都没给，所以默认世界里没有一件摆件会脏。这不是降级失败，
   * 是槽位空着：v2 只交付承载设定的槽位（SPEC_V2 §6）。
   */
  readonly propReveals?: ReadonlyMap<PropKind, readonly string[]>;
  /**
   * 这张地图是不是设定集作者一口气铺开的（`SettingPack.authored`）。
   *
   * 与 `regionNames` / `propReveals` 同一条规矩：**话是谁的就说谁拿着**。
   * 引擎不读设定集文件，所以这一位由拿着设定集的调用方给。
   *
   * 它只决定一件事：迷雾。设定集的地图整张都是「已经到过的地方」，中间留一片
   * 迷雾读起来像「这里还没长出来」；旧镇的迷雾照旧由交付数自己收敛。给了 true，
   * 揭示半径盖住整张图——**快照、建造闸、神迹闸读的都是同一个数**。
   *
   * 为什么非得传进来：`c716a4a` 只在渲染层盖了这一下，于是屏幕上没有雾，
   * 神迹闸还按 38 拦人，「在 (1,1) 种一棵树」回一句「那里还没长出来」——
   * 那句话指着屏幕上不存在的东西。三道门分两个数，就一定会分家。
   */
  readonly authored?: boolean;
  /**
   * 蓝图注册表。造物神谕（「建一间书阁」）要用它把词换成模板。
   * 省略时造物神谕一律认不出——那是安全的降级，不是错误。
   */
  readonly blueprints?: ReadonlyMap<string, PrefabBlueprint>;
  /**
   * 造物主：把一栋新楼落进世界。返回 null 表示落不下。
   * `at` 省略时自动选址；给了就是玩家指定的位置。
   */
  readonly spawnBuilding?: (
    prefabId: string,
    instanceId: string,
    at?: GridPoint,
    source?: { readonly taskId: string; readonly summary: string },
  ) => NewBuilding | null;
  /** 本地 wall clock（只给 settled.completedAt 的 mock 来源用，不喂逻辑）。 */
  readonly wallClock?: () => number;
  /**
   * 意图模型：规则认不出的话才问它。省略表示纯离线。
   *
   * 这里只放**客户端**，不放提示词与校验——那两样在世界侧已经是确定的了
   * （`intent-prompt.ts` / `intent-schema.ts`），模型只负责产出一份 JSON。
   */
  readonly intentModel?: IntentModel;
  /**
   * 人物决策模型：作息换腿时问她下一步去哪儿。省略表示纯离线（不问 LLM，
   * 照旧按作息表走）。与 `intentModel` 同一套纪律——这里只放客户端，
   * 提示词与校验在世界侧（`villager-decision-client.ts`）。
   *
   * 失败一律回 `null`，世界照旧走作息——LLM 挂了人物照活。
   */
  readonly villagerDecisionModel?: VillagerDecisionModel;
  /**
   * 人物记忆读取器：给决策请求提供她最近记得的事。省略时传空记忆——
   * 模型拿不到记忆就不许偏离作息，所以没有记忆的世界永远走作息。
   */
  readonly villagerMemoryReader?: (villagerId: string) => readonly VillagerMemoryItem[];
  /** 世界尺寸。给意图校验判坐标越界用；省略时从 grid 推。 */
  readonly worldSize?: { readonly width: number; readonly height: number };
  /**
   * 回写：世界改了什么，交出去记进日志。
   *
   * 省略表示纯离线（测试与无服务端的演示）。**世界不读自己写的东西**：
   * `world.changed` 不归折叠层管，所以回写不会变成反馈回路。
   * 调用方负责把失败吞掉——写不进去是世界之外的遗憾，不是世界该停下的理由。
   */
  readonly onChange?: (change: WorldChange, at: number) => void;
  /**
   * 开局的世界时刻。真实时钟模式用它把世界锚在本地时间上（见
   * `world/real-clock.ts`）；省略为 0，即旧的「开局零点」语义。
   *
   * 读档时被存档里的 `world.now` 覆盖——已有档的时钟是它自己的事实，不因为
   * 换了一种时钟模式就改写。
   */
  readonly initialNow?: number; readonly worldSeed?: string;
  /**
   * 按种子排天：每 4 世界小时抽一槽晴/雨/雾。
   *
   * **默认关**，只有场景打开。关着时天气仍只由神谕改（旧行为），
   * 现有回放与夹具不会因为这一条多出一串自动天气；开着时序列只由
   * `(worldSeed, 槽号)` 决定，与墙钟、帧率都无关。
   */
  readonly weatherCycle?: boolean;
  /**
   * 灯街的摊位格。给了就允许「提前收摊」这一拍：昨天淋过雨的摊主今天
   * 到 13:00 先把布盖上。摊子在哪是设定集的事实，引擎不自己编坐标。
   */
  readonly stallsAt?: readonly GridPoint[];
  /**
   * 记忆影响次日行为。**默认关**，只有设定集场景打开：
   * 关着时村民照旧只按天气/潮位选拍，纯逻辑测试与旧回放不受影响。
   */
  readonly weatherHabit?: boolean;
}

/** 一个角色的完整本地状态。渲染层只读快照，不碰这里。 */
export interface Villager {
  readonly id: string;
  readonly name: string;
  mode: VillagerMode;
  pos: Vec2;
  facing: Facing;
  visible: boolean;
  path: GridPoint[];
  taskId: string | null;
  bubble: string | null;
  bubbleUntil: number;
  saluteUntil: number;
  deliverUntil: number;
  nextRoutineAt: number;
  routineIndex: number;
  routineLabel: string | null;
  /** 等 LLM 给这一步的主意：true 时 `planTick` 不挑作息，等 `applyDecision` 放行。 */
  pendingDecision: boolean;
  /**
   * 赶路时牌子说的那句，与 `routineLabel` 是同一拍的两半。不进存档。
   * 为什么分两半、快照怎么挑，见 `snapshotVillager`。
   */
  routineGoing: string | null;
  inPlaceUntil: number;
  /** 神谕下达时算好的路线，等行礼结束再交给她走。 */
  pendingRoute: GridPoint[];
  /** 这一趟要去哪栋楼。上游同步派活时同样走这条路。 */
  pendingBuilding: PlacedBuilding | null;
  /** 手上带着的东西。郊野返程时非空。 */
  carrying: CarryKind | null;
  /**
   * 灯油余量 0..1（v3 存档字段）。
   *
   * **`Simulation` 只负责原样存与取，不读它做任何决定**：衰减、亮度、
   * 发灰全在渲染层（见 #4）。世界要是读它，确定性回放就不成立了。
   */
  lampOil: number;
  /**
   * 名牌的状态。抵押者接不到新活，但手上的活照干完（SPEC_V2 §4.6）。
   */
  nameState: NameState;
  /**
   * 带着的凭证。渡有仪式据此判某道门过不过得去（SPEC_V2 §4.6）。
   *
   * 开局两手空空：谁给她灯与鞋是日后的票，这一版只把槽位与判定做对。
   */
  carries: CarryItem[];
}

export interface WorkstationState {
  readonly remainingMs: number;
  readonly totalMs: number;
}

export const SALUTE_MS = 700;
export const DELIVER_MS = 1400;
export const COOLING_MS = 900;
export const EVENT_LIMIT = 60;
export const CONSTRUCTION_MS = 3200;
export const QUICK_DONE_MS = 900;
export const DEFAULT_ASSISTANT_NAME = '阿雾';
/** 每个角色自己的等待队列上限。两位都忙且各自满了才拒单。 */
export const MAX_PENDING_DISPATCHES = 3;

/** 交付攒到里程碑时，世界多一件东西。 */
export const FAITH_MILESTONE = MILESTONE_POINTS;

/**
 * 一拍行为决策的只读记录。
 *
 * 取证用：`rule` 是「谁下的这个决定」，`goal` 是「决定了做什么」。
 * 生产运行默认关闭（`setDecisionLogEnabled`），不进存档，也不参与任何判定。
 */
export interface DecisionRecord {
  readonly now: number;
  readonly villagerId: string;
  readonly rule: string;
  readonly goal: string;
  readonly targetX: number | null;
  readonly targetY: number | null;
  readonly beatId: string | null;
  readonly routineIndex: number | null;
}

/** 睡下的那一拍，牌子上写什么（复用已有 `routineLabel` 字段，不新造渲染概念）。 */
export const SLEEP_LABEL = '实在熬不住，就地睡下了';

/**
 * 睡眠账的一笔。**运行时投影、不落档**：`crossedAt` 是疲劳跨阈的确切时刻
 * （由「上次睡醒 + 阈值/速率」算出），`sleptAt` 是第一次被看到的那一拍，
 * `wokeAt` 在醒来时补上。跨阈次数就是这里的条数。
 */
export interface SleepRecord {
  readonly villagerId: string;
  readonly crossedAt: number;
  readonly sleptAt: number;
  wokeAt: number | null;
}

