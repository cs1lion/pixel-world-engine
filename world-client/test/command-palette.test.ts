/** 神谕命令面板与命令表：过滤是纯函数，绑定只验“哪个监听器改哪块 DOM”。 */

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { filterPaletteItems, bindCommandPalette, type PaletteItem } from '../src/ui/command-palette.ts';
import { COMMAND_SPECS, buildPaletteItems, type CommandContext } from '../src/app/commands.ts';
import { installFakeDom } from './fake-dom.ts';

function item(id: string, group: string, title: string, subtitle = '', keywords: readonly string[] = []): PaletteItem {
  return { id, group, title, subtitle, keywords, run: () => {} };
}

const ITEMS: readonly PaletteItem[] = [
  item('panel:chronicle', '面板', '打开镇志', '翻看编年史', ['chronicle']),
  item('panel:daycard', '面板', '打开日历', '每日摘要与分叉', ['daycard']),
  item('say:rain', '神谕', '说一句「下雨」', '让世界落雨', ['weather']),
  item('say:clear', '神谕', '说一句「放晴」', '让世界放晴', ['weather']),
  item('phase:auto', '时辰', '时辰跟随真实时间', '恢复自动推进', ['phase']),
];

test('空查询按原序返回全部条目', () => {
  assert.deepEqual(filterPaletteItems(ITEMS, '').map((entry) => entry.id), ITEMS.map((entry) => entry.id));
  assert.deepEqual(filterPaletteItems(ITEMS, '   ').map((entry) => entry.id), ITEMS.map((entry) => entry.id));
});

test('排序：标题前缀命中 > 标题包含 > 副标题', () => {
  const ordered = [
    item('sub', '其他', '某某', '打开镇志'),
    item('title-in', '其他', '先打开镇志'),
    item('prefix', '其他', '打开日历'),
  ];
  assert.deepEqual(
    filterPaletteItems(ordered, '打开').map((entry) => entry.id),
    ['prefix', 'title-in', 'sub'],
  );
});

test('多词是与关系，关键词 / 副标题 / 分组都能匹配', () => {
  assert.deepEqual(filterPaletteItems(ITEMS, '神谕 下雨').map((entry) => entry.id), ['say:rain']);
  assert.deepEqual(filterPaletteItems(ITEMS, 'chronicle').map((entry) => entry.id), ['panel:chronicle']);
  assert.deepEqual(filterPaletteItems(ITEMS, '自动').map((entry) => entry.id), ['phase:auto']);
  assert.deepEqual(filterPaletteItems(ITEMS, '不存在的词'), []);
});

test('命令表：id 唯一、分组合法、每条都有可执行 run', () => {
  const ids = COMMAND_SPECS.map((spec) => spec.id);
  assert.equal(new Set(ids).size, ids.length, '命令 id 不能重复');
  assert.ok(COMMAND_SPECS.length >= 18, '命令面板至少应覆盖 面板/神谕/时辰/神迹/系统 五组');
  for (const spec of COMMAND_SPECS) {
    assert.equal(typeof spec.run, 'function', `${spec.id} 缺 run`);
    assert.ok(spec.title.length > 0, `${spec.id} 缺标题`);
  }
  const groups = new Set(COMMAND_SPECS.map((spec) => spec.group));
  for (const group of ['面板', '神谕', '时辰', '神迹', '系统']) {
    assert.ok(groups.has(group as never), `缺少命令分组：${group}`);
  }
});

test('buildPaletteItems 把 run 绑到上下文：神谕示例走 say、面板走 clickButton', () => {
  const calls: string[] = [];
  const ctx: CommandContext = {
    say: (text) => calls.push(`say:${text}`),
    clickButton: (id) => calls.push(`click:${id}`),
    openHelp: () => calls.push('help'),
    focusOracle: () => calls.push('focus'),
    setPhase: (phase) => calls.push(`phase:${phase}`),
    setAutoPhase: () => calls.push('auto-phase'),
    miracle: (kind) => calls.push(`miracle:${kind}`),
    saveNow: () => calls.push('save'),
    toggleImmersive: () => calls.push('immersive'),
    toggleWorkbench: () => calls.push('workbench'),
  };
  const items = buildPaletteItems(ctx);
  const run = (id: string): void => {
    const found = items.find((entry) => entry.id === id);
    assert.ok(found !== undefined, `找不到命令 ${id}`);
    found.run();
  };

  run('say:rain');
  run('panel:chronicle');
  run('phase:dusk');
  run('phase:auto');
  run('miracle:cat');
  run('system:save');
  run('system:workbench');
  run('system:immersive');
  run('system:focus-oracle');
  assert.deepEqual(calls, [
    'say:下雨',
    'click:chronicle-open',
    'phase:dusk',
    'auto-phase',
    'miracle:cat',
    'save',
    'workbench',
    'immersive',
    'focus',
  ]);
});

test('命令表里的神谕示例都在 world/oracle.ts 的固定词表内', () => {
  const sayTitles = COMMAND_SPECS.filter((spec) => spec.id.startsWith('say:')).map((spec) => spec.title);
  for (const phrase of ['下雨', '放晴', '涨潮', '退潮', '查一下资料', '整理一下便笺', '写一段代码', '顺手看一眼']) {
    assert.ok(
      sayTitles.some((title) => title.includes(`「${phrase}」`)),
      `神谕示例缺少「${phrase}」`,
    );
  }
});

test('绑定后的面板：打开、输入过滤、点击条目、Esc 关闭', () => {
  const dom = installFakeDom(['command-palette', 'palette-input', 'palette-list', 'palette-empty']);
  try {
    const ran: string[] = [];
    const palette = bindCommandPalette({
      getItems: () => [
        { id: 'a', group: '面板', title: '打开镇志', run: () => ran.push('a') },
        { id: 'b', group: '神谕', title: '说一句「下雨」', run: () => ran.push('b') },
      ],
    });
    const root = dom.byId('command-palette');
    const input = dom.byId('palette-input') as unknown as HTMLInputElement;
    const list = dom.byId('palette-list');

    palette.open();
    assert.equal(root.hidden, false);
    // 2 个分组标题（面板 / 神谕）+ 2 个条目
    assert.equal(list.children.length, 4);

    input.value = '下雨';
    for (const run of dom.byId('palette-input').listeners.get('input') ?? []) run({});
    assert.equal(list.children.length, 2, '过滤后只剩 1 个分组标题 + 1 个条目');

    // 点击过滤后的条目：应先关闭面板再执行
    const itemButton = list.children.find((child) => child.className.includes('palette-item'));
    assert.ok(itemButton !== undefined);
    itemButton.click();
    assert.deepEqual(ran, ['b']);
    assert.equal(root.hidden, true);

    palette.open();
    for (const run of dom.byId('palette-input').listeners.get('keydown') ?? []) run({ key: 'Escape', preventDefault() {} });
    assert.equal(root.hidden, true);
    assert.equal(palette.isOpen(), false);
  } finally {
    dom.restore();
  }
});