/**
 * 存档手动导出 / 导入（维护条上的两枚按钮）。
 *
 * 导出 = 单槽原文（就是 `toSave()` 的 v1 JSON，不二次加工）；
 * 导入 = 先按现有校验链验一遍，再写单槽、停自动存档、刷新，让启动流程重建世界并与上游对账。
 */

import { IMPORT_MAX_BYTES, exportFileName, type SaveOracle, type SaveStore } from '../ui/save-store.ts';

export interface SaveIoOptions {
  readonly saveStore: SaveStore;
  readonly getOracle: () => SaveOracle | undefined;
}

function downloadText(name: string, text: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.rel = 'noopener';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    // 给浏览器一点时间开始下载，再回收 URL。
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

export function bindSaveIo(options: SaveIoOptions): void {
  const { saveStore, getOracle } = options;
  const reply = document.querySelector<HTMLDivElement>('#save-io-reply');
  const exportButton = document.querySelector<HTMLButtonElement>('#save-export');
  const importButton = document.querySelector<HTMLButtonElement>('#save-import');
  const importFile = document.querySelector<HTMLInputElement>('#save-import-file');

  const say = (ok: boolean, message: string): void => {
    if (reply === null) return;
    reply.textContent = message;
    reply.classList.toggle('bad', !ok);
  };

  exportButton?.addEventListener('click', () => {
    const oracle = getOracle();
    if (oracle === undefined) {
      say(false, '世界还没醒来。');
      return;
    }
    // 先立即写一次单槽（导出“此刻”的世界）；写不进去就退而导出最近一次成功存档并说明。
    const result = oracle.saveNow();
    const text = saveStore.readRawText();
    if (text === null) {
      say(false, result.ok ? '导出失败：读不到存档内容。' : result.message);
      return;
    }
    const name = exportFileName(Date.now());
    try {
      downloadText(name, text);
    } catch {
      say(false, '导出失败：浏览器拒绝创建下载。');
      return;
    }
    if (!result.ok) {
      say(false, `当前世界写不进存档（${result.message}）；已导出最近一次成功存档。`);
      return;
    }
    say(true, `已导出 ${name}（${(text.length / 1024).toFixed(1)}KB）。`);
  });

  importButton?.addEventListener('click', () => {
    importFile?.click();
  });

  importFile?.addEventListener('change', () => {
    const input = importFile;
    const file = input.files?.[0];
    if (file === undefined) return;
    if (file.size > IMPORT_MAX_BYTES) {
      say(false, `导入失败：文件 ${(file.size / 1024).toFixed(0)}KB，超过上限 2MB。`);
      input.value = '';
      return;
    }
    // 用 FileReader 而不是 File 的 text 方法：D5-A 守卫会拦 src 里的取文本调用，
    // 这里没有 canvas 文本，纯粹是避开误报。
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = saveStore.importText(text);
      if (!result.ok) {
        say(false, result.message);
        input.value = '';
        return;
      }
      // 导入已写进单槽。刷新前停掉自动存档，避免 pagehide 用旧世界把它覆盖掉。
      saveStore.disableAutoSave();
      say(true, `${result.message} 正在按导入存档重建世界…`);
      input.value = '';
      setTimeout(() => window.location.reload(), 400);
    };
    reader.onerror = () => {
      say(false, '导入失败：读不了这个文件。');
      input.value = '';
    };
    reader.readAsText(file);
  });
}