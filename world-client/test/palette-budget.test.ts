/** D6-A 调色板预算的回归门禁。
 *
 * 目标：世界 24 色、UI 9 色、共享 1、并集 32。
 * 2026-10-21 用户批准 24 色 ADR（`docs/adr/ADR_PALETTE_24.md`），新增 W17–W24。
 * （原文在这两句各挂了一个「ART_PALETTE_AUDIT §5.3 第 6 步」的出处——那份文档
 * 在仓库里不存在，全仓 4 处命中全是引用、零处定义。出处删了，目标照留。）
 * （**2026-10-28：上一句里的「4 处命中」也过期了**——今天是 12 行 / 4 个文件，
 * `git grep -n ART_PALETTE_AUDIT HEAD` 现数。承重的是「零处定义」那一句，它没变：
 * 12 行全是引用，或在记录「引用被删了」。同一个错在 `palette-data.ts` 的
 * `TERRAIN_SPECK` 上头与 `docs/adr/ADR_PALETTE_24.md` 各记了一次，别在这里再抄一份数。）
 * 这里用纯逻辑断言锁住，不依赖 `npm test` 的默认子进程隔离（沙箱里会 spawn EPERM）。
 */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { WORLD } from '../src/world/palette-data.ts';
import { parseBlueprint, parseBlueprintTable, BlueprintError } from '../src/world/blueprints.ts';
import { buildWorld, buildWorldFromSave } from '../src/world/setup.ts';

const WORLD_BUDGET = 24;
const UI_BUDGET = 9;
/** 世界 24 + UI 9 − 共享 1（#e3a13c）= 32。 */
const UNION_BUDGET = 32;

const readText = (rel: string): string => readFileSync(new URL(rel, import.meta.url), 'utf8');

const hex = (value: number): string => `#${value.toString(16).padStart(6, '0')}`;

const prefabRaw = (): Record<string, Record<string, unknown>> =>
  JSON.parse(readText('../src/world/prefabs.json'));

const blueprints = () => parseBlueprintTable(prefabRaw());

/** 把 UI 样式源色拆成“源色集合”：v2 起样式拆在 src/styles/*.css（外加 index.html 里若仍有 <style>）。 */
function uiSourceColors(): string[] {
  const fromCss = readdirSync(new URL('../src/styles', import.meta.url))
    .filter((name) => name.endsWith('.css'))
    .map((name) => readText(`../src/styles/${name}`))
    .join('\n');
  const html = readText('../index.html');
  const inlineStyle = /<style[^>]*>([\s\S]*?)<\/style>/.exec(html)?.[1] ?? '';
  const style = `${fromCss}\n${inlineStyle}`.replace(/\/\*[\s\S]*?\*\//g, ' ');
  const found: string[] = [];
  for (const match of style.matchAll(/#([0-9a-fA-F]{6})\b/g)) found.push(`#${match[1].toLowerCase()}`);
  for (const match of style.matchAll(/rgba?\(([^)]*)\)/g)) {
    const channels = match[1]
      .split(/[,/\s]+/)
      .map((part) => part.trim())
      .filter(Boolean)
      .slice(0, 3)
      .map(Number);
    if (channels.length !== 3 || channels.some((value) => !Number.isFinite(value))) continue;
    found.push(`#${channels.map((value) => Math.round(value).toString(16).padStart(2, '0')).join('')}`);
  }
  return [...new Set(found)];
}

test('世界层正好 24 个源色，且没有重复值', () => {
  const values = Object.values(WORLD);
  assert.equal(values.length, WORLD_BUDGET, `世界 24 色，实际 ${values.length} 个 token`);
  assert.equal(new Set(values).size, WORLD_BUDGET, '世界 24 色里有重复值');
});

test('UI 层正好 9 个源色', () => {
  const colors = uiSourceColors();
  assert.equal(colors.length, UI_BUDGET, `UI 预算 9 色，实际 ${colors.join(', ')}`);
});

/** 这张表逐字抄在这里：色数对但换值也必须变红。
 *  P3-1：`--strict` 只判色数，`WORLD.ink` 换成 `#000000` 时它仍是 0——这条断言补上“值”的门禁。
 * （原文写「提案表（ART_PALETTE_AUDIT §4.1 / §4.2）逐字抄在这里」——那份文档不存在，
 * 出处删了。「逐字抄在这里」这半句仍成立：下面这张表确实与 `WORLD` 逐项对应。）
 */
const PROPOSED_WORLD: Record<string, string> = {
  ink: '#14110d',
  soil: '#1b211c',
  grass: '#2d3b2e',
  grassLit: '#334234',
  stone: '#3e433f', // 2026-10-20 明度重排方案 A（用户批准）：原 #3a3f3b
  plaza: '#4a4f42',
  farm: '#3b3423',
  timber: '#8a5a44',
  timberDark: '#4a3f39',
  trim: '#c9a86a',
  amber: '#e3a13c',
  skin: '#e0b48c',
  cloak: '#30506b',
  cloakDark: '#223a4d',
  ember: '#c06a3e',
  pale: '#d8dad3',
  plaster: '#c2b39a',
  terracotta: '#9c4f3c',
  copper: '#5f8a74',
  water: '#3d6b7a',
  moss: '#4e6241',
  deepShade: '#18242b',
  warmLight: '#f2c879',
  charcoal: '#5a463e',
};
const PROPOSED_UI = [
  '#f4ecd8',
  '#1d1a14',
  '#9aa69c',
  '#12181a',
  '#5e6f6c',
  '#263330',
  '#e3a13c',
  '#070b0c',
  '#d97757',
];

test('WORLD 的每个 token 值都等于提案 24 色（换值必须变红）', () => {
  const actual = Object.fromEntries(Object.entries(WORLD).map(([name, value]) => [name, hex(value)]));
  assert.deepEqual(actual, PROPOSED_WORLD, 'WORLD 的 token 名或色值偏离了提案 24 色');
});

test('UI 的源色集合等于提案 9 色（换值必须变红）', () => {
  assert.deepEqual([...uiSourceColors()].sort(), [...PROPOSED_UI].sort(), 'UI 色值偏离了提案 9 色');
});

test('世界与 UI 只共享 #e3a13c，并集 32', () => {
  const world = new Set(Object.values(WORLD).map(hex));
  const ui = new Set(uiSourceColors());
  const shared = [...ui].filter((color) => world.has(color));
  assert.deepEqual(shared, [hex(WORLD.amber)], `共享色只能是琥珀，实际 ${shared.join(', ')}`);
  assert.equal(new Set([...world, ...ui]).size, UNION_BUDGET, '并集应为 24 + 9 − 1 = 32');
});

test('render/scenes 里不再有 canvas 颜色字面量（只许引用 WORLD）', () => {
  const files = [
    '../src/main.ts',
    '../src/render/buildings.ts',
    '../src/render/decor.ts',
    '../src/render/smoke.ts',
    '../src/render/tilemap.ts',
    '../src/render/villager.ts',
    '../src/render/weather.ts',
    '../src/scenes/SandboxScene.ts',
  ];
  for (const file of files) {
    const text = readText(file).replace(/\/\*[\s\S]*?\*\//g, ' ');
    const literals = [...text.matchAll(/0x[0-9a-fA-F]{6}\b/g)].map((match) => match[0]);
    assert.deepEqual(literals, [], `${file} 还有裸色值：${literals.join(', ')}`);
  }
});

test('全部蓝图 × 4 槽都指向 WORLD token', () => {
  const raw = prefabRaw() as Record<string, { palette: Record<string, unknown> }>;
  const names = new Set(Object.keys(WORLD));
  let slots = 0;
  for (const [id, blueprint] of Object.entries(raw)) {
    for (const [slot, value] of Object.entries(blueprint.palette)) {
      slots += 1;
      assert.equal(typeof value, 'string', `${id}.palette.${slot} 应该是 token 名`);
      assert.ok(names.has(value as string), `${id}.palette.${slot}="${String(value)}" 不在 WORLD 里`);
    }
  }
  // 蓝图套数随世界扩张增加（镇内三 + 郊野三 + 扩建样板），断言从"写死 16"
  // 改为"槽数必须是套数的 4 倍"，避免每加一栋楼就要改这个数字。
  const expected = Object.keys(raw).length * 4;
  assert.equal(slots, expected, `${Object.keys(raw).length} 套 × 4 槽 = ${expected}，实际 ${slots}`);
});

test('解析器兼容旧值：整数与 "#rrggbb" 都解析回同一个数', () => {
  const raw = prefabRaw();
  const fromTokens = parseBlueprint('code_forge', raw.code_forge).palette;

  const numeric = structuredClone(raw.code_forge) as { palette: Record<string, unknown> };
  numeric.palette = { body: WORLD.timber, roof: WORLD.terracotta, trim: WORLD.trim, window: WORLD.amber };
  assert.deepEqual(parseBlueprint('code_forge', numeric).palette, fromTokens);

  const asHex = structuredClone(raw.code_forge) as { palette: Record<string, unknown> };
  asHex.palette = { body: '#8a5a44', roof: '#9c4f3c', trim: '#c9a86a', window: '#e3a13c' };
  assert.deepEqual(parseBlueprint('code_forge', asHex).palette, fromTokens);
});

test('未知颜色名的报错能看懂：指出槽位、原值、可用清单', () => {
  const raw = prefabRaw();
  const broken = structuredClone(raw.code_forge) as { palette: Record<string, unknown> };
  broken.palette = { body: 'sage', roof: 'timberDark', trim: 'trim', window: 'amber' };
  assert.throws(
    () => parseBlueprint('code_forge', broken),
    (error: unknown) => {
      assert.ok(error instanceof BlueprintError);
      assert.match(error.message, /调色板槽 body/);
      assert.match(error.message, /"sage"/);
      assert.match(error.message, /ink, soil, grass/);
      return true;
    },
  );
});

test('读档后按当前 prefab 重解 palette：旧档不会停在旧色（D6-A P1）', () => {
  const table = blueprints();
  const built = buildWorld(table);
  // 模拟旧存档：存档里留着旧色表的颜色（不是现在的 token 色）。
  const stale = built.buildings.map((building) => ({
    ...building,
    palette: { body: 0x6b7a6a, roof: 0x3f4a4a, trim: 0x8fa08a, window: 0xf0c070 },
  }));
  const loaded = buildWorldFromSave(stale, table);
  for (const building of loaded.buildings) {
    const blueprint = table.get(building.prefabId);
    assert.ok(blueprint !== undefined, `${building.prefabId} 应该在蓝图表里`);
    assert.deepEqual(
      building.palette,
      blueprint.palette,
      `${building.prefabId} 读档后应取当前 prefab 的 palette`,
    );
    assert.notEqual(building.palette.body, 0x6b7a6a, '旧色不该残留在读档结果里');
  }
});

test('读档遇到不存在的 prefab：保留存档色并告警，不崩', () => {
  const table = blueprints();
  const built = buildWorld(table);
  const orphan = built.buildings.map((building, index) =>
    index === 0 ? { ...building, prefabId: 'ghost_forge' } : building,
  );
  const loaded = buildWorldFromSave(orphan, table);
  assert.equal(loaded.buildings[0]?.prefabId, 'ghost_forge');
  assert.deepEqual(loaded.buildings[0]?.palette, orphan[0]?.palette);
});

// ------------------------------------------------- 审色板的工具自己那一份 24 色

/**
 * `scripts/audit-palette.mjs` 里有**它自己手抄的一份** 24 色（`PROPOSED_WORLD`）
 * 与 8 色（`PROPOSED_UI`）。`test/scripts-region-copy.test.ts` 与
 * `test/pack-owns-world-data.test.ts` 的文件头都写着这件事（「那一份 24 色正是
 * 它自己要审的东西」「那是它的输入」），**两处都只是说明，没有一处对着它**。
 *
 * 而这一份是**承重的**，不是给人看的展示列：`outOfBudget()` 拿
 * `new Set(PROPOSED_WORLD_HEX)` 去筛扫到的色，筛出来多少就是
 * `overBudgetWorld`，也就是 `--strict` 的退出码。审计脚本自己也会
 * `parsePaletteTokens()` 读 `palette-data.ts`——但它读来只做报告，
 * **从来没有把那两份比过**。
 *
 * 于是有两条漂的方向，都不响：
 * - 它那份**多**一个 `WORLD` 里没有的色值 → 代码里正在用这个色，
 *   而审计认为它在预算内。**闸悄悄少防一种色，全套绿。**
 * - 它那份**少**一个 → `WORLD` 里正当的色被报成超预算 → 狼来了。
 *
 * 上面那几条断言把 `WORLD` 与本文件的 `PROPOSED_WORLD` 钉在一起，
 * 但那是**本文件的抄本**，不是审计脚本那一份。这两条补上后半段。
 */
const AUDIT_SCRIPT = '../scripts/audit-palette.mjs';

/** 从审计脚本里刨出某一层的提案色值。刨不到必须红，不能当成空集合比过去。 */
function auditProposedHex(layer: 'WORLD' | 'UI'): string[] {
  const source = readText(AUDIT_SCRIPT);
  const block = new RegExp(`const PROPOSED_${layer} = \\[([\\s\\S]*?)\\n\\];`).exec(source);
  assert.ok(
    block !== null,
    `${AUDIT_SCRIPT} 里找不到 PROPOSED_${layer} 了。这条判据的对象就是那一份手抄的色表，` +
      '它没了这条就失去对象——回来把这条与文件头一起改对，别把这条删掉。',
  );
  return [...block[1]!.matchAll(/'(#[0-9a-fA-F]{6})'/g)].map((match) => match[1]!.toLowerCase());
}

test('audit-palette.mjs 自己那一份世界色就是 WORLD', () => {
  const audit = auditProposedHex('WORLD');
  const actual = Object.values(WORLD).map(hex);
  assert.deepEqual(
    [...audit].sort(),
    [...actual].sort(),
    '审计脚本手抄的那份世界色与 WORLD 不一致。它多一个值，代码里正在用的色就被它当成预算内；' +
      '少一个值，WORLD 里正当的色又被它报成超预算。改 audit-palette.mjs 的 PROPOSED_WORLD，' +
      '或者改 palette-data.ts——两边必须一起。',
  );
  assert.equal(audit.length, WORLD_BUDGET, `审计那份世界色应有 ${WORLD_BUDGET} 个，实际 ${audit.length}`);
});

test('audit-palette.mjs 自己那一份 UI 色就是 index.html 的源色', () => {
  const audit = auditProposedHex('UI');
  const actual = uiSourceColors();
  assert.deepEqual(
    [...audit].sort(),
    [...actual].sort(),
    '审计脚本手抄的那份 UI 色与 index.html 的源色不一致，同上：这份是 --strict 的判据。',
  );
  assert.equal(audit.length, UI_BUDGET, `审计那份 UI 色应有 ${UI_BUDGET} 个，实际 ${audit.length}`);
});
