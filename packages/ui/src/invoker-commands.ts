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

export interface InvokerActionOptions {
  readonly target: string;
  readonly command?: InvokerCommandType;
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

/**
 * Declarative Svelte action (`use:invoker={{ target: 'audit-drawer', command: 'show-modal' }}`)
 * binding W3C `commandfor` / `command` attributes and progressive fallback dispatch for `Modal`,
 * `Drawer`, native `<dialog>`, and `[popover]` hosts.
 */
export function invoker(
  node: HTMLElement,
  initialOptions: InvokerActionOptions,
): { update: (next: InvokerActionOptions) => void; destroy: () => void } {
  let current = initialOptions;

  const applyAttrs = (opts: InvokerActionOptions): void => {
    const cmd = opts.command ?? 'show-modal';
    node.setAttribute('commandfor', opts.target);
    node.setAttribute('command', cmd);
  };

  const handleClick = (ev: MouseEvent): void => {
    if (ev.defaultPrevented) return;
    if (node instanceof HTMLButtonElement && node.disabled) return;
    const cmd = current.command ?? 'show-modal';
    if (shouldUseNativeInvokerForTarget(current.target, cmd, node.ownerDocument)) {
      return;
    }
    dispatchInvokerCommandFallback(current.target, cmd, node, node.ownerDocument);
  };

  applyAttrs(current);
  node.addEventListener('click', handleClick);

  return {
    update(next: InvokerActionOptions) {
      current = next;
      applyAttrs(next);
    },
    destroy() {
      node.removeEventListener('click', handleClick);
    },
  };
}
