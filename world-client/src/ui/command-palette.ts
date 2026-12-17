/**
 * 神谕命令面板（Ctrl+K）：把散落各处的动作收进一个可搜索的入口。
 *
 * 只负责“面板这一件控件”：过滤、排序、键盘导航与 DOM 渲染。命令内容由
 * `app/commands.ts` 以纯数据提供——控件不认识 Oracle，也不认识世界。
 *
 * 过滤是纯函数 `filterPaletteItems`，可单测；DOM 部分在找不到任何节点时
 * 安静降级为 no-op（Node 假 DOM / 老页面不会因此崩）。
 */

export interface PaletteItem {
  readonly id: string;
  readonly group: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly keys?: string;
  readonly keywords?: readonly string[];
  readonly run: () => void;
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function scoreOf(item: PaletteItem, terms: readonly string[]): number {
  const title = normalize(item.title);
  const subtitle = normalize(item.subtitle ?? '');
  const group = normalize(item.group);
  const keywords = (item.keywords ?? []).map(normalize).join(' ');
  let score = 0;
  for (const term of terms) {
    let best = 0;
    if (title.startsWith(term)) best = 8;
    else if (title.includes(term)) best = 5;
    else if (keywords.includes(term)) best = 3;
    else if (subtitle.includes(term)) best = 2;
    else if (group.includes(term)) best = 1;
    if (best === 0) return 0;
    score += best;
  }
  return score;
}

/**
 * 按查询词过滤并排序。空查询回原序；多词是“与”关系；分高者在前，
 * 同分保持原序（稳定排序）。
 */
export function filterPaletteItems(items: readonly PaletteItem[], query: string): readonly PaletteItem[] {
  const terms = normalize(query).split(' ').filter((term) => term.length > 0);
  if (terms.length === 0) return [...items];
  return items
    .map((item, index) => ({ item, index, score: scoreOf(item, terms) }))
    .filter((entry) => entry.score > 0)
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((entry) => entry.item);
}

export interface CommandPaletteOptions {
  readonly getItems: () => readonly PaletteItem[];
  readonly root?: HTMLElement | null;
  readonly input?: HTMLInputElement | null;
  readonly list?: HTMLElement | null;
  readonly empty?: HTMLElement | null;
}

export interface CommandPaletteHandle {
  readonly open: () => void;
  readonly close: () => void;
  readonly toggle: () => void;
  readonly isOpen: () => boolean;
}

const NOOP_HANDLE: CommandPaletteHandle = {
  open: () => {},
  close: () => {},
  toggle: () => {},
  isOpen: () => false,
};

export function bindCommandPalette(options: CommandPaletteOptions): CommandPaletteHandle {
  const root = options.root === undefined ? document.querySelector<HTMLElement>('#command-palette') : options.root;
  const input = options.input === undefined ? document.querySelector<HTMLInputElement>('#palette-input') : options.input;
  const list = options.list === undefined ? document.querySelector<HTMLElement>('#palette-list') : options.list;
  const empty = options.empty === undefined ? document.querySelector<HTMLElement>('#palette-empty') : options.empty;
  if (root === null || input === null || list === null || root === undefined || input === undefined || list === undefined) {
    return NOOP_HANDLE;
  }

  let open = false;
  let current: readonly PaletteItem[] = [];
  let active = 0;
  let previousFocus: HTMLElement | null = null;

  const paintActive = (): void => {
    const nodes = list.querySelectorAll<HTMLElement>('.palette-item');
    nodes.forEach((node, index) => {
      const isActive = index === active;
      node.classList.toggle('is-active', isActive);
      node.setAttribute('aria-selected', String(isActive));
    });
    const target = nodes[active];
    if (target !== undefined && typeof target.scrollIntoView === 'function') {
      target.scrollIntoView({ block: 'nearest' });
    }
  };

  const render = (): void => {
    const items = filterPaletteItems(options.getItems(), input.value);
    current = items;
    active = 0;
    list.replaceChildren();
    if (empty !== null && empty !== undefined) empty.hidden = items.length > 0;
    let lastGroup = '';
    items.forEach((item, index) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const heading = document.createElement('div');
        heading.className = 'palette-group-title';
        heading.textContent = item.group;
        list.append(heading);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'palette-item';
      button.dataset.index = String(index);
      button.setAttribute('role', 'option');
      button.setAttribute('aria-selected', 'false');

      const main = document.createElement('span');
      main.className = 'palette-item-main';
      const title = document.createElement('span');
      title.className = 'palette-item-title';
      title.textContent = item.title;
      main.append(title);
      if (item.subtitle !== undefined && item.subtitle.length > 0) {
        const sub = document.createElement('span');
        sub.className = 'palette-item-sub';
        sub.textContent = item.subtitle;
        main.append(sub);
      }
      button.append(main);
      if (item.keys !== undefined && item.keys.length > 0) {
        const key = document.createElement('span');
        key.className = 'palette-item-key';
        key.textContent = item.keys;
        button.append(key);
      }
      button.addEventListener('click', () => {
        runAt(index);
      });
      list.append(button);
    });
    paintActive();
  };

  const runAt = (index: number): void => {
    const item = current[index];
    if (item === undefined) return;
    close();
    item.run();
  };

  const close = (): void => {
    if (!open) return;
    open = false;
    root.hidden = true;
    if (previousFocus !== null && typeof previousFocus.focus === 'function') previousFocus.focus();
    previousFocus = null;
  };

  const openPalette = (): void => {
    if (open) return;
    open = true;
    previousFocus = (document.activeElement as HTMLElement | null) ?? null;
    input.value = '';
    root.hidden = false;
    render();
    input.focus();
  };

  input.addEventListener('input', render);
  input.addEventListener('keydown', (event: Event) => {
    const key = (event as KeyboardEvent).key;
    if (key === 'ArrowDown') {
      event.preventDefault();
      if (current.length > 0) {
        active = (active + 1) % current.length;
        paintActive();
      }
      return;
    }
    if (key === 'ArrowUp') {
      event.preventDefault();
      if (current.length > 0) {
        active = (active - 1 + current.length) % current.length;
        paintActive();
      }
      return;
    }
    if (key === 'Enter') {
      event.preventDefault();
      runAt(active);
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      close();
    }
  });

  root.addEventListener('click', (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target !== null && typeof target.closest === 'function' && target.closest('[data-palette-close]') !== null) {
      close();
    }
  });

  return {
    open: openPalette,
    close,
    toggle: () => (open ? close() : openPalette()),
    isOpen: () => open,
  };
}