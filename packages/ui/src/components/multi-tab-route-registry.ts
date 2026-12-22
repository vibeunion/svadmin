/**
 * Route-Scoped LRU Workspace State Snapshot Registry for Multi-Tab B2B Shells
 * (`@svadmin/ui` — Horizon-12 `h12-7`).
 *
 * Persists and restores per-route `AutoTable` filters/sorters/pagination/scroll offsets
 * and uncommitted `Form` drafts across workspace tab switches, pin/unpin, close others/right,
 * and drag-and-drop tab reordering without unbounded memory growth.
 */

import type { WorkspaceDraftJsonObject } from './workspace-tab-state.js';
import type { WorkspaceTab } from './MultiTabKeepAlive.svelte';

export interface MultiTabTableStateSnapshot {
  readonly searchText?: string | undefined;
  readonly filters?: Readonly<Record<string, unknown>> | undefined;
  readonly sorters?: ReadonlyArray<{ readonly field: string; readonly order: 'asc' | 'desc' }> | undefined;
  readonly pagination?: { readonly current: number; readonly pageSize: number } | undefined;
  readonly scrollTop?: number | undefined;
  readonly scrollLeft?: number | undefined;
}

export interface MultiTabRouteStateSnapshot {
  readonly tabId: string;
  readonly path: string;
  readonly tableState?: MultiTabTableStateSnapshot | undefined;
  readonly formDrafts?: Readonly<Record<string, WorkspaceDraftJsonObject>> | undefined;
  readonly dirty?: boolean | undefined;
  readonly pinned?: boolean | undefined;
  readonly updatedAt: number;
}

export interface MultiTabRouteSnapshotRegistryOptions {
  /** Maximum cached route snapshots for non-pinned, non-dirty tabs (default `24`). */
  readonly maxEntries?: number | undefined;
}

export interface MultiTabRouteSnapshotRegistry {
  capture(
    tab: Pick<WorkspaceTab, 'id' | 'path' | 'pinned' | 'dirty'>,
    patch: {
      readonly tableState?: MultiTabTableStateSnapshot | undefined;
      readonly formDrafts?: Readonly<Record<string, WorkspaceDraftJsonObject>> | undefined;
      readonly dirty?: boolean | undefined;
    },
  ): MultiTabRouteStateSnapshot;
  restore(tab: Pick<WorkspaceTab, 'id' | 'path'>): MultiTabRouteStateSnapshot | undefined;
  setPinned(tabId: string, pinned: boolean): void;
  clear(tabId: string): boolean;
  clearMany(tabIds: readonly string[]): number;
  size(): number;
  keys(): readonly string[];
}

function cloneJson<T>(value: T): T {
  return value === undefined ? value : (JSON.parse(JSON.stringify(value)) as T);
}

/**
 * Reorders workspace tabs while keeping pinned tabs grouped ahead of unpinned tabs.
 */
export function reorderWorkspaceTabs<TTab extends WorkspaceTab>(
  tabs: readonly TTab[],
  fromIndex: number,
  toIndex: number,
): TTab[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= tabs.length ||
    toIndex >= tabs.length ||
    fromIndex === toIndex
  ) {
    return [...tabs];
  }
  const source = tabs[fromIndex];
  const target = tabs[toIndex];
  if (!source || !target) return [...tabs];

  const next = [...tabs];
  const [moved] = next.splice(fromIndex, 1);
  if (!moved) return [...tabs];
  next.splice(toIndex, 0, moved);

  // Enforce invariant: pinned tabs stay contiguous at the start of the workspace bar
  const pinned = next.filter((t) => t.pinned === true);
  const unpinned = next.filter((t) => t.pinned !== true);
  return [...pinned, ...unpinned];
}

export function createMultiTabRouteSnapshotRegistry(
  options?: MultiTabRouteSnapshotRegistryOptions,
): MultiTabRouteSnapshotRegistry {
  const maxEntries = Math.max(1, Math.trunc(options?.maxEntries ?? 24));
  const store = new Map<string, MultiTabRouteStateSnapshot>();

  function touchLru(key: string, entry: MultiTabRouteStateSnapshot): void {
    store.delete(key);
    store.set(key, entry);
  }

  function evictOverflowIfNeeded(): void {
    const evictableCount = [...store.values()].filter((e) => !e.pinned && !e.dirty).length;
    if (evictableCount <= maxEntries) return;
    let toEvict = evictableCount - maxEntries;
    for (const [key, entry] of store.entries()) {
      if (toEvict <= 0) break;
      if (!entry.pinned && !entry.dirty) {
        store.delete(key);
        toEvict -= 1;
      }
    }
  }

  return {
    capture(tab, patch) {
      const prev = store.get(tab.id);
      const samePath = prev?.path === tab.path;
      const mergedTable = patch.tableState
        ? { ...(samePath ? prev?.tableState : undefined), ...cloneJson(patch.tableState) }
        : samePath
          ? prev?.tableState
          : undefined;
      const mergedForms = patch.formDrafts
        ? { ...(samePath ? prev?.formDrafts : undefined), ...cloneJson(patch.formDrafts) }
        : samePath
          ? prev?.formDrafts
          : undefined;
      const hasAnyDraft =
        patch.dirty ??
        tab.dirty ??
        (mergedForms ? Object.keys(mergedForms).length > 0 : (samePath ? prev?.dirty : false));

      const snapshot: MultiTabRouteStateSnapshot = {
        tabId: tab.id,
        path: tab.path,
        ...(mergedTable ? { tableState: mergedTable } : {}),
        ...(mergedForms ? { formDrafts: mergedForms } : {}),
        dirty: Boolean(hasAnyDraft),
        pinned: Boolean(tab.pinned ?? (samePath ? prev?.pinned : false)),
        updatedAt: Date.now(),
      };
      touchLru(tab.id, snapshot);
      evictOverflowIfNeeded();
      return cloneJson(snapshot);
    },

    restore(tab) {
      const hit = store.get(tab.id);
      if (!hit || hit.path !== tab.path) return undefined;
      touchLru(tab.id, hit);
      return cloneJson(hit);
    },

    setPinned(tabId, pinned) {
      const hit = store.get(tabId);
      if (!hit) return;
      touchLru(tabId, { ...hit, pinned });
      if (!pinned) evictOverflowIfNeeded();
    },

    clear(tabId) {
      return store.delete(tabId);
    },

    clearMany(tabIds) {
      let count = 0;
      for (const id of tabIds) {
        if (store.delete(id)) count += 1;
      }
      return count;
    },

    size() {
      return store.size;
    },

    keys() {
      return [...store.keys()];
    },
  };
}
