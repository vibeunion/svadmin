import { getContext, onDestroy, setContext, type Snippet } from 'svelte';

export type ModalConfirmKind = 'confirm' | 'info' | 'success' | 'warning' | 'error';

export interface ModalConfirmOptions {
  title?: string;
  content?: string | Snippet;
  okText?: string;
  cancelText?: string;
  kind?: ModalConfirmKind;
  showCancel?: boolean;
  okType?: 'primary' | 'danger' | undefined;
  closable?: boolean | undefined;
  maskClosable?: boolean | undefined;
  escToClose?: boolean | undefined;
  zIndex?: number | undefined;
  width?: number | string | undefined;
  icon?: Snippet | undefined;
  okButtonProps?: Record<string, unknown> | undefined;
  cancelButtonProps?: Record<string, unknown> | undefined;
  footer?: Snippet | null | undefined;
  centered?: boolean | undefined;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
  afterClose?: (() => void) | undefined;
}

export interface ModalConfirmHandle extends PromiseLike<boolean> {
  promise: Promise<boolean>;
  update: (patch: Partial<ModalConfirmOptions>) => void;
  close: () => void;
}

export interface ModalConfirmInstance {
  id: number;
  kind: ModalConfirmKind;
  title?: string | undefined;
  content: string | Snippet;
  okText?: string;
  cancelText?: string;
  showCancel: boolean;
  okType?: 'primary' | 'danger' | undefined;
  closable?: boolean | undefined;
  maskClosable?: boolean | undefined;
  escToClose?: boolean | undefined;
  zIndex?: number | undefined;
  width?: number | string | undefined;
  icon?: Snippet | undefined;
  okButtonProps?: Record<string, unknown> | undefined;
  cancelButtonProps?: Record<string, unknown> | undefined;
  footer?: Snippet | null | undefined;
  centered?: boolean | undefined;
  confirming: boolean;
  error?: string | undefined;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
  afterClose?: (() => void) | undefined;
  resolve: (confirmed: boolean) => void;
}

export interface ModalConfirmFacade {
  confirm: (options: ModalConfirmOptions) => ModalConfirmHandle;
  info: (options: ModalConfirmOptions) => ModalConfirmHandle;
  success: (options: ModalConfirmOptions) => ModalConfirmHandle;
  warning: (options: ModalConfirmOptions) => ModalConfirmHandle;
  error: (options: ModalConfirmOptions) => ModalConfirmHandle;
  destroyAll: () => void;
}

export interface ModalConfirmController extends ModalConfirmFacade {
  readonly queue: ModalConfirmInstance[];
  resolve: (id: number, confirmed: boolean) => Promise<void>;
  clear: () => void;
}

/** 创建隔离队列的命令式 Modal 控制器，供多实例 `<App>` / `Modal.useModal()` 复用。 */
export function createModalController(): ModalConfirmController {
  let nextModalId = 1;
  let queue = $state<ModalConfirmInstance[]>([]);

  function clear(): void {
    const pending = queue;
    queue = [];
    for (const item of pending) {
      item.resolve(false);
      item.afterClose?.();
    }
  }

  function enqueue(kind: ModalConfirmKind, options: ModalConfirmOptions): ModalConfirmHandle {
    const id = nextModalId++;
    let settled = false;
    let resolveFn: (confirmed: boolean) => void = () => {};

    const promise = new Promise<boolean>((resolve) => {
      resolveFn = (confirmed: boolean) => {
        if (settled) return;
        settled = true;
        resolve(confirmed);
      };
      const mergedOkButtonProps = options.okType === 'danger'
        ? { variant: 'destructive', ...(options.okButtonProps ?? {}) }
        : options.okButtonProps;
      const item: ModalConfirmInstance = {
        id,
        kind,
        ...(options.title !== undefined ? { title: options.title } : {}),
        content: options.content ?? '',
        ...(options.okText !== undefined ? { okText: options.okText } : {}),
        ...(options.cancelText !== undefined ? { cancelText: options.cancelText } : {}),
        showCancel: options.showCancel ?? kind === 'confirm',
        ...(options.okType !== undefined ? { okType: options.okType } : {}),
        ...(options.closable !== undefined ? { closable: options.closable } : {}),
        ...(options.maskClosable !== undefined ? { maskClosable: options.maskClosable } : {}),
        ...(options.escToClose !== undefined ? { escToClose: options.escToClose } : {}),
        ...(options.zIndex !== undefined ? { zIndex: options.zIndex } : {}),
        ...(options.width !== undefined ? { width: options.width } : {}),
        ...(options.icon !== undefined ? { icon: options.icon } : {}),
        ...(mergedOkButtonProps !== undefined ? { okButtonProps: mergedOkButtonProps } : {}),
        ...(options.cancelButtonProps !== undefined ? { cancelButtonProps: options.cancelButtonProps } : {}),
        ...(options.footer !== undefined ? { footer: options.footer } : {}),
        ...(options.centered !== undefined ? { centered: options.centered } : {}),
        confirming: false,
        ...(options.onOk ? { onOk: options.onOk } : {}),
        ...(options.onCancel ? { onCancel: options.onCancel } : {}),
        ...(options.afterClose ? { afterClose: options.afterClose } : {}),
        resolve: resolveFn,
      };
      queue = [...queue, item];
    });

    const handle: ModalConfirmHandle = {
      promise,
      then: promise.then.bind(promise),
      update(patch: Partial<ModalConfirmOptions>) {
        queue = queue.map((item) => {
          if (item.id !== id) return item;
          const baseOkButtonProps = patch.okButtonProps !== undefined ? patch.okButtonProps : item.okButtonProps;
          let nextOkButtonProps = baseOkButtonProps;
          if (patch.okType === 'danger') {
            nextOkButtonProps = { variant: 'destructive', ...(baseOkButtonProps ?? {}) };
          } else if (
            patch.okType === 'primary' &&
            patch.okButtonProps === undefined &&
            baseOkButtonProps?.['variant'] === 'destructive'
          ) {
            const { variant: _removed, ...rest } = baseOkButtonProps;
            nextOkButtonProps = Object.keys(rest).length > 0 ? rest : undefined;
          }
          return {
            ...item,
            ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.content !== undefined ? { content: patch.content } : {}),
            ...(patch.okText !== undefined ? { okText: patch.okText } : {}),
            ...(patch.cancelText !== undefined ? { cancelText: patch.cancelText } : {}),
            ...(patch.showCancel !== undefined ? { showCancel: patch.showCancel } : {}),
            ...(patch.okType !== undefined ? { okType: patch.okType } : {}),
            ...(patch.closable !== undefined ? { closable: patch.closable } : {}),
            ...(patch.maskClosable !== undefined ? { maskClosable: patch.maskClosable } : {}),
            ...(patch.escToClose !== undefined ? { escToClose: patch.escToClose } : {}),
            ...(patch.zIndex !== undefined ? { zIndex: patch.zIndex } : {}),
            ...(patch.width !== undefined ? { width: patch.width } : {}),
            ...(patch.icon !== undefined ? { icon: patch.icon } : {}),
            ...(nextOkButtonProps !== undefined ? { okButtonProps: nextOkButtonProps } : { okButtonProps: undefined }),
            ...(patch.cancelButtonProps !== undefined ? { cancelButtonProps: patch.cancelButtonProps } : {}),
            ...(patch.footer !== undefined ? { footer: patch.footer } : {}),
            ...(patch.centered !== undefined ? { centered: patch.centered } : {}),
            ...(patch.onOk !== undefined ? { onOk: patch.onOk } : {}),
            ...(patch.onCancel !== undefined ? { onCancel: patch.onCancel } : {}),
            ...(patch.afterClose !== undefined ? { afterClose: patch.afterClose } : {}),
          };
        });
      },
      close() {
        const target = queue.find((item) => item.id === id);
        queue = queue.filter((item) => item.id !== id);
        resolveFn(false);
        target?.afterClose?.();
      },
    };
    return handle;
  }

  async function resolve(id: number, confirmed: boolean): Promise<void> {
    const target = queue.find((item) => item.id === id);
    if (!target) return;
    if (confirmed && target.onOk) {
      queue = queue.map((item) => (item.id === id ? { ...item, confirming: true, error: undefined } : item));
      try {
        await target.onOk();
        queue = queue.filter((item) => item.id !== id);
        target.resolve(true);
        target.afterClose?.();
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        queue = queue.map((item) => (item.id === id ? { ...item, confirming: false, error: msg || '__OP_FAILED__' } : item));
      }
      return;
    }
    if (!confirmed) target.onCancel?.();
    queue = queue.filter((item) => item.id !== id);
    target.resolve(confirmed);
    target.afterClose?.();
  }

  return {
    get queue() { return queue; },
    confirm: (options) => enqueue(options.kind ?? 'confirm', options),
    info: (options) => enqueue('info', { showCancel: false, ...options }),
    success: (options) => enqueue('success', { showCancel: false, ...options }),
    warning: (options) => enqueue('warning', { showCancel: false, ...options }),
    error: (options) => enqueue('error', { showCancel: false, ...options }),
    destroyAll: clear,
    clear,
    resolve,
  };
}

const sharedModalController = createModalController();
const mountedModalControllers = new Set<ModalConfirmController>();
const modalRoots = new WeakMap<Node, ModalConfirmController>();
const MODAL_CONTROLLER_CONTEXT = Symbol('svadmin-modal-controller');

function onlyMountedModalController(): ModalConfirmController | undefined {
  if (mountedModalControllers.size !== 1) return undefined;
  for (const controller of mountedModalControllers) return controller;
  return undefined;
}

function modalControllerFromFocus(): ModalConfirmController | undefined {
  if (typeof document === 'undefined') return undefined;
  let current: Node | null = document.activeElement;
  while (current) {
    const found = modalRoots.get(current);
    if (found) return found;
    current = current.parentNode;
  }
  return undefined;
}

function activeModalController(): ModalConfirmController {
  return modalControllerFromFocus() ?? onlyMountedModalController() ?? sharedModalController;
}

/** 在 `<App>` 或自定义宿主组件中绑定树作用域 Modal 控制器。 */
export function provideModalController(controller: ModalConfirmController = createModalController()): ModalConfirmController {
  setContext(MODAL_CONTROLLER_CONTEXT, controller);
  mountedModalControllers.add(controller);
  onDestroy(() => {
    mountedModalControllers.delete(controller);
    controller.clear();
  });
  return controller;
}

/** 关联 DOM 根元素与 Modal 控制器，支持焦点触发路由。 */
export function bindModalRoot(node: HTMLElement, controller: ModalConfirmController) {
  modalRoots.set(node, controller);
  return {
    destroy() {
      modalRoots.delete(node);
    },
  };
}

/** 获取当前组件树关联的 Modal 控制器。 */
export function useModalController(): ModalConfirmController {
  try {
    return getContext<ModalConfirmController | undefined>(MODAL_CONTROLLER_CONTEXT) ?? activeModalController();
  } catch {
    return activeModalController();
  }
}

/** 绑定到当前 `<App>` / 上下文的 `Modal.useModal()` 钩子，避免多实例队列串扰。 */
export function useModal(): ModalConfirmFacade {
  return useModalController();
}

export function getModalConfirmQueue(): ModalConfirmInstance[] {
  return activeModalController().queue;
}

export function clearModalConfirmQueue(): void {
  activeModalController().clear();
}

export async function resolveTopModalConfirm(id: number, confirmed: boolean): Promise<void> {
  return activeModalController().resolve(id, confirmed);
}

export const modalConfirm: ModalConfirmFacade = {
  confirm: (options) => activeModalController().confirm(options),
  info: (options) => activeModalController().info(options),
  success: (options) => activeModalController().success(options),
  warning: (options) => activeModalController().warning(options),
  error: (options) => activeModalController().error(options),
  destroyAll: () => activeModalController().destroyAll(),
};
