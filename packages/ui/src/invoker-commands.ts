/**
 * W3C Open UI Invoker Commands API (`commandfor` / `command`) 渐进增强桥接层。
 *
 * 在原生支持 `HTMLButtonElement.prototype.commandForElement` 的现代浏览器中零开销走浏览器原生命令派发；
 * 在尚未支持或无头测试环境中自动向目标 `#id` 派发标准 `command` 事件并联动 `<dialog>` / `[popover]` / SVAdmin `Modal` & `Drawer`。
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
