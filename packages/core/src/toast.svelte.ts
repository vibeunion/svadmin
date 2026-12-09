import { definedOptions } from './defined-options';
export type ToastType='success'|'error'|'info'|'warning'|'normal'|'loading'|'undoable';

export interface ToastItem {
  id: number;
  key?: string;
  type: ToastType;
  message: string;
  duration?: number;
  closable?: boolean;
  onUndo?: () => void;
  onTimeout?: () => void;
}

export interface ToastGlobalConfig {
  top?: number | string | undefined;
  duration?: number | undefined;
  maxCount?: number | undefined;
  placement?: 'top' | 'bottom' | undefined;
}

let toastGlobalConfig = $state<ToastGlobalConfig>({});
export function getToastConfig(): ToastGlobalConfig { return toastGlobalConfig; }
export function configureToast(config: ToastGlobalConfig): void {
  toastGlobalConfig = { ...toastGlobalConfig, ...config };
}

let nextId=0;
const undoableTimers=new Map<number,ReturnType<typeof setTimeout>>();

let queue=$state<ToastItem[]>([]);
export function getToastQueue() { return queue; }
export function consumeToastQueue() { queue=[]; }

let dismissQueue=$state<Array<{ key: string|number|null }>>([]);
export function getToastDismissQueue() { return dismissQueue; }
export function consumeToastDismissQueue() { dismissQueue=[]; }

let promiseQueue=$state<{ id: number; promise: Promise<unknown>; opts: { loading: string; success: string; error: string } }[]>([]);
export function getPromiseQueue() { return promiseQueue; }
export function consumePromiseQueue() { promiseQueue=[]; }

let toasts=$state<ToastItem[]>([]);
export function getToasts(): ToastItem[] { return toasts; }

export function addToast(
  type: ToastType,
  message: string,
  duration=type==='loading'? 0:(toastGlobalConfig.duration ?? 3000),
  options?: { key?: string,closable?: boolean,onUndo?: () => void,onTimeout?: () => void }
): string|number {
  if(options?.key) {
    const queuedIdx=queue.findIndex(q => q.key===options.key);
    if(queuedIdx!==-1) {
      const existing=queue[queuedIdx];
      // 同队列中首个消息去重保留；仅当由 loading 状态升级为终态时原地替换。
      if(existing&&existing.type==='loading'&&type!=='loading') {
        queue[queuedIdx]={ ...existing,type,message,duration };
      }
      return options.key;
    }
    const toastIdx=toasts.findIndex(t => t.key===options.key);
    if(toastIdx!==-1) {
      if(type==='undoable') return options.key;
      toasts=toasts.filter(t => t.key!==options.key);
    }
  }
  if(type!=='undoable') {
    const id=nextId++;
    queue.push({ id,type,message,duration,...definedOptions({ key: options?.key, closable: options?.closable }) });
    return options?.key??id;
  }
  const id=nextId++;
  toasts=[...toasts,{ id,type,message,duration,...options }];
  const timer=setTimeout(() => {
    undoableTimers.delete(id);
    options?.onTimeout?.();
    removeToast(id);
  },duration);
  undoableTimers.set(id,timer);
  return options?.key??id;
}

export function dismissToast(key?: string|number): void {
  if(key===undefined) {
    resetToast();
    dismissQueue=[{ key: null }];
    return;
  }
  queue=queue.filter(q => q.key!==key&&q.id!==key);
  toasts=toasts.filter(t => t.key!==key&&t.id!==key);
  dismissQueue=[...dismissQueue,{ key }];
}

export function removeToast(id: number): void {
  const timer=undoableTimers.get(id);
  if(timer) {
    clearTimeout(timer);
    undoableTimers.delete(id);
  }
  toasts=toasts.filter(t => t.id!==id);
}

export function updateToast(
  keyOrId: string|number,
  patch: Partial<{ type: ToastType; message: string; duration: number; closable: boolean }>,
): void {
  const nextType = patch.type ?? 'normal';
  const target = queue.find(q => q.key === keyOrId || q.id === keyOrId);
  if (target) {
    queue = queue.map(q => (q.key === keyOrId || q.id === keyOrId ? { ...q, ...patch } : q));
    return;
  }
  const id = nextId++;
  queue.push({
    id,
    type: nextType,
    message: patch.message ?? '',
    duration: patch.duration ?? (nextType === 'loading' ? 0 : (toastGlobalConfig.duration ?? 3000)),
    ...(typeof keyOrId === 'string' ? { key: keyOrId } : {}),
    ...(patch.closable !== undefined ? { closable: patch.closable } : {}),
  });
}

export function resetToast(): void {
  for(const timer of undoableTimers.values()) clearTimeout(timer);
  undoableTimers.clear();
  queue=[];
  dismissQueue=[];
  promiseQueue=[];
  toasts=[];
  toastGlobalConfig={};
}

export const toast={
  config: configureToast,
  success: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('success',msg,duration,opts),
  error: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('error',msg,duration??5000,opts),
  info: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('info',msg,duration,opts),
  normal: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('normal',msg,duration,opts),
  warning: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('warning',msg,duration??4000,opts),
  loading: (msg: string,duration?: number,opts?: { key?: string; closable?: boolean }) => addToast('loading',msg,duration??0,opts),
  open: (opts: { key?: string; type?: ToastType; message: string; duration?: number; closable?: boolean }) =>
    addToast(opts.type??'normal',opts.message,opts.duration,definedOptions({ key: opts.key, closable: opts.closable })),
  update: updateToast,
  dismiss: (key?: string|number) => dismissToast(key),
  destroy: () => dismissToast(),
  undoable: (msg: string,duration: number,onUndo: () => void,onTimeout: () => void) =>
    addToast('undoable',msg,duration,{ onUndo,onTimeout }),
  promise: <T>(promise: Promise<T>,opts: { loading: string; success: string; error: string }) => {
    promiseQueue.push({ id: nextId++,promise,opts });
    return promise;
  },
};
