import type { Snippet } from 'svelte';

export type ModalConfirmKind = 'confirm' | 'info' | 'success' | 'warning' | 'error';

export interface ModalConfirmOptions {
  title?: string;
  content?: string | Snippet;
  okText?: string;
  cancelText?: string;
  kind?: ModalConfirmKind;
  showCancel?: boolean;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
}

export interface ModalConfirmHandle extends PromiseLike<boolean> {
  promise: Promise<boolean>;
  update: (patch: Partial<ModalConfirmOptions>) => void;
  close: () => void;
}

export interface ModalConfirmInstance {
  id: number;
  kind: ModalConfirmKind;
  title: string;
  content: string | Snippet;
  okText?: string;
  cancelText?: string;
  showCancel: boolean;
  confirming: boolean;
  error?: string | undefined;
  onOk?: () => void | Promise<void>;
  onCancel?: () => void;
  resolve: (confirmed: boolean) => void;
}

let nextModalId = 1;
let queue = $state<ModalConfirmInstance[]>([]);

export function getModalConfirmQueue(): ModalConfirmInstance[] {
  return queue;
}

export function clearModalConfirmQueue(): void {
  const pending = queue;
  queue = [];
  for (const item of pending) item.resolve(false);
}

function defaultTitleForKind(kind: ModalConfirmKind): string {
  if (kind === 'error') return 'Error';
  if (kind === 'warning') return 'Warning';
  if (kind === 'success') return 'Success';
  if (kind === 'info') return 'Info';
  return 'Confirm';
}

function enqueueModalConfirm(kind: ModalConfirmKind, options: ModalConfirmOptions): ModalConfirmHandle {
  const id = nextModalId++;
  let settled = false;
  let resolveFn: (confirmed: boolean) => void = () => {};

  const promise = new Promise<boolean>((resolve) => {
    resolveFn = (confirmed: boolean) => {
      if (settled) return;
      settled = true;
      resolve(confirmed);
    };
    const item: ModalConfirmInstance = {
      id,
      kind,
      title: options.title ?? defaultTitleForKind(kind),
      content: options.content ?? '',
      ...(options.okText !== undefined ? { okText: options.okText } : {}),
      ...(options.cancelText !== undefined ? { cancelText: options.cancelText } : {}),
      showCancel: options.showCancel ?? kind === 'confirm',
      confirming: false,
      ...(options.onOk ? { onOk: options.onOk } : {}),
      ...(options.onCancel ? { onCancel: options.onCancel } : {}),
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
        return {
          ...item,
          ...(patch.kind !== undefined ? { kind: patch.kind } : {}),
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.content !== undefined ? { content: patch.content } : {}),
          ...(patch.okText !== undefined ? { okText: patch.okText } : {}),
          ...(patch.cancelText !== undefined ? { cancelText: patch.cancelText } : {}),
          ...(patch.showCancel !== undefined ? { showCancel: patch.showCancel } : {}),
          ...(patch.onOk !== undefined ? { onOk: patch.onOk } : {}),
          ...(patch.onCancel !== undefined ? { onCancel: patch.onCancel } : {}),
        };
      });
    },
    close() {
      queue = queue.filter((item) => item.id !== id);
      resolveFn(false);
    },
  };
  return handle;
}

export async function resolveTopModalConfirm(id: number, confirmed: boolean): Promise<void> {
  const target = queue.find((item) => item.id === id);
  if (!target) return;
  if (confirmed && target.onOk) {
    queue = queue.map((item) => (item.id === id ? { ...item, confirming: true, error: undefined } : item));
    try {
      await target.onOk();
      queue = queue.filter((item) => item.id !== id);
      target.resolve(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      queue = queue.map((item) => (item.id === id ? { ...item, confirming: false, error: msg || 'Operation failed' } : item));
    }
    return;
  }
  if (!confirmed) target.onCancel?.();
  queue = queue.filter((item) => item.id !== id);
  target.resolve(confirmed);
}

export const modalConfirm = {
  confirm: (options: ModalConfirmOptions) => enqueueModalConfirm(options.kind ?? 'confirm', options),
  info: (options: ModalConfirmOptions) => enqueueModalConfirm('info', { showCancel: false, ...options }),
  success: (options: ModalConfirmOptions) => enqueueModalConfirm('success', { showCancel: false, ...options }),
  warning: (options: ModalConfirmOptions) => enqueueModalConfirm('warning', { showCancel: false, ...options }),
  error: (options: ModalConfirmOptions) => enqueueModalConfirm('error', { showCancel: false, ...options }),
  destroyAll: clearModalConfirmQueue,
};
