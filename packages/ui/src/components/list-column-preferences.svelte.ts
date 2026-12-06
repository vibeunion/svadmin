import { untrack } from 'svelte';
import { createAtom, useSelector } from '@tanstack/svelte-store';
import type { ColumnSizingState, ColumnVisibilityState } from '@tanstack/svelte-table';
import type { FieldDefinition } from '@svadmin/core';
import { decodeBaseRecord } from '@svadmin/core/schema';
import {
  columnOrderStorageKey,
  columnPinningStorageKey,
  columnSizingStorageKey,
  columnVisibilityStorageKey,
  legacyColumnOrderStorageKey,
  legacyColumnVisibilityStorageKey,
  type ListPreferenceScope,
  type SavedListViewColumnPinning,
  type SavedListViewState,
} from './saved-list-views.js';

type ColumnPreferences = Pick<SavedListViewState, 'columnVisibility' | 'columnOrder'>;

interface ListColumnPreferencesOptions {
  scope: () => ListPreferenceScope;
  columns: () => Set<string>;
  fields: () => FieldDefinition[];
  isScopeLoaded: () => boolean;
  readPreference: (scope: ListPreferenceScope, key: string, legacyKey: string) => string | null;
  initialViewState: (ColumnPreferences & { columnPinning?: SavedListViewColumnPinning }) | undefined;
  defaultPinning?: (() => SavedListViewColumnPinning | undefined) | undefined;
  onDirty: () => void;
}

export function createListColumnPreferences(options: ListColumnPreferencesOptions) {
  const visibilityAtom = createAtom<ColumnVisibilityState>(untrack(() => (
    options.initialViewState?.columnVisibility ?? readVisibility(options.scope())
  )));
  const orderAtom = createAtom<string[]>(untrack(() => (
    options.initialViewState?.columnOrder.length
      ? options.initialViewState.columnOrder : readOrder(options.scope())
  )));
  const pinningAtom = createAtom<SavedListViewColumnPinning>(untrack(() => (
    options.initialViewState?.columnPinning ?? readPinning(options.scope())
  )));
  const sizingAtom = createAtom<ColumnSizingState>(untrack(() => readSizing(options.scope())));
  const visibility = useSelector(visibilityAtom);
  const order = useSelector(orderAtom);
  const pinning = useSelector(pinningAtom);
  const sizing = useSelector(sizingAtom);

  function readVisibility(scope: ListPreferenceScope): ColumnVisibilityState {
    const stored = options.readPreference(scope, columnVisibilityStorageKey(scope), legacyColumnVisibilityStorageKey(scope.resourceName));
    if (stored) {
      try {
        const parsed: unknown = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const visibility: ColumnVisibilityState = {};
          for (const [columnId, visible] of Object.entries(decodeBaseRecord(parsed))) {
            if (options.columns().has(columnId) && typeof visible === 'boolean') visibility[columnId] = visible;
          }
          return visibility;
        }
      } catch { /* fall through to resource defaults */ }
    }
    const visibility: ColumnVisibilityState = {};
    for (const field of options.fields()) {
      if (field.showInList === false) visibility[field.key] = false;
    }
    return visibility;
  }

  function readOrder(scope: ListPreferenceScope): string[] {
    const stored = options.readPreference(scope, columnOrderStorageKey(scope), legacyColumnOrderStorageKey(scope.resourceName));
    if (!stored) return [];
    try {
      const parsed: unknown = JSON.parse(stored);
      return Array.isArray(parsed)
        ? [...new Set(parsed.filter((columnId: unknown): columnId is string => (
          typeof columnId === 'string' && options.columns().has(columnId)
        )))]
        : [];
    } catch {
      return [];
    }
  }

  function sanitizePinning(candidate: Partial<SavedListViewColumnPinning> | undefined): SavedListViewColumnPinning {
    const allowed = options.columns();
    const left = Array.isArray(candidate?.left)
      ? [...new Set(candidate.left.filter((id): id is string => typeof id === 'string' && allowed.has(id)))]
      : [];
    const leftSet = new Set(left);
    const right = Array.isArray(candidate?.right)
      ? [...new Set(candidate.right.filter((id): id is string => typeof id === 'string' && allowed.has(id) && !leftSet.has(id)))]
      : [];
    return { left, right };
  }

  function readPinning(scope: ListPreferenceScope): SavedListViewColumnPinning {
    const stored = options.readPreference(scope, columnPinningStorageKey(scope), '');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as Partial<SavedListViewColumnPinning>;
        if (parsed && typeof parsed === 'object') return sanitizePinning(parsed);
      } catch { /* fallback to defaultPinning */ }
    }
    return sanitizePinning(options.defaultPinning?.());
  }

  function readSizing(scope: ListPreferenceScope): ColumnSizingState {
    const stored = options.readPreference(scope, columnSizingStorageKey(scope), '');
    if (!stored) return {};
    try {
      const parsed: unknown = JSON.parse(stored);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const next: ColumnSizingState = {};
        for (const [columnId, width] of Object.entries(decodeBaseRecord(parsed))) {
          if (options.columns().has(columnId) && typeof width === 'number' && Number.isFinite(width) && width >= 40) {
            next[columnId] = width;
          }
        }
        return next;
      }
    } catch { /* ignore invalid sizing */ }
    return {};
  }

  function persistOrder(ids: string[]): void {
    if (typeof window === 'undefined' || !options.isScopeLoaded()) return;
    try {
      localStorage.setItem(columnOrderStorageKey(options.scope()), JSON.stringify(ids));
    } catch { /* keep in-memory preferences when storage is unavailable */ }
  }

  function persistPinning(next: SavedListViewColumnPinning): void {
    if (typeof window === 'undefined' || !options.isScopeLoaded()) return;
    try {
      localStorage.setItem(columnPinningStorageKey(options.scope()), JSON.stringify(next));
    } catch { /* keep in-memory preferences when storage is unavailable */ }
  }

  function persistSizing(next: ColumnSizingState): void {
    if (typeof window === 'undefined' || !options.isScopeLoaded()) return;
    try {
      localStorage.setItem(columnSizingStorageKey(options.scope()), JSON.stringify(next));
    } catch { /* keep in-memory preferences when storage is unavailable */ }
  }

  $effect(() => {
    if (!options.isScopeLoaded()) return;
    const storageKey = columnVisibilityStorageKey(options.scope());
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(storageKey, JSON.stringify(visibility.current));
      } catch { /* keep in-memory preferences when storage is unavailable */ }
    }
  });
  $effect(() => {
    if (!options.isScopeLoaded()) return;
    persistOrder(order.current);
  });
  $effect(() => {
    if (!options.isScopeLoaded()) return;
    persistPinning(pinning.current);
  });
  $effect(() => {
    if (!options.isScopeLoaded()) return;
    persistSizing(sizing.current);
  });

  function readScope(scope: ListPreferenceScope): ColumnPreferences & { columnPinning: SavedListViewColumnPinning; columnSizing: ColumnSizingState } {
    return {
      columnVisibility: readVisibility(scope),
      columnOrder: readOrder(scope),
      columnPinning: readPinning(scope),
      columnSizing: readSizing(scope),
    };
  }

  function captureState(): ColumnPreferences {
    return { columnVisibility: { ...visibility.current }, columnOrder: [...order.current] };
  }

  function capturePinningState(): SavedListViewColumnPinning {
    return { left: [...pinning.current.left], right: [...pinning.current.right] };
  }

  function captureSizingState(): ColumnSizingState {
    return { ...sizing.current };
  }

  function applyState(state: ColumnPreferences & { columnPinning?: SavedListViewColumnPinning; columnSizing?: ColumnSizingState }): void {
    visibilityAtom.set(state.columnVisibility);
    orderAtom.set(state.columnOrder);
    persistOrder(state.columnOrder);
    if (state.columnPinning) {
      const sanitized = sanitizePinning(state.columnPinning);
      pinningAtom.set(sanitized);
      persistPinning(sanitized);
    }
    if (state.columnSizing) {
      sizingAtom.set(state.columnSizing);
      persistSizing(state.columnSizing);
    }
  }

  function setVisibility(columnId: string, visible: boolean): void {
    options.onDirty();
    visibilityAtom.set({ ...visibility.current, [columnId]: visible });
  }

  function setOrder(columns: Array<{ id: string }>): void {
    options.onDirty();
    orderAtom.set(columns.map(column => column.id));
  }

  function setPinning(next: SavedListViewColumnPinning): void {
    options.onDirty();
    pinningAtom.set(sanitizePinning(next));
  }

  function setSizing(next: ColumnSizingState): void {
    options.onDirty();
    sizingAtom.set({ ...next });
  }

  function resetSizing(): void {
    options.onDirty();
    sizingAtom.set({});
  }

  return {
    visibility,
    order,
    pinning,
    sizing,
    readScope,
    captureState,
    capturePinningState,
    captureSizingState,
    applyState,
    setVisibility,
    setOrder,
    setPinning,
    setSizing,
    resetSizing,
  };
}
