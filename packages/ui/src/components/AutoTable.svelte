<script lang="ts">
  import { untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import type { Row, TableFeatures } from '@tanstack/table-core';
  import { QueryClient, setQueryClientContext, useQueryClient } from '@tanstack/svelte-query';
  import { Type } from 'typebox';
  import {
    captureAdminContext, captureAuthSession, defineResource, getContractFormFields, readURLState,
    useCan, useDeleteMany, useGetIdentity, useNavigation, useParsed, useResourceContract, writeURLState,
    type CrudOperator, type ExportFormat, type FieldDefinition, type ResourceDefinition, type Sort,
  } from '@svadmin/core';
  import { definedOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    row_toggleSelected, table_getAllLeafColumns, table_getIsAllRowsSelected,
    table_getIsSomeColumnsPinned, table_resetRowSelection, table_toggleAllRowsSelected,
  } from '@tanstack/table-core/static-functions';
  import { bindResourceRendering } from '../rendering/index.js';
  import { resolveSemanticAnatomy } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';
  import { Button } from './ui/button/index.js';
  import DataState from './content/DataState.svelte';
  import AutoTableHeader from './AutoTableHeader.svelte';
  import AutoTableCreatorBar from './AutoTableCreatorBar.svelte';
  import AutoTableOverlays from './AutoTableOverlays.svelte';
  import AutoTableToolbar from './AutoTableToolbar.svelte';
  import AutoTableLoadingView from './AutoTableLoadingView.svelte';
  import AutoTableGridAdapter from './AutoTableGridAdapter.svelte';
  import AutoTableCardGrid from './AutoTableCardGrid.svelte';
  import AutoTableDesktopView from './AutoTableDesktopView.svelte';
  import AutoTablePagination from './AutoTablePagination.svelte';
  import AutoTableMobileList from './AutoTableMobileList.svelte';
  import AutoTableEditableCellSlot from './AutoTableEditableCellSlot.svelte';
  import AutoTableDefaultRowActions from './AutoTableDefaultRowActions.svelte';
  import AutoTableDefaultEmptyState from './AutoTableDefaultEmptyState.svelte';
  import TableSavedViewsBar from './TableSavedViewsBar.svelte';
  import { createAutoTableSavedViewsController } from './auto-table-saved-views.js';
  import { runAutoTableExport } from './auto-table-export-data.js';
  import { createSavedListViews } from './saved-list-views.svelte.js';
  import { captureSavedListViewState, cloneListStateSnapshot, createListState } from './list-state.svelte.js';
  import { createListSelection } from './list-selection.svelte.js';
  import { createListDeletion } from './list-deletion.svelte.js';
  import { listPreferenceScopeId, type ListPreferenceScope, type SavedListViewState } from './saved-list-views.js';
  import { computeCellSpanMatrix, computeReorderedRows, computeTabFilters, withHeaderFilter, withoutHeaderFilter, type AutoTableToolbarTab } from './auto-table-enhancements.js';
  import { createAutoTableEditableController } from './auto-table-editable.svelte.js';
  import { createAutoTableDetailController } from './auto-table-detail.svelte.js';
  import { createAutoTableDataController } from './auto-table-data.svelte.js';
  import { createAutoTableModel } from './auto-table-tanstack.svelte.js';
  import { buildAutoTableVirtualWindow } from './auto-table-request.js';
  import {
    buildCreatorDraftRow, mergeDraftRecords, normalizeTableDensityValue,
    persistTableDensity, readTableDensityFromStorage,
  } from './auto-table-columns-state.js';
  import { bindAutoTableEffects, bindAutoTableScopeEffects, createAutoTableColumnsBridge, createSelectedRowsCache } from './auto-table-bridges.svelte.js';
  import {
    buildLightFilterItems, clonePlainValue, computePaginationPages, copyTableRecordForKey,
    observeHorizontalScrollEdges, readLocalPreference, readScopedPreference,
    resolveCardBorderFlags, resolveDraggableOrderedRows, resolvePaginationPositions, resolveRowId,
    sameScopeExceptIdentity, tableScopesEqual, type AutoTableScopeSnapshot,
  } from './auto-table-helpers.js';
  import { resolveUnifiedTableCapabilities } from '../table-ergonomics.js';
  import { applyPersistedColumnLayout, resolveColumnLayoutStorageKey, resolveColumnReorderUpdate, resolveColumnResizeUpdate, savePersistedColumnLayout } from '../auto-table-column-layout.js';
  import { composeTableCellSpanResolvers, createAutoRowSpanResolver } from '../table-row-span-grouping.js';
  import { scrollAutoTableToTarget } from './auto-table-2d-grid.js';
  import type { AutoTableColumnField, AutoTableProps } from './auto-table-types.js';
  import { type BatchSelection, type TableRecord } from './table-contract';
  const i18n = useTranslation();
  let {
    resourceName = 'table', primaryKey: primaryKeyProp, rowKey: rowKeyProp, fieldDefs, dataSource,
    request, onLoad, onRequestError, postData, syncWithLocation = true, rendering, gridBody,
    selectable = true, allowSelectAllMatching = false, density: densityProp, showHeader = true, title,
    showFilterTags = true, showDensitySwitcher = true, showRefresh = true, showFullscreen = true,
    headerActions, columns: customColumns, defaultCellRenderer, rowActions, emptyState, expandedRowRender,
    expandedRowKeys, defaultExpandedRowKeys, showExpandAll = false, onExpandAll, onExpandedRowsChange, batchActions, summary, summaryColumns, summaryFixed,
    childrenColumnName, defaultExpandAllRows = false, loadChildren, canLoadChildren, virtual = false, virtualThreshold = 150, virtualRowHeight = 44,
    virtualViewportHeight = 480, pagination: externalPagination, sorters: externalSorters,
    initialListState, onListStateChange, deleteVariables, savedViewProvider, applyRemoteDefaultView = false,
    exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportFormat = 'csv', exportMaxItemCount,
    detailWorkspace, columnPinning, defaultColumnPinning, onColumnPinningChange,
    resizableColumns: resizableColumnsProp, reorderableColumns = false, columnLayoutStorageKey, onColumnWidthChange, onColumnOrderChange, columnGroups, cellSpan, autoRowSpan, selectionMode = 'checkbox', batchBarVariant = 'inline',
    getRowSelectable, rowDisabledReason, onSelectionChange, filterMode: filterModeProp,
    pollingInterval, polling, pollingInBackground = false, draggableRows = false, dragSortKey,
    dragSortHandlerRender, onRowReorder, actionRef, formRef,
    viewMode = $bindable<'table' | 'card'>('table'), allowViewSwitch = false, cardRender,
    stickyHeader = false, toolbarTabs, activeToolbarTab = $bindable(undefined), onToolbarTabChange,
    headerFilter = false, multiSort = false, rowClassName, onRowClick, onRowDoubleClick,
    bordered = false, size: tableSizeProp, stripe = false, params: extraParams, manualRequest = false, debounceTime,
    tableAlertRender, tableAlertOptionRender, search: searchConfig, columnsState, toolbar: toolbarConfig,
    editable: editableConfig, revalidateOnFocus = false, tableExtraRender, ghost = false, cardBordered,
    preserveSelectedRowKeys = true, beforeSearchSubmit, columnEmptyText, overflowTooltip: overflowTooltipProp,
    columnVirtualization = false, columnOverscan = 2, cellNavigation = false, cellRangeSelection = false, onCellCopy, classNames, styles,
    serverSummaryRow, serverSummaryLabel, savedViews: savedViewPresets, savedViewsStorageKey, enableSavedViews = false, onSavedViewsChange,
  }: AutoTableProps = $props();
  const editableCtrl = createAutoTableEditableController(
    () => editableConfig,
    () => primaryKey,
    () => combinedRecordsData,
    () => visibleFields,
    (savedRow, isNew, pos) => dataController.upsertLocalRow(savedRow, isNew, pos),
    (key) => dataController.removeLocalRow(key),
  );
  const resolvedActiveToolbarTab = $derived(activeToolbarTab ?? toolbarTabs?.[0]?.key);
  let internalToolbarConfigTab = $state<string | undefined>(undefined);
  const effectiveDraggableRows = $derived(draggableRows || Boolean(dragSortKey));
  const paginationDisabled = $derived(externalPagination === false);
  const paginationConfig = $derived(typeof externalPagination === 'object' ? externalPagination : undefined);
  const controlledPagination = $derived(paginationConfig && paginationConfig.current !== undefined ? { current: paginationConfig.current, pageSize: paginationConfig.pageSize ?? 10 } : undefined);
  const cardBorderFlags = $derived(resolveCardBorderFlags(cardBordered, ghost));
  const paginationPos = $derived(resolvePaginationPositions(paginationConfig?.position));
  function applyToolbarTab(tab: AutoTableToolbarTab): void {
    activeToolbarTab = tab.key;
    const snapshot = listState.captureState();
    dataController.triggerManual();
    listState.applyState({ ...snapshot, filters: computeTabFilters(snapshot.filters, toolbarTabs, tab), pagination: { ...snapshot.pagination, current: 1 } });
    onToolbarTabChange?.(tab.key);
  }
  function applyToolbarConfigTab(tab: AutoTableToolbarTab): void {
    internalToolbarConfigTab = tab.key;
    const tabs = toolbarConfig?.tabs?.items;
    if (tabs?.some((item) => item.filter !== undefined)) {
      const snapshot = listState.captureState();
      dataController.triggerManual();
      listState.applyState({ ...snapshot, filters: computeTabFilters(snapshot.filters, tabs, tab), pagination: { ...snapshot.pagination, current: 1 } });
    }
    toolbarConfig?.tabs?.onChange?.(tab.key);
  }
  let customRowOrder = $state<string[] | null>(null);
  async function reorderVisibleRow(fromIndex: number, toIndex: number): Promise<void> {
    const res = computeReorderedRows(tableModel.tableView.rows.map((r) => copyTableRecordForKey(r.original, primaryKey)), fromIndex, toIndex, primaryKey);
    if (!res) return;
    customRowOrder = res.order;
    await onRowReorder?.(fromIndex, toIndex, res.next);
  }
  const displayTableRows = $derived.by(() =>
    resolveDraggableOrderedRows(tableModel.tableView.rows, customRowOrder, effectiveDraggableRows),
  );
  const componentConfig = useComponentConfig();
  const baseDensity = $derived(
    densityProp ?? normalizeTableDensityValue(tableSizeProp) ?? componentConfig.componentDefaults.Table?.density ?? 'comfortable',
  );
  const resizableColumns = $derived(resizableColumnsProp ?? componentConfig.componentDefaults.Table?.resizableColumns ?? false);
  const filterMode = $derived(
    filterModeProp
    ?? (typeof searchConfig === 'object' && searchConfig.filterType ? (searchConfig.filterType === 'light' ? 'light' : 'bar') : undefined)
    ?? componentConfig.componentDefaults.Table?.filterMode ?? 'popover'
  );
  let tableRegion = $state<HTMLElement | undefined>(undefined); let fullscreenRoot = $state<HTMLElement | undefined>(undefined);
  let desktopTableEl = $state<HTMLElement | undefined>(undefined); let virtualScrollTop = $state(0);
  let virtualMeasuredHeights = $state<Record<string, number>>({});
  let scrollStartEdge = $state(false); let scrollEndEdge = $state(false);
  let densityOverride = $state<'compact' | 'default' | 'comfortable' | undefined>(
    untrack(() => (densityProp === undefined ? readTableDensityFromStorage(columnsState) : undefined)),
  );
  let lastRestoredDensityKey = untrack(() => columnsState?.persistenceKey);
  $effect(() => {
    const key = columnsState?.persistenceKey;
    if (key !== lastRestoredDensityKey) {
      lastRestoredDensityKey = key;
      if (densityProp === undefined && key) densityOverride = readTableDensityFromStorage(columnsState) ?? densityOverride;
    }
  });
  const currentDensity = $derived(densityOverride ?? baseDensity); const adminContext = captureAdminContext();
  const tableAnatomy = $derived(resolveSemanticAnatomy({
    component: 'Table',
    props: { resourceName, density: currentDensity, virtual: Boolean(virtual), columnVirtualization, cellNavigation, bordered, stripe, ghost },
    configClassNames: componentConfig.semanticClassNames, configStyles: componentConfig.semanticStyles,
    classNames, styles,
  }));
  let queryClient: QueryClient;
  try { queryClient = useQueryClient(); } catch { queryClient = new QueryClient(); setQueryClientContext(queryClient); }
  const parsed = useParsed();
  const navigation = useNavigation();
  const fallbackResource = $derived<ResourceDefinition>({ name: resourceName, label: title ?? resourceName, fields: fieldDefs ?? [], canCreate: false, canEdit: false, canDelete: false, canShow: false });
  const resourceBinding = useResourceContract(() => resourceName);
  const resolvedAdminResource = $derived.by((): ResourceDefinition => { try { return adminContext.getResource(resourceName); } catch { return fallbackResource; } });
  const binding = $derived.by(() => {
    try { return { resource: resourceBinding.resource, dataProviderName: resourceBinding.dataProviderName, meta: resourceBinding.meta }; }
    catch { return { resource: defineResource(resourceName, { record: Type.Object({ id: Type.String() }) }), dataProviderName: 'default', meta: undefined }; }
  });
  const activeRendering = $derived(bindResourceRendering(rendering, binding.resource));
  const resource = $derived<ResourceDefinition>(fieldDefs ? { ...resolvedAdminResource, fields: fieldDefs } : resolvedAdminResource);
  const primaryKey = $derived(rowKeyProp ?? primaryKeyProp ?? resource.primaryKey ?? 'id');
  const listPermission = useCan(() => ({ resource: resourceName, action: 'list', queryOptions: { enabled: !request && dataSource === undefined } }));
  const canRead = $derived(request || dataSource !== undefined ? true : listPermission.allowed);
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
  untrack(() => {
    if (initialViewState?.density && densityOverride === undefined) densityOverride = initialViewState.density;
  });
  let loadedPreferenceScopeId = $state(untrack(() => listPreferenceScopeId(listPreferenceScope)));
  const queryScopeReady = $derived(loadedPreferenceScopeId === listPreferenceScopeId(listPreferenceScope));
  const storedPageSize = parseInt(readLocalPreference('svadmin-default-page-size') ?? '', 10);
  const initPageSize = $derived(
    paginationConfig?.pageSize ?? paginationConfig?.defaultPageSize
    ?? resource.pageSize ?? (Number.isSafeInteger(storedPageSize) && storedPageSize > 0 ? storedPageSize : 10)
  );
  const listState = createListState({
    fields: () => resource.fields, defaultPageSize: () => initPageSize, defaultSort: () => resource.defaultSort,
    externalPagination: () => controlledPagination, externalSorters: () => externalSorters,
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
    request: () => request, dataSource: () => dataSource, postData: () => postData,
    onLoad: () => onLoad, onRequestError: () => onRequestError, paginationDisabled: () => paginationDisabled,
    manualRequest: () => manualRequest, extraParams: () => extraParams,
    searchTransform: () => (typeof searchConfig === 'object' ? searchConfig.transform : undefined),
    beforeSearchSubmit: () => beforeSearchSubmit ?? (typeof searchConfig === 'object' ? searchConfig.beforeSearchSubmit : undefined),
    resourceName: () => resourceName, primaryKey: () => primaryKey,
    childrenColumnName: () => childrenColumnName, defaultExpandAllRows: () => defaultExpandAllRows,
    loadChildren: () => loadChildren, canLoadChildren: () => canLoadChildren,
    pollingInterval: () => (typeof polling === 'function' ? polling(combinedRecordsData) : (polling ?? pollingInterval)), pollingInBackground: () => pollingInBackground,
    canRead: () => canRead, queryScopeReady: () => queryScopeReady, activeRendering: () => activeRendering,
    binding: () => binding, queryPagination: () => queryPagination, querySorters: () => querySorters,
    queryFilters: () => queryFilters, filterValues: () => filterValues, appliedSearchText: () => appliedSearchText,
    currentPage: () => pagination.current ?? 1, externalPagination: () => controlledPagination,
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
  const columnsBridge = createAutoTableColumnsBridge({
    listPreferenceScope: () => listPreferenceScope,
    savedViewColumnIds: () => savedViewColumnIds,
    fields: () => resource.fields,
    visibleFields: () => visibleFields,
    columnsState: () => columnsState,
    columnPinning: () => columnPinning,
    defaultColumnPinning: () => defaultColumnPinning,
    onColumnPinningChange: () => onColumnPinningChange,
    preferenceIdentityReady: () => preferenceIdentityReady,
    preferenceScopeIsLoaded,
    initialViewState,
    markSavedViewDirty,
  });
  const {
    columnPreferences, tableColumnVisibility, tableColumnOrder, tableColumnSizing,
    setOrder: setColumnOrder, updateColumnPinning, handleSetVisibility, handleSetVisibilityBatch,
    handleSetColumnOrder, handleSetColumnSizing, handleResetColumnSizing,
    handleReorderColumns, handleUnpinColumn, handleResetColumns,
  } = columnsBridge;
  const selectionModel = createListSelection({
    filters: () => queryFilters, sorters: () => querySorters, total: () => query.data?.total ?? 0,
    selectable: () => selectable, allowAllMatching: () => allowSelectAllMatching && !!batchActions && selectionMode !== 'radio',
    selectionMode: () => selectionMode, onCriteriaChange: deletionModel.cancelBatchOnCriteriaChange,
  });
  const selectionColumnVisible = $derived(selectable && (canDelete || !!batchActions || typeof tableAlertRender === 'function' || !!tableAlertOptionRender || selectionMode === 'radio' || !!onSelectionChange));
  const rowSelection = $derived(selectionModel.rowSelection);
  const allMatchingSelected = $derived(selectionModel.allMatchingSelected);
  const selectedIds = $derived(selectionModel.selectedIds); const selectedCount = $derived(selectionModel.selectedCount);
  const { rowIsSelected } = selectionModel;
  function preferenceScopeIsLoaded(): boolean {
    return preferenceIdentityReady && loadedPreferenceScopeId === listPreferenceScopeId(listPreferenceScope);
  }
  const visibleFields = $derived(resource.fields.filter((f) => f.showInList !== false));
  const combinedRecordsData = $derived.by(() => {
    const baseIds = new Set(pageRecords.data.map((r) => String(resolveRowId(r, primaryKey))));
    const extra = (editableCtrl.getPersistedDraftRows() as TableRecord[]).filter((r) => !baseIds.has(String(resolveRowId(r, primaryKey))));
    const isTop = editableConfig?.recordCreatorProps && typeof editableConfig.recordCreatorProps === 'object' && editableConfig.recordCreatorProps.position === 'top';
    const mergedBase = isTop ? [...extra, ...pageRecords.data] : [...pageRecords.data, ...extra];
    return mergeDraftRecords(mergedBase, editableCtrl.getDraftRows() as TableRecord[], editableConfig?.recordCreatorProps);
  });
  function handleAddCreatorRow(): void {
    editableCtrl.addCreatorDraft(editableConfig?.recordCreatorProps, primaryKey, buildCreatorDraftRow);
  }

  const tableModel = createAutoTableModel({
    primaryKey: () => primaryKey,
    initialSorters: () => sorters, defaultExpandedRowKeys: () => defaultExpandedRowKeys,
    expandedRowKeys: () => expandedRowKeys, onExpandAll: () => onExpandAll, onExpandedRowsChange: () => onExpandedRowsChange,
    pageRecordsData: () => combinedRecordsData, visibleFields: () => visibleFields,
    selectionColumnVisible: () => selectionColumnVisible, expandedRowRender: () => expandedRowRender,
    resizableColumns: () => resizableColumns, actionsLabel: () => i18n.t('common.actions'),
    columnGroups: () => columnGroups, multiSort: () => multiSort,
    columnVisibility: () => tableColumnVisibility.current, columnOrder: () => tableColumnOrder.current,
    tanStackPinning: () => columnsBridge.tanStackPinning, columnSizing: () => tableColumnSizing.current,
    rowSelection: () => rowSelection, getRowSelectable: () => getRowSelectable,
    externalSorters: () => externalSorters, listSorters: () => sorters,
    setListSorters: (next) => { listState.sorters = next; }, setColumnOrder: handleSetColumnOrder, setColumnSizing: handleSetColumnSizing, updateColumnPinning,
    setRowSelection: (next) => { selectionModel.rowSelection = next; }, markSavedViewDirty,
  });
  const { tbl, sortingAtom, expandedAtom, isColumnVisible, rowIsExpanded, toggleRowExpanded, toggleColumnSort, togglePinColumn, moveColumnOrder } = tableModel;
  const resolvedColumnLayoutKey = $derived(resolveColumnLayoutStorageKey(columnLayoutStorageKey, savedViewsStorageKey));
  let restoredColumnLayoutKey: string | undefined;
  $effect(() => {
    const key = resolvedColumnLayoutKey;
    if (!key || key === restoredColumnLayoutKey) return;
    restoredColumnLayoutKey = key;
    untrack(() => applyPersistedColumnLayout(key, tableColumnSizing.current, table_getAllLeafColumns(tbl).map((column) => column.id), (next) => handleSetColumnSizing(next), (next) => handleSetColumnOrder(next)));
  });
  function handleAutoTableColumnResize(columnId: string, requestedWidth: number): void {
    const { width, widths } = resolveColumnResizeUpdate(columnId, requestedWidth, tableColumnSizing.current, fieldsByKey.get(columnId) as AutoTableColumnField | undefined);
    handleSetColumnSizing(widths);
    savePersistedColumnLayout(resolvedColumnLayoutKey, { widths, order: tableColumnOrder.current });
    onColumnWidthChange?.(columnId, width, widths);
  }
  function handleAutoTableColumnReorder(fromColumnId: string, toColumnId: string): void {
    const baseOrder = tableColumnOrder.current.length > 0 ? tableColumnOrder.current : table_getAllLeafColumns(tbl).map((column) => column.id);
    const update = resolveColumnReorderUpdate(baseOrder, fromColumnId, toColumnId);
    if (!update) return;
    handleSetColumnOrder(update.columns);
    savePersistedColumnLayout(resolvedColumnLayoutKey, { widths: tableColumnSizing.current, order: update.order });
    onColumnOrderChange?.(update.order);
  }

  function rowIdValue(row: Row<TableFeatures, TableRecord>): string | number { return resolveRowId(row.original, primaryKey); }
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

  const selectionCache = createSelectedRowsCache(() => selectedIds, () => combinedRecordsData, () => primaryKey);
  const selectedRowsData = $derived(selectionCache.selectedRowsData);

  function getCurrentSavedViewState(): SavedListViewState {
    return captureSavedListViewState(listState.captureState(), columnPreferences.captureState(), initPageSize, densityOverride, columnsBridge.effectiveColumnPinning);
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
  const savedViewsController = untrack(() => createAutoTableSavedViewsController({
    presets: savedViewPresets, storageKey: savedViewsStorageKey, onSavedViewsChange: (views) => onSavedViewsChange?.(views),
    capture: () => {
      const columns = columnPreferences.captureState();
      return { filters: activeFilters, sorters, columnOrder: columns.columnOrder, columnVisibility: columns.columnVisibility, columnPinning: columnsBridge.effectiveColumnPinning, density: currentDensity };
    },
    apply: (next) => {
      dataController.triggerManual();
      for (const [key, value] of Object.entries(next.filterValues)) setFilterValue(key, value);
      if (next.hasSorting && next.sorters) {
        listState.sorters = [...next.sorters];
        sortingAtom.set(next.sorters.map((sorter) => ({ id: sorter.field, desc: sorter.order === 'desc' })));
      }
      if (next.hasSorting || Object.keys(next.filterValues).length > 0) listState.pagination = { ...pagination, current: 1 };
      columnPreferences.applyState({
        columnVisibility: next.columnVisibility, columnOrder: [...next.columnOrder],
        ...(next.columnPinning ? { columnPinning: next.columnPinning } : {}),
      });
      if (next.density) densityOverride = next.density;
    },
  }));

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

  function handleMeasureVirtualRow(rId: string, expanded: boolean, height: number): void {
    const key = `${rId}:${expanded ? '1' : '0'}`;
    if (Math.abs((virtualMeasuredHeights[key] ?? 0) - height) >= 1) virtualMeasuredHeights = { ...virtualMeasuredHeights, [key]: height };
  }
  const fieldsByKey = $derived(new Map(visibleFields.map((field) => [field.key, field])));
  const overflowTooltipCfg = $derived(overflowTooltipProp ?? componentConfig.componentDefaults.Table?.overflowTooltip ?? true);
  const tableCapabilities = $derived(resolveUnifiedTableCapabilities({ rowCount: displayTableRows.length, virtual, autoVirtualRowThreshold: virtualThreshold, editable: Boolean(editableConfig), tree: Boolean(childrenColumnName || loadChildren), grouped: Boolean(columnGroups?.length), summary: Boolean(summary || summaryColumns?.length), pinnedLeftCount: columnsBridge.effectiveColumnPinning?.left?.length ?? 0, pinnedRightCount: columnsBridge.effectiveColumnPinning?.right?.length ?? 0, delegatedEllipsis: overflowTooltipCfg !== false }));
  const effectiveVirtual = $derived(tableCapabilities.useVirtualRows);
  const virtualWindow = $derived(
    buildAutoTableVirtualWindow(displayTableRows, effectiveVirtual, virtualScrollTop, virtualViewportHeight, virtualRowHeight, virtualMeasuredHeights, Boolean(expandedRowRender), rowIsExpanded),
  );
  const effectiveCellSpan = $derived(composeTableCellSpanResolvers(cellSpan, autoRowSpan ? createAutoRowSpanResolver(autoRowSpan) : undefined));
  const cellSpanMatrix = $derived(computeCellSpanMatrix(pageRecords.data, tableModel.visibleLeafColumnIds, fieldsByKey, effectiveCellSpan));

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
  bindAutoTableScopeEffects({
    getListPreferenceScope: () => listPreferenceScope,
    getLoadedPreferenceScopeId: () => loadedPreferenceScopeId,
    setLoadedPreferenceScopeId: (id) => { loadedPreferenceScopeId = id; },
    initialListStateSnapshot, initialPreferenceScope, initialPreferenceSessionKey,
    getPreferenceSessionCacheKey: () => preferenceSession.cacheKey,
    hasExplicitURLState, initialListStateApplies,
    retireInitialListState: () => { initialListStateRetired = true; },
    restoreScope: (s) => savedViewModel.restoreScope(s),
    readColumnScope: (s) => columnPreferences.readScope(s),
    applyColumnState: (st) => columnPreferences.applyState(st),
    clearActiveSavedView: () => savedViewModel.clearActiveSavedView(),
    applySavedView, resetToDefaultListState, resetSelection: () => selectionModel.reset(),
    getTableScope: () => tableScope, resetDeletion: () => deletionModel.reset(),
    resetExpanded: () => expandedAtom.set({}), resetDetail: () => detailController.reset(),
    clearQuickEdit: () => { quickEditId = undefined; }, cancelSearch: () => listState.cancelSearch(),
  });
  bindAutoTableEffects({
    getAllMatchingSelected: () => allMatchingSelected, getSelectedIds: () => selectedIds,
    getOnSelectionChange: () => onSelectionChange, batchSelectionSnapshot,
    getPreserveSelectedRowKeys: () => preserveSelectedRowKeys, getCurrentPage: () => currentPage,
    clearSelection, getEffectiveDraggableRows: () => effectiveDraggableRows,
    getDragResetSig: () => JSON.stringify([sorters, activeFilters, currentPage, pagination.pageSize, dataController.requestNonce]),
    onResetCustomRowOrder: () => { customRowOrder = null; },
    getRevalidateOnFocus: () => revalidateOnFocus, getCanRead: () => canRead, getIsFetching: () => query.isFetching, refreshList,
    agent: { getResourceName: () => resourceName, getResource: () => resource, getPrimaryKey: () => primaryKey, getSelectable: () => selectable, getSelectionMode: () => selectionMode, getRecords: () => (pageRecords.ok ? pageRecords.data : []), getTotal: () => query.data?.total ?? 0, getSearchText: () => appliedSearchText, getFilters: () => activeFilters, getSorters: () => sorters, getPagination: () => pagination, getFilterableFields: () => filterableFields, setFilterValue, clearFilters, commitSearch: (q) => listState.commitSearch(q), clearSearch: () => listState.clearSearch(), setPageInfo, restoreExplicitSelection: (ids) => selectionModel.restoreExplicit(ids) },
  });

  function exportData(format: ExportFormat = exportFormat) {
    runAutoTableExport({
      format, canRead, canExport, ok: pageRecords.ok, isError: query.isError, isFetching: query.isFetching,
      rows: pageRecords.data, tbl, visibleFields, isColumnVisible, title, resource, resourceName, primaryKey,
      columnGroups, cellSpan: effectiveCellSpan, summaryColumns, columnEmptyText,
      onError: () => { operationError = i18n.t('common.operationFailed'); },
    });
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
  const findRowByKey = (key: string | number) => combinedRecordsData.find((r) => String(resolveRowId(r, primaryKey)) === String(key)) ?? { [primaryKey]: key };
  export function scrollTo(target: { index?: number | undefined; key?: string | number | undefined; align?: 'start' | 'center' | 'end' | 'nearest' | undefined }): boolean {
    return scrollAutoTableToTarget({
      target, displayTableRows, primaryKey, virtual: effectiveVirtual, virtualRowHeight, virtualMeasuredHeights,
      desktopTableEl, tableRegion, setVirtualScrollTop: (top) => { virtualScrollTop = top; },
    });
  }
  $effect(() => {
    actionRef?.({
      reload, reloadAndRest, reset, clearSelection, clearSelected: clearSelection, getSelectedIds, setPageInfo,
      startEditable: (k, rec) => editableCtrl.startEdit(k, rec ?? findRowByKey(k)),
      cancelEditable: (k) => editableCtrl.cancelRow(k, findRowByKey(k)),
      saveEditable: async (k) => { await editableCtrl.saveRow(k, findRowByKey(k)); },
      setColumnPinning: updateColumnPinning, resetColumnSizing: handleResetColumnSizing,
      scrollTo,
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
  function changeGridSort(next: readonly Sort[], sortableKeys: ReadonlySet<string>): void {
    if (!canRead || query.isFetching || deleteManyMutation.isPending) return;
    markSavedViewDirty();
    const accepted = next.filter((sort) => sortableKeys.has(sort.field));
    listState.sorters = accepted.map((sort) => ({ ...sort }));
    sortingAtom.set(accepted.map((sort) => ({ id: sort.field, desc: sort.order === 'desc' })));
    listState.pagination = { ...pagination, current: 1 };
  }
</script>

{#snippet cellEditableRenderer(ctx: { field: FieldDefinition; value: unknown; record: Record<string, unknown> })}
  <AutoTableEditableCellSlot field={ctx.field} value={ctx.value} record={ctx.record} {primaryKey} {editableCtrl} {defaultCellRenderer} />
{/snippet}

{#snippet defaultRowActions(id: string | number)}
  <AutoTableDefaultRowActions {resourceName} {id} {canShow} {canEdit} {canDelete} onShow={() => openDetail(id)} onEdit={() => navigation.edit(resourceName, id)} onQuickEdit={() => quickEditId = id} onDelete={() => confirmDelete(id)} />
{/snippet}

{#snippet defaultEmptyState()}
  <AutoTableDefaultEmptyState hasCriteria={Boolean(searchText.trim() || appliedSearchText.trim() || activeFilterCount > 0)} {canCreate} onClearFilters={clearFilters} onCreate={() => navigation.create(resourceName)} />
{/snippet}

<div bind:this={fullscreenRoot} class={cn('space-y-3', tableAnatomy.classes.root)} style={tableAnatomy.styles.root} data-svadmin-component="AutoTable" data-svadmin-resource={resourceName}
  data-ghost={ghost ? 'true' : undefined} data-svadmin-rendering-resource={activeRendering?.resource.name} data-svadmin-rendering-kind={activeRendering ? 'table' : undefined}>
  {#if operationError}<p role="alert">{operationError}</p>{/if}
  {#if detailState.invalid}<p role="alert">{i18n.t('common.operationFailed')}</p>{/if}

  <AutoTableHeader {showHeader} {title} resourceLabel={resource.label} {resourceName} {primaryKey} {canExport} {canCreate} {acEnabled}
    {...definedOptions({ exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportMaxItemCount, headerActions, tableAlertRender, tableAlertOptionRender, batchActions, toolbarTabs, resolvedActiveToolbarTab })}
    {exportFormat} {batchBarVariant} {activeFilters} {sorters} {selectedCount} {allMatchingSelected}
    deleteBatchPending={deleteManyMutation.isPending} deleteBatchActive={Boolean(deleteRequest?.batch)}
    pageRecordsData={pageRecords.data} {selectedRowsData} {selectedIds} {selectionLabel} {selectionReady} {canSelectAllMatching}
    {matchingTotal} {confirmPending} {confirmOpen} {canBatchDelete} onExportCSV={exportData}
    onCreate={() => navigation.create(resourceName)} onClearSelection={clearSelection} onSelectAllMatching={selectAllMatching}
    onBatchDelete={confirmBatchDelete} onApplyToolbarTab={applyToolbarTab} {batchSelectionSnapshot} />

  <AutoTableToolbar {showHeader} {showFilterTags} {showDensitySwitcher} {showRefresh} {showFullscreen} {allowViewSwitch}
    {viewMode} {currentDensity} {filterMode} {resourceName} {canExport} {canCreate} {acEnabled}
    {...definedOptions({ exportTaskName, exportTaskProvider, exportTaskIdempotencyKey, exportMaxItemCount, searchConfig, toolbarConfig, columnsState })}
    searchCardBordered={cardBorderFlags.searchBordered} activeToolbarConfigTab={internalToolbarConfigTab}
    onReorderColumns={handleReorderColumns} onResetColumns={handleResetColumns}
    {exportFormat} {activeFilters} {sorters} {searchableFields} {filterableFields} {searchText} {appliedSearchText}
    {filterValues} {activeFilterCount} {activeFilterItems} {lightFilterItems} pollingIntervalMs={typeof polling === 'function' ? polling(combinedRecordsData) : (polling ?? pollingInterval)} isFetching={query.isFetching}
    dataLeafColumns={table_getAllLeafColumns(tbl).filter((column) => !column.id.startsWith('_'))}
    {visibleFields} columnVisibility={tableColumnVisibility.current} {resizableColumns}
    hasColumnSizing={Object.keys(tableColumnSizing.current).length > 0} savedViews={savedViewModel}
    {preferenceIdentityReady} fullscreenTarget={fullscreenRoot ?? tableRegion}
    onScheduleSearch={scheduleSearch} onCommitSearch={(val?: string) => { dataController.triggerManual(); listState.commitSearch(val); }}
    onSetFilterFromEvent={setFilterFromEvent} onSetFilterValue={setFilterValue}
    onSubmitFilterValues={(vals: Record<string, string>) => {
      dataController.triggerManual();
      for (const field of filterableFields) setFilterValue(field.key, vals[field.key] ?? '');
      listState.pagination = { ...pagination, current: 1 };
    }}
    onApplyToolbarConfigTab={applyToolbarConfigTab}
    onApplyFirstPage={() => { dataController.triggerManual(); listState.pagination = { ...pagination, current: 1 }; }}
    onClearFilters={clearFilters} onClearSearch={listState.clearSearch} onRemoveActiveFilter={removeActiveFilter}
    onExportCSV={exportData} onToggleViewMode={() => { viewMode = viewMode === 'card' ? 'table' : 'card'; }}
    onSelectDensity={(d: 'compact' | 'default' | 'comfortable') => { densityOverride = d; persistTableDensity(columnsState, d); }} onSetVisibility={handleSetVisibility}
    onSetVisibilityBatch={handleSetVisibilityBatch}
    onMoveOrder={moveColumnOrder} onTogglePin={togglePinColumn} onUnpin={handleUnpinColumn} onResetSizing={handleResetColumnSizing}
    onRefresh={refreshList} onCreate={() => navigation.create(resourceName)} />

  {#if enableSavedViews || (savedViewPresets && savedViewPresets.length > 0)}
    <TableSavedViewsBar controller={savedViewsController} />
  {/if}

  {#if tableExtraRender}
    <div data-svadmin-table-extra>{@render tableExtraRender({ data: combinedRecordsData.map((r) => copyTableRecordForKey(r, primaryKey)), total: query.data?.total ?? 0, selectedIds: [...selectedIds] })}</div>
  {/if}

  {#if paginationPos.top}
    <AutoTablePagination disabled={paginationDisabled} total={query.data?.total ?? 0} pageSize={pagination.pageSize ?? 10}
      {currentPage} {totalPages} {pages} config={paginationConfig}
      onPageSizeChange={(size: number) => { markSavedViewDirty(); dataController.triggerManual(); listState.pagination = { ...pagination, pageSize: size, current: 1 }; }}
      onGoToPage={goToPage} />
  {/if}

  <div bind:this={tableRegion} class={ghost ? 'svadmin-auto-table__region overflow-hidden bg-transparent' : cardBorderFlags.tableBordered ? 'svadmin-auto-table__region overflow-hidden rounded-lg border border-border bg-card shadow-sm' : 'svadmin-auto-table__region overflow-hidden bg-card'}
    role="region" aria-label="{resource.label} {i18n.t('common.list')}" data-table-density={currentDensity} data-card-bordered={cardBorderFlags.tableBordered ? 'true' : 'false'}>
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
        entries={tableModel.tableView.rows.map((row) => ({ row, id: rowIdValue(row), record: copyTableRecordForKey(row.original, primaryKey) }))}
        {visibleFields} {isColumnVisible} {customColumns} {defaultCellRenderer} {cardRender} {rowActions} {defaultRowActions}
        {emptyState} {defaultEmptyState} {selectionColumnVisible} {selectionMode}
        showBatchCheckbox={Boolean(batchActions || typeof tableAlertRender === 'function' || tableAlertOptionRender || onSelectionChange)} {resourceName} {primaryKey}
        selectRowLabel={(id: string | number) => i18n.t('common.selectRow', { id })}
        {rowIsSelected} {isRowSelectableRecord} {rowDisabledTooltip} {toggleRowSelection} {clonePlainValue} />
    {:else}
      {@const creatorAlert = editableCtrl.getAlertMessage()}
      {@const maxCreatorRows = editableConfig?.recordCreatorProps && typeof editableConfig.recordCreatorProps === 'object' ? editableConfig.recordCreatorProps.maxLength : undefined}
      {@const showCreatorBtn = Boolean(editableConfig && editableConfig.recordCreatorProps !== false && (maxCreatorRows === undefined || combinedRecordsData.length < maxCreatorRows))}
      {@const creatorPos = editableConfig?.recordCreatorProps && typeof editableConfig.recordCreatorProps === 'object' ? (editableConfig.recordCreatorProps.position ?? 'bottom') : 'bottom'}
      {@const creatorLabel = (editableConfig?.recordCreatorProps && typeof editableConfig.recordCreatorProps === 'object' ? editableConfig.recordCreatorProps.creatorButtonText : undefined) ?? i18n.t('common.create')}
      {@const effectiveDesktopCellRenderer = editableConfig?.editableMode === 'cell' ? cellEditableRenderer : defaultCellRenderer}
      <div in:fade={{ duration: 150 }}>
        {#if creatorAlert}
          <AutoTableCreatorBar kind="alert" alertMessage={creatorAlert} onClearAlert={() => editableCtrl.clearAlertMessage()} />
        {/if}
        {#if showCreatorBtn && creatorPos === 'top'}
          <AutoTableCreatorBar kind="creator" position="top" label={creatorLabel} onCreate={handleAddCreatorRow} />
        {/if}
        <AutoTableDesktopView bind:desktopTableEl {tbl} headerGroups={tableModel.tableView.headerGroups}
          {displayTableRows} pageRecordsData={combinedRecordsData} total={query.data?.total ?? 0} {visibleFields}
          {currentPage} pageSize={pagination.pageSize ?? 10}
          visibleLeafColumnIds={tableModel.visibleLeafColumnIds} firstDataColumnId={tableModel.firstDataColumnId}
          {columnEmptyText} {columnVirtualization} {columnOverscan} {cellNavigation} {cellRangeSelection} {tableAnatomy} overflowTooltip={tableCapabilities.useDelegatedOverflowTooltip ? overflowTooltipCfg : false}
          {writableFields} {stickyHeader} {bordered} tableSize={tableSizeProp === 'middle' ? 'default' : tableSizeProp} {stripe} {scrollStartEdge} {scrollEndEdge} virtual={effectiveVirtual} {virtualViewportHeight}
          {virtualWindow} {currentDensity} {resizableColumns} {reorderableColumns} onColumnResize={handleAutoTableColumnResize} onColumnReorder={handleAutoTableColumnReorder} stickyEdgeIds={tableModel.stickyEdgeIds} {selectionMode}
          hasBatchSelectionHandler={Boolean(batchActions || typeof tableAlertRender === 'function' || tableAlertOptionRender || onSelectionChange)} {allMatchingSelected}
          {acEnabled} {canEdit} {canShow} {canDelete}
          deleteResourceLoading={deleteResourcePermission.isLoading} deleteResourceAllowed={deleteResourcePermission.allowed}
          {primaryKey} {resourceName} {multiSort} {headerFilter} tableSorting={tableModel.tableSorting.current}
          {activeFilters} draggableRows={effectiveDraggableRows} {dragSortKey} {cellSpanMatrix} {treeMetaMap} {expandedTreeKeys}
          {editableConfig} {editableCtrl}
          {...definedOptions({ dragSortHandlerRender, columnGroups, customColumns, defaultCellRenderer: effectiveDesktopCellRenderer, rowActions, emptyState, expandedRowRender, summary, summaryColumns, summaryFixed, serverSummaryRow, serverSummaryLabel, rowClassName, onRowClick, onRowDoubleClick, onCellCopy })}
          {defaultRowActions} {defaultEmptyState} {isColumnVisible} {rowIsSelected} {rowIsExpanded} {showExpandAll} allRowsExpanded={tableModel.areAllRowsExpanded()}
          {isRowSelectableRecord} {rowDisabledTooltip}
          onSetColumnOrder={setColumnOrder} onToggleAllRows={toggleAllRowsSelection} onToggleExpandAll={tableModel.toggleAllRowsExpanded}
          onToggleRowSelection={toggleRowSelection} onToggleRowExpanded={toggleRowExpanded}
          onToggleTreeRow={toggleTreeRow} onToggleColumnSort={toggleColumnSort}
          onApplyHeaderFilter={applyHeaderFilter} onClearHeaderFilter={clearHeaderFilter}
          onReorderVisibleRow={reorderVisibleRow} onVirtualScrollTopChange={(top: number) => { virtualScrollTop = top; }} onMeasureVirtualRow={handleMeasureVirtualRow}
          onOpenDetail={openDetail} onEditRecord={(id: string | number) => navigation.edit(resourceName, id)} onConfirmDelete={confirmDelete} />

        <AutoTableMobileList entries={tableModel.tableView.rows.map((row) => ({ id: rowIdValue(row), rowKeyId: row.id, record: copyTableRecordForKey(row.original, primaryKey), selected: rowIsSelected(row.id), canSelect: isRowSelectableRecord(row.original), disabledTip: rowDisabledTooltip(row.original) }))} {visibleFields} {isColumnVisible} {customColumns} {defaultCellRenderer} {rowActions} {defaultRowActions} {emptyState} {defaultEmptyState} {selectionColumnVisible} {selectionMode} hasBatchSelectionHandler={Boolean(batchActions || typeof tableAlertRender === 'function' || tableAlertOptionRender || onSelectionChange)} {resourceName} {primaryKey} {clonePlainValue} onToggleSelect={(rowKeyId: string) => { const target = tableModel.tableView.rows.find((candidate) => candidate.id === rowKeyId); if (target) toggleRowSelection(target); }} />
        {#if showCreatorBtn && creatorPos !== 'top'}
          <AutoTableCreatorBar kind="creator" position="bottom" label={creatorLabel} onCreate={handleAddCreatorRow} />
        {/if}
      </div>
    {/if}
  </div>

  {#if paginationPos.bottom}
    <AutoTablePagination disabled={paginationDisabled} total={query.data?.total ?? 0} pageSize={pagination.pageSize ?? 10} {currentPage} {totalPages} {pages} config={paginationConfig} onPageSizeChange={(size: number) => { markSavedViewDirty(); dataController.triggerManual(); listState.pagination = { ...pagination, pageSize: size, current: 1 }; }} onGoToPage={goToPage} />
  {/if}
</div>

<AutoTableOverlays {resourceName} {activeRendering} {detailWorkspace} {detailRecordId} {detailOpen} {quickEditId} {canRead} {canEdit} {confirmOpen} {confirmMessage} {confirmPending} deletePermissionLoading={deletePermission.isLoading} onConfirmDelete={confirmAction} onCancelDelete={deletionModel.cancel} onCloseDetail={closeDetail} onCloseQuickEdit={() => { quickEditId = undefined; }} />

<style>
  :global(.svadmin-auto-table__desktop) { display: none; }
  :global(.svadmin-auto-table__mobile) { display: block; }
  @media (min-width: 48rem) { :global(.svadmin-auto-table__desktop) { display: block; } :global(.svadmin-auto-table__mobile) { display: none; } }
  .svadmin-auto-table__region:fullscreen { overflow: auto; border: 0; border-radius: 0; background: var(--background); }
</style>
