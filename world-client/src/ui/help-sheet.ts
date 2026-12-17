/**
 * 观测手册（帮助面板）：规则说明、上手三步、快捷键与面板地图。
 *
 * 纯用户主动打开的模态层：`?` 键或顶栏帮助按钮。打开时把焦点移到关闭按钮，
 * 关闭时还给原来的元素；点遮罩 / 关闭按钮 / Esc 都能收起。
 */

export interface HelpSheetHandle {
  readonly open: () => void;
  readonly close: () => void;
  readonly toggle: () => void;
  readonly isOpen: () => boolean;
}

const NOOP_HANDLE: HelpSheetHandle = {
  open: () => {},
  close: () => {},
  toggle: () => {},
  isOpen: () => false,
};

export interface HelpSheetOptions {
  readonly root?: HTMLElement | null;
  readonly openButton?: HTMLElement | null;
  readonly closeButton?: HTMLButtonElement | null;
}

export function bindHelpSheet(options: HelpSheetOptions = {}): HelpSheetHandle {
  const root = options.root === undefined ? document.querySelector<HTMLElement>('#help-sheet') : options.root;
  const openButton = options.openButton === undefined ? document.querySelector<HTMLElement>('#help-open') : options.openButton;
  const closeButton = options.closeButton === undefined ? document.querySelector<HTMLButtonElement>('#help-close') : options.closeButton;
  if (root === null || root === undefined) return NOOP_HANDLE;

  let open = false;
  let previousFocus: HTMLElement | null = null;

  const close = (): void => {
    if (!open) return;
    open = false;
    root.hidden = true;
    if (previousFocus !== null && typeof previousFocus.focus === 'function') previousFocus.focus();
    previousFocus = null;
  };

  const openSheet = (): void => {
    if (open) return;
    open = true;
    previousFocus = (document.activeElement as HTMLElement | null) ?? null;
    root.hidden = false;
    closeButton?.focus();
  };

  openButton?.addEventListener('click', openSheet);
  closeButton?.addEventListener('click', close);

  root.addEventListener('click', (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target === null || typeof target.closest !== 'function') return;
    if (target.closest('[data-help-close]') !== null) {
      close();
      return;
    }
    // 面板地图里的快捷按钮：先收手册，再点对应的顶栏按钮（复用既有的开关逻辑）。
    const link = target.closest<HTMLElement>('[data-open-panel]');
    if (link !== null) {
      const targetId = link.dataset.openPanel;
      close();
      if (targetId !== undefined) {
        document.getElementById(targetId)?.click();
      }
    }
  });

  return {
    open: openSheet,
    close,
    toggle: () => (open ? close() : openSheet()),
    isOpen: () => open,
  };
}