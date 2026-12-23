/**
 * Horizon-17 `h17-10`: Headless Web Notification Controller (`createAINotification`)
 * for background long-running AI agent turns, approvals, and completions.
 */

export type AINotificationPermission = 'default' | 'denied' | 'granted' | 'unsupported';

export interface AINotificationInstanceLike {
  onclick: ((event: unknown) => void) | null;
  onclose: ((event: unknown) => void) | null;
  close(): void;
}

export interface AINotificationConstructorLike {
  readonly permission: 'default' | 'denied' | 'granted';
  requestPermission?: () => Promise<'default' | 'denied' | 'granted'>;
  new (
    title: string,
    options?: {
      readonly body?: string;
      readonly icon?: string;
      readonly tag?: string;
      readonly silent?: boolean;
      readonly data?: unknown;
    },
  ): AINotificationInstanceLike;
}

export interface CreateAINotificationOptions {
  readonly NotificationClass?: AINotificationConstructorLike | undefined;
  readonly isDocumentHidden?: (() => boolean) | undefined;
  readonly focusWindow?: (() => void) | undefined;
}

export interface AINotificationOpenOptions {
  readonly title: string;
  readonly body?: string | undefined;
  readonly icon?: string | undefined;
  readonly tag?: string | undefined;
  readonly silent?: boolean | undefined;
  readonly data?: unknown;
  /** Auto-close notification after `durationMs` milliseconds. */
  readonly durationMs?: number | undefined;
  /** Only show notification when `document.hidden` is true. */
  readonly requireHiddenDocument?: boolean | undefined;
  readonly onClick?: ((event: unknown) => void) | undefined;
  readonly onClose?: ((event: unknown) => void) | undefined;
}

export interface AINotificationHandle {
  readonly key: string;
  close(): void;
}

export interface AINotificationController {
  readonly permission: AINotificationPermission;
  requestPermission(): Promise<AINotificationPermission>;
  open(options: AINotificationOpenOptions): AINotificationHandle | null;
  close(tagOrKey: string): void;
  closeAll(): void;
}

interface ActiveEntry {
  readonly instance: AINotificationInstanceLike;
  timer?: ReturnType<typeof setTimeout> | undefined;
}

export function createAINotification(
  controllerOptions: CreateAINotificationOptions = {},
): AINotificationController {
  const resolveCtor = (): AINotificationConstructorLike | undefined => {
    if (controllerOptions.NotificationClass) return controllerOptions.NotificationClass;
    const g = globalThis as { Notification?: AINotificationConstructorLike };
    return typeof g.Notification === 'function' ? g.Notification : undefined;
  };

  const isHidden =
    controllerOptions.isDocumentHidden ??
    (() => (typeof document !== 'undefined' ? Boolean(document.hidden) : false));

  const focusWin =
    controllerOptions.focusWindow ??
    (() => {
      if (typeof window !== 'undefined' && typeof window.focus === 'function') {
        window.focus();
      }
    });

  const activeByKey = new Map<string, ActiveEntry>();
  let autoSeq = 0;

  function disposeKey(key: string, invokeClose = true): void {
    const existing = activeByKey.get(key);
    if (!existing) return;
    activeByKey.delete(key);
    if (existing.timer !== undefined) {
      clearTimeout(existing.timer);
    }
    if (invokeClose) {
      existing.instance.close();
    }
  }

  return {
    get permission(): AINotificationPermission {
      const Ctor = resolveCtor();
      return Ctor ? Ctor.permission : 'unsupported';
    },

    async requestPermission(): Promise<AINotificationPermission> {
      const Ctor = resolveCtor();
      if (!Ctor) return 'unsupported';
      if (Ctor.permission === 'granted' || Ctor.permission === 'denied') {
        return Ctor.permission;
      }
      if (typeof Ctor.requestPermission !== 'function') {
        return Ctor.permission;
      }
      return Ctor.requestPermission();
    },

    open(options: AINotificationOpenOptions): AINotificationHandle | null {
      const Ctor = resolveCtor();
      if (!Ctor || Ctor.permission !== 'granted') return null;
      if (options.requireHiddenDocument && !isHidden()) return null;

      autoSeq += 1;
      const key = options.tag?.trim() || `ai_notif_${autoSeq}`;
      if (activeByKey.has(key)) {
        disposeKey(key, true);
      }

      const instance = new Ctor(options.title, {
        ...(options.body !== undefined ? { body: options.body } : {}),
        ...(options.icon !== undefined ? { icon: options.icon } : {}),
        ...(options.tag !== undefined ? { tag: options.tag } : {}),
        ...(options.silent !== undefined ? { silent: options.silent } : {}),
        ...(options.data !== undefined ? { data: options.data } : {}),
      });

      const entry: ActiveEntry = { instance };
      activeByKey.set(key, entry);

      instance.onclick = (ev) => {
        focusWin();
        options.onClick?.(ev);
        disposeKey(key, true);
      };

      instance.onclose = (ev) => {
        disposeKey(key, false);
        options.onClose?.(ev);
      };

      if (options.durationMs !== undefined && Number.isFinite(options.durationMs) && options.durationMs > 0) {
        entry.timer = setTimeout(() => {
          disposeKey(key, true);
        }, options.durationMs);
      }

      return {
        key,
        close: () => disposeKey(key, true),
      };
    },

    close(tagOrKey: string): void {
      disposeKey(tagOrKey, true);
    },

    closeAll(): void {
      for (const key of [...activeByKey.keys()]) {
        disposeKey(key, true);
      }
    },
  };
}
