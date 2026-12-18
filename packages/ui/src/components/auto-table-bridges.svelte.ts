import { untrack } from 'svelte';
import type { FieldDefinition, Filter, Pagination, ResourceDefinition, Sort } from '@svadmin/core';
import { bindAutoTableAgentTools } from './auto-table-agent.svelte.js';
import { createListColumnPreferences } from './list-column-preferences.svelte.js';
import type { ListPreferenceScope, SavedListView, SavedListViewColumnPinning, SavedListViewState } from './saved-list-views.js';
import {
  persistColumnsState,
  readColumnsStateFromStorage,
  resolveColumnsStateRestore,
} from './auto-table-columns-state.js';
import { createAutoTableColumnActions, toTanStackPinning } from './auto-table-enhancements.js';
import {
  copyTableRecordForKey,
  isColumnCheckboxDisabled,
  readScopedPreference,
  resolveRowId,
} from './auto-table-helpers.js';
import type { AutoTableColumnField, AutoTableColumnsStateConfig } from './auto-table-types.js';
import { tableRowKey, type BatchSelection, type TableRecord } from './table-contract.js';
import type { AutoTableScopeSnapshot } from './auto-table-helpers.js';
import { sameScopeExceptIdentity, tableScopesEqual } from './auto-table-helpers.js';
import { listPreferenceScopeId } from './saved-list-views.js';
import type { ListStateSnapshot } from './list-state.svelte.js';

export interface ColumnsBridgeOptions {
  listPreferenceScope: () => ListPreferenceScope;
  savedViewColumnIds: () => Set<string>;
  fields: () => FieldDefinition[];
  visibleFields: () => readonly AutoTableColumnField[];
  columnsState: () => AutoTableColumnsStateConfig | undefined;
  columnPinning: () => SavedListViewColumnPinning | undefined;
  defaultColumnPinning: () => SavedListViewColumnPinning | undefined;
  onColumnPinningChange: () => ((pinning: SavedListViewColumnPinning) => void) | undefined;
  preferenceIdentityReady: () => boolean;
  preferenceScopeIsLoaded: () => boolean;
  initialViewState: SavedListViewState | undefined;
  markSavedViewDirty: () => void;
}

export function createAutoTableColumnsBridge(options: ColumnsBridgeOptions) {
  const columnPreferences = createListColumnPreferences({
    scope: options.listPreferenceScope,
    columns: options.savedViewColumnIds,
    fields: options.fields,
    isScopeLoaded: () => !options.columnsState()?.persistenceKey && options.preferenceScopeIsLoaded(),
    readPreference: (scope, scopedKey, legacyKey) => (
      options.columnsState()?.persistenceKey
        ? null
        : readScopedPreference(options.preferenceIdentityReady(), scope, scopedKey, legacyKey)
    ),
    initialViewState: options.initialViewState,
    defaultPinning: options.defaultColumnPinning,
    onDirty: options.markSavedViewDirty,
  });

  const {
    visibility: tableColumnVisibility,
    order: tableColumnOrder,
    pinning: tableColumnPinning,
    sizing: tableColumnSizing,
    setVisibility: setColumnVisibility,
    setOrder: setColumnOrder,
    setPinning: setColumnPinning,
    setSizing: setColumnSizing,
    resetSizing: resetColumnSizing,
  } = columnPreferences;

  const effectiveColumnPinning = $derived(options.columnPinning() ?? tableColumnPinning.current);
  const tanStackPinning = $derived(toTanStackPinning(effectiveColumnPinning));

  function updateColumnPinning(next: SavedListViewColumnPinning): void {
    if (options.columnPinning() === undefined) setColumnPinning(next);
    options.onColumnPinningChange()?.(next);
    persistColumnsState(
      options.columnsState(),
      tableColumnVisibility.current,
      tableColumnOrder.current,
      next,
      tableColumnSizing.current,
    );
  }

  function handleSetVisibility(id: string, visible: boolean): void {
    if (isColumnCheckboxDisabled(options.columnsState(), options.visibleFields(), id)) return;
    setColumnVisibility(id, visible);
    persistColumnsState(
      options.columnsState(),
      { ...tableColumnVisibility.current, [id]: visible },
      tableColumnOrder.current,
      effectiveColumnPinning,
      tableColumnSizing.current,
    );
  }

  function handleSetVisibilityBatch(updates: Record<string, boolean>): void {
    const nextVis = { ...tableColumnVisibility.current, ...updates };
    columnPreferences.applyState({ columnVisibility: nextVis, columnOrder: tableColumnOrder.current });
    persistColumnsState(
      options.columnsState(),
      nextVis,
      tableColumnOrder.current,
      effectiveColumnPinning,
      tableColumnSizing.current,
    );
  }

  function handleSetColumnOrder(next: Array<{ id: string }>): void {
    setColumnOrder(next);
    persistColumnsState(
      options.columnsState(),
      tableColumnVisibility.current,
      next.map((c) => c.id),
      effectiveColumnPinning,
      tableColumnSizing.current,
    );
  }

  function handleSetColumnSizing(next: Record<string, number>): void {
    setColumnSizing(next);
    persistColumnsState(
      options.columnsState(),
      tableColumnVisibility.current,
      tableColumnOrder.current,
      effectiveColumnPinning,
      next,
    );
  }

  function handleResetColumnSizing(): void {
    resetColumnSizing();
    persistColumnsState(
      options.columnsState(),
      tableColumnVisibility.current,
      tableColumnOrder.current,
      effectiveColumnPinning,
      {},
    );
  }

  const columnActions = createAutoTableColumnActions({
    config: options.columnsState,
    fields: options.visibleFields,
    order: () => tableColumnOrder.current,
    visibility: () => tableColumnVisibility.current,
    pinning: () => effectiveColumnPinning,
    sizing: () => tableColumnSizing.current,
    setVisibility: setColumnVisibility,
    setVisibilityBatch: (nextVis) => columnPreferences.applyState({ columnVisibility: nextVis, columnOrder: tableColumnOrder.current }),
    setOrder: setColumnOrder,
    applyPinning: updateColumnPinning,
    setPinning: (next) => {
      if (options.columnPinning() === undefined) setColumnPinning(next);
      options.onColumnPinningChange()?.(next);
    },
    setSizing: setColumnSizing,
  });

  let columnsStateRestoredOnce = false;
  let columnsStateAppliedPinning = false;
  $effect(() => {
    const cfg = options.columnsState();
    const controlled = cfg?.value;
    if (columnsStateRestoredOnce && !controlled) return;
    const resolved = resolveColumnsStateRestore(
      readColumnsStateFromStorage(cfg),
      options.visibleFields().map((f) => f.key),
    );
    if (!resolved) return;
    columnsStateRestoredOnce = true;
    untrack(() => {
      const extPinning = options.columnPinning();
      if (controlled) {
        const nextVis: Record<string, boolean> = {};
        for (const f of options.fields()) nextVis[f.key] = resolved.visibility[f.key] ?? (f.showInList !== false);
        for (const [k, show] of Object.entries(resolved.visibility)) nextVis[k] = show;
        const nextPinning = extPinning === undefined
          ? (resolved.hasPinning && resolved.pinning
            ? resolved.pinning
            : (columnsStateAppliedPinning ? { left: [], right: [] } : (options.defaultColumnPinning() ?? { left: [], right: [] })))
          : undefined;
        columnPreferences.applyState({
          columnVisibility: nextVis,
          columnOrder: resolved.order ?? [],
          ...(nextPinning ? { columnPinning: nextPinning } : {}),
          columnSizing: resolved.sizing ?? {},
        });
        columnsStateAppliedPinning = resolved.hasPinning;
      } else {
        for (const [k, show] of Object.entries(resolved.visibility)) setColumnVisibility(k, show);
        if (resolved.order) setColumnOrder(resolved.order.map((id) => ({ id })));
        if (resolved.pinning && extPinning === undefined) {
          columnsStateAppliedPinning = resolved.hasPinning;
          setColumnPinning(resolved.pinning);
        }
        if (resolved.sizing) setColumnSizing(resolved.sizing);
      }
    });
  });

  return {
    columnPreferences,
    tableColumnVisibility,
    tableColumnOrder,
    tableColumnPinning,
    tableColumnSizing,
    setOrder: setColumnOrder,
    get effectiveColumnPinning() { return effectiveColumnPinning; },
    get tanStackPinning() { return tanStackPinning; },
    updateColumnPinning,
    handleSetVisibility,
    handleSetVisibilityBatch,
    handleSetColumnOrder,
    handleSetColumnSizing,
    handleResetColumnSizing,
    handleReorderColumns: columnActions.reorder,
    handleUnpinColumn: columnActions.unpin,
    handleResetColumns: columnActions.reset,
  };
}

export function createSelectedRowsCache(
  getSelectedIds: () => readonly (string | number)[],
  getRecords: () => readonly TableRecord[],
  getPrimaryKey: () => string,
) {
  let cache = $state.raw<Record<string, Record<string, unknown>>>({});
  const selectedRowsData = $derived.by(() => {
    const pk = getPrimaryKey();
    const records = getRecords();
    return getSelectedIds().map((sid) => (
      cache[tableRowKey(sid)]
      ?? records.find((r) => String(resolveRowId(r, pk)) === String(sid))
      ?? { [pk]: sid }
    ));
  });

  $effect(() => {
    const pk = getPrimaryKey();
    const ids = getSelectedIds();
    const records = getRecords();
    untrack(() => {
      const activeKeys = new Set(ids.map((sid) => tableRowKey(sid)));
      const next: Record<string, Record<string, unknown>> = {};
      for (const key of activeKeys) {
        if (cache[key]) next[key] = cache[key];
      }
      for (const row of records) {
        const rk = tableRowKey(resolveRowId(row, pk));
        if (activeKeys.has(rk)) next[rk] = copyTableRecordForKey(row, pk);
      }
      cache = next;
    });
  });

  return {
    get selectedRowsData() { return selectedRowsData; },
  };
}

export function bindAutoTableEffects(options: {
  getAllMatchingSelected: () => boolean;
  getSelectedIds: () => readonly (string | number)[];
  getOnSelectionChange: () => ((ids: Array<string | number>, selection: BatchSelection) => void) | undefined;
  batchSelectionSnapshot: () => BatchSelection;
  getPreserveSelectedRowKeys: () => boolean;
  getCurrentPage: () => number;
  clearSelection: () => void;
  getEffectiveDraggableRows: () => boolean;
  getDragResetSig: () => string;
  onResetCustomRowOrder: () => void;
  getRevalidateOnFocus: () => boolean;
  getCanRead: () => boolean;
  getIsFetching: () => boolean;
  refreshList: () => Promise<void>;
  agent?: {
    getResourceName: () => string;
    getResource: () => ResourceDefinition;
    getPrimaryKey: () => string;
    getSelectable: () => boolean;
    getSelectionMode: () => 'checkbox' | 'radio';
    getRecords: () => readonly Record<string, unknown>[];
    getTotal: () => number;
    getSearchText: () => string;
    getFilters: () => readonly Filter[];
    getSorters: () => readonly Sort[];
    getPagination: () => Pagination;
    getFilterableFields: () => readonly FieldDefinition[];
    setFilterValue: (field: string, value: string) => void;
    clearFilters: () => void;
    commitSearch: (query: string) => void;
    clearSearch: () => void;
    setPageInfo: (info: Partial<{ current: number; pageSize: number }>) => void;
    restoreExplicitSelection: (ids: ReadonlyMap<string, string | number>) => void;
  };
}) {
  if (options.agent) {
    const agentOpts = options.agent;
    bindAutoTableAgentTools({
      ...agentOpts,
      getCanRead: options.getCanRead,
      getIsFetching: options.getIsFetching,
      getSelectedIds: options.getSelectedIds,
      clearSelection: options.clearSelection,
      selectIds: (ids) => agentOpts.restoreExplicitSelection(new Map(ids.map((id) => [tableRowKey(id), id]))),
    });
  }
  let previousSelectionSignature = '';
  $effect(() => {
    const allMatching = options.getAllMatchingSelected();
    const ids = options.getSelectedIds();
    const signature = `${allMatching}:${JSON.stringify(ids)}`;
    if (!previousSelectionSignature) {
      previousSelectionSignature = signature;
      if (ids.length === 0 && !allMatching) return;
    }
    if (signature !== previousSelectionSignature || ids.length > 0 || allMatching) {
      previousSelectionSignature = signature;
      options.getOnSelectionChange()?.([...ids], options.batchSelectionSnapshot());
    }
  });

  let prevDragResetSig = untrack(() => options.getDragResetSig());
  $effect(() => {
    const sig = options.getDragResetSig();
    if (!options.getEffectiveDraggableRows() || sig !== prevDragResetSig) {
      prevDragResetSig = sig;
      options.onResetCustomRowOrder();
    }
  });

  let prevPageForSelection = untrack(() => options.getCurrentPage());
  $effect(() => {
    const p = options.getCurrentPage();
    if (p !== prevPageForSelection) {
      prevPageForSelection = p;
      if (options.getPreserveSelectedRowKeys() === false) options.clearSelection();
    }
  });

  $effect(() => {
    if (!options.getRevalidateOnFocus() || typeof window === 'undefined') return;
    const onFocus = () => { if (options.getCanRead() && !options.getIsFetching()) void options.refreshList(); };
    const onVisibility = () => { if (typeof document !== 'undefined' && !document.hidden) onFocus(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVisibility); };
  });
}

export function bindAutoTableScopeEffects(options: {
  getListPreferenceScope: () => ListPreferenceScope;
  getLoadedPreferenceScopeId: () => string;
  setLoadedPreferenceScopeId: (id: string) => void;
  initialListStateSnapshot: ListStateSnapshot | undefined;
  initialPreferenceScope: ListPreferenceScope;
  initialPreferenceSessionKey: string;
  getPreferenceSessionCacheKey: () => string;
  hasExplicitURLState: boolean;
  initialListStateApplies: (scope: ListPreferenceScope) => boolean;
  retireInitialListState: () => void;
  restoreScope: (scope: ListPreferenceScope) => SavedListView | undefined;
  readColumnScope: (scope: ListPreferenceScope) => { columnVisibility: Record<string, boolean>; columnOrder: string[]; columnPinning?: SavedListViewColumnPinning };
  applyColumnState: (state: { columnVisibility: Record<string, boolean>; columnOrder: string[]; columnPinning?: SavedListViewColumnPinning }) => void;
  clearActiveSavedView: () => void;
  applySavedView: (view: SavedListView) => void;
  resetToDefaultListState: () => void;
  resetSelection: () => void;
  getTableScope: () => AutoTableScopeSnapshot;
  resetDeletion: () => void;
  resetExpanded: () => void;
  resetDetail: () => void;
  clearQuickEdit: () => void;
  cancelSearch: () => void;
}) {
  let initialIdentityHydrationPending = !!options.initialListStateSnapshot
    && options.initialPreferenceScope.identityKey?.startsWith('unresolved:') === true;

  $effect(() => {
    const scope = options.getListPreferenceScope();
    const scopeId = listPreferenceScopeId(scope);
    if (scopeId === options.getLoadedPreferenceScopeId()) return;
    if (options.initialListStateSnapshot) {
      const identityHydration = initialIdentityHydrationPending
        && sameScopeExceptIdentity(scope, options.initialPreferenceScope)
        && options.getPreferenceSessionCacheKey() === options.initialPreferenceSessionKey
        && scope.identityKey !== undefined && !scope.identityKey.startsWith('unresolved:');
      if (identityHydration) initialIdentityHydrationPending = false;
      else { options.retireInitialListState(); initialIdentityHydrationPending = false; }
    }
    const activeSavedView = options.restoreScope(scope);
    const restoredColumns = options.readColumnScope(scope);
    if (!options.hasExplicitURLState && options.initialListStateApplies(scope)) {
      options.clearActiveSavedView();
      options.applyColumnState(restoredColumns);
      options.resetSelection();
    } else if (!options.hasExplicitURLState && activeSavedView) {
      options.applySavedView(activeSavedView);
    } else {
      if (!options.hasExplicitURLState) options.resetToDefaultListState();
      options.applyColumnState(restoredColumns);
      options.resetSelection();
    }
    options.setLoadedPreferenceScopeId(scopeId);
  });

  let previousTableScope: AutoTableScopeSnapshot | undefined;
  $effect.pre(() => {
    const scope = options.getTableScope();
    if (previousTableScope && !tableScopesEqual(previousTableScope, scope)) {
      options.resetDeletion();
      options.resetSelection();
      options.resetExpanded();
      options.resetDetail();
      options.clearQuickEdit();
      const queryScopeChanged = previousTableScope.contract !== scope.contract
        || previousTableScope.resourceName !== scope.resourceName || previousTableScope.provider !== scope.provider
        || previousTableScope.meta !== scope.meta || previousTableScope.tenant !== scope.tenant
        || previousTableScope.auth !== scope.auth || previousTableScope.router !== scope.router
        || previousTableScope.permissionProvider !== scope.permissionProvider;
      if (queryScopeChanged) {
        options.cancelSearch();
        if (previousTableScope.resourceName !== scope.resourceName) options.resetToDefaultListState();
      }
    }
    previousTableScope = scope;
  });
}
