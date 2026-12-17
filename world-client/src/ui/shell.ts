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

  // 开场提示收起：第一次提交神谕、第一次点画布，或点卡片上的收起钮。
  // 两个是**可枚举的用户动作**，不用计时器、不依赖帧，也不做淡出过渡。
  // v3 起它浮在画布左下角，不再参与页面高度，所以不需要再等 pointerup 才隐藏。
  const hint = document.querySelector<HTMLElement>('#entry-hint');
  if (hint !== null) {
    const dismiss = (): void => {
      hint.hidden = true;
    };
    document.querySelector<HTMLFormElement>('#oracle')?.addEventListener('submit', dismiss, { once: true });
    document.querySelector<HTMLElement>('#stage')?.addEventListener('pointerup', dismiss, { once: true });
    document.querySelector<HTMLButtonElement>('#entry-hint-close')?.addEventListener('click', dismiss);
  }

  // 沉浸模式：把界面壳淡出，只留居中的画布。`I` 切换，`Esc` 退出；
  // 鼠标移动时短暂露出顶栏、神谕坞与取景胶囊，停手后自己淡回去。
  const immersiveToggle = document.querySelector<HTMLButtonElement>('#immersive-toggle');
  const immersiveExit = document.querySelector<HTMLButtonElement>('#immersive-exit');
  let immersive = false;
  let peekTimer: number | null = null;
  const clearPeek = (): void => {
    if (peekTimer !== null) {
      window.clearTimeout(peekTimer);
      peekTimer = null;
    }
    document.body.classList.remove('chrome-awake');
  };
  const setImmersive = (on: boolean): void => {
    immersive = on;
    clearPeek();
    document.body.classList.toggle('immersive', on);
    immersiveToggle?.setAttribute('aria-pressed', String(on));
  };
  const peekChrome = (): void => {
    if (!immersive) return;
    document.body.classList.add('chrome-awake');
    if (peekTimer !== null) window.clearTimeout(peekTimer);
    peekTimer = window.setTimeout(() => {
      peekTimer = null;
      document.body.classList.remove('chrome-awake');
    }, 1800);
  };
  immersiveToggle?.addEventListener('click', () => setImmersive(!immersive));
  immersiveExit?.addEventListener('click', () => setImmersive(false));
  document.addEventListener('pointermove', peekChrome, { passive: true });

  const input = document.querySelector<HTMLInputElement>('#utterance');

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const target = event.target as HTMLElement | null;
    const tag = target?.tagName?.toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable === true;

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

    if (key === 'i' && !event.ctrlKey && !event.metaKey && !event.altKey && !typing) {
      event.preventDefault();
      setImmersive(!immersive);
      return;
    }

    if (event.key === '?') {
      if (typing) return;
      if (handlers.openHelp !== undefined) {
        event.preventDefault();
        handlers.openHelp();
      }
      return;
    }

    if (event.key === 'Escape') {
      if (immersive) {
        setImmersive(false);
        return;
      }
      if (handlers.isPaletteOpen?.() === true) handlers.closePalette?.();
      else if (handlers.isHelpOpen?.() === true) handlers.closeHelp?.();
    }
  });

  input?.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    input.blur();
  });
}