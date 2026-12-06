import { getContext, onDestroy, setContext, type Snippet } from 'svelte';

export type ConfirmDialogVariant = 'danger' | 'warning' | 'info';

export interface ConfirmDialogOptions {
  title?: string | undefined;
  message?: string | undefined;
  content?: string | Snippet | undefined;
  confirmText?: string | undefined;
  okText?: string | undefined;
  cancelText?: string | undefined;
  variant?: ConfirmDialogVariant | undefined;
  /** 可选异步确认钩子；抛出或返回 rejected Promise 时保持弹窗打开并展示错误 */
  onConfirm?: (() => void | Promise<void>) | undefined;
}

export interface ConfirmDialogRequest extends ConfirmDialogOptions {
  readonly id: number;
  readonly resolve: (confirmed: boolean) => void;
}

export interface ConfirmDialogController {
  readonly current: ConfirmDialogRequest | null;
  readonly queue: readonly ConfirmDialogRequest[];
  confirm(options: ConfirmDialogOptions): Promise<boolean>;
  danger(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  warning(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  info(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  resolveCurrent(): void;
  cancelCurrent(): void;
  clear(): void;
}

export function createConfirmDialogController(): ConfirmDialogController {
  let nextId = 0;
  let queue = $state<ConfirmDialogRequest[]>([]);

  function shiftAndResolve(confirmed: boolean): void {
    const [head, ...rest] = queue;
    if (!head) return;
    queue = rest;
    head.resolve(confirmed);
  }

  function confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      const request: ConfirmDialogRequest = {
        ...options,
        id: nextId++,
        resolve,
      };
      queue = [...queue, request];
    });
  }

  function clear(): void {
    const pending = queue;
    queue = [];
    for (const item of pending) {
      item.resolve(false);
    }
  }

  function withVariant(variant: ConfirmDialogVariant) {
    return (options: Omit<ConfirmDialogOptions, 'variant'>) =>
      confirm({ ...options, variant });
  }

  return {
    get current() {
      return queue[0] ?? null;
    },
    get queue() {
      return queue;
    },
    confirm,
    danger: withVariant('danger'),
    warning: withVariant('warning'),
    info: withVariant('info'),
    resolveCurrent: () => shiftAndResolve(true),
    cancelCurrent: () => shiftAndResolve(false),
    clear,
  };
}

const sharedController = createConfirmDialogController();
const mountedControllers = new Set<ConfirmDialogController>();
const confirmDialogRoots = new WeakMap<Node, ConfirmDialogController>();

const CONFIRM_DIALOG_CONTEXT = Symbol('svadmin-confirm-dialog-controller');

function onlyMountedController(): ConfirmDialogController | undefined {
  if (mountedControllers.size !== 1) return undefined;
  for (const controller of mountedControllers) return controller;
  return undefined;
}

function controllerFromFocus(): ConfirmDialogController | undefined {
  if (typeof document === 'undefined') return undefined;
  let current: Node | null = document.activeElement;
  while (current) {
    const found = confirmDialogRoots.get(current);
    if (found) return found;
    current = current.parentNode;
  }
  return undefined;
}

function activeController(): ConfirmDialogController {
  return controllerFromFocus() ?? onlyMountedController() ?? sharedController;
}

/**
 * 在 AdminApp（或自定义宿主）初始化时调用，使确认弹窗队列归属于当前组件树。
 */
export function provideConfirmDialogController(
  controller: ConfirmDialogController = createConfirmDialogController(),
): ConfirmDialogController {
  setContext(CONFIRM_DIALOG_CONTEXT, controller);
  mountedControllers.add(controller);
  onDestroy(() => {
    mountedControllers.delete(controller);
    controller.clear();
  });
  return controller;
}

/** 绑定 DOM 根与确认弹窗队列，供命令式 `confirmDialog()` 定位宿主应用。 */
export function bindConfirmDialogRoot(node: HTMLElement, controller: ConfirmDialogController) {
  confirmDialogRoots.set(node, controller);
  return {
    destroy() {
      confirmDialogRoots.delete(node);
    },
  };
}

/** 组件初始化时捕获当前树的确认弹窗控制器。 */
export function useConfirmDialogController(): ConfirmDialogController {
  return getContext<ConfirmDialogController | undefined>(CONFIRM_DIALOG_CONTEXT) ?? activeController();
}

export interface ConfirmDialogFacade {
  (options: ConfirmDialogOptions): Promise<boolean>;
  danger(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  warning(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  info(options: Omit<ConfirmDialogOptions, 'variant'>): Promise<boolean>;
  clear(): void;
}

/**
 * 命令式 Promise 确认对话框，挂载 `<ConfirmDialogHost />`（`AdminApp` 已内置）即可使用。
 */
export const confirmDialog: ConfirmDialogFacade = Object.assign(
  (options: ConfirmDialogOptions): Promise<boolean> => activeController().confirm(options),
  {
    danger: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().danger(options),
    warning: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().warning(options),
    info: (options: Omit<ConfirmDialogOptions, 'variant'>) => activeController().info(options),
    clear: () => activeController().clear(),
  },
);
