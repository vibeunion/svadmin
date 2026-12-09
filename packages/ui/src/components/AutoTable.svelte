<script lang="ts">
  import { untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import { Plus, X } from '@lucide/svelte';
  import type { Row, TableFeatures } from '@tanstack/table-core';
  import { QueryClient, setQueryClientContext, useQueryClient } from '@tanstack/svelte-query';
  import { Type } from 'typebox';
  import {
    captureAdminContext, captureAuthSession, defineResource, downloadData, getContractFormFields, readURLState,
    useCan, useDeleteMany, useGetIdentity, useNavigation, useParsed, useResourceContract, writeURLState,
    type CrudOperator, type ResourceDefinition, type Sort,
  } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    row_toggleSelected, table_getAllLeafColumns, table_getIsAllRowsSelected,
    table_getIsSomeColumnsPinned, table_resetRowSelection, table_toggleAllRowsSelected,
  } from '@tanstack/table-core/static-functions';
  import { bindResourceRendering } from '../rendering/index.js';
  import { useComponentConfig } from './component-config.js';
  import { Button } from './ui/button/index.js';
  import RecordDetailDrawer from './RecordDetailDrawer.svelte';
  import QuickEditDrawer from './QuickEditDrawer.svelte';
  import RecordRowActions from './RecordRowActions.svelte';
  import DataState from './content/DataState.svelte';
  import AutoTableHeader from './AutoTableHeader.svelte';
  import AutoTableToolbar from './AutoTableToolbar.svelte';
  import AutoTableLoadingView from './AutoTableLoadingView.svelte';
  import AutoTableGridAdapter from './AutoTableGridAdapter.svelte';
  import AutoTableCardGrid from './AutoTableCardGrid.svelte';
  import AutoTableDesktopView from './AutoTableDesktopView.svelte';
  import AutoTablePagination from './AutoTablePagination.svelte';
  import AutoTableMobileList from './AutoTableMobileList.svelte';
  import { createSavedListViews } from './saved-list-views.svelte.js';
  import { captureSavedListViewState, cloneListStateSnapshot, createListState } from './list-state.svelte.js';
  import { createListSelection } from './list-selection.svelte.js';
  import { createListColumnPreferences } from './list-column-preferences.svelte.js';
  import { createListDeletion } from './list-deletion.svelte.js';
  import { listPreferenceScopeId, type ListPreferenceScope, type SavedListViewColumnPinning, type SavedListViewState } from './saved-list-views.js';
  import { computeCellSpanMatrix, computeReorderedRows, computeResetColumnsState, computeTabFilters, toTanStackPinning, withHeaderFilter, withoutHeaderFilter, type AutoTableToolbarTab } from './auto-table-enhancements.js';
  import { createAutoTableEditableController } from './auto-table-editable.svelte.js';
  import { createAutoTableDetailController } from './auto-table-detail.svelte.js';
  import { createAutoTableDataController } from './auto-table-data.svelte.js';
  import { createAutoTableModel } from './auto-table-tanstack.svelte.js';
  import { computeVirtualWindow } from './auto-table-request.js';
  import { buildCreatorDraftRow, mergeDraftRecords, persistColumnsState, readColumnsStateFromStorage, reorderColumnIdsList, resolveColumnsStateRestore } from './auto-table-columns-state.js';
  import {
    buildLightFilterItems, clonePlainValue, computePaginationPages, observeHorizontalScrollEdges,
    readLocalPreference, readScopedPreference, sameScopeExceptIdentity, tableScopesEqual, type AutoTableScopeSnapshot,
  } from './auto-table-helpers.js';
  import type { AutoTableProps } from './auto-table-types.js';
  import { copyTableRecord, tableExportRows, type BatchSelection, type TableRecord } from './table-contract';

  const i18n = useTranslation();

  // 删除确认与详情扩展区块仅在用户触发对应交互时按需加载，减轻列表页首包体积。
  let confirmDialogModulePromise: Promise<typeof import('./ConfirmDialog.svelte')> | null = null;
  function getConfirmDialogModule(): Promise<typeof import('./ConfirmDialog.svelte')> {
    confirmDialogModulePromise ??= import('./ConfirmDialog.svelte');
    return confirmDialogModulePromise;
  }

  let detailSectionsModulePromise: Promise<typeof import('./DetailWorkspaceSections.svelte')> | null = null;
  function getDetailSectionsModule(): Promise<typeof import('./DetailWorkspaceSections.svelte')> {
    detailSectionsModulePromise ??= import('./DetailWorkspaceSections.svelte');
    return detailSectionsModulePromise;
  }

  let {
    resourceName = 'table', fieldDefs, request, syncWithLocation = true, rendering, gridBody,
    selectable = true, allowSelectAllMatching = false, density: densityProp, showHeader = true, title,
    showFilterTags = true, showDensitySwitcher = true, showRefresh = true, showFullscreen = true,
    headerActions, columns: customColumns, defaultCellRenderer, rowActions, emptyState, expandedRowRender,
    expandedRowKeys, defaultExpandedRowKeys, onExpandedRowsChange, batchActions, summary, summaryColumns,
    childrenColumnName, defaultExpandAllRows = false, virtual = false, virtualRowHeight = 44,
    virtualViewportHeight = 480, pagination: externalPagination, sorters: externalSorters,
    initialListState, onListStateChange, deleteVariables, savedViewProvider, applyRemoteDefaultView = false,
    exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportFormat = 'csv', exportMaxItemCount,
    detailWorkspace, columnPinning, defaultColumnPinning, onColumnPinningChange,
    resizableColumns: resizableColumnsProp, columnGroups, cellSpan, selectionMode = 'checkbox',
    getRowSelectable, rowDisabledReason, onSelectionChange, filterMode: filterModeProp,
    pollingInterval, polling, pollingInBackground = false, draggableRows = false, dragSortKey, onRowReorder, actionRef, formRef,
    viewMode = $bindable<'table' | 'card'>('table'), allowViewSwitch = false, cardRender,
    stickyHeader = false, toolbarTabs, activeToolbarTab = $bindable(undefined), onToolbarTabChange,
    headerFilter = false, multiSort = false, rowClassName, onRowClick, onRowDoubleClick,
    bordered = false, size: tableSizeProp, stripe = false, params: extraParams, manualRequest = false, debounceTime, tableAlertRender,
    tableAlertOptionRender, search: searchConfig, columnsState, toolbar: toolbarConfig,
    editable: editableConfig, revalidateOnFocus = false, tableExtraRender, ghost = false, beforeSearchSubmit,
  }: AutoTableProps = $props();

  const editableCtrl = createAutoTableEditableController(() => editableConfig, () => primaryKey, () => combinedRecordsData);
  const resolvedActiveToolbarTab = $derived(activeToolbarTab ?? toolbarTabs?.[0]?.key);
  const effectiveDraggableRows = $derived(draggableRows || Boolean(dragSortKey));

  function applyToolbarTab(tab: AutoTableToolbarTab): void {
    activeToolbarTab = tab.key;
    const snapshot = listState.captureState();
    dataController.triggerManual();
    listState.applyState({ ...snapshot, filters: computeTabFilters(snapshot.filters, toolbarTabs, tab), pagination: { ...snapshot.pagination, current: 1 } });
    onToolbarTabChange?.(tab.key);
  }

  let customRowOrder = $state<string[] | null>(null);
  async function reorderVisibleRow(fromIndex: number, toIndex: number): Promise<void> {
    const res = computeReorderedRows(tableModel.tableView.rows.map((r) => copyTableRecord(r.original)), fromIndex, toIndex);
    if (!res) return;
    customRowOrder = res.order;
    await onRowReorder?.(fromIndex, toIndex, res.next);
  }
  $effect(() => { void tableModel.tableView.rows; if (!effectiveDraggableRows) customRowOrder = null; });
  const displayTableRows = $derived.by(() => {
    const base = tableModel.tableView.rows;
    if (!effectiveDraggableRows || !customRowOrder || customRowOrder.length !== base.length) return base;
    const byId = new Map(base.map((row) => [row.id, row]));
    const ordered = customRowOrder.map((id) => byId.get(id)).filter((r): r is NonNullable<typeof r> => r !== undefined);
    return ordered.length === base.length ? ordered : base;
  });

  const componentConfig = useComponentConfig();
  const baseDensity = $derived(densityProp ?? componentConfig.componentDefaults.Table?.density ?? 'comfortable');
  const resizableColumns = $derived(resizableColumnsProp ?? componentConfig.componentDefaults.Table?.resizableColumns ?? false);
  const filterMode = $derived(
    filterModeProp
    ?? (typeof searchConfig === 'object' && searchConfig.filterType ? (searchConfig.filterType === 'light' ? 'light' : 'bar') : undefined)
    ?? componentConfig.componentDefaults.Table?.filterMode ?? 'popover'
  );

  let densityOverride = $state<'compact' | 'default' | 'comfortable' | undefined>(undefined);
  let tableRegion = $state<HTMLElement | undefined>(undefined);
  let fullscreenRoot = $state<HTMLElement | undefined>(undefined);
  let desktopTableEl = $state<HTMLElement | undefined>(undefined);
  let scrollStartEdge = $state(false);
  let scrollEndEdge = $state(false);
  let virtualScrollTop = $state(0);
  const currentDensity = $derived(densityOverride ?? baseDensity);
  const adminContext = captureAdminContext();
  let queryClient: QueryClient;
  try { queryClient = useQueryClient(); } catch { queryClient = new QueryClient(); setQueryClientContext(queryClient); }
  const parsed = useParsed();
  const navigation = useNavigation();

  const fallbackResource = $derived<ResourceDefinition>({
    name: resourceName, label: title ?? resourceName, fields: fieldDefs ?? [],
    canCreate: false, canEdit: false, canDelete: false, canShow: false,
  });
  const resourceBinding = useResourceContract(() => resourceName);
  const resolvedAdminResource = $derived.by((): ResourceDefinition => {
    try { return adminContext.getResource(resourceName); } catch { return fallbackResource; }
  });
  const binding = $derived.by(() => {
    try {
      return { resource: resourceBinding.resource, dataProviderName: resourceBinding.dataProviderName, meta: resourceBinding.meta };
    } catch {
      return { resource: defineResource(resourceName, { record: Type.Object({ id: Type.String() }) }), dataProviderName: 'default', meta: undefined };
    }
  });
  const activeRendering = $derived(bindResourceRendering(rendering, binding.resource));
  const resource = $derived<ResourceDefinition>(fieldDefs ? { ...resolvedAdminResource, fields: fieldDefs } : resolvedAdminResource);
  const primaryKey = $derived(resource.primaryKey ?? 'id');
  const listPermission = useCan(() => ({ resource: resourceName, action: 'list', queryOptions: { enabled: !request } }));
  const canRead = $derived(request ? true : listPermission.allowed);
  const preferenceIdentity = useGetIdentity();
  const preferenceSession = $derived(captureAuthSession(adminContext.authProvider));
  const preferenceIdentityReady = $derived(!adminContext.authProvider || (
    preferenceSession.available && !preferenceIdentity.isLoading && !preferenceIdentity.error
    && typeof preferenceIdentity.data?.id === 'string' && !!preferenceIdentity.data.id.trim()
  ));
  const listPreferenceScope = $derived.by(() => definedOptions({
    resourceName, providerName: binding.dataProviderName, tenantIdentity: adminContext.queryKeyMatcher(resourceName).tenant,
    identityKey: adminContext.authProvider
      ? preferenceIdentityReady ? `id:${preferenceIdentity.data?.id}` : `unresolved:${preferenceSession.cacheKey}`
      : undefined,
  }));

  const urlState: ReturnType<typeof readURLState> = untrack(() => syncWithLocation ? readURLState(adminContext) : {});
  const savedViewColumnIds = $derived(new Set([...resource.fields.map((field) => field.key), '_select', '_expand', '_actions']));
  const hasExplicitURLState = untrack(() => (
    urlState.page !== undefined || urlState.pageSize !== undefined || urlState.sortField !== undefined
    || urlState.search !== undefined || urlState.filters !== undefined
  ));
  const initialListStateSnapshot = untrack(() => initialListState ? cloneListStateSnapshot(initialListState) : undefined);
  const initialPreferenceScope: ListPreferenceScope = untrack(() => listPreferenceScope);
  const initialPreferenceSessionKey = untrack(() => preferenceSession.cacheKey);
  let initialListStateRetired = !initialListStateSnapshot;
  let initialIdentityHydrationPending = !!initialListStateSnapshot
    && initialPreferenceScope.identityKey?.startsWith('unresolved:') === true;
  function initialListStateApplies(scope: ListPreferenceScope): boolean {
    return !!initialListStateSnapshot && !initialListStateRetired && sameScopeExceptIdentity(scope, initialPreferenceScope);
  }

  const savedViewModel = createSavedListViews({
    scope: () => listPreferenceScope, columns: () => savedViewColumnIds, provider: () => savedViewProvider,
    isScopeLoaded: preferenceScopeIsLoaded,
    readPreference: (scope, scopedKey, legacyKey) => readScopedPreference(preferenceIdentityReady, scope, scopedKey, legacyKey),
    hasExplicitURLState, initialStateOverridesSavedView: !!initialListStateSnapshot,
    canApplyRemoteDefault: () => applyRemoteDefaultView && !externalPagination && !externalSorters && !initialListStateApplies(listPreferenceScope),
    captureState: () => { listState.flushSearch(); return getCurrentSavedViewState(); },
    applyState: applySavedViewState,
  });
  const { markSavedViewDirty, applySavedView } = savedViewModel;
  const initialViewState = savedViewModel.initialSavedView?.state;
  if (initialViewState?.density) densityOverride = initialViewState.density;

  let loadedPreferenceScopeId = $state(untrack(() => listPreferenceScopeId(listPreferenceScope)));
  const queryScopeReady = $derived(loadedPreferenceScopeId === listPreferenceScopeId(listPreferenceScope));
  const storedPageSize = parseInt(readLocalPreference('svadmin-default-page-size') ?? '', 10);
  const initPageSize = $derived(resource.pageSize ?? (Number.isSafeInteger(storedPageSize) && storedPageSize > 0 ? storedPageSize : 10));
  const listState = createListState({
    fields: () => resource.fields, defaultPageSize: () => initPageSize, defaultSort: () => resource.defaultSort,
    externalPagination: () => externalPagination, externalSorters: () => externalSorters,
    initialURLState: urlState, initialListState: initialListStateSnapshot, initialViewState,
    syncWithLocation: () => syncWithLocation, writeURLState: (state) => writeURLState(state, adminContext),
    onDirty: markSavedViewDirty, onStateChange: (state) => onListStateChange?.(state), searchDebounceMs: () => debounceTime,
  });
  const pagination = $derived(listState.pagination); const sorters = $derived(listState.sorters);
  const searchText = $derived(listState.searchText); const appliedSearchText = $derived(listState.appliedSearchText);
  const searchableFields = $derived(listState.searchableFields); const filterableFields = $derived(listState.filterableFields);
  const filterValues = $derived(listState.filterValues); const activeFilterCount = $derived(listState.activeFilterCount);
  const activeFilterItems = $derived(listState.activeFilterItems); const activeFilters = $derived(listState.activeFilters);
  const queryPagination = $derived(listState.queryPagination); const querySorters = $derived(listState.querySorters);
  const queryFilters = $derived(listState.queryFilters);
  const { clearFilters, setFilterValue, removeActiveFilter } = listState;
  const lightFilterItems = $derived.by(() => buildLightFilterItems(filterableFields));

  function scheduleSearch(event: Event) {
    if (event.currentTarget instanceof HTMLInputElement) listState.scheduleSearch(event.currentTarget.value);
  }
  function setFilterFromEvent(field: string, event: Event): void {
    if (event.currentTarget instanceof HTMLInputElement || event.currentTarget instanceof HTMLSelectElement) {
      setFilterValue(field, event.currentTarget.value);
    }
  }

  const dataController = createAutoTableDataController({
    request: () => request, manualRequest: untrack(() => manualRequest), extraParams: () => extraParams,
    searchTransform: () => (typeof searchConfig === 'object' ? searchConfig.transform : undefined),
    beforeSearchSubmit: () => beforeSearchSubmit ?? (typeof searchConfig === 'object' ? searchConfig.beforeSearchSubmit : undefined),
    resourceName: () => resourceName, primaryKey: () => primaryKey,
    childrenColumnName: () => childrenColumnName, defaultExpandAllRows: () => defaultExpandAllRows,
    pollingInterval: () => (typeof polling === 'function' ? polling(combinedRecordsData) : (polling ?? pollingInterval)), pollingInBackground: () => pollingInBackground,
    canRead: () => canRead, queryScopeReady: () => queryScopeReady, activeRendering: () => activeRendering,
    binding: () => binding, queryPagination: () => queryPagination, querySorters: () => querySorters,
    queryFilters: () => queryFilters, filterValues: () => filterValues, appliedSearchText: () => appliedSearchText,
    currentPage: () => pagination.current ?? 1, externalPagination: () => externalPagination,
    onResetToFirstPage: () => { markSavedViewDirty(); listState.pagination = { ...pagination, current: 1 }; },
    adminContext, queryClient,
  });
  const query = $derived(dataController.query);
  const pageRecords = dataController.pageRecords;
  const treeMetaMap = $derived(dataController.treeMetaMap);
  const expandedTreeKeys = $derived(dataController.expandedTreeKeys);
  const { toggleTreeRow, refreshList, retryList, refreshPermission } = dataController;

  const deletionModel = createListDeletion({
    canRequestSingle: () => canRead && pageRecords.ok && !query.isError && canDelete,
    canRequestBatch: () => canRead && pageRecords.ok && !query.isError && canBatchDelete,
    canConfirm: () => pageRecords.ok && !query.isError && deleteAllowed,
    permission: () => deletePermission, selection: () => selectionModel,
    clearSelection: () => { selectionModel.clearExplicit(); table_resetRowSelection(tbl, true); },
    captureScope: () => { const scope = tableScope; return () => tableScopesEqual(tableScope, scope); },
    mutate: (ids) => deleteManyMutation.mutateAsync({
      ids, ...definedOptions({ variables: deleteVariables, dataProviderName: binding.dataProviderName }),
    }),
    reportError: (message) => { operationError = message; },
    messages: {
      single: () => i18n.t('common.deleteConfirm'),
      batch: (count) => i18n.t('common.batchDeleteConfirm', { count }),
      failure: () => i18n.t('common.operationFailed'),
      partial: (failed, total) => i18n.t('common.batchDeletePartialFail', { failed, total }),
    },
  });
  const deleteRequest = $derived(deletionModel.request);
  const confirmOpen = $derived(deletionModel.open);
  const confirmPending = $derived(deletionModel.pending);
  const confirmMessage = $derived(deletionModel.message);
  const { requestDelete: confirmDelete, requestBatchDelete: confirmBatchDelete, confirm: confirmAction } = deletionModel;
  const deletePermission = useCan(() => definedOptions({
    resource: resourceName, action: 'delete',
    id: deleteRequest?.batch === false ? deleteRequest.ids[0] : undefined,
    params: deleteRequest?.batch ? { ids: deleteRequest.ids } : undefined,
    queryOptions: { enabled: deleteRequest !== null },
  }));
  const deleteAllowed = $derived(canRead && resource.canDelete !== false && deleteRequest !== null && deletePermission.allowed);
  const deleteManyResult = useDeleteMany({
    get resource() { void activeRendering; return binding.resource; },
    get enabled() { return deleteAllowed; },
  });
  const deleteManyMutation = deleteManyResult.mutation;

  const acEnabled = $derived(!!adminContext.accessControlProvider);
  const deleteResourcePermission = useCan(() => ({ resource: resourceName, action: 'delete', queryOptions: { enabled: acEnabled } }));
  const canCreatePerm = useCan(() => ({ resource: resourceName, action: 'create', queryOptions: { enabled: acEnabled } }));
  const canExportPerm = useCan(() => ({ resource: resourceName, action: 'export', queryOptions: { enabled: acEnabled } }));
  const canCreate = $derived(resource.canCreate !== false && (!acEnabled || canCreatePerm.allowed));
  const canEdit = $derived(resource.canEdit !== false);
  const writableFields = $derived.by(() => {
    try { return new Set(getContractFormFields(binding.resource, 'edit')); } catch { return new Set<string>(); }
  });
  const canShow = $derived(resource.canShow !== false);
  const canDelete = $derived(resource.canDelete !== false);
  const canExport = $derived(!acEnabled || canExportPerm.allowed);

  const columnPreferences = createListColumnPreferences({
    scope: () => listPreferenceScope, columns: () => savedViewColumnIds, fields: () => resource.fields,
    isScopeLoaded: preferenceScopeIsLoaded,
    readPreference: (scope, scopedKey, legacyKey) => readScopedPreference(preferenceIdentityReady, scope, scopedKey, legacyKey),
    initialViewState, defaultPinning: () => defaultColumnPinning, onDirty: markSavedViewDirty,
  });
  const {
    visibility: tableColumnVisibility, order: tableColumnOrder, pinning: tableColumnPinning, sizing: tableColumnSizing,
    setVisibility: setColumnVisibility, setOrder: setColumnOrder, setPinning: setColumnPinning,
    setSizing: setColumnSizing, resetSizing: resetColumnSizing,
  } = columnPreferences;
  const effectiveColumnPinning = $derived(columnPinning ?? tableColumnPinning.current);
  const tanStackPinning = $derived(toTanStackPinning(effectiveColumnPinning));
  function updateColumnPinning(next: SavedListViewColumnPinning): void {
    if (columnPinning === undefined) setColumnPinning(next);
    onColumnPinningChange?.(next);
    persistColumnsState(columnsState, tableColumnVisibility.current, tableColumnOrder.current, next);
  }
  function handleSetVisibility(id: string, visible: boolean): void {
    setColumnVisibility(id, visible);
    persistColumnsState(columnsState, { ...tableColumnVisibility.current, [id]: visible }, tableColumnOrder.current, effectiveColumnPinning);
  }
  function handleSetColumnOrder(next: Array<{ id: string }>): void {
    setColumnOrder(next);
    persistColumnsState(columnsState, tableColumnVisibility.current, next.map((c) => c.id), effectiveColumnPinning);
  }
  const selectionModel = createListSelection({
    filters: () => queryFilters, sorters: () => querySorters, total: () => query.data?.total ?? 0,
    selectable: () => selectable, allowAllMatching: () => allowSelectAllMatching && !!batchActions && selectionMode !== 'radio',
    selectionMode: () => selectionMode, onCriteriaChange: deletionModel.cancelBatchOnCriteriaChange,
  });
  const selectionColumnVisible = $derived(selectable && (canDelete || !!batchActions || selectionMode === 'radio' || !!onSelectionChange));
  const rowSelection = $derived(selectionModel.rowSelection);
  const allMatchingSelected = $derived(selectionModel.allMatchingSelected);
  const selectedIds = $derived(selectionModel.selectedIds);
  const selectedCount = $derived(selectionModel.selectedCount);
  const { rowIsSelected } = selectionModel;
  function preferenceScopeIsLoaded(): boolean {
    return preferenceIdentityReady && loadedPreferenceScopeId === listPreferenceScopeId(listPreferenceScope);
  }
  const visibleFields = $derived(resource.fields.filter((f) => f.showInList !== false));
  const combinedRecordsData = $derived.by(() => {
    const baseIds = new Set(pageRecords.data.map((r) => String(r[primaryKey] ?? r.id)));
    const extra = (editableCtrl.getPersistedDraftRows() as TableRecord[]).filter((r) => !baseIds.has(String(r[primaryKey] ?? r.id)));
    return mergeDraftRecords([...pageRecords.data, ...extra], editableCtrl.getDraftRows() as TableRecord[], editableConfig?.recordCreatorProps);
  });
  function handleReorderColumns(fromId: string, toId: string): void {
    const nextOrder = reorderColumnIdsList(tableColumnOrder.current, visibleFields, fromId, toId);
    if (nextOrder) handleSetColumnOrder(nextOrder);
  }
  function handleUnpinColumn(column: { id: string }): void {
    updateColumnPinning({
      left: effectiveColumnPinning.left.filter((id) => id !== column.id),
      right: effectiveColumnPinning.right.filter((id) => id !== column.id),
    });
  }
  function handleResetColumns(): void {
    const next = computeResetColumnsState(columnsState, visibleFields.map((f) => f.key));
    for (const [k, v] of Object.entries(next.visibility)) setColumnVisibility(k, v);
    setColumnOrder(next.order.map((id) => ({ id })));
    if (columnPinning === undefined) setColumnPinning(next.pinning);
    onColumnPinningChange?.(next.pinning);
    persistColumnsState(columnsState, next.visibility, next.order, next.pinning);
  }
  function handleAddCreatorRow(): void {
    editableCtrl.addCreatorDraft(editableConfig?.recordCreatorProps, primaryKey, buildCreatorDraftRow);
  }
  let columnsStateRestoredOnce = false;
  $effect(() => {
    const controlled = columnsState?.value;
    if (columnsStateRestoredOnce && !controlled) return;
    const resolved = resolveColumnsStateRestore(readColumnsStateFromStorage(columnsState), visibleFields.map((f) => f.key));
    if (!resolved) return;
    columnsStateRestoredOnce = true;
    untrack(() => {
      for (const [k, show] of Object.entries(resolved.visibility)) setColumnVisibility(k, show);
      if (resolved.order) setColumnOrder(resolved.order.map((id) => ({ id })));
      if (resolved.pinning && columnPinning === undefined) setColumnPinning(resolved.pinning);
    });
  });

  const tableModel = createAutoTableModel({
    initialSorters: () => sorters, defaultExpandedRowKeys: () => defaultExpandedRowKeys,
    expandedRowKeys: () => expandedRowKeys, onExpandedRowsChange: () => onExpandedRowsChange,
    pageRecordsData: () => combinedRecordsData, visibleFields: () => visibleFields,
    selectionColumnVisible: () => selectionColumnVisible, expandedRowRender: () => expandedRowRender,
    resizableColumns: () => resizableColumns, actionsLabel: () => i18n.t('common.actions'),
    columnGroups: () => columnGroups, multiSort: () => multiSort,
    columnVisibility: () => tableColumnVisibility.current, columnOrder: () => tableColumnOrder.current,
    tanStackPinning: () => tanStackPinning, columnSizing: () => tableColumnSizing.current,
    rowSelection: () => rowSelection, getRowSelectable: () => getRowSelectable,
    externalSorters: () => externalSorters, listSorters: () => sorters,
    setListSorters: (next) => { listState.sorters = next; }, setColumnOrder: handleSetColumnOrder, setColumnSizing, updateColumnPinning,
    setRowSelection: (next) => { selectionModel.rowSelection = next; }, markSavedViewDirty,
  });
  const {
    tbl, sortingAtom, expandedAtom, isColumnVisible, rowIsExpanded,
    toggleRowExpanded, toggleColumnSort, togglePinColumn, moveColumnOrder,
  } = tableModel;

  function rowIdValue(row: Row<TableFeatures, TableRecord>): string | number { return row.original.id; }
  function isRowSelectableRecord(record: TableRecord): boolean {
    return !confirmPending && (!getRowSelectable || getRowSelectable(record));
  }
  function rowDisabledTooltip(record: TableRecord): string | undefined {
    return !getRowSelectable || getRowSelectable(record) ? undefined : rowDisabledReason?.(record);
  }
  function toggleRowSelection(row: Row<TableFeatures, TableRecord>): void {
    if (!canRead || !isRowSelectableRecord(row.original)) return;
    if (selectionMode === 'radio') { selectionModel.selectSingle(row.id, rowIdValue(row)); return; }
    if (allMatchingSelected) { selectionModel.toggleExcluded(row.id, rowIdValue(row)); return; }
    const wasSelected = rowIsSelected(row.id);
    selectionModel.trackRow(row.id, rowIdValue(row), !wasSelected);
    row_toggleSelected(row);
  }

  let previousSelectionSignature = '';
  $effect(() => {
    const signature = `${allMatchingSelected}:${JSON.stringify(selectedIds)}`;
    if (!previousSelectionSignature) {
      previousSelectionSignature = signature;
      if (selectedIds.length === 0 && !allMatchingSelected) return;
    }
    if (signature !== previousSelectionSignature || selectedIds.length > 0 || allMatchingSelected) {
      previousSelectionSignature = signature;
      onSelectionChange?.([...selectedIds], batchSelectionSnapshot());
    }
  });

  function getCurrentSavedViewState(): SavedListViewState {
    return captureSavedListViewState(listState.captureState(), columnPreferences.captureState(), initPageSize, densityOverride, effectiveColumnPinning);
  }
  function applySavedViewState(state: SavedListViewState): void {
    dataController.triggerManual();
    listState.applyState(state);
    sortingAtom.set(listState.sorters.map((sorter) => ({ id: sorter.field, desc: sorter.order === 'desc' })));
    columnPreferences.applyState(state);
    densityOverride = state.density;
    selectionModel.reset();
  }
  function resetToDefaultListState(): void {
    densityOverride = undefined;
    listState.resetToDefaults();
    if (!externalSorters) sortingAtom.set(listState.sorters.map((sorter) => ({ id: sorter.field, desc: sorter.order === 'desc' })));
  }

  $effect(() => {
    const scope = listPreferenceScope;
    const scopeId = listPreferenceScopeId(scope);
    if (scopeId === loadedPreferenceScopeId) return;
    if (initialListStateSnapshot) {
      const identityHydration = initialIdentityHydrationPending
        && sameScopeExceptIdentity(scope, initialPreferenceScope) && preferenceSession.cacheKey === initialPreferenceSessionKey
        && scope.identityKey !== undefined && !scope.identityKey.startsWith('unresolved:');
      if (identityHydration) initialIdentityHydrationPending = false;
      else { initialListStateRetired = true; initialIdentityHydrationPending = false; }
    }
    const activeSavedView = savedViewModel.restoreScope(scope);
    const restoredColumns = columnPreferences.readScope(scope);
    if (!hasExplicitURLState && initialListStateApplies(scope)) {
      savedViewModel.clearActiveSavedView(); columnPreferences.applyState(restoredColumns); selectionModel.reset();
    } else if (!hasExplicitURLState && activeSavedView) {
      applySavedView(activeSavedView);
    } else {
      if (!hasExplicitURLState) resetToDefaultListState();
      columnPreferences.applyState(restoredColumns); selectionModel.reset();
    }
    loadedPreferenceScopeId = scopeId;
  });

  function applyHeaderFilter(fieldKey: string, operator: CrudOperator, value: unknown): void {
    markSavedViewDirty(); listState.applyState(withHeaderFilter(listState.captureState(), fieldKey, operator, value));
  }
  function clearHeaderFilter(fieldKey: string): void {
    markSavedViewDirty(); listState.applyState(withoutHeaderFilter(listState.captureState(), fieldKey));
  }
  function toggleAllRowsSelection(): void {
    if (confirmPending || !canRead || selectionMode === 'radio') return;
    if (allMatchingSelected) { clearSelection(); return; }
    const willSelect = !table_getIsAllRowsSelected(tbl);
    for (const row of tableModel.tableView.rows) {
      if (getRowSelectable && !getRowSelectable(row.original)) continue;
      selectionModel.trackRow(row.id, rowIdValue(row), willSelect);
    }
    table_toggleAllRowsSelected(tbl);
  }

  const matchingTotal = $derived(query.data?.total ?? 0);
  const selectionLabel = $derived(i18n.t(allMatchingSelected ? 'common.allMatchingSelected' : 'common.selectedCount', { count: selectedCount }));
  const selectionReady = $derived(canRead && selectable && pageRecords.ok && !query.isError && !query.isFetching);
  const canSelectAllMatching = $derived(allowSelectAllMatching && !!batchActions && selectionReady && Number.isSafeInteger(matchingTotal) && matchingTotal > 0);
  function batchSelectionSnapshot(): BatchSelection {
    return selectionModel.snapshot(tableModel.tableView.rows.map((row) => ({ key: row.id, id: rowIdValue(row) })));
  }
  const batchDeletePerm = useCan(() => ({
    resource: resourceName, action: 'delete', params: { ids: selectedIds },
    queryOptions: { enabled: acEnabled && canDelete && selectedIds.length > 0 },
  }));
  const canBatchDelete = $derived(!allMatchingSelected && canDelete && (!acEnabled || batchDeletePerm.isLoading || batchDeletePerm.allowed));
  export function clearSelection(): void {
    if (!deleteManyMutation.isPending) { selectionModel.reset(); table_resetRowSelection(tbl, true); }
  }
  function selectAllMatching(): void {
    if (!canSelectAllMatching || confirmPending || confirmOpen) return;
    selectionModel.selectAllMatching();
  }

  const fieldsByKey = $derived(new Map(visibleFields.map((field) => [field.key, field])));
  const virtualWindow = $derived(virtual ? computeVirtualWindow(displayTableRows, virtualScrollTop, virtualViewportHeight, virtualRowHeight) : null);
  const cellSpanMatrix = $derived(computeCellSpanMatrix(pageRecords.data, tableModel.visibleLeafColumnIds, fieldsByKey, cellSpan));

  $effect(() => {
    void table_getIsSomeColumnsPinned(tbl); void tableModel.tableView.headerGroups.length;
    return observeHorizontalScrollEdges(desktopTableEl?.querySelector<HTMLElement>('.svadmin-table-container'), (start, end) => {
      scrollStartEdge = start; scrollEndEdge = end;
    });
  });

  const totalPages = $derived(canRead && pageRecords.ok && !query.isError ? Math.ceil((query.data?.total ?? 0) / (pagination.pageSize ?? 10)) : 0);
  const currentPage = $derived(pagination.current ?? 1);
  const pages = $derived(computePaginationPages(currentPage, totalPages));

  let operationError = $state<string | null>(null);
  let quickEditId = $state<string | number | undefined>();
  const detailController = createAutoTableDetailController({
    syncWithLocation: () => syncWithLocation, canRead: () => canRead, canShow: () => canShow,
    parsedParams: () => parsed.params, resource: () => binding.resource, adminContext,
  });
  const detailState = $derived(detailController.state);
  const detailRecordId = $derived(detailController.recordId);
  const detailOpen = $derived(detailController.open);
  const { openDetail, closeDetail } = detailController;

  const tableScope = $derived<AutoTableScopeSnapshot>({
    contract: binding.resource, resourceName, provider: adminContext.providers?.[binding.dataProviderName],
    meta: JSON.stringify(binding.meta), tenant: adminContext.tenantCacheKey?.__svadminTenant,
    auth: adminContext.authProvider, router: adminContext.routerProvider,
    permissionProvider: adminContext.accessControlProvider, canRead, canDelete, variables: deleteVariables,
  });
  let previousTableScope: AutoTableScopeSnapshot | undefined;
  $effect.pre(() => {
    const scope = tableScope;
    if (previousTableScope && !tableScopesEqual(previousTableScope, scope)) {
      deletionModel.reset(); selectionModel.reset(); expandedAtom.set({});
      detailController.reset(); quickEditId = undefined;
      const queryScopeChanged = previousTableScope.contract !== scope.contract
        || previousTableScope.resourceName !== scope.resourceName || previousTableScope.provider !== scope.provider
        || previousTableScope.meta !== scope.meta || previousTableScope.tenant !== scope.tenant
        || previousTableScope.auth !== scope.auth || previousTableScope.router !== scope.router
        || previousTableScope.permissionProvider !== scope.permissionProvider;
      if (queryScopeChanged) {
        listState.cancelSearch();
        if (previousTableScope.resourceName !== scope.resourceName) resetToDefaultListState();
      }
    }
    previousTableScope = scope;
  });

  function exportCSV() {
    if (!canRead || !canExport || !pageRecords.ok || query.isError || query.isFetching || !pageRecords.data.length) return;
    try {
      const exportFields = table_getAllLeafColumns(tbl).flatMap((column) => {
        const field = visibleFields.find((item) => item.key === column.id);
        return field && isColumnVisible(field.key) ? [field] : [];
      });
      if (!exportFields.length) return;
      downloadData(tableExportRows(pageRecords.data, exportFields), resourceName, 'csv');
    } catch { operationError = i18n.t('common.operationFailed'); }
  }
  function goToPage(page: number) {
    if (!Number.isSafeInteger(page) || page < 1 || page > Math.max(1, totalPages)) return;
    markSavedViewDirty(); dataController.triggerManual(); listState.pagination = { ...pagination, current: page };
  }
  export async function reload(): Promise<void> { dataController.triggerManual(); await refreshList(); }
  export async function reloadAndRest(): Promise<void> {
    clearSelection(); listState.pagination = { ...pagination, current: 1 }; dataController.triggerManual(); await refreshList();
  }
  export function reset(): void { clearFilters(); listState.clearSearch(); clearSelection(); }
  export function getSelectedIds(): Array<string | number> { return [...selectedIds]; }
  function setPageInfo(info: Partial<{ current: number; pageSize: number }>): void {
    markSavedViewDirty(); dataController.triggerManual(); listState.pagination = { ...pagination, ...info };
  }
  const findRowByKey = (key: string | number) => combinedRecordsData.find((r) => String(r[primaryKey] ?? r.id) === String(key)) ?? { [primaryKey]: key, id: key };
  $effect(() => {
    actionRef?.({
      reload, reloadAndRest, reset, clearSelection, clearSelected: clearSelection, getSelectedIds, setPageInfo,
      startEditable: (k, rec) => editableCtrl.startEdit(k, rec ?? findRowByKey(k)),
      cancelEditable: (k) => editableCtrl.cancelRow(k, findRowByKey(k)),
      saveEditable: async (k) => { await editableCtrl.saveRow(k, findRowByKey(k)); },
      setColumnPinning: updateColumnPinning, resetColumnSizing,
    });
  });
  $effect(() => {
    formRef?.({
      submit: () => { dataController.triggerManual(); listState.commitSearch(); listState.pagination = { ...pagination, current: 1 }; },
      reset, getFieldsValue: () => ({ ...filterValues }),
      setFieldsValue: (vals) => { for (const [k, v] of Object.entries(vals)) setFilterValue(k, v); },
      setFieldValue: (f, v) => setFilterValue(f, v),
    });
  });
  $effect(() => {
    if (!revalidateOnFocus || typeof window === 'undefined') return;
    const onFocus = () => { if (canRead && !query.isFetching) void refreshList(); };
    const onVisibility = () => { if (typeof document !== 'undefined' && !document.hidden) onFocus(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onVisibility); };
  });
  function changeGridSort(next: readonly Sort[], sortableKeys: ReadonlySet<string>): void {
    if (!canRead || query.isFetching || deleteManyMutation.isPending) return;
    markSavedViewDirty();
    const accepted = next.filter((sort) => sortableKeys.has(sort.field));
    listState.sorters = accepted.map((sort) => ({ ...sort }));
    sortingAtom.set(accepted.map((sort) => ({ id: sort.field, desc: sort.order === 'desc' })));
    listState.pagination = { ...pagination, current: 1 };
  }
</script>

{#snippet defaultRowActions(id: string | number)}
  <RecordRowActions {resourceName} {id} {canShow} {canEdit} {canDelete}
    onShow={() => openDetail(id)} onEdit={() => navigation.edit(resourceName, id)}
    onQuickEdit={() => quickEditId = id} onDelete={() => confirmDelete(id)} />
{/snippet}

{#snippet defaultEmptyState()}
  {@const hasCriteria = !!(searchText.trim() || appliedSearchText.trim() || activeFilterCount > 0)}
  <DataState state={hasCriteria ? 'filtered-empty' : 'empty'}
    description={i18n.t(hasCriteria ? 'empty.description' : canCreate ? 'common.noDataHint' : 'common.noData')}>
    {#snippet action()}
      {#if hasCriteria}
        <Button variant="outline" size="sm" onclick={clearFilters}><X class="h-4 w-4" />{i18n.t('common.clearAllFilters')}</Button>
      {:else if canCreate}
        <Button variant="outline" size="sm" onclick={() => navigation.create(resourceName)}><Plus class="h-4 w-4" />{i18n.t('common.create')}</Button>
      {/if}
    {/snippet}
  </DataState>
{/snippet}

<div bind:this={fullscreenRoot} class="space-y-3" data-svadmin-component="AutoTable" data-svadmin-resource={resourceName}
  data-ghost={ghost ? 'true' : undefined} data-svadmin-rendering-resource={activeRendering?.resource.name} data-svadmin-rendering-kind={activeRendering ? 'table' : undefined}>
  {#if operationError}<p role="alert">{operationError}</p>{/if}
  {#if detailState.invalid}<p role="alert">{i18n.t('common.operationFailed')}</p>{/if}

  <AutoTableHeader {showHeader} {title} resourceLabel={resource.label} {resourceName} {primaryKey} {canExport} {canCreate} {acEnabled}
    {...definedOptions({ exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportMaxItemCount, headerActions, tableAlertRender, tableAlertOptionRender, batchActions, toolbarTabs, resolvedActiveToolbarTab })}
    {exportFormat} {activeFilters} {sorters} {selectedCount} {allMatchingSelected}
    deleteBatchPending={deleteManyMutation.isPending} deleteBatchActive={Boolean(deleteRequest?.batch)}
    pageRecordsData={pageRecords.data} {selectedIds} {selectionLabel} {selectionReady} {canSelectAllMatching}
    {matchingTotal} {confirmPending} {confirmOpen} {canBatchDelete} onExportCSV={exportCSV}
    onCreate={() => navigation.create(resourceName)} onClearSelection={clearSelection} onSelectAllMatching={selectAllMatching}
    onBatchDelete={confirmBatchDelete} onApplyToolbarTab={applyToolbarTab} {batchSelectionSnapshot} />

  <AutoTableToolbar {showHeader} {showFilterTags} {showDensitySwitcher} {showRefresh} {showFullscreen} {allowViewSwitch}
    {viewMode} {currentDensity} {filterMode} {resourceName} {canExport} {canCreate} {acEnabled}
    {...definedOptions({ exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportMaxItemCount, searchConfig, toolbarConfig })}
    onReorderColumns={handleReorderColumns} onResetColumns={handleResetColumns}
    {exportFormat} {activeFilters} {sorters} {searchableFields} {filterableFields} {searchText} {appliedSearchText}
    {filterValues} {activeFilterCount} {activeFilterItems} {lightFilterItems} isFetching={query.isFetching}
    dataLeafColumns={table_getAllLeafColumns(tbl).filter((column) => !column.id.startsWith('_'))}
    {visibleFields} columnVisibility={tableColumnVisibility.current} {resizableColumns}
    hasColumnSizing={Object.keys(tableColumnSizing.current).length > 0} savedViews={savedViewModel}
    {preferenceIdentityReady} fullscreenTarget={fullscreenRoot ?? tableRegion}
    onScheduleSearch={scheduleSearch} onCommitSearch={(val?: string) => { dataController.triggerManual(); listState.commitSearch(val); }}
    onSetFilterFromEvent={setFilterFromEvent} onSetFilterValue={setFilterValue}
    onApplyFirstPage={() => { dataController.triggerManual(); listState.pagination = { ...pagination, current: 1 }; }}
    onClearFilters={clearFilters} onClearSearch={listState.clearSearch} onRemoveActiveFilter={removeActiveFilter}
    onExportCSV={exportCSV} onToggleViewMode={() => { viewMode = viewMode === 'card' ? 'table' : 'card'; }}
    onSelectDensity={(d: 'compact' | 'default' | 'comfortable') => { densityOverride = d; }} onSetVisibility={handleSetVisibility}
    onMoveOrder={moveColumnOrder} onTogglePin={togglePinColumn} onUnpin={handleUnpinColumn} onResetSizing={resetColumnSizing}
    onRefresh={refreshList} onCreate={() => navigation.create(resourceName)} />

  {#if tableExtraRender}
    <div data-svadmin-table-extra>{@render tableExtraRender({ data: combinedRecordsData.map(copyTableRecord), total: query.data?.total ?? 0, selectedIds: [...selectedIds] })}</div>
  {/if}

  <div bind:this={tableRegion} class={ghost ? 'svadmin-auto-table__region overflow-hidden bg-transparent' : 'svadmin-auto-table__region overflow-hidden rounded-lg border border-border bg-card shadow-sm'}
    role="region" aria-label="{resource.label} {i18n.t('common.list')}" data-table-density={currentDensity}>
    {#if listPermission.isLoading || (canRead && query.isLoading && !query.isError)}
      <AutoTableLoadingView {currentDensity} headerGroups={tableModel.tableView.headerGroups} {visibleFields}
        {isColumnVisible} onToggleColumnSort={toggleColumnSort} />
    {:else if listPermission.isError}
      <p role="alert">{i18n.t('common.permissionUnavailable')}</p>
      <Button type="button" variant="outline" onclick={refreshPermission}>{i18n.t('common.retry')}</Button>
    {:else if !canRead}
      <p role="alert">{i18n.t('common.permissionDenied')}</p>
    {:else if query.error || query.isError || !pageRecords.ok}
      <DataState state="error" description={i18n.t('common.operationFailed')} retry={retryList} />
    {:else if gridBody && pageRecords.data.length > 0}
      <AutoTableGridAdapter {gridBody} {tbl} headerGroups={tableModel.tableView.headerGroups} rows={tableModel.tableView.rows}
        pageRecordsData={pageRecords.data} total={query.data?.total ?? 0} {visibleFields} {writableFields}
        columnOrderDeps={[tableColumnOrder.current]} columnVisibilityDeps={tableColumnVisibility.current}
        {resourceName} resourceLabel={resource.label} {primaryKey}
        scopeKey={JSON.stringify([resourceName, queryPagination, querySorters, queryFilters, adminContext.tenantCacheKey?.__svadminTenant])}
        {currentDensity} {querySorters} disabled={query.isFetching || deleteManyMutation.isPending}
        {acEnabled} {canEdit} {canShow} {canDelete}
        deleteResourceLoading={deleteResourcePermission.isLoading} deleteResourceAllowed={deleteResourcePermission.allowed}
        hasBatchActions={Boolean(batchActions)} {selectionMode} {editableConfig} {editableCtrl}
        {...definedOptions({ customColumns, defaultCellRenderer, rowActions, expandedRowRender, summary })}
        {defaultRowActions} {isColumnVisible} {rowIsSelected} {rowIsExpanded}
        onSetColumnOrder={setColumnOrder} onToggleAllRows={toggleAllRowsSelection}
        onToggleRowSelection={toggleRowSelection} onToggleRowExpanded={toggleRowExpanded}
        onToggleColumnSort={toggleColumnSort} onChangeGridSort={changeGridSort}
        onOpenDetail={openDetail} onEditRecord={(id: string | number) => navigation.edit(resourceName, id)} onConfirmDelete={confirmDelete} />
    {:else if viewMode === 'card'}
      <AutoTableCardGrid
        entries={tableModel.tableView.rows.map((row) => ({ row, id: rowIdValue(row), record: copyTableRecord(row.original) }))}
        {visibleFields} {isColumnVisible} {customColumns} {defaultCellRenderer} {cardRender} {rowActions} {defaultRowActions}
        {emptyState} {defaultEmptyState} {selectionColumnVisible} {selectionMode}
        showBatchCheckbox={Boolean(batchActions || onSelectionChange)} {resourceName}
        selectRowLabel={(id: string | number) => i18n.t('common.selectRow', { id })}
        {rowIsSelected} {isRowSelectableRecord} {rowDisabledTooltip} {toggleRowSelection} {clonePlainValue} />
    {:else}
      {@const creatorAlert = editableCtrl.getAlertMessage()}
      {@const showCreatorBtn = Boolean(editableConfig && editableConfig.recordCreatorProps !== false && editableConfig.recordCreatorProps)}
      <div in:fade={{ duration: 150 }}>
        {#if creatorAlert}
          <div role="alert" data-editable-alert class="flex items-center justify-between gap-2 bg-warning/10 text-warning border-b border-warning/30 px-3 py-1.5 text-xs">
            <span>{creatorAlert}</span>
            <button type="button" class="hover:opacity-75" aria-label={i18n.t('common.close')} onclick={() => editableCtrl.clearAlertMessage()}>
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
        {/if}
        {#if showCreatorBtn && editableConfig?.recordCreatorProps && editableConfig.recordCreatorProps.position === 'top'}
          <div class="p-2 border-b border-border/40">
            <Button variant="outline" size="sm" class="w-full border-dashed" data-editable-creator data-creator-position="top" onclick={handleAddCreatorRow}>
              <Plus class="h-3.5 w-3.5" aria-hidden="true" />
              {editableConfig.recordCreatorProps.creatorButtonText ?? i18n.t('common.create')}
            </Button>
          </div>
        {/if}
        <AutoTableDesktopView bind:desktopTableEl {tbl} headerGroups={tableModel.tableView.headerGroups} columns={tableModel.columns}
          {displayTableRows} pageRecordsData={combinedRecordsData} total={query.data?.total ?? 0} {visibleFields}
          {currentPage} pageSize={pagination.pageSize ?? 10}
          visibleLeafColumnIds={tableModel.visibleLeafColumnIds} firstDataColumnId={tableModel.firstDataColumnId}
          {writableFields} {stickyHeader} {bordered} tableSize={tableSizeProp === 'middle' ? 'default' : tableSizeProp} {stripe} {scrollStartEdge} {scrollEndEdge} {virtual} {virtualViewportHeight}
          {virtualWindow} {currentDensity} {resizableColumns} stickyEdgeIds={tableModel.stickyEdgeIds} {selectionMode}
          hasBatchSelectionHandler={Boolean(batchActions || onSelectionChange)} {allMatchingSelected}
          {acEnabled} {canEdit} {canShow} {canDelete}
          deleteResourceLoading={deleteResourcePermission.isLoading} deleteResourceAllowed={deleteResourcePermission.allowed}
          {primaryKey} {resourceName} {multiSort} {headerFilter} tableSorting={tableModel.tableSorting.current}
          {activeFilters} draggableRows={effectiveDraggableRows} {dragSortKey} {cellSpanMatrix} {treeMetaMap} {expandedTreeKeys}
          {editableConfig} {editableCtrl}
          {...definedOptions({ columnGroups, customColumns, defaultCellRenderer, rowActions, emptyState, expandedRowRender, summary, summaryColumns, rowClassName, onRowClick, onRowDoubleClick })}
          {defaultRowActions} {defaultEmptyState} {isColumnVisible} {rowIsSelected} {rowIsExpanded}
          {isRowSelectableRecord} {rowDisabledTooltip}
          onSetColumnOrder={setColumnOrder} onToggleAllRows={toggleAllRowsSelection}
          onToggleRowSelection={toggleRowSelection} onToggleRowExpanded={toggleRowExpanded}
          onToggleTreeRow={toggleTreeRow} onToggleColumnSort={toggleColumnSort}
          onApplyHeaderFilter={applyHeaderFilter} onClearHeaderFilter={clearHeaderFilter}
          onReorderVisibleRow={reorderVisibleRow} onVirtualScrollTopChange={(top: number) => { virtualScrollTop = top; }}
          onOpenDetail={openDetail} onEditRecord={(id: string | number) => navigation.edit(resourceName, id)} onConfirmDelete={confirmDelete} />

        <AutoTableMobileList
          entries={tableModel.tableView.rows.map((row) => ({ id: rowIdValue(row), rowKeyId: row.id, record: copyTableRecord(row.original), selected: rowIsSelected(row.id), canSelect: isRowSelectableRecord(row.original), disabledTip: rowDisabledTooltip(row.original) }))}
          {visibleFields} {isColumnVisible} {customColumns} {defaultCellRenderer} {rowActions} {defaultRowActions}
          {emptyState} {defaultEmptyState} {selectionColumnVisible} {selectionMode}
          hasBatchSelectionHandler={Boolean(batchActions || onSelectionChange)} {resourceName} {clonePlainValue}
          onToggleSelect={(rowKeyId: string) => { const target = tableModel.tableView.rows.find((candidate) => candidate.id === rowKeyId); if (target) toggleRowSelection(target); }} />
        {#if showCreatorBtn && editableConfig?.recordCreatorProps && editableConfig.recordCreatorProps.position !== 'top'}
          <div class="p-2 border-t border-border/40">
            <Button variant="outline" size="sm" class="w-full border-dashed" data-editable-creator data-creator-position="bottom" onclick={handleAddCreatorRow}>
              <Plus class="h-3.5 w-3.5" aria-hidden="true" />
              {editableConfig.recordCreatorProps.creatorButtonText ?? i18n.t('common.create')}
            </Button>
          </div>
        {/if}
      </div>
    {/if}
  </div>

  <AutoTablePagination total={query.data?.total ?? 0} pageSize={pagination.pageSize ?? 10}
    {currentPage} {totalPages} {pages}
    onPageSizeChange={(size: number) => { markSavedViewDirty(); dataController.triggerManual(); listState.pagination = { ...pagination, pageSize: size, current: 1 }; }}
    onGoToPage={goToPage} />
</div>

{#if confirmOpen}
  {#await getConfirmDialogModule() then confirmDialogModule}
    <confirmDialogModule.default open={confirmOpen} message={confirmMessage} confirmText={i18n.t('common.delete')}
      confirming={confirmPending || deletePermission.isLoading} onconfirm={confirmAction} oncancel={deletionModel.cancel} />
  {/await}
{/if}

{#snippet workspaceSections()}
  {#if detailRecordId != null && detailWorkspace}
    {#await getDetailSectionsModule() then detailSectionsModule}
      <detailSectionsModule.default {resourceName} recordId={detailRecordId} sections={detailWorkspace} />
    {/await}
  {/if}
{/snippet}

{#if detailRecordId != null}
  <RecordDetailDrawer rendering={activeRendering} {resourceName} open={detailOpen} recordId={detailRecordId}
    onClose={closeDetail} {...definedOptions({ extraSections: detailWorkspace ? workspaceSections : undefined })} />
{/if}

{#if quickEditId != null && canRead && canEdit}
  {#key quickEditId}
    <QuickEditDrawer rendering={activeRendering} {resourceName} recordId={quickEditId} onClose={() => quickEditId = undefined} />
  {/key}
{/if}

<style>
  :global(.svadmin-auto-table__desktop) { display: none; }
  :global(.svadmin-auto-table__mobile) { display: block; }
  @media (min-width: 48rem) {
    :global(.svadmin-auto-table__desktop) { display: block; }
    :global(.svadmin-auto-table__mobile) { display: none; }
  }
  .svadmin-auto-table__region:fullscreen {
    overflow: auto; border: 0; border-radius: 0; background: var(--background);
  }
</style>
