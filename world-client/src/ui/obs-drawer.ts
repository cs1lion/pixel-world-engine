/**
 * 统一右侧观测抽屉。
 *
 * 镇志 / 日历 / 居民 / 楼 / 碑原本是五块各自定位的 aside，模块各管各的 hidden。
 * 这里加一层外壳：所有视图都装进 `#obs-drawer-body`，同一时刻只露一个，
 * 顶部提供「镇志 / 日历 + 当前对象」标签与一个统一关闭按钮。
 *
 * 纪律：不改各面板模块自己的状态机。它们照旧写自己 aside 的 `hidden`
 * （chronicle 的 open 标志、daycard 的 setOpen、villager/building/stele 的 close），
 * 本模块只做三件事：监听 hidden 变化、同步外壳与标签、把「同时开了两个」
 * 收敛成最后打开的那一个。这样所有既有 DOM 契约与测试选择器都原样有效。
 */

interface DrawerView {
  readonly id: string;
  readonly tabId: string;
  readonly closeId: string;
  readonly openId: string | null;
  readonly contextual: boolean;
}

const VIEWS: readonly DrawerView[] = [
  { id: 'chronicle', tabId: 'obs-tab-chronicle', closeId: 'chronicle-close', openId: 'chronicle-open', contextual: false },
  { id: 'daycard', tabId: 'obs-tab-daycard', closeId: 'daycard-close', openId: 'daycard-open', contextual: false },
  { id: 'villager-panel', tabId: 'obs-tab-villager', closeId: 'villager-panel-close', openId: null, contextual: true },
  { id: 'building-panel', tabId: 'obs-tab-building', closeId: 'building-panel-close', openId: null, contextual: true },
  { id: 'stele-panel', tabId: 'obs-tab-stele', closeId: 'stele-panel-close', openId: null, contextual: true },
];

interface MountedView extends DrawerView {
  readonly panel: HTMLElement | null;
  readonly tab: HTMLButtonElement | null;
  readonly close: HTMLButtonElement | null;
  readonly open: HTMLButtonElement | null;
}

export function bindObsDrawer(): void {
  const drawer = document.querySelector<HTMLElement>('#obs-drawer');
  if (drawer === null) return;

  const views: readonly MountedView[] = VIEWS.map((spec) => ({
    ...spec,
    panel: document.querySelector<HTMLElement>(`#${spec.id}`),
    tab: document.querySelector<HTMLButtonElement>(`#${spec.tabId}`),
    close: document.querySelector<HTMLButtonElement>(`#${spec.closeId}`),
    open: spec.openId === null ? null : document.querySelector<HTMLButtonElement>(`#${spec.openId}`),
  }));
  const mounted = views.filter((view) => view.panel !== null);
  if (mounted.length === 0) return;

  let activeId: string | null = null;
  let lastVisible = new Set<string>();

  const isOpen = (view: MountedView): boolean => view.panel !== null && !view.panel.hidden;

  const paint = (): void => {
    const active = activeId === null ? null : mounted.find((view) => view.id === activeId) ?? null;
    drawer.hidden = active === null;
    for (const view of mounted) {
      if (view.tab === null) continue;
      const selected = view.id === active?.id;
      // 上下文视图（居民 / 楼 / 碑）只有当前正开着时才在标签栏露面；
      // 镇志与日历常驻，随时可以互相切换。
      if (view.contextual) view.tab.hidden = !selected;
      view.tab.setAttribute('aria-selected', String(selected));
      // 当前标签不可再点：既避免「点了当前项什么也没变」，也让按钮审计跳过它。
      view.tab.disabled = selected;
    }
  };

  const closeOthers = (keepId: string): void => {
    for (const view of mounted) {
      if (view.id === keepId || !isOpen(view)) continue;
      view.close?.click();
    }
  };

  const sync = (): void => {
    const visible = mounted.filter(isOpen).map((view) => view.id);
    const newly = visible.filter((id) => !lastVisible.has(id));
    if (newly.length > 0) {
      const chosen = newly[newly.length - 1] ?? null;
      if (chosen !== null && visible.length > 1) closeOthers(chosen);
      activeId = chosen;
    } else if (visible.length > 0) {
      activeId = activeId !== null && visible.includes(activeId) ? activeId : visible[visible.length - 1] ?? null;
    } else {
      activeId = null;
    }
    lastVisible = new Set(mounted.filter(isOpen).map((view) => view.id));
    paint();
  };

  for (const view of mounted) {
    view.tab?.addEventListener('click', () => {
      if (activeId === view.id) return;
      closeOthers(view.id);
      if (view.open !== null) {
        if (view.panel?.hidden === true) view.open.click();
      } else if (view.panel !== null) {
        // 上下文视图没有独立入口，只能从画布打开；标签仅作为当前态指示。
        sync();
      }
    });
  }

  document.querySelector<HTMLButtonElement>('#obs-drawer-close')?.addEventListener('click', () => {
    for (const view of mounted) {
      if (isOpen(view)) view.close?.click();
    }
    sync();
  });

  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver(() => sync());
    for (const view of mounted) {
      if (view.panel !== null) observer.observe(view.panel, { attributes: true, attributeFilter: ['hidden'] });
    }
  }

  // 首次挂载：让外壳跟上页面加载时可能已经开着的面板（例如自动打开的急件/读档）。
  sync();
}