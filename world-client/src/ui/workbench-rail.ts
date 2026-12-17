/**
 * 观测工作台：可选的左侧轻量侧栏（默认收起，`W` 或画布底部「工作台」切换）。
 *
 * 它不是第二条写世界的入口：只读 `window.Oracle.view()` 快照，点居民走
 * `lookAtVillager`（镜头跟过去并打开右侧观测抽屉里的居民视图），快捷入口
 * 复用顶栏已有的按钮。这样「工作台」与默认沉浸体验共用同一套面板与通道，
 * 不额外造一个平行 UI。
 */

import type { WorldSnapshot } from '../world/types.ts';
import { TASK_PROFILES } from '../world/tasks.ts';
import { clockWeatherOf, clockWeatherLine } from './village-hud.ts';
import { whenApi } from './when-api.ts';

export interface WorkbenchOracle {
  readonly view: () => WorldSnapshot;
  readonly onStatus: (listener: (line: string) => void) => () => void;
  /** 镜头跟过去并打开右侧居民视图。 */
  readonly lookAtVillager?: (villagerId: string) => void;
  readonly flyToVillager?: (villagerId: string) => boolean;
  readonly inspectVillager?: (villagerId: string) => boolean;
}

const MODE_LABEL: Readonly<Record<string, string>> = {
  idle: '闲逛',
  saluting: '敬礼',
  toWork: '去上工',
  working: '干活',
  delivering: '交付中',
  toAltar: '回祭坛',
  sheltering: '避雨',
  bearingDecree: '传急件',
};

const TASK_STATUS_LABEL: Readonly<Record<string, string>> = {
  queued: '待认领',
  assigned: '待开工',
  in_progress: '在做',
  blocked: '等答复',
  done: '已交付',
  failed: '失败',
  cancelled: '已撤单',
};

function row(label: string, meta = ''): { root: HTMLDivElement; labelEl: HTMLElement; metaEl: HTMLElement } {
  const root = document.createElement('div');
  root.className = 'wb-row';
  const labelEl = document.createElement('span');
  labelEl.className = 'wb-row-name';
  labelEl.textContent = label;
  const metaEl = document.createElement('span');
  metaEl.className = 'wb-row-meta';
  metaEl.textContent = meta;
  root.append(labelEl, metaEl);
  return { root, labelEl, metaEl };
}

export function bindWorkbenchRail(getApi: () => WorkbenchOracle | undefined): void {
  const rail = document.querySelector<HTMLElement>('#workbench-rail');
  const toggle = document.querySelector<HTMLButtonElement>('#workbench-toggle');
  const close = document.querySelector<HTMLButtonElement>('#workbench-close');
  const summary = document.querySelector<HTMLElement>('#wb-summary');
  const villagersHost = document.querySelector<HTMLElement>('#wb-villagers');
  const tasksHost = document.querySelector<HTMLElement>('#wb-tasks');
  const worldHost = document.querySelector<HTMLElement>('#wb-world');
  if (rail === null || toggle === null || summary === null || villagersHost === null || tasksHost === null || worldHost === null) {
    return;
  }

  let open = false;
  let statusLine = '';
  let lastSignature = '';

  const setOpen = (next: boolean): void => {
    open = next;
    rail.hidden = !next;
    toggle.setAttribute('aria-pressed', String(next));
    document.body.classList.toggle('workbench', next);
    if (next) {
      const api = getApi();
      if (api !== undefined) paint(api);
      else summary.textContent = '世界正在醒来…';
    }
  };

  const paint = (api: WorkbenchOracle): void => {
    const snapshot = api.view();
    const clock = clockWeatherOf(snapshot);
    const busy = snapshot.villagers.filter((item) => item.mode !== 'idle').length;
    const openTasks = snapshot.tasks.filter((task) => task.status !== 'done');
    const villagers = snapshot.villagers.map((item) => ({
      id: item.id,
      name: item.name,
      mode: item.mode,
      walking: item.walking,
      taskId: item.taskId,
      visible: item.visible,
    }));
    const tasks = openTasks.map((task) => ({
      id: task.id,
      summary: task.summary,
      status: task.status,
      workerId: task.workerId,
    }));
    const pending = snapshot.pending.map((item) => ({ kind: item.kind, summary: item.summary }));
    const signature = JSON.stringify([clock, villagers, tasks, pending, snapshot.feed.connected, snapshot.constructions.length, statusLine]);
    if (signature === lastSignature) return;
    lastSignature = signature;

    summary.textContent = `${clockWeatherLine(clock)} · ${busy}/${snapshot.villagers.length} 人在忙 · ${openTasks.length} 单在手`;

    const names = new Map(snapshot.villagers.map((item) => [item.id, item.name]));
    const villagerNodes: HTMLElement[] = snapshot.villagers.map((item) => {
      const mode = MODE_LABEL[item.mode] ?? item.mode;
      const detail = item.taskId === null ? mode : `${mode} · ${openTasks.find((task) => task.id === item.taskId)?.summary ?? '有活'}`;
      const rowNode = document.createElement('button');
      rowNode.type = 'button';
      rowNode.className = 'wb-row wb-row-action';
      rowNode.dataset.villagerId = item.id;
      rowNode.title = item.visible ? `看 ${item.name}` : `${item.name} 此刻不在画面里`;
      const labelEl = document.createElement('span');
      labelEl.className = 'wb-row-name';
      labelEl.textContent = item.name;
      const metaEl = document.createElement('span');
      metaEl.className = 'wb-row-meta';
      metaEl.textContent = detail;
      rowNode.append(labelEl, metaEl);
      rowNode.addEventListener('click', () => {
        const current = getApi();
        if (current === undefined) return;
        if (current.lookAtVillager !== undefined) current.lookAtVillager(item.id);
        else {
          current.flyToVillager?.(item.id);
          current.inspectVillager?.(item.id);
        }
      });
      return rowNode;
    });
    if (villagerNodes.length === 0) {
      const empty = row('镇上暂时没有人');
      villagerNodes.push(empty.root);
    }
    villagersHost.replaceChildren(...villagerNodes);

    const taskNodes: HTMLElement[] = [];
    for (const task of openTasks) {
      const who = task.workerId === null ? '尚未认领' : (names.get(task.workerId) ?? task.workerId);
      const status = TASK_STATUS_LABEL[task.status] ?? task.status;
      const meta = `${who} · ${status}`;
      if (task.workerId !== null) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'wb-row wb-row-action';
        button.dataset.villagerId = task.workerId;
        const labelEl = document.createElement('span');
        labelEl.className = 'wb-row-name';
        labelEl.textContent = task.summary;
        const metaEl = document.createElement('span');
        metaEl.className = 'wb-row-meta';
        metaEl.textContent = meta;
        button.append(labelEl, metaEl);
        button.addEventListener('click', () => {
          const workerId = task.workerId;
          if (workerId !== null) getApi()?.lookAtVillager?.(workerId);
        });
        taskNodes.push(button);
      } else {
        const taskRow = row(task.summary, meta);
        taskNodes.push(taskRow.root);
      }
    }
    for (const item of snapshot.pending) {
      const kind = TASK_PROFILES[item.kind]?.label ?? item.kind;
      const pendingRow = row(`排队 · ${item.summary}`, kind);
      pendingRow.root.classList.add('wb-row-pending');
      taskNodes.push(pendingRow.root);
    }
    if (taskNodes.length === 0) {
      const empty = row('手上没有活');
      taskNodes.push(empty.root);
    }
    tasksHost.replaceChildren(...taskNodes);

    const worldNodes: HTMLElement[] = [];
    const feedRow = row(snapshot.feed.connected ? '上游在线' : '上游离线 · 仅本地活', snapshot.feed.connected ? `#${snapshot.feed.cursor}` : '');
    worldNodes.push(feedRow.root);
    const buildingsRow = row(`建筑 ${snapshot.buildings.length} 栋`, snapshot.constructions.length === 0 ? '' : `在建 ${snapshot.constructions.length}`);
    worldNodes.push(buildingsRow.root);
    const outputRow = row(`场所产出 ${snapshot.siteOutput.total}`, snapshot.siteOutput.total === 0 ? '' : snapshot.siteOutput.summary);
    worldNodes.push(outputRow.root);
    if (statusLine !== '') {
      const line = row(statusLine);
      line.root.classList.add('wb-row-status');
      worldNodes.push(line.root);
    }
    worldHost.replaceChildren(...worldNodes);
  };

  toggle.addEventListener('click', () => setOpen(!open));
  close?.addEventListener('click', () => setOpen(false));

  for (const link of document.querySelectorAll<HTMLButtonElement>('#workbench-rail [data-wb-open]')) {
    link.addEventListener('click', () => {
      const target = link.dataset.wbOpen;
      if (target !== undefined) document.getElementById(target)?.click();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() !== 'w' || event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable === true) return;
    event.preventDefault();
    setOpen(!open);
  });

  whenApi(getApi, (api) => {
    api.onStatus((line) => {
      statusLine = line;
      if (open) paint(api);
    });
    if (open) paint(api);
  }, {
    onGiveUp: () => {
      summary.textContent = '世界没有醒来 · 刷新页面再试';
    },
  });

  window.setInterval(() => {
    if (!open) return;
    const api = getApi();
    if (api !== undefined) paint(api);
  }, 1000);
}