import { getContext, onDestroy, setContext, type Snippet } from 'svelte';

export type NotificationTone = 'info' | 'success' | 'warning' | 'danger';
export type NotificationPlacement = 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top' | 'bottom';
export type NotificationPosition = NotificationPlacement | 'topRight' | 'topLeft' | 'bottomRight' | 'bottomLeft';

export interface NotificationOptions {
  key?: string | undefined;
  id?: string | undefined;
  title: string | Snippet;
  description?: string | Snippet | undefined;
  content?: string | Snippet | undefined;
  icon?: Snippet | undefined;
  btn?: Snippet<[() => void]> | undefined;
  tone?: NotificationTone | undefined;
  type?: NotificationTone | undefined;
  placement?: NotificationPlacement | undefined;
  position?: NotificationPosition | undefined;
  duration?: number | undefined;
  pauseOnHover?: boolean | undefined;
  showProgress?: boolean | undefined;
  actionLabel?: string | undefined;
  onAction?: (() => void) | undefined;
  onClose?: (() => void) | undefined;
  onClick?: (() => void) | undefined;
  closable?: boolean | undefined;
}

export interface NotificationGlobalConfig {
  maxCount?: number | undefined;
  duration?: number | undefined;
  placement?: NotificationPlacement | NotificationPosition | undefined;
  top?: number | undefined;
  bottom?: number | undefined;
  pauseOnHover?: boolean | undefined;
  showProgress?: boolean | undefined;
  stack?: boolean | { threshold?: number | undefined } | undefined;
}

export interface NotificationRecord extends Omit<NotificationOptions, 'id'> {
  id: number;
  tone: NotificationTone;
  placement: NotificationPlacement;
  duration: number;
  pauseOnHover: boolean;
  showProgress: boolean;
}
export interface NotificationController {
  readonly items: NotificationRecord[];
  config(next: NotificationGlobalConfig): void;
  getConfig(): NotificationGlobalConfig;
  open(options: NotificationOptions): number;
  update(idOrKey: number | string, patch: Partial<NotificationOptions>): void;
  pauseTimer(id: number): void;
  resumeTimer(id: number): void;
  close(id: number): void;
  closeByKey(key: string): void;
  clear(): void;
  info(title: string | Snippet, description?: string | Snippet, options?: Omit<NotificationOptions, 'title' | 'description' | 'tone'>): number;
  success(title: string | Snippet, description?: string | Snippet, options?: Omit<NotificationOptions, 'title' | 'description' | 'tone'>): number;
  warning(title: string | Snippet, description?: string | Snippet, options?: Omit<NotificationOptions, 'title' | 'description' | 'tone'>): number;
  danger(title: string | Snippet, description?: string | Snippet, options?: Omit<NotificationOptions, 'title' | 'description' | 'tone'>): number;
  error(title: string | Snippet, description?: string | Snippet, options?: Omit<NotificationOptions, 'title' | 'description' | 'tone'>): number;
}

type ToneOptions = Omit<NotificationOptions, 'title' | 'description' | 'tone'>;

export function createNotificationController(): NotificationController {
  let nextId = 0;
  let items = $state<NotificationRecord[]>([]);
  let globalConfig = $state<NotificationGlobalConfig>({});
  const timers = new Map<number, ReturnType<typeof setTimeout>>();

  function config(next: NotificationGlobalConfig): void {
    globalConfig = { ...globalConfig, ...next };
    if (globalConfig.maxCount !== undefined && globalConfig.maxCount > 0) {
      while (items.length > globalConfig.maxCount) {
        const oldest = items[0];
        if (!oldest) break;
        close(oldest.id);
      }
    }
  }

  function getConfig(): NotificationGlobalConfig {
    return globalConfig;
  }

  function close(id: number): void {
    const target = items.find((item) => item.id === id);
    const timer = timers.get(id);
    if (timer) clearTimeout(timer);
    timers.delete(id);
    items = items.filter((item) => item.id !== id);
    target?.onClose?.();
  }

  function closeByKey(key: string): void {
    for (const item of items.filter((entry) => entry.key === key)) close(item.id);
  }

  function clear(): void {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    const pending = items;
    items = [];
    for (const item of pending) {
      item.onClose?.();
    }
  }

  function scheduleClose(id: number, duration: number): void {
    const prev = timers.get(id);
    if (prev) clearTimeout(prev);
    timers.delete(id);
    if (duration > 0) {
      timers.set(id, setTimeout(() => close(id), duration));
    }
  }

  function pauseTimer(id: number): void {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
  }

  function resumeTimer(id: number): void {
    const found = items.find((entry) => entry.id === id);
    if (found && found.pauseOnHover && found.duration > 0) {
      scheduleClose(found.id, found.duration);
    }
  }

  function resolvePlacement(options: Partial<NotificationOptions>): NotificationPlacement {
    const placementMap: Record<string, NotificationPlacement> = {
      topRight: 'top-right',
      topLeft: 'top-left',
      bottomRight: 'bottom-right',
      bottomLeft: 'bottom-left',
      'top-right': 'top-right',
      'top-left': 'top-left',
      'bottom-right': 'bottom-right',
      'bottom-left': 'bottom-left',
      top: 'top',
      bottom: 'bottom',
    };
    return placementMap[options.placement ?? options.position ?? 'top-right'] ?? 'top-right';
  }

  function open(options: NotificationOptions): number {
    const key = options.key ?? options.id;
    const existing = key ? items.find((entry) => entry.key === key) : undefined;
    if (existing) {
      update(existing.id, { ...options, key });
      return existing.id;
    }
    if (globalConfig.maxCount !== undefined && globalConfig.maxCount > 0) {
      while (items.length >= globalConfig.maxCount) {
        const oldest = items[0];
        if (!oldest) break;
        close(oldest.id);
      }
    }
    const explicitPlacement = options.placement
      ?? (typeof globalConfig.placement === 'string' && globalConfig.placement.includes('-')
        ? globalConfig.placement as NotificationPlacement
        : undefined);
    const explicitPosition = options.position ?? globalConfig.placement;
    const resolvedPlacement = resolvePlacement({
      ...(explicitPlacement === undefined ? {} : { placement: explicitPlacement }),
      ...(explicitPosition === undefined ? {} : { position: explicitPosition }),
    });
    const resolvedDescription = options.description ?? options.content;
    const resolvedTone = options.tone ?? options.type ?? 'info';

    const item: NotificationRecord = {
      ...options,
      id: nextId++,
      ...(key === undefined ? {} : { key }),
      ...(resolvedDescription === undefined ? {} : { description: resolvedDescription }),
      tone: resolvedTone,
      placement: resolvedPlacement,
      duration: options.duration ?? globalConfig.duration ?? 3000,
      pauseOnHover: options.pauseOnHover ?? globalConfig.pauseOnHover ?? true,
      showProgress: options.showProgress ?? globalConfig.showProgress ?? false,
    };
    items = [...items, item];
    scheduleClose(item.id, item.duration);
    return item.id;
  }

  function update(idOrKey: number | string, patch: Partial<NotificationOptions>): void {
    items = items.map((entry) => {
      const matched = typeof idOrKey === 'number' ? entry.id === idOrKey : entry.key === idOrKey;
      if (!matched) return entry;
      const next: NotificationRecord = {
        ...entry,
        ...patch,
        id: entry.id,
        tone: patch.tone ?? patch.type ?? entry.tone,
        placement: patch.placement || patch.position ? resolvePlacement(patch) : entry.placement,
        duration: patch.duration ?? entry.duration,
        pauseOnHover: patch.pauseOnHover ?? entry.pauseOnHover,
        showProgress: patch.showProgress ?? entry.showProgress,
      };
      if (patch.content !== undefined && patch.description === undefined) {
        next.description = patch.content;
      }
      scheduleClose(next.id, next.duration);
      return next;
    });
  }

  function withTone(tone: NotificationTone) {
    return (title: string | Snippet, description?: string | Snippet, options?: ToneOptions) =>
      open({ ...options, title, ...(description ? { description } : {}), tone });
  }

  return {
    get items() { return items; },
    config,
    getConfig,
    open,
    update,
    pauseTimer,
    resumeTimer,
    close,
    closeByKey,
    clear,
    info: withTone('info'),
    success: withTone('success'),
    warning: withTone('warning'),
    danger: withTone('danger'),
    error: withTone('danger'),
  };
}

const sharedController = createNotificationController();
const mountedControllers = new Set<NotificationController>();
const notificationRoots = new WeakMap<Node, NotificationController>();

const NOTIFICATION_CONTEXT = Symbol('svadmin-notification-controller');

function onlyMountedController(): NotificationController | undefined {
  if (mountedControllers.size !== 1) return undefined;
  for (const controller of mountedControllers) return controller;
  return undefined;
}

function controllerFromFocus(): NotificationController | undefined {
  if (typeof document === 'undefined') return undefined;
  let current: Node | null = document.activeElement;
  while (current) {
    const found = notificationRoots.get(current);
    if (found) return found;
    current = current.parentNode;
  }
  return undefined;
}

/** 聚焦所在的 AdminApp 优先；只有一个已挂载应用时走该应用；否则使用未归属队列。 */
function activeController(): NotificationController {
  return controllerFromFocus() ?? onlyMountedController() ?? sharedController;
}

/**
 * 在 AdminApp（或自定义宿主）初始化时调用，使通知队列只属于当前组件树。
 */
export function provideNotificationController(controller: NotificationController = createNotificationController()): NotificationController {
  setContext(NOTIFICATION_CONTEXT, controller);
  mountedControllers.add(controller);
  onDestroy(() => {
    mountedControllers.delete(controller);
    controller.clear();
  });
  return controller;
}

/** 把 DOM 根和当前树的通知队列关联起来，供命令式 `notification` 在点击时定位宿主。 */
export function bindNotificationRoot(node: HTMLElement, controller: NotificationController) {
  notificationRoots.set(node, controller);
  return {
    destroy() {
      notificationRoots.delete(node);
    },
  };
}

/** 组件初始化时捕获当前树的通知队列。异步回调仍写回这个队列。 */
export function useNotificationController(): NotificationController {
  return getContext<NotificationController | undefined>(NOTIFICATION_CONTEXT) ?? activeController();
}

export function getNotifications(): NotificationRecord[] {
  return activeController().items;
}

export function closeNotification(id: number): void {
  activeController().close(id);
}

export function closeNotificationByKey(key: string): void {
  activeController().closeByKey(key);
}

export function clearNotifications(): void {
  activeController().clear();
}

export const notification: NotificationController = {
  get items() { return activeController().items; },
  config: (next) => activeController().config(next),
  getConfig: () => activeController().getConfig(),
  open: (options) => activeController().open(options),
  update: (idOrKey, patch) => activeController().update(idOrKey, patch),
  pauseTimer: (id) => activeController().pauseTimer(id),
  resumeTimer: (id) => activeController().resumeTimer(id),
  close: (id) => activeController().close(id),
  closeByKey: (key) => activeController().closeByKey(key),
  clear: () => activeController().clear(),
  info: (title, description, options) => activeController().info(title, description, options),
  success: (title, description, options) => activeController().success(title, description, options),
  warning: (title, description, options) => activeController().warning(title, description, options),
  danger: (title, description, options) => activeController().danger(title, description, options),
  error: (title, description, options) => activeController().error(title, description, options),
};
