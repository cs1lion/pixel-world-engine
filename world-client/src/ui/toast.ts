/**
 * 通知栈：神谕回执与系统提示的统一出口（右下角，最多同时 3 条）。
 *
 * 只读世界回执，不改世界。`bindToasts` 等 `window.Oracle` 挂上后订阅 `onResult`，
 * 把同一条回执同步成一条短通知；`#reply` 仍然是主回执位，通知只是让远处的
 * 视线也能扫到。
 */

import type { OracleApi } from './oracle-panel.ts';
import { whenApi } from './when-api.ts';

export type ToastTone = 'good' | 'bad' | 'info';

export interface ToastOptions {
  /** 自动消失时间（毫秒）。设 0 表示不自动消失。 */
  readonly durationMs?: number;
  /** 最多同时显示几条，超出时移除最旧的。 */
  readonly maxVisible?: number;
}

export interface ToastHandle {
  readonly push: (message: string, tone?: ToastTone) => void;
}

const NOOP_TOASTS: ToastHandle = { push: () => {} };

const ICONS: Readonly<Record<ToastTone, string>> = {
  good: '◆',
  bad: '▲',
  info: '•',
};

/** 神谕回执 → 通知语气：成功用琥珀，失败用陶土，与 `#reply` 同一套语义。 */
export function toneForReceipt(ok: boolean): ToastTone {
  return ok ? 'good' : 'bad';
}

export function createToastStack(host: HTMLElement | null, options: ToastOptions = {}): ToastHandle {
  if (host === null) return NOOP_TOASTS;
  const durationMs = options.durationMs ?? 4200;
  const maxVisible = options.maxVisible ?? 3;

  const dismiss = (node: HTMLElement): void => {
    node.remove();
  };

  return {
    push: (message: string, tone: ToastTone = 'info'): void => {
      const text = message.trim();
      if (text.length === 0) return;
      const node = document.createElement('div');
      node.className = `toast toast--${tone}`;
      node.setAttribute('role', tone === 'bad' ? 'alert' : 'status');

      const icon = document.createElement('span');
      icon.className = 'toast-icon';
      icon.textContent = ICONS[tone];
      icon.setAttribute('aria-hidden', 'true');

      const body = document.createElement('span');
      body.className = 'toast-text';
      body.textContent = text;

      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'toast-close';
      close.setAttribute('aria-label', '关闭通知');
      close.textContent = '×';
      close.addEventListener('click', () => dismiss(node));

      node.append(icon, body, close);
      // column-reverse：第一个子节点贴屏幕底，所以新通知放最前。
      host.prepend(node);

      while (host.children.length > maxVisible) {
        const oldest = host.lastElementChild as HTMLElement | null;
        if (oldest === null) break;
        dismiss(oldest);
      }

      if (durationMs > 0) {
        setTimeout(() => dismiss(node), durationMs);
      }
    },
  };
}

/** 把神谕的每一条回执同步成通知。页面没有 `#toast-stack` 时安静跳过。 */
export function bindToasts(getApi: () => OracleApi | undefined, options: ToastOptions = {}): ToastHandle {
  const host = document.querySelector<HTMLElement>('#toast-stack');
  const stack = createToastStack(host, options);
  /** 神谕坞在不在视口里：在的话 `#reply` 已经写着同一条，不再重复弹一条。 */
  const oracleDockInView = (): boolean => {
    const dock = document.querySelector<HTMLElement>('#command-dock') ?? document.querySelector<HTMLElement>('#oracle');
    if (dock === null) return false;
    const rect = dock.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.right > 0 && rect.left < window.innerWidth;
  };
  whenApi(getApi, (api) => {
    api.onResult((result) => {
      const message = result.message.trim();
      if (message === '') return;
      // 上游连接状态归顶栏「上游离线」与状态行管；这只环境提示不是玩家这句话的
      // 回执，不再额外弹一条 toast 把视线从世界拉走。
      if (message.includes('上游连不上了')) return;
      if (result.ok && oracleDockInView()) return;
      stack.push(result.message, toneForReceipt(result.ok));
    });
  });
  return stack;
}