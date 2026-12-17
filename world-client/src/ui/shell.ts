/** 界面壳的开关：`?debug=1` 那一层、快捷键，以及开场指引的收起。
 *
 * 产品页默认只有世界、神谕台、在手清单和纸面。造物、神迹、存档、时辰、
 * 派活按钮、调试面板都活在 `?debug=1` 里——世界自己的浏览器回归脚本靠它们
 * 驱动，所以它们必须还在，只是不在产品界面上抢位置。
 *
 * 快捷键用 DOM `keydown`：Phaser 的键盘插件只在自己持有焦点时派发，
 * 焦点在输入框或按钮上时收不到。
 */

export interface ShellHandlers {
  /** Ctrl/Cmd+K：有命令面板就交给它，没有就退回聚焦神谕输入框。 */
  readonly togglePalette?: () => void;
  readonly closePalette?: () => void;
  readonly isPaletteOpen?: () => boolean;
  /** `?` 打开的观测手册。 */
  readonly openHelp?: () => void;
  readonly closeHelp?: () => void;
  readonly isHelpOpen?: () => boolean;
}

export function bindShell(handlers: ShellHandlers = {}): void {
  const params = new URLSearchParams(window.location.search);
  const maintenance = document.querySelector<HTMLElement>('#maintenance');
  const debug = params.get('debug') === '1' || params.get('debug') === '';
  if (maintenance !== null) maintenance.hidden = !debug;

  // 开场提示收起：第一次提交神谕、或第一次点画布。两个都是**可枚举的用户动作**，
  // 不用计时器、不依赖帧，也不做淡出过渡——收起只发生在用户真的动手之后。
  const hint = document.querySelector<HTMLElement>('#entry-hint');
  if (hint !== null) {
    const dismiss = (): void => {
      hint.hidden = true;
    };
    document.querySelector<HTMLFormElement>('#oracle')?.addEventListener('submit', dismiss, { once: true });
    document.querySelector<HTMLElement>('#stage')?.addEventListener('pointerdown', dismiss, { once: true });
  }

  const input = document.querySelector<HTMLInputElement>('#utterance');

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();

    if (key === 'k' && (event.ctrlKey || event.metaKey)) {
      // 浏览器自己的 Ctrl+K 是地址栏搜索，抢过来要挡默认行为。
      event.preventDefault();
      if (handlers.togglePalette !== undefined) {
        handlers.togglePalette();
      } else if (input !== null) {
        input.focus();
        input.select();
      }
      return;
    }

    if (event.key === '?') {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (handlers.openHelp !== undefined) {
        event.preventDefault();
        handlers.openHelp();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (handlers.isPaletteOpen?.() === true) handlers.closePalette?.();
      else if (handlers.isHelpOpen?.() === true) handlers.closeHelp?.();
    }
  });

  input?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    input.blur();
  });
}