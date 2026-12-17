/**
 * 面板装配层：把 DOM 上的每块界面接到 `window.Oracle` 暴露的只读 / 命令通道。
 *
 * `main.ts` 只负责启动顺序；「哪些面板存在、各拿哪份能力」全部收在这里，
 * 新增一个面板只需要在这个文件里多一行绑定，不再往入口脚本里堆。
 */

import { bindOraclePanel, type OracleApi } from '../ui/oracle-panel.ts';
import { bindHud } from '../ui/hud.ts';
import { bindShell } from '../ui/shell.ts';
import { bindDebugPanel, type DebugOracle } from '../ui/debug-panel.ts';
import { bindClockAlignPanel, type ClockAlignOracle } from '../ui/clock-align.ts';
import { bindUnitStatusPanel, type UnitStatusOracle } from '../ui/unit-status.ts';
import { bindChronicle } from '../ui/chronicle-panel.ts';
import { bindDayCardPanel, type DayCardOracle } from '../ui/daycard-panel.ts';
import { bindCameraBar, type CameraOracle } from '../ui/camera-bar.ts';
import { bindVillagerPanel, type VillagerOracle } from '../ui/villager-panel.ts';
import { bindVillageHud, type VillageHudOracle } from '../ui/village-hud.ts';
import { bindDockPanel } from '../ui/dock-panel.ts';
import { bindObsDrawer } from '../ui/obs-drawer.ts';
import { bindWorkbenchRail, type WorkbenchOracle } from '../ui/workbench-rail.ts';
import { bindStelePanel, type SteleOracle } from '../ui/stele-panel.ts';
import { bindBuildingPanel, type BuildingOracle } from '../ui/building-panel.ts';
import { createMemoryClient } from '../world/memory-client.ts';
import type { SaveOracle, SaveStore } from '../ui/save-store.ts';
import { bindCommandPalette, type CommandPaletteHandle } from '../ui/command-palette.ts';
import { bindToasts, type ToastHandle } from '../ui/toast.ts';
import { bindHelpSheet, type HelpSheetHandle } from '../ui/help-sheet.ts';
import { buildPaletteItems, type CommandContext } from './commands.ts';
import { bindSaveIo } from './save-io.ts';
import { bindWorldSwitcherAndLlmBar } from '../ui/world-switcher.ts';

/** 场景在 `create()` 里把 `Oracle` 挂到 window 上；按需以不同接口视图读取。 */
function oracleAs<T>(): T | undefined {
  return (window as unknown as { Oracle?: T }).Oracle;
}

function submitUtterance(text: string): void {
  const form = document.querySelector<HTMLFormElement>('#oracle');
  const input = document.querySelector<HTMLInputElement>('#utterance');
  if (form === null || input === null) return;
  input.value = text;
  if (typeof form.requestSubmit === 'function') {
    form.requestSubmit();
  } else {
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  }
}

function focusOracleInput(): void {
  const input = document.querySelector<HTMLInputElement>('#utterance');
  input?.focus();
  input?.select();
}

export interface PanelWiring {
  readonly saveStore: SaveStore;
}

export interface PanelHandles {
  readonly palette: CommandPaletteHandle;
  readonly help: HelpSheetHandle;
  readonly toasts: ToastHandle;
}

/**
 * 绑定全部 DOM 面板。顺序有意为之：
 * 1) 命令面板与观测手册先建好句柄；2) `bindShell` 才能把快捷键接到它们；
 * 3) 其余面板互不依赖，按“只读优先、写入最后”排。
 */
export function bindPanels(wiring: PanelWiring): PanelHandles {
  let helpHandle: HelpSheetHandle | null = null;

  const commandContext: CommandContext = {
    say: (text) => submitUtterance(text),
    clickButton: (id) => {
      document.getElementById(id)?.click();
    },
    openHelp: () => helpHandle?.open(),
    focusOracle: focusOracleInput,
    setPhase: (phase) => oracleAs<OracleApi>()?.setPhase(phase),
    setAutoPhase: () => oracleAs<OracleApi>()?.setAutoPhase(),
    miracle: (kind) => oracleAs<OracleApi>()?.miracle(kind),
    saveNow: () => {
      oracleAs<SaveOracle>()?.saveNow();
    },
    toggleImmersive: () => {
      document.querySelector<HTMLButtonElement>('#immersive-toggle')?.click();
    },
    toggleWorkbench: () => {
      document.querySelector<HTMLButtonElement>('#workbench-toggle')?.click();
    },
  };

  const palette = bindCommandPalette({
    getItems: () => buildPaletteItems(commandContext),
  });
  const help = bindHelpSheet();
  helpHandle = help;

  document.querySelector<HTMLElement>('#palette-open')?.addEventListener('click', () => palette.toggle());

  // 界面壳：?debug=1 那一层、开场指引收起、Ctrl+K / ? / Esc 快捷键。
  bindShell({
    togglePalette: palette.toggle,
    closePalette: palette.close,
    isPaletteOpen: palette.isOpen,
    openHelp: help.open,
    closeHelp: help.close,
    isHelpOpen: help.isOpen,
  });

  bindOraclePanel(() => oracleAs<OracleApi>());
  bindHud(() => oracleAs<OracleApi>());

  // 上帝调试面板：只读浮层，数据来自 Oracle 只读接口（不改变仿真）。
  bindDebugPanel({
    getSnapshot: () => oracleAs<DebugOracle>()?.view(),
    getEvents: (limit) => oracleAs<DebugOracle>()?.events(limit) ?? [],
    getSaveStatus: () => oracleAs<DebugOracle>()?.saveStatus() ?? null,
    feed: (message) => oracleAs<DebugOracle>()?.feed(message) ?? { ok: false, message: '世界还没醒来。' },
    pushEvent: (event) => oracleAs<DebugOracle>()?.pushEvent(event),
    historyDays: () => oracleAs<DebugOracle>()?.historyDays?.() ?? [],
    historyRewind: async (day) => {
      const oracle = oracleAs<DebugOracle>();
      if (oracle?.historyRewind === undefined) return null;
      return oracle.historyRewind(day);
    },
  });

  bindClockAlignPanel(() => oracleAs<ClockAlignOracle>());
  bindUnitStatusPanel(() => oracleAs<UnitStatusOracle>());

  // 镇志抽屉：只读 memory/，不改变仿真。fetch 走 vite 代理的 /api。
  bindChronicle({ client: createMemoryClient() });

  bindDayCardPanel(() => oracleAs<DayCardOracle>());
  bindWorldSwitcherAndLlmBar();
  bindCameraBar(() => oracleAs<CameraOracle>());
  bindVillagerPanel(() => oracleAs<VillagerOracle>());
  bindVillageHud(() => oracleAs<VillageHudOracle>());
  bindDockPanel();
  // 统一右侧观测抽屉：监听各面板 hidden，收敛为单一视图并提供标签切换。
  bindObsDrawer();
  // 可选左侧观测工作台：默认收起，只读快照 + 居民/任务快捷入口。
  bindWorkbenchRail(() => oracleAs<WorkbenchOracle>());
  bindStelePanel(() => oracleAs<SteleOracle>());
  bindBuildingPanel(() => oracleAs<BuildingOracle>());

  // 存档手动导出 / 导入（维护条里的两枚按钮）。
  bindSaveIo({
    saveStore: wiring.saveStore,
    getOracle: () => oracleAs<SaveOracle>(),
  });

  // 通知栈：把神谕的每条回执同步到右下角。
  const toasts = bindToasts(() => oracleAs<OracleApi>());

  return { palette, help, toasts };
}