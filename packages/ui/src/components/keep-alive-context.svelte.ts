import { getContext, hasContext, onDestroy, setContext, untrack } from 'svelte';
import type {
  WorkspaceDraftJsonObject,
  WorkspaceTabStateAdapter,
} from './workspace-tab-state.js';

export interface KeepAliveFormDraftAdapter {
  hasDraft?: () => boolean;
  captureDraft?: () => WorkspaceDraftJsonObject | Record<string, unknown> | undefined;
  restoreDraft?: (draft: WorkspaceDraftJsonObject | Record<string, unknown>) => void;
}

export interface ProvideKeepAliveContextOptions {
  getActivePath?: () => string;
  isActive?: () => boolean;
  getTabStateAdapter?: () => WorkspaceTabStateAdapter | undefined;
}

export type KeepAliveActivatedCallback = (() => void) | (() => () => void);

interface PaneListeners {
  activated: Set<KeepAliveActivatedCallback>;
  deactivated: Set<() => void>;
  cleanups: Set<() => void>;
  draftAdapters: Set<KeepAliveFormDraftAdapter>;
  draftData?: WorkspaceDraftJsonObject;
}

export interface KeepAliveController {
  readonly activePath: string;
  isPaneActive(panePath?: string): boolean;
  setRenderingPanePath(panePath: string): void;
  resolvePanePath(): string;
  registerActivated(panePath: string, cb: KeepAliveActivatedCallback): () => void;
  registerDeactivated(panePath: string, cb: () => void): () => void;
  registerDraftAdapter(panePath: string, adapter: KeepAliveFormDraftAdapter): () => void;
  notifyTransition(prevPath: string | null, nextPath: string): void;
  capturePaneDrafts(panePath: string): void;
  restorePaneDrafts(panePath: string): void;
  evictPane(panePath: string): void;
}

const KEEP_ALIVE_CONTEXT_KEY = Symbol('svadmin-keep-alive-context');
const DEFAULT_PANE_PATH = '__default__';

function isPlainDraftRecord(value: unknown): value is WorkspaceDraftJsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * 为 Keep-Alive 视口提供激活/失活生命周期与表单草稿适配器上下文。
 */
export function provideKeepAliveContext(
  input?: (() => boolean) | (() => string) | ProvideKeepAliveContextOptions,
): KeepAliveController {
  const opts: ProvideKeepAliveContextOptions =
    typeof input === 'function'
      ? {
          getActivePath: () => {
            const res = input();
            return typeof res === 'string' ? res : res ? DEFAULT_PANE_PATH : '';
          },
          isActive: () => {
            const res = input();
            return typeof res === 'boolean' ? res : Boolean(res);
          },
        }
      : (input ?? {});

  const panes = new Map<string, PaneListeners>();
  let renderingPanePath: string | null = null;
  let lastNotifiedPath: string | null = untrack(() => opts.getActivePath?.() ?? (opts.isActive?.() ? DEFAULT_PANE_PATH : null));

  function ensurePane(panePath: string): PaneListeners {
    let entry = panes.get(panePath);
    if (!entry) {
      entry = {
        activated: new Set(),
        deactivated: new Set(),
        cleanups: new Set(),
        draftAdapters: new Set(),
      };
      panes.set(panePath, entry);
    }
    return entry;
  }

  function runCleanups(entry: PaneListeners): void {
    for (const cleanup of entry.cleanups) {
      try {
        cleanup();
      } catch {
        // 清理失败不阻断其它页签生命周期
      }
    }
    entry.cleanups.clear();
  }

  function activatePane(panePath: string): void {
    const entry = panes.get(panePath);
    if (!entry) return;
    runCleanups(entry);
    for (const cb of entry.activated) {
      const cleanup = cb();
      if (typeof cleanup === 'function') {
        entry.cleanups.add(cleanup);
      }
    }
  }

  function deactivatePane(panePath: string): void {
    const entry = panes.get(panePath);
    if (!entry) return;
    runCleanups(entry);
    for (const cb of entry.deactivated) {
      cb();
    }
  }

  const controller: KeepAliveController = {
    get activePath() {
      if (opts.getActivePath) return opts.getActivePath() || '/';
      if (opts.isActive) return opts.isActive() ? DEFAULT_PANE_PATH : '';
      return DEFAULT_PANE_PATH;
    },
    isPaneActive(panePath?: string) {
      const target = panePath ?? DEFAULT_PANE_PATH;
      if (opts.getActivePath) return (opts.getActivePath() || '/') === target;
      if (opts.isActive) return opts.isActive();
      return true;
    },
    setRenderingPanePath(panePath: string) {
      renderingPanePath = panePath;
    },
    resolvePanePath() {
      return renderingPanePath ?? controller.activePath;
    },
    registerActivated(panePath: string, cb: KeepAliveActivatedCallback) {
      const entry = ensurePane(panePath);
      entry.activated.add(cb);
      if (controller.isPaneActive(panePath)) {
        queueMicrotask(() => {
          if (entry.activated.has(cb) && controller.isPaneActive(panePath)) {
            const cleanup = cb();
            if (typeof cleanup === 'function') {
              entry.cleanups.add(cleanup);
            }
          }
        });
      }
      return () => {
        entry.activated.delete(cb);
      };
    },
    registerDeactivated(panePath: string, cb: () => void) {
      const entry = ensurePane(panePath);
      entry.deactivated.add(cb);
      return () => {
        entry.deactivated.delete(cb);
      };
    },
    registerDraftAdapter(panePath: string, adapter: KeepAliveFormDraftAdapter) {
      const entry = ensurePane(panePath);
      entry.draftAdapters.add(adapter);
      controller.restorePaneDrafts(panePath);
      return () => {
        entry.draftAdapters.delete(adapter);
      };
    },
    notifyTransition(prevPath: string | null, nextPath: string) {
      if (prevPath && prevPath !== nextPath) {
        controller.capturePaneDrafts(prevPath);
        deactivatePane(prevPath);
      }
      if (nextPath && nextPath !== lastNotifiedPath) {
        lastNotifiedPath = nextPath;
        activatePane(nextPath);
        controller.restorePaneDrafts(nextPath);
      }
    },
    capturePaneDrafts(panePath: string) {
      const adapter = opts.getTabStateAdapter?.();
      const entry = panes.get(panePath);
      if (!entry || entry.draftAdapters.size === 0) return;
      let hasDraft = false;
      let mergedDraft: WorkspaceDraftJsonObject | undefined;
      for (const draftAdapter of entry.draftAdapters) {
        if (draftAdapter.hasDraft?.()) hasDraft = true;
        const captured = draftAdapter.captureDraft?.();
        if (isPlainDraftRecord(captured)) {
          mergedDraft = { ...(mergedDraft ?? {}), ...captured };
          hasDraft = true;
        }
      }
      if (hasDraft && mergedDraft) {
        entry.draftData = mergedDraft;
      } else {
        delete entry.draftData;
      }
      adapter?.capture(
        { id: panePath, path: panePath },
        {
          draft: hasDraft,
          ...(mergedDraft ? { draftData: mergedDraft } : {}),
        },
      );
    },
    restorePaneDrafts(panePath: string) {
      const adapter = opts.getTabStateAdapter?.();
      const entry = panes.get(panePath);
      if (!entry || entry.draftAdapters.size === 0) return;
      const draftPayload = entry.draftData ?? adapter?.restore({ id: panePath, path: panePath })?.draftData;
      if (!draftPayload) return;
      for (const draftAdapter of entry.draftAdapters) {
        draftAdapter.restoreDraft?.(draftPayload);
      }
    },
    evictPane(panePath: string) {
      const entry = panes.get(panePath);
      if (!entry) return;
      runCleanups(entry);
      panes.delete(panePath);
    },
  };

  setContext(KEEP_ALIVE_CONTEXT_KEY, controller);
  return controller;
}

export function useOptionalKeepAliveContext(): KeepAliveController | undefined {
  try {
    return hasContext(KEEP_ALIVE_CONTEXT_KEY)
      ? getContext<KeepAliveController>(KEEP_ALIVE_CONTEXT_KEY)
      : undefined;
  } catch {
    return undefined;
  }
}

/** 注册当前 Keep-Alive 页签被激活时的生命周期回调。 */
export function onActivated(callback: KeepAliveActivatedCallback): void {
  const ctx = useOptionalKeepAliveContext();
  if (!ctx) return;
  const panePath = ctx.resolvePanePath();
  const unregister = ctx.registerActivated(panePath, callback);
  onDestroy(unregister);
}

/** 注册当前 Keep-Alive 页签失活（切出后台）时的生命周期回调。 */
export function onDeactivated(callback: () => void): void {
  const ctx = useOptionalKeepAliveContext();
  if (!ctx) return;
  const panePath = ctx.resolvePanePath();
  const unregister = ctx.registerDeactivated(panePath, callback);
  onDestroy(unregister);
}

/** 向当前 Keep-Alive 页签注册可选表单草稿适配器。 */
export function registerKeepAliveDraftAdapter(adapter: KeepAliveFormDraftAdapter): () => void {
  const ctx = useOptionalKeepAliveContext();
  if (!ctx) return () => {};
  const panePath = ctx.resolvePanePath();
  const unregister = ctx.registerDraftAdapter(panePath, adapter);
  onDestroy(unregister);
  return unregister;
}
