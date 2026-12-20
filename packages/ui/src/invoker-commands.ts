/**
 * W3C Open UI Invoker Commands API (`commandfor` / `command`) progressive enhancement bridge.
 *
 * In browsers supporting `HTMLButtonElement.prototype.commandForElement`:
 * - Native `<dialog>` (`show-modal` / `close` / `request-close`), native `[popover]` (`*-popover`), and custom `--*` commands delegate directly to the browser.
 * - Controlled SVAdmin sentinel hosts (`[data-svadmin-invoker-target]`, e.g. `Modal`, `Drawer`, `FormDirtyDiffModal`) and fallback environments dispatch `svadmin:invoker-command` so built-in commands are not silently ignored on non-`<dialog>` hosts.
 */

export type InvokerCommandType =
  | 'show-modal'
  | 'close'
  | 'request-close'
  | 'toggle-popover'
  | 'show-popover'
  | 'hide-popover'
  | `--${string}`;

export interface InvokerCommandEventDetail {
  readonly command: InvokerCommandType;
  readonly source: HTMLElement | null;
}

export function supportsNativeInvokerCommands(): boolean {
  if (typeof HTMLButtonElement === 'undefined') return false;
  return 'commandForElement' in HTMLButtonElement.prototype;
}

/**
 * Returns true when the target element and command pair will be handled natively by browser Invoker Commands.
 * Per the W3C HTML Invoker Commands specification, built-in modal commands only act on `<dialog>` and popover commands only act on `[popover]`.
 */
export function shouldUseNativeInvokerForTarget(
  targetId: string,
  command: InvokerCommandType,
  rootDoc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!supportsNativeInvokerCommands() || !rootDoc || !targetId) return false;
  const target = rootDoc.getElementById(targetId);
  if (!target || target.hasAttribute('data-svadmin-invoker-target')) return false;

  if (command.startsWith('--')) return true;

  if (command === 'show-modal' || command === 'close' || command === 'request-close') {
    return typeof HTMLDialogElement !== 'undefined' && target instanceof HTMLDialogElement;
  }

  if (command === 'toggle-popover' || command === 'show-popover' || command === 'hide-popover') {
    return target.hasAttribute('popover');
  }

  return false;
}

export function dispatchInvokerCommandFallback(
  targetId: string,
  command: InvokerCommandType,
  source: HTMLElement | null = null,
  rootDoc: Document | undefined = typeof document !== 'undefined' ? document : undefined,
): boolean {
  if (!rootDoc || !targetId) return false;
  const target = rootDoc.getElementById(targetId);
  if (!target) return false;

  const commandEvent = new CustomEvent<InvokerCommandEventDetail>('svadmin:invoker-command', {
    bubbles: false,
    cancelable: true,
    detail: { command, source },
  });
  const notCancelled = target.dispatchEvent(commandEvent);
  if (!notCancelled) return false;

  // 若目标本身是原生 <dialog> 或 [popover] 元素且未被宿主受控组件拦截，则同步触发原生顶层行为
  if (typeof HTMLDialogElement !== 'undefined' && target instanceof HTMLDialogElement) {
    if (command === 'show-modal' && !target.open) {
      target.showModal?.();
      return true;
    }
    if ((command === 'close' || command === 'request-close') && target.open) {
      target.close?.();
      return true;
    }
  }

  const popTarget = target as HTMLElement & {
    togglePopover?: () => boolean;
    showPopover?: () => void;
    hidePopover?: () => void;
  };
  if (target.hasAttribute('popover')) {
    if (command === 'toggle-popover') {
      popTarget.togglePopover?.();
      return true;
    }
    if (command === 'show-popover') {
      popTarget.showPopover?.();
      return true;
    }
    if (command === 'hide-popover' || command === 'close') {
      popTarget.hidePopover?.();
      return true;
    }
  }

  return true;
}
