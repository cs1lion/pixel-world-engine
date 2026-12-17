/**
 * 命令面板的内容表：纯数据 + 上下文回调，不直接摸 DOM，也不认识游戏。
 *
 * 分五组：神谕示例（把一句合法的话交给神谕台）、面板、时辰、神迹、系统。
 * 每一条都走“世界本来就有的那条通道”——命令面板不是第二条写世界的入口。
 */

import type { PaletteItem } from '../ui/command-palette.ts';

export type OraclePhase = 'dawn' | 'noon' | 'dusk' | 'night';

/** 命令要用的页面能力。全部由 `app/panels.ts` / `bootstrap` 注入；拿不到就静默跳过。 */
export interface CommandContext {
  /** 往神谕台写一句话并提交（走与手输完全相同的表单通道）。 */
  readonly say: (text: string) => void;
  /** 点一下某个顶栏按钮（`chronicle-open` / `daycard-open` / `help-open`…）。 */
  readonly clickButton: (id: string) => void;
  readonly openHelp: () => void;
  readonly focusOracle: () => void;
  readonly setPhase?: (phase: OraclePhase) => void;
  readonly setAutoPhase?: () => void;
  readonly miracle?: (kind: 'light' | 'tree' | 'cat') => void;
  readonly saveNow?: () => void;
  /** 切换沉浸模式：与点画布右下角「沉浸」按钮、按 `I` 同一条路径。 */
  readonly toggleImmersive?: () => void;
  /** 切换左侧观测工作台：与「工作台」按钮、按 `W` 同一条路径。 */
  readonly toggleWorkbench?: () => void;
}

interface CommandSpec {
  readonly id: string;
  readonly group: '面板' | '神谕' | '时辰' | '神迹' | '系统';
  readonly title: string;
  readonly subtitle?: string;
  readonly keys?: string;
  readonly keywords?: readonly string[];
  readonly run: (ctx: CommandContext) => void;
}

/** 神谕示例都取自 `world/oracle.ts` 的固定词表，保证“说了世界真的会动”。 */
export const COMMAND_SPECS: readonly CommandSpec[] = [
  {
    id: 'panel:chronicle',
    group: '面板',
    title: '打开镇志',
    subtitle: '翻看镇子的编年史与记忆条目',
    keys: '镇志',
    keywords: ['chronicle', '记忆', '编年史'],
    run: (ctx) => ctx.clickButton('chronicle-open'),
  },
  {
    id: 'panel:daycard',
    group: '面板',
    title: '打开日历',
    subtitle: '每日摘要与命运分叉沙盘',
    keys: '日历',
    keywords: ['daycard', '日子', '世界线', '分叉'],
    run: (ctx) => ctx.clickButton('daycard-open'),
  },
  {
    id: 'panel:help',
    group: '面板',
    title: '打开观测手册',
    subtitle: '规则、上手三步骤与快捷键',
    keys: '?',
    keywords: ['help', '帮助', '快捷键'],
    run: (ctx) => ctx.openHelp(),
  },
  {
    id: 'say:rain',
    group: '神谕',
    title: '说一句「下雨」',
    subtitle: '让世界立刻落雨',
    keywords: ['weather', '天气', '雨'],
    run: (ctx) => ctx.say('下雨'),
  },
  {
    id: 'say:clear',
    group: '神谕',
    title: '说一句「放晴」',
    subtitle: '把雨停掉，天放晴',
    keywords: ['weather', '天气', '晴'],
    run: (ctx) => ctx.say('放晴'),
  },
  {
    id: 'say:tide-rise',
    group: '神谕',
    title: '说一句「涨潮」',
    subtitle: '把潮位拨高一段时间',
    keywords: ['tide', '潮汐', '潮水'],
    run: (ctx) => ctx.say('涨潮'),
  },
  {
    id: 'say:tide-fall',
    group: '神谕',
    title: '说一句「退潮」',
    subtitle: '把潮位拨低一段时间',
    keywords: ['tide', '潮汐', '潮水'],
    run: (ctx) => ctx.say('退潮'),
  },
  {
    id: 'say:research',
    group: '神谕',
    title: '说一句「查一下资料」',
    subtitle: '派一单查资料的活',
    keywords: ['task', '派活', '研究'],
    run: (ctx) => ctx.say('查一下资料'),
  },
  {
    id: 'say:writing',
    group: '神谕',
    title: '说一句「整理一下便笺」',
    subtitle: '派一单整理的活',
    keywords: ['task', '派活', '写作'],
    run: (ctx) => ctx.say('整理一下便笺'),
  },
  {
    id: 'say:code',
    group: '神谕',
    title: '说一句「写一段代码」',
    subtitle: '派一单写代码的活',
    keywords: ['task', '派活', '代码'],
    run: (ctx) => ctx.say('写一段代码'),
  },
  {
    id: 'say:quick',
    group: '神谕',
    title: '说一句「顺手看一眼」',
    subtitle: '派一单最轻的短活',
    keywords: ['task', '派活', '短活'],
    run: (ctx) => ctx.say('顺手看一眼'),
  },
  {
    id: 'phase:dawn',
    group: '时辰',
    title: '时辰切到拂晓',
    subtitle: '停在这一刻（不再跟随真实时间）',
    keywords: ['phase', 'dawn', '早晨'],
    run: (ctx) => ctx.setPhase?.('dawn'),
  },
  {
    id: 'phase:noon',
    group: '时辰',
    title: '时辰切到正午',
    subtitle: '停在这一刻（不再跟随真实时间）',
    keywords: ['phase', 'noon', '中午'],
    run: (ctx) => ctx.setPhase?.('noon'),
  },
  {
    id: 'phase:dusk',
    group: '时辰',
    title: '时辰切到黄昏',
    subtitle: '停在这一刻（不再跟随真实时间）',
    keywords: ['phase', 'dusk', '傍晚'],
    run: (ctx) => ctx.setPhase?.('dusk'),
  },
  {
    id: 'phase:night',
    group: '时辰',
    title: '时辰切到夜晚',
    subtitle: '停在这一刻（不再跟随真实时间）',
    keywords: ['phase', 'night', '夜里'],
    run: (ctx) => ctx.setPhase?.('night'),
  },
  {
    id: 'phase:auto',
    group: '时辰',
    title: '时辰跟随真实时间',
    subtitle: '恢复自动推进',
    keywords: ['phase', 'auto', '自动'],
    run: (ctx) => ctx.setAutoPhase?.(),
  },
  {
    id: 'miracle:light',
    group: '神迹',
    title: '神迹：点灯',
    subtitle: '在镇上点起一盏灯',
    keywords: ['miracle', '灯'],
    run: (ctx) => ctx.miracle?.('light'),
  },
  {
    id: 'miracle:tree',
    group: '神迹',
    title: '神迹：种树',
    subtitle: '在镇上种下一棵树',
    keywords: ['miracle', '树'],
    run: (ctx) => ctx.miracle?.('tree'),
  },
  {
    id: 'miracle:cat',
    group: '神迹',
    title: '神迹：召唤猫',
    subtitle: '让一只猫来镇里待一会儿',
    keywords: ['miracle', '猫'],
    run: (ctx) => ctx.miracle?.('cat'),
  },
  {
    id: 'system:save',
    group: '系统',
    title: '立即存档',
    subtitle: '把此刻的世界写进单槽',
    keywords: ['save', '保存', '存档'],
    run: (ctx) => ctx.saveNow?.(),
  },
  {
    id: 'system:workbench',
    group: '系统',
    title: '切换观测工作台',
    subtitle: '左侧展开居民、在手任务与世界快照；按 W 也能开关',
    keys: 'W',
    keywords: ['workbench', '工作台', '侧栏', '观测', '居民', '任务'],
    run: (ctx) => ctx.toggleWorkbench?.(),
  },
  {
    id: 'system:immersive',
    group: '系统',
    title: '切换沉浸模式',
    subtitle: '收起界面，只留画布；按 I 或 Esc 也能开关',
    keys: 'I',
    keywords: ['immersive', '沉浸', '专注', '画布', '全屏'],
    run: (ctx) => ctx.toggleImmersive?.(),
  },
  {
    id: 'system:focus-oracle',
    group: '系统',
    title: '聚焦神谕输入框',
    subtitle: '回到亲手打字的那条路',
    keywords: ['input', '输入', '神谕'],
    run: (ctx) => ctx.focusOracle(),
  },
];

/** 把命令表实例化成面板可直接消费的条目（run 绑定到当前上下文）。 */
export function buildPaletteItems(ctx: CommandContext): readonly PaletteItem[] {
  return COMMAND_SPECS.map((spec) => ({
    id: spec.id,
    group: spec.group,
    title: spec.title,
    subtitle: spec.subtitle,
    keys: spec.keys,
    keywords: spec.keywords,
    run: () => spec.run(ctx),
  }));
}