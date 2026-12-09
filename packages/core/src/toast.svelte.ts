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
  onClose?: () => void;
}

export interface ToastCallOptions {
  content: string;
  key?: string | undefined;
  duration?: number | undefined;
  closable?: boolean | undefined;
  onClose?: (() => void) | undefined;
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
const closeTimers=new Map<number,ReturnType<typeof setTimeout>>();
const activeToastsByKeyOrId=new Map<string|number,ToastItem>();

function clearCloseTimer(id: number): void {
  const timer=closeTimers.get(id);
  if(timer) {
    clearTimeout(timer);
    closeTimers.delete(id);
  }
}

function trackToast(item: ToastItem): void {
  activeToastsByKeyOrId.set(item.id,item);
  if(item.key!==undefined) activeToastsByKeyOrId.set(item.key,item);
}

function untrackToast(item: ToastItem): void {
  activeToastsByKeyOrId.delete(item.id);
  if(item.key!==undefined) activeToastsByKeyOrId.delete(item.key);
}

function scheduleOnClose(item: ToastItem): void {
  clearCloseTimer(item.id);
  if(item.onClose&&item.duration!==undefined&&item.duration>0) {
    const timer=setTimeout(() => {
      closeTimers.delete(item.id);
      untrackToast(item);
      item.onClose?.();
    },item.duration);
    closeTimers.set(item.id,timer);
  }
}

let queue=$state<ToastItem[]>([]);
export function getToastQueue() { return queue; }
export function consumeToastQueue() {
  for(const item of queue) trackToast(item);
  queue=[];
}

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
  options?: { key?: string,closable?: boolean,onUndo?: () => void,onTimeout?: () => void,onClose?: () => void }
): string|number {
  if(options?.key) {
    const queuedIdx=queue.findIndex(q => q.key===options.key);
    if(queuedIdx!==-1) {
      const existing=queue[queuedIdx];
      // 同队列中首个消息去重保留；仅当由 loading 状态升级为终态时原地替换。
      if(existing&&existing.type==='loading'&&type!=='loading') {
        const updated: ToastItem={ ...existing,type,message,duration,...definedOptions({ closable: options.closable, onClose: options.onClose }) };
        queue[queuedIdx]=updated;
        trackToast(updated);
        scheduleOnClose(updated);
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
    const item: ToastItem={
      id,
      type,
      message,
      duration,
      ...definedOptions({ key: options?.key, closable: options?.closable, onClose: options?.onClose }),
    };
    queue.push(item);
    trackToast(item);
    scheduleOnClose(item);
    return options?.key??id;
  }
  const id=nextId++;
  const undoItem: ToastItem={ id,type,message,duration,...options };
  toasts=[...toasts,undoItem];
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
    const tracked=new Set(activeToastsByKeyOrId.values());
    resetToast();
    for(const item of tracked) item.onClose?.();
    dismissQueue=[{ key: null }];
    return;
  }
  const activeMatch=activeToastsByKeyOrId.get(key);
  const matched=[
    ...queue.filter(q => q.key===key||q.id===key),
    ...(activeMatch ? [activeMatch] : []),
  ];
  const seen=new Set<number>();
  for(const item of matched) {
    if(seen.has(item.id)) continue;
    seen.add(item.id);
    clearCloseTimer(item.id);
    untrackToast(item);
    item.onClose?.();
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
  clearCloseTimer(id);
  toasts=toasts.filter(t => t.id!==id);
}

export function updateToast(
  keyOrId: string|number,
  patch: Partial<{ type: ToastType; message: string; content: string; duration: number; closable: boolean; onClose: () => void }>,
): void {
  const resolvedMessage = patch.message ?? patch.content;
  const normalizedPatch: Partial<ToastItem> = {
    ...(patch.type !== undefined ? { type: patch.type } : {}),
    ...(resolvedMessage !== undefined ? { message: resolvedMessage } : {}),
    ...(patch.duration !== undefined ? { duration: patch.duration } : {}),
    ...(patch.closable !== undefined ? { closable: patch.closable } : {}),
    ...(patch.onClose !== undefined ? { onClose: patch.onClose } : {}),
  };
  const target = queue.find(q => q.key === keyOrId || q.id === keyOrId);
  if (target) {
    const updated: ToastItem = { ...target, ...normalizedPatch };
    queue = queue.map(q => (q.key === keyOrId || q.id === keyOrId ? updated : q));
    trackToast(updated);
    scheduleOnClose(updated);
    return;
  }
  const active = activeToastsByKeyOrId.get(keyOrId);
  if (active) {
    const nextType = normalizedPatch.type ?? active.type;
    const nextDuration = normalizedPatch.duration ?? (nextType === 'loading' ? 0 : (active.duration ?? toastGlobalConfig.duration ?? 3000));
    const updated: ToastItem = {
      ...active,
      ...normalizedPatch,
      id: active.id,
      type: nextType,
      duration: nextDuration,
    };
    queue.push(updated);
    trackToast(updated);
    scheduleOnClose(updated);
    return;
  }
  const nextType = normalizedPatch.type ?? 'normal';
  const id = typeof keyOrId === 'number' ? keyOrId : nextId++;
  const created: ToastItem = {
    id,
    type: nextType,
    message: normalizedPatch.message ?? '',
    duration: normalizedPatch.duration ?? (nextType === 'loading' ? 0 : (toastGlobalConfig.duration ?? 3000)),
    ...(typeof keyOrId === 'string' ? { key: keyOrId } : {}),
    ...(normalizedPatch.closable !== undefined ? { closable: normalizedPatch.closable } : {}),
    ...(normalizedPatch.onClose !== undefined ? { onClose: normalizedPatch.onClose } : {}),
  };
  queue.push(created);
  trackToast(created);
  scheduleOnClose(created);
}

export function resetToast(): void {
  for(const timer of undoableTimers.values()) clearTimeout(timer);
  undoableTimers.clear();
  for(const timer of closeTimers.values()) clearTimeout(timer);
  closeTimers.clear();
  activeToastsByKeyOrId.clear();
  queue=[];
  dismissQueue=[];
  promiseQueue=[];
  toasts=[];
  toastGlobalConfig={};
}

type ToastMethodInput = string | ToastCallOptions;
type ToastMethodExtra = { key?: string; closable?: boolean; onClose?: () => void };

function invokeTypedToast(
  type: ToastType,
  msgOrOpts: ToastMethodInput,
  duration?: number,
  opts?: ToastMethodExtra,
  defaultDuration?: number,
): string | number {
  if (typeof msgOrOpts === 'object' && msgOrOpts !== null) {
    return addToast(
      type,
      msgOrOpts.content,
      msgOrOpts.duration ?? defaultDuration,
      definedOptions({
        key: msgOrOpts.key,
        closable: msgOrOpts.closable,
        onClose: msgOrOpts.onClose,
      }),
    );
  }
  return addToast(type, msgOrOpts, duration ?? defaultDuration, opts);
}

export function useMessage() {
  return toast;
}

export const toast={
  config: configureToast,
  useMessage,
  success: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('success',msg,duration,opts),
  error: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('error',msg,duration,opts,5000),
  info: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('info',msg,duration,opts),
  normal: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('normal',msg,duration,opts),
  warning: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('warning',msg,duration,opts,4000),
  loading: (msg: ToastMethodInput,duration?: number,opts?: ToastMethodExtra) => invokeTypedToast('loading',msg,duration,opts,0),
  open: (opts: { key?: string; type?: ToastType; message?: string; content?: string; duration?: number; closable?: boolean; onClose?: () => void }) =>
    addToast(opts.type??'normal',opts.message??opts.content??'',opts.duration,definedOptions({ key: opts.key, closable: opts.closable, onClose: opts.onClose })),
  update: updateToast,
  dismiss: (key?: string|number) => dismissToast(key),
  destroy: (key?: string|number) => dismissToast(key),
  undoable: (msg: string,duration: number,onUndo: () => void,onTimeout: () => void) =>
    addToast('undoable',msg,duration,{ onUndo,onTimeout }),
  promise: <T>(promise: Promise<T>,opts: { loading: string; success: string; error: string }) => {
    promiseQueue.push({ id: nextId++,promise,opts });
    return promise;
  },
};
