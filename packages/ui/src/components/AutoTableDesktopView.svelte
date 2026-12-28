<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import type { Column, Header, HeaderGroup, Row, SortingState, Table, TableFeatures } from '@tanstack/table-core';
  import {
    column_getCanSort,
    column_getIsSorted,
    column_getSize,
    row_getVisibleCells,
    table_getIsAllRowsSelected,
  } from '@tanstack/table-core/static-functions';
  import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, GripVertical } from '@lucide/svelte';
  import type { BaseRecord, CrudOperator, Filter, FieldDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { joinInlineStyles, type ResolvedSemanticAnatomy, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { tableOverflowDelegate } from '../table-ergonomics.js';
  import { observeBatchedResize } from '../raf-resize-batcher.js';
  import { computeTableRangeAggregations } from '../table-range-selection.js';
  import { isCellInGridRange, type GridCellCoord, type GridCellRange } from '../virtual-window.js';
  import { cn } from '../utils.js';
  import {
    buildAutoTableColumnWindow,
    buildVirtualBodyCellSlots,
    buildVirtualGroupHeaderSlots,
    buildVirtualHeaderSlots,
    handleAutoTableGridKeydown,
    mergeReorderedVirtualColumns,
  } from './auto-table-2d-grid.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import * as ContextMenu from './ui/context-menu/index.js';
  import * as TableUI from './ui/table/index.js';
  import DraggableHeader from './DraggableHeader.svelte';
  import AutoTableColumnHead from './AutoTableColumnHead.svelte';
  import TableDualSummaryFooter from './TableDualSummaryFooter.svelte';
  import AutoTableCellRenderer from './AutoTableCellRenderer.svelte';
  import AutoTableRowContextMenu from './AutoTableRowContextMenu.svelte';
  import {
    computeCellSpanMatrix,
    getHeaderFilterMatch,
    isInteractiveRowTarget,
    type AutoTableColumnGroup,
    type AutoTableEditableConfig,
  } from './auto-table-enhancements.js';
  import type { AutoTableEditableController } from './auto-table-editable.svelte.js';
  import type { AutoTableSummaryColumn, computeVirtualWindow } from './auto-table-request.js';
  import {
    columnStickyStyle,
    copyTableRecordForKey,
    headerColumnStyle,
    resolveRowId,
    stickyEdgeAttr,
    stickySide,
  } from './auto-table-helpers.js';
  import { table_getAllLeafColumns } from '@tanstack/table-core/static-functions';
  import type { TableRecord } from './table-contract.js';
  import type { AutoTableColumnField } from './auto-table-types.js';

  interface Props {
    desktopTableEl?: HTMLElement | undefined;
    tbl: Table<TableFeatures, TableRecord>;
    headerGroups: HeaderGroup<TableFeatures, TableRecord>[];
    displayTableRows: Row<TableFeatures, TableRecord>[];
    pageRecordsData: readonly TableRecord[];
    total: number;
    visibleFields: readonly AutoTableColumnField[];
    visibleLeafColumnIds: string[];
    firstDataColumnId: string | undefined;
    writableFields: ReadonlySet<string>;
    columnGroups?: AutoTableColumnGroup[];
    stickyHeader: boolean;
    bordered: boolean;
    tableSize?: 'mini' | 'small' | 'default' | 'large' | undefined;
    stripe?: boolean | undefined;
    scrollStartEdge: boolean;
    scrollEndEdge: boolean;
    virtual: boolean;
    virtualViewportHeight: number;
    virtualWindow: ReturnType<typeof computeVirtualWindow<Row<TableFeatures, TableRecord>>> | null;
    currentDensity: 'compact' | 'default' | 'comfortable';
    resizableColumns: boolean;
    reorderableColumns?: boolean | undefined;
    onColumnResize?: ((columnId: string, width: number) => void) | undefined;
    onColumnReorder?: ((fromColumnId: string, toColumnId: string) => void) | undefined;
    stickyEdgeIds: { left?: string | undefined; right?: string | undefined };
    selectionMode: 'checkbox' | 'radio';
    hasBatchSelectionHandler: boolean;
    allMatchingSelected: boolean;
    acEnabled: boolean;
    canEdit: boolean;
    canShow: boolean;
    canDelete: boolean;
    deleteResourceLoading: boolean;
    deleteResourceAllowed: boolean;
    primaryKey: string;
    resourceName: string;
    multiSort: boolean;
    headerFilter: boolean;
    tableSorting: SortingState;
    activeFilters: Filter[];
    draggableRows: boolean;
    dragSortKey?: string | undefined;
    dragSortHandlerRender?: Snippet<[{ rowData: Record<string, unknown>; index: number; id: string | number }]> | undefined;
    cellSpanMatrix: ReturnType<typeof computeCellSpanMatrix>;
    treeMetaMap: Map<string, { depth: number; hasChildren: boolean }> | null;
    expandedTreeKeys: Set<string>;
    editableConfig: AutoTableEditableConfig | undefined;
    editableCtrl: AutoTableEditableController;
    currentPage?: number | undefined;
    pageSize?: number | undefined;
    customColumns?: Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>;
    defaultCellRenderer?: Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]>;
    defaultRowActions: Snippet<[string | number]>;
    emptyState?: Snippet;
    defaultEmptyState: Snippet;
    expandedRowRender?: Snippet<[{ record: Record<string, unknown> }]>;
    showExpandAll?: boolean | undefined;
    allRowsExpanded?: boolean | undefined;
    onToggleExpandAll?: (() => void) | undefined;
    summary?: Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>;
    summaryColumns?: readonly AutoTableSummaryColumn[];
    summaryFixed?: boolean | 'top' | 'bottom' | undefined;
    serverSummaryRow?: Readonly<Record<string, string | number>> | undefined;
    serverSummaryLabel?: string | undefined;
    columnEmptyText?: string | false | undefined;
    columnVirtualization?: boolean | undefined;
    columnOverscan?: number | undefined;
    cellNavigation?: boolean | undefined;
    cellRangeSelection?: boolean | undefined;
    onCellCopy?: ((tsv: string, range: GridCellRange) => void) | undefined;
    tableAnatomy?: ResolvedSemanticAnatomy<SemanticSlotsFor<'Table'>> | undefined;
    rowClassName?: ((record: Record<string, unknown>, index: number) => string | undefined) | undefined;
    onRowClick?: ((record: Record<string, unknown>, index: number, event: MouseEvent) => void) | undefined;
    onRowDoubleClick?: ((record: Record<string, unknown>, index: number, event: MouseEvent) => void) | undefined;
    isColumnVisible: (columnId: string) => boolean;
    rowIsSelected: (rowId: string) => boolean;
    rowIsExpanded: (rowId: string) => boolean;
    isRowSelectableRecord: (record: TableRecord) => boolean;
    rowDisabledTooltip: (record: TableRecord) => string | undefined;
    onSetColumnOrder: (order: Array<{ id: string }>) => void;
    onToggleAllRows: () => void;
    onToggleRowSelection: (row: Row<TableFeatures, TableRecord>) => void;
    onToggleRowExpanded: (rowId: string) => void;
    onToggleTreeRow: (key: string) => void;
    onToggleColumnSort: (column: Column<TableFeatures, TableRecord, unknown>, event?: MouseEvent) => void;
    onApplyHeaderFilter: (fieldKey: string, operator: CrudOperator, val: unknown) => void;
    onClearHeaderFilter: (fieldKey: string) => void;
    onReorderVisibleRow: (fromIndex: number, toIndex: number) => Promise<void>;
    onVirtualScrollTopChange: (scrollTop: number) => void;
    onMeasureVirtualRow?: ((rowId: string, expanded: boolean, height: number) => void) | undefined;
    onOpenDetail: (id: string | number) => void;
    onEditRecord: (id: string | number) => void;
    onConfirmDelete: (id: string | number) => void;
    overflowTooltip?: boolean | { maxTooltipWidthPx?: number } | undefined;
  }

  let {
    desktopTableEl = $bindable(undefined), tbl, headerGroups, displayTableRows, pageRecordsData,
    visibleFields, visibleLeafColumnIds, firstDataColumnId, writableFields, columnGroups, stickyHeader,
    bordered, tableSize, stripe = false, scrollStartEdge, scrollEndEdge, virtual, virtualViewportHeight,
    virtualWindow, currentDensity, resizableColumns, reorderableColumns = false, onColumnResize, onColumnReorder, stickyEdgeIds, selectionMode, hasBatchSelectionHandler,
    allMatchingSelected, acEnabled, canEdit, canShow, canDelete, deleteResourceLoading, deleteResourceAllowed,
    primaryKey, resourceName, multiSort, headerFilter, tableSorting, activeFilters, draggableRows, dragSortKey,
    dragSortHandlerRender, cellSpanMatrix, treeMetaMap, expandedTreeKeys, editableConfig, editableCtrl,
    currentPage = 1, pageSize = 10, customColumns, defaultCellRenderer, rowActions, defaultRowActions,
    emptyState, defaultEmptyState, expandedRowRender, showExpandAll = false, allRowsExpanded = false, onToggleExpandAll, summary, summaryColumns, summaryFixed, serverSummaryRow, serverSummaryLabel, rowClassName, onRowClick,
    onRowDoubleClick, isColumnVisible, rowIsSelected, rowIsExpanded, isRowSelectableRecord, rowDisabledTooltip,
    onSetColumnOrder, onToggleAllRows, onToggleRowSelection, onToggleRowExpanded, onToggleTreeRow,
    onToggleColumnSort, onApplyHeaderFilter, columnEmptyText, columnVirtualization = false, columnOverscan = 2,
    cellNavigation = false, cellRangeSelection = false, onCellCopy, tableAnatomy, overflowTooltip = true, onClearHeaderFilter,
    onReorderVisibleRow, onVirtualScrollTopChange, onMeasureVirtualRow, onOpenDetail, onEditRecord, onConfirmDelete,
  }: Props = $props();
  const rangeEnabled = $derived(Boolean(cellNavigation || cellRangeSelection));

  const i18n = useTranslation();
  let draggedRowIndex = $state<number | null>(null);
  let dragOverRowIndex = $state<number | null>(null);
  let dragDropPosition = $state<'before' | 'after' | null>(null);
  let containerScrollLeft = $state(0);
  let containerViewportWidth = $state(960);
  let horizontalScrollWidth = $state(0);
  let stickyScrollbarEl = $state<HTMLDivElement | null>(null);
  let syncingScrollSource: 'table' | 'bar' | null = null;

  function getTableScrollContainer(): HTMLElement | null {
    return desktopTableEl?.querySelector<HTMLElement>('[data-slot="table-container"]') ?? null;
  }

  $effect(() => {
    const scroller = desktopTableEl ? getTableScrollContainer() : null;
    if (!scroller) return;
    const sync = () => { horizontalScrollWidth = scroller.scrollWidth; if (scroller.clientWidth > 0) containerViewportWidth = scroller.clientWidth; };
    sync();
    const unsubA = observeBatchedResize(scroller, sync);
    const unsubB = observeBatchedResize(scroller.querySelector('table'), sync);
    return () => { unsubA(); unsubB(); };
  });
  let focusedCell = $state<GridCellCoord | null>(null);
  let anchorCell = $state<GridCellCoord | null>(null);
  let rangeDragging = $state(false);
  const dataColumnIds = $derived(visibleLeafColumnIds.filter((colId) => !colId.startsWith('_')));
  const dataColIndexMap = $derived(new Map(dataColumnIds.map((colId, idx) => [colId, idx])));
  const activeGridRange = $derived<GridCellRange | null>(
    rangeEnabled && focusedCell ? { anchor: anchorCell ?? focusedCell, focus: focusedCell } : null,
  );
  const rangeAgg = $derived(cellRangeSelection && activeGridRange ? computeTableRangeAggregations(displayTableRows.map((r) => copyTableRecordForKey(r.original, primaryKey)), dataColumnIds, activeGridRange) : null);
  const columnWindowPlan = $derived.by(() => {
    const visibleCols = table_getAllLeafColumns(tbl).filter((col) => isColumnVisible(col.id));
    return buildAutoTableColumnWindow({
      columns: visibleCols.map((col) => ({ key: col.id, fixed: stickySide(col) || undefined, widthPx: column_getSize(col) })),
      scrollLeft: containerScrollLeft,
      viewportWidth: containerViewportWidth,
      enabled: Boolean(columnVirtualization),
      overscan: columnOverscan,
    });
  });

  function clearDragState(): void {
    draggedRowIndex = null;
    dragOverRowIndex = null;
    dragDropPosition = null;
  }

  function computeDropPos(event: DragEvent, rowIndex: number): 'before' | 'after' {
    if (event.currentTarget instanceof HTMLElement && event.clientY > 0) {
      const rect = event.currentTarget.getBoundingClientRect();
      if (rect.height > 0) return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    }
    return draggedRowIndex !== null && rowIndex < draggedRowIndex ? 'before' : 'after';
  }

  function handleRowKeydown(event: KeyboardEvent, row: Row<TableFeatures, TableRecord>, rowIndex: number): void {
    if (isInteractiveRowTarget(event.target) && event.target !== event.currentTarget) return;
    const currentRowEl = event.currentTarget as HTMLElement | null;
    if (!currentRowEl) return;
    if (!rangeEnabled && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const tbody = currentRowEl.closest('tbody');
      if (!tbody) return;
      const rowEls = [...tbody.querySelectorAll<HTMLElement>('tr[data-svadmin-table-row]')];
      const pos = rowEls.indexOf(currentRowEl);
      const nextEl = pos >= 0 ? (event.key === 'ArrowDown' ? rowEls[pos + 1] : rowEls[pos - 1]) : undefined;
      if (nextEl) { event.preventDefault(); nextEl.focus(); }
      return;
    }
    if (event.key === ' ' && hasBatchSelectionHandler && isRowSelectableRecord(row.original)) {
      event.preventDefault();
      onToggleRowSelection(row);
      return;
    }
    if (event.key === 'Enter' && onRowClick) {
      event.preventDefault();
      onRowClick(row.original, rowIndex, new MouseEvent('click', { bubbles: true }));
    }
  }

  $effect(() => {
    if (!virtual || !desktopTableEl || !onMeasureVirtualRow) return;
    void virtualWindow?.visibleRows;
    const rows = desktopTableEl.querySelectorAll<HTMLTableRowElement>('tr[data-svadmin-table-row][data-virtual-row-id]');
    untrack(() => {
      for (const tr of rows) {
        const rId = tr.dataset['virtualRowId'];
        if (!rId) continue;
        const mainH = tr.getBoundingClientRect().height;
        const nextEl = tr.nextElementSibling as HTMLElement | null;
        const hasExpanded = nextEl?.dataset['expandedFor'] === rId;
        const expH = hasExpanded ? nextEl.getBoundingClientRect().height : 0;
        const totalH = mainH + expH;
        if (totalH > 0) {
          onMeasureVirtualRow(rId, hasExpanded, Math.round(totalH));
        }
      }
    });
  });
</script>

<!-- Desktop Table (hidden on mobile) -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div
  bind:this={desktopTableEl}
  use:tableOverflowDelegate={{ disabled: overflowTooltip === false, ...(typeof overflowTooltip === 'object' ? overflowTooltip : {}) }}
  class="svadmin-auto-table__desktop max-md:[display:none] md:block [&_[data-sticky-edge]]:transition-shadow [&_[data-sticky-edge]]:duration-[var(--svadmin-duration-2,200ms)] [&_[data-sticky-edge]]:ease-[var(--svadmin-easing-standard,ease)] data-[scroll-start=true]:[&_[data-sticky-edge=left]]:shadow-[6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),1px_0_0_var(--border)] data-[scroll-end=true]:[&_[data-sticky-edge=right]]:shadow-[-6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),-1px_0_0_var(--border)] rtl:data-[scroll-start=true]:[&_[data-sticky-edge=left]]:shadow-[-6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),-1px_0_0_var(--border)] rtl:data-[scroll-end=true]:[&_[data-sticky-edge=right]]:shadow-[6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),1px_0_0_var(--border)] data-[table-size=mini]:[&_[data-slot=table-cell]]:h-7 data-[table-size=mini]:[&_[data-slot=table-cell]]:px-4 data-[table-size=mini]:[&_[data-slot=table-cell]]:py-0.5 data-[table-size=mini]:[&_[data-slot=table-cell]]:text-xs data-[table-size=mini]:[&_[data-slot=table-head]]:h-7 data-[table-size=mini]:[&_[data-slot=table-head]]:px-4 data-[table-size=mini]:[&_[data-slot=table-head]]:py-0.5 data-[table-size=mini]:[&_[data-slot=table-head]]:text-xs data-[table-size=small]:[&_[data-slot=table-cell]]:h-8.5 data-[table-size=small]:[&_[data-slot=table-cell]]:px-4 data-[table-size=small]:[&_[data-slot=table-cell]]:py-[0.3125rem] data-[table-size=small]:[&_[data-slot=table-head]]:h-8.5 data-[table-size=small]:[&_[data-slot=table-head]]:px-4 data-[table-size=small]:[&_[data-slot=table-head]]:py-[0.3125rem] data-[table-size=large]:[&_[data-slot=table-cell]]:h-12 data-[table-size=large]:[&_[data-slot=table-cell]]:px-4 data-[table-size=large]:[&_[data-slot=table-cell]]:py-3 data-[table-size=large]:[&_[data-slot=table-head]]:h-12 data-[table-size=large]:[&_[data-slot=table-head]]:px-4 data-[table-size=large]:[&_[data-slot=table-head]]:py-3 data-[stripe=true]:[&_tbody_tr[data-svadmin-table-row]:nth-child(even):not([data-state=selected]):not(:hover)>td[data-slot=table-cell]]:bg-[var(--svadmin-fill-1,var(--muted))] dark:data-[stripe=true]:[&_tbody_tr[data-svadmin-table-row]:nth-child(even):not([data-state=selected]):not(:hover)>td[data-slot=table-cell]]:bg-muted"
  data-overflow-tooltip={overflowTooltip === false ? undefined : 'true'}
  role={rangeEnabled ? 'application' : undefined}
  tabindex={rangeEnabled ? 0 : undefined}
  data-bordered={bordered ? 'true' : undefined}
  data-stripe={stripe ? 'true' : undefined}
  data-table-size={tableSize}
  data-scroll-start={scrollStartEdge ? 'true' : undefined}
  data-scroll-end={scrollEndEdge ? 'true' : undefined}
  data-svadmin-virtual={virtual ? 'true' : undefined}
  data-svadmin-col-virtual={columnWindowPlan.isVirtualized ? 'true' : undefined}
  data-svadmin-cell-nav={rangeEnabled ? 'true' : undefined}
  onmouseup={() => { rangeDragging = false; }}
  onkeydown={(event: KeyboardEvent) => {
    const res = handleAutoTableGridKeydown({
      event, enabled: rangeEnabled, focusedCell, anchorCell,
      rows: displayTableRows, primaryKey, dataColumnIds, onCellCopy,
    });
    if (res.handled) { focusedCell = res.focusedCell; anchorCell = res.anchorCell; }
  }}
>
  <TableUI.Root
    density={currentDensity}
    containerClass={tableAnatomy?.classes.viewport}
    containerStyle={joinInlineStyles(
      virtual || stickyHeader ? `max-height:${virtualViewportHeight}px;overflow:auto;` : columnVirtualization ? 'overflow-x:auto;' : undefined,
      tableAnatomy?.styles.viewport,
    )}
    oncontainerscroll={(event: Event) => {
      const el = event.currentTarget as HTMLElement;
      if (virtual) onVirtualScrollTopChange(el.scrollTop);
      containerScrollLeft = el.scrollLeft;
      horizontalScrollWidth = el.scrollWidth;
      if (el.clientWidth > 0) containerViewportWidth = el.clientWidth;
      if (stickyScrollbarEl && syncingScrollSource !== 'bar' && Math.abs(stickyScrollbarEl.scrollLeft - el.scrollLeft) > 0.5) {
        syncingScrollSource = 'table';
        stickyScrollbarEl.scrollLeft = el.scrollLeft;
        queueMicrotask(() => { if (syncingScrollSource === 'table') syncingScrollSource = null; });
      }
    }}
  >
    <TableUI.Header
      data-svadmin-table-head
      class={cn(stickyHeader ? 'sticky top-0 z-20 bg-muted shadow-2xs' : undefined, tableAnatomy?.classes.header)}
      style={tableAnatomy?.styles.header}
      data-sticky-header={stickyHeader ? 'true' : undefined}
    >
      {#if headerGroups.length === 1 && !columnGroups?.length}
        {#each headerGroups as headerGroup, _i (_i)}
          {@const visibleHeaders = headerGroup.headers.filter((header: Header<TableFeatures, TableRecord, unknown>) => isColumnVisible(header.column.id))}
          <DraggableHeader
            columns={buildVirtualHeaderSlots(visibleHeaders, columnWindowPlan)}
            onReorder={(slots) => onSetColumnOrder(mergeReorderedVirtualColumns(visibleHeaders.map((h) => h.column.id), slots))}
          >
            {#snippet header(col, _index, dragProps)}
              {#if col.kind === 'spacer'}
                <TableUI.Head aria-hidden="true" data-virtual-col-spacer={col.side} style="width:{col.widthPx}px;min-width:{col.widthPx}px;max-width:{col.widthPx}px;padding:0;border:0;" />
              {:else}
              {@const header = col.header}
              {@const headField = visibleFields.find((f) => f.key === header.id)}
              {@const sticky = stickySide(header.column)}
              {@const stickyEdge = stickyEdgeAttr(header.column, stickyEdgeIds)}
              <TableUI.Head
                {...dragProps}
                data-svadmin-field={header.id}
                data-column-align={headField?.align}
                {sticky}
                data-sticky-edge={stickyEdge}
                class={cn(
                  'border-b border-border bg-muted font-medium tracking-normal text-foreground hover:bg-muted',
                  sticky ? 'z-30' : stickyHeader ? 'z-20' : '',
                  headField?.align === 'center' && 'text-center',
                  headField?.align === 'right' && 'text-end',
                  !sticky && resizableColumns ? 'relative' : '',
                  dragProps.class,
                  tableAnatomy?.classes.headerCell,
                )}
                style={joinInlineStyles(headerColumnStyle(header, resizableColumns || columnWindowPlan.isVirtualized), tableAnatomy?.styles.headerCell)}
              >
                {#if header.id === '_select'}
                  {@const allRowsChecked = allMatchingSelected || table_getIsAllRowsSelected(tbl)}
                  {@const someRowsChecked = !allRowsChecked && displayTableRows.some((r) => rowIsSelected(r.id))}
                  {#if selectionMode !== 'radio' && (hasBatchSelectionHandler || !acEnabled || deleteResourceLoading || deleteResourceAllowed)}
                    <Checkbox aria-label={i18n.t(allMatchingSelected ? 'common.clearSelection' : 'common.selectAllOnPage')} checked={allRowsChecked} indeterminate={someRowsChecked} onCheckedChange={onToggleAllRows} />
                  {/if}
                {:else if header.id === '_expand'}
                  {#if showExpandAll && onToggleExpandAll}
                    <button type="button" data-testid="auto-table-expand-all-btn" disabled={displayTableRows.length === 0} aria-expanded={allRowsExpanded} aria-label={allRowsExpanded ? 'Collapse all rows' : 'Expand all rows'} class="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer" onclick={(e) => { e.stopPropagation(); onToggleExpandAll(); }}>{#if allRowsExpanded}<ChevronsDownUp class="size-3.5" aria-hidden="true" />{:else}<ChevronsUpDown class="size-3.5" aria-hidden="true" />{/if}</button>
                  {/if}
                {:else if header.id === '_actions'}
                  <span class="text-end block">{i18n.t('common.actions')}</span>
                {:else}
                  {@const headerFilterState = headField ? getHeaderFilterMatch(activeFilters, headField.key) : undefined}
                  <AutoTableColumnHead
                    field={headField}
                    columnId={header.id}
                    canSort={column_getCanSort(header.column)}
                    sortDirection={column_getIsSorted(header.column)}
                    sortIndex={tableSorting.findIndex((s) => s.id === header.id)}
                    {multiSort}
                    {headerFilter}
                    currentFilterValue={headerFilterState?.value}
                    currentFilterOperator={headerFilterState?.operator}
                    filterSearch={headField?.filterSearch}
                    filterDropdown={headField?.filterDropdown}
                    onToggleSort={(event: MouseEvent) => onToggleColumnSort(header.column, event)}
                    onApplyFilter={(operator: CrudOperator, val: unknown) => { if (headField) onApplyHeaderFilter(headField.key, operator, val); }}
                    onClearFilter={() => { if (headField) onClearHeaderFilter(headField.key); }}
                    resizable={resizableColumns}
                    columnWidth={column_getSize(header.column)}
                    minWidth={headField?.minWidth}
                    maxWidth={headField?.maxWidth}
                    reorderable={reorderableColumns}
                    {onColumnResize}
                    {onColumnReorder}
                  />
                {/if}
              </TableUI.Head>
              {/if}
            {/snippet}
          </DraggableHeader>
        {/each}
      {:else}
        {#each headerGroups as headerGroup, groupIndex (groupIndex)}
          <TableUI.Row>
            {#each buildVirtualGroupHeaderSlots(headerGroup.headers, columnWindowPlan, isColumnVisible) as groupSlot (groupSlot.id)}
              {#if groupSlot.kind === 'spacer'}
                <TableUI.Head aria-hidden="true" data-virtual-col-spacer={groupSlot.side} style="width:{groupSlot.widthPx}px;min-width:{groupSlot.widthPx}px;max-width:{groupSlot.widthPx}px;padding:0;border:0;" />
              {:else}
                {@const header = groupSlot.header}
                {@const isGroupHeader = header.subHeaders.length > 0}
                {@const sticky = isGroupHeader ? false : stickySide(header.column)}
                {@const stickyEdge = isGroupHeader ? undefined : stickyEdgeAttr(header.column, stickyEdgeIds)}
                {@const headRowSpan = !isGroupHeader && !columnWindowPlan.isVirtualized && headerGroups.length - groupIndex > 1 ? headerGroups.length - groupIndex : undefined}
                <TableUI.Head
                  data-svadmin-field={isGroupHeader ? undefined : header.id}
                  data-svadmin-column-group={isGroupHeader ? header.column.id : undefined}
                  colspan={groupSlot.colSpan > 1 ? groupSlot.colSpan : undefined}
                  rowspan={headRowSpan}
                  {sticky}
                  data-sticky-edge={stickyEdge}
                  class={cn('border-b border-border bg-muted/25 font-medium tracking-normal text-muted-foreground', sticky ? 'z-30' : stickyHeader ? 'z-20' : '', isGroupHeader ? 'text-center border-x border-border/50' : '', !sticky && resizableColumns && !isGroupHeader ? 'relative' : '')}
                  style={isGroupHeader ? undefined : headerColumnStyle(header, resizableColumns || columnWindowPlan.isVirtualized)}
                >
                  {#if isGroupHeader}
                    {typeof header.column.columnDef.header === 'function' ? header.column.columnDef.header(header.getContext()) : header.id}
                  {:else if header.id === '_select'}
                    {#if selectionMode !== 'radio' && (hasBatchSelectionHandler || !acEnabled || deleteResourceLoading || deleteResourceAllowed)}
                      <Checkbox aria-label={i18n.t(allMatchingSelected ? 'common.clearSelection' : 'common.selectAllOnPage')} checked={allMatchingSelected || table_getIsAllRowsSelected(tbl)} onCheckedChange={onToggleAllRows} />
                    {/if}
                  {:else if header.id === '_expand'}
                    {#if showExpandAll && onToggleExpandAll}
                      <button type="button" data-testid="auto-table-expand-all-btn" disabled={displayTableRows.length === 0} aria-expanded={allRowsExpanded} aria-label={allRowsExpanded ? 'Collapse all rows' : 'Expand all rows'} class="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40 cursor-pointer" onclick={(e) => { e.stopPropagation(); onToggleExpandAll(); }}>{#if allRowsExpanded}<ChevronsDownUp class="size-3.5" aria-hidden="true" />{:else}<ChevronsUpDown class="size-3.5" aria-hidden="true" />{/if}</button>
                    {/if}
                  {:else if header.id === '_actions'}
                    <span class="text-end block">{i18n.t('common.actions')}</span>
                  {:else}
                    {@const groupHeadField = visibleFields.find((f) => f.key === header.id)}
                    {@const groupFilterState = groupHeadField ? getHeaderFilterMatch(activeFilters, groupHeadField.key) : undefined}
                    <AutoTableColumnHead
                      field={groupHeadField}
                      columnId={header.id}
                      canSort={column_getCanSort(header.column)}
                      sortDirection={column_getIsSorted(header.column)}
                      sortIndex={tableSorting.findIndex((s) => s.id === header.id)}
                      {multiSort}
                      {headerFilter}
                      currentFilterValue={groupFilterState?.value}
                      currentFilterOperator={groupFilterState?.operator}
                      filterSearch={groupHeadField?.filterSearch}
                      filterDropdown={groupHeadField?.filterDropdown}
                      onToggleSort={(event: MouseEvent) => onToggleColumnSort(header.column, event)}
                      onApplyFilter={(operator: CrudOperator, val: unknown) => { if (groupHeadField) onApplyHeaderFilter(groupHeadField.key, operator, val); }}
                      onClearFilter={() => { if (groupHeadField) onClearHeaderFilter(groupHeadField.key); }}
                      resizable={resizableColumns}
                      columnWidth={column_getSize(header.column)}
                      minWidth={groupHeadField?.minWidth}
                      maxWidth={groupHeadField?.maxWidth}
                      reorderable={reorderableColumns}
                      {onColumnResize}
                      {onColumnReorder}
                    />
                  {/if}
                </TableUI.Head>
              {/if}
            {/each}
          </TableUI.Row>
        {/each}
      {/if}
    </TableUI.Header>
    <TableUI.Body class={tableAnatomy?.classes.body} style={tableAnatomy?.styles.body}>
      {#if virtualWindow && virtualWindow.topSpacerHeight > 0}
        <TableUI.Row aria-hidden="true" data-virtual-spacer="top">
          <TableUI.Cell colspan={Math.max(1, visibleLeafColumnIds.length)} style="height:{virtualWindow.topSpacerHeight}px;padding:0;border:0;" />
        </TableUI.Row>
      {/if}
      {#each (virtualWindow ? virtualWindow.visibleRows : displayTableRows) as row, localIndex (row.id)}
        {@const rowIndex = virtualWindow ? virtualWindow.startIndex + localIndex : localIndex}
        {@const record = copyTableRecordForKey(row.original, primaryKey)}
        {@const id = resolveRowId(row.original, primaryKey)}
        {@const rowCanSelect = isRowSelectableRecord(row.original)}
        {@const disabledTip = rowDisabledTooltip(row.original)}
        {@const visibleCells = row_getVisibleCells(row).filter((cell) => isColumnVisible(cell.column.id))}
        {@const isRowDragging = draggableRows && draggedRowIndex === rowIndex}
        {@const rowDropPos = draggableRows && dragOverRowIndex === rowIndex ? dragDropPosition : null}
        <ContextMenu.Root>
          <ContextMenu.Trigger>
            {#snippet child({ props })}
              <TableUI.Row
                {...props}
                ondragstart={(event: DragEvent) => {
                  if (!draggableRows) return;
                  const targetEl = event.target instanceof Element ? event.target : null;
                  const fromHandle = Boolean(targetEl?.closest('[data-svadmin-row-drag-handle]'));
                  if (fromHandle || event.target === event.currentTarget) {
                    draggedRowIndex = rowIndex;
                    event.dataTransfer?.setData('text/plain', String(id));
                  } else {
                    event.preventDefault();
                  }
                }}
                ondragover={(event: DragEvent) => {
                  if (!draggableRows || draggedRowIndex === null || draggedRowIndex === rowIndex) return;
                  event.preventDefault();
                  dragOverRowIndex = rowIndex;
                  dragDropPosition = computeDropPos(event, rowIndex);
                }}
                ondragleave={() => {
                  if (dragOverRowIndex === rowIndex) {
                    dragOverRowIndex = null;
                    dragDropPosition = null;
                  }
                }}
                ondrop={(event: DragEvent) => {
                  if (draggableRows && draggedRowIndex !== null) {
                    event.preventDefault();
                    const fromIdx = draggedRowIndex;
                    clearDragState();
                    void onReorderVisibleRow(fromIdx, rowIndex);
                  }
                }}
                ondragend={clearDragState}
                class={cn(
                  'transition-colors border-b border-border',
                  rowIsSelected(row.id) ? 'bg-primary/5' : 'hover:bg-muted/40',
                  isRowDragging ? 'opacity-40 bg-muted/50' : '',
                  rowDropPos === 'before' ? 'border-t-2 border-t-primary bg-primary/5' : '',
                  rowDropPos === 'after' ? 'border-b-2 border-b-primary bg-primary/5' : '',
                  onRowClick || onRowDoubleClick ? 'cursor-pointer' : '',
                  rowClassName?.(row.original, rowIndex),
                  tableAnatomy?.classes.row,
                )}
                style={tableAnatomy?.styles.row}
                data-svadmin-table-row
                tabindex={0}
                data-virtual-row-id={virtual ? row.id : undefined}
                data-dragging={isRowDragging ? 'true' : undefined}
                data-drop-position={rowDropPos ?? undefined}
                data-state={rowIsSelected(row.id) ? 'selected' : undefined}
                data-row-id={id}
                onkeydown={(event: KeyboardEvent) => handleRowKeydown(event, row, rowIndex)}
                onclick={(event: MouseEvent) => { if (onRowClick && !isInteractiveRowTarget(event.target)) onRowClick(row.original, rowIndex, event); }}
                ondblclick={(event: MouseEvent) => { if (onRowDoubleClick && !isInteractiveRowTarget(event.target)) onRowDoubleClick(row.original, rowIndex, event); }}
              >
                {#each buildVirtualBodyCellSlots(visibleCells, columnWindowPlan) as cellSlot (cellSlot.key)}
                  {#if cellSlot.kind === 'spacer'}
                    <TableUI.Cell aria-hidden="true" data-virtual-col-spacer={cellSlot.side} style="width:{cellSlot.widthPx}px;min-width:{cellSlot.widthPx}px;max-width:{cellSlot.widthPx}px;padding:0;border:0;" />
                  {:else}
                  {@const cell = cellSlot.cell}
                  {@const dataColIdx = dataColIndexMap.get(cell.column.id)}
                  {@const isGridFocused = Boolean(cellNavigation && dataColIdx !== undefined && focusedCell?.rowIndex === rowIndex && focusedCell?.colIndex === dataColIdx)}
                  {@const isGridSelected = Boolean(cellNavigation && dataColIdx !== undefined && isCellInGridRange(activeGridRange, rowIndex, dataColIdx))}
                  {@const span = cellSpanMatrix.get(`${rowIndex}:${cell.column.id}`)}
                  {#if !span?.covered}
                    {@const sticky = stickySide(cell.column)}
                    {@const stickyEdge = stickyEdgeAttr(cell.column, stickyEdgeIds)}
                    {#snippet renderedCellContent()}
                      <AutoTableCellRenderer
                        {cell}
                        {row}
                        {id}
                        {record}
                        {resourceName}
                        {primaryKey}
                        {visibleFields}
                        {writableFields}
                        {canEdit}
                        {selectionMode}
                        {hasBatchSelectionHandler}
                        rowSelected={rowIsSelected(row.id)}
                        {rowCanSelect}
                        {disabledTip}
                        rowExpanded={rowIsExpanded(row.id)}
                        {editableConfig}
                        {editableCtrl}
                        rowNumber={(currentPage - 1) * pageSize + rowIndex + 1}
                        {customColumns}
                        {defaultCellRenderer}
                        {rowActions}
                        {defaultRowActions}
                        {columnEmptyText}
                        onToggleSelect={onToggleRowSelection}
                        onToggleExpand={onToggleRowExpanded}
                      />
                    {/snippet}
                    <TableUI.Cell
                      data-svadmin-field={cell.column.id}
                      data-ellipsis-cell={!cell.column.id.startsWith('_') && overflowTooltip !== false ? '' : undefined}
                      data-grid-cell={rangeEnabled && dataColIdx !== undefined ? `${rowIndex}:${dataColIdx}` : undefined}
                      data-grid-focused={isGridFocused ? 'true' : undefined}
                      data-grid-in-range={isGridSelected ? 'true' : undefined}
                      aria-selected={rangeEnabled && dataColIdx !== undefined ? isGridSelected : undefined}
                      onmousedown={cellRangeSelection && dataColIdx !== undefined ? (e: MouseEvent) => {
                        const next = { rowIndex, colIndex: dataColIdx };
                        anchorCell = e.shiftKey && anchorCell ? anchorCell : next;
                        focusedCell = next; rangeDragging = true;
                      } : undefined}
                      onmouseenter={cellRangeSelection && dataColIdx !== undefined ? () => { if (rangeDragging) focusedCell = { rowIndex, colIndex: dataColIdx }; } : undefined}
                      onclick={rangeEnabled && dataColIdx !== undefined ? (e: MouseEvent) => {
                        const next = { rowIndex, colIndex: dataColIdx };
                        focusedCell = next; anchorCell = e.shiftKey && anchorCell ? anchorCell : next;
                        desktopTableEl?.focus({ preventScroll: true });
                      } : undefined}
                      {sticky}
                      data-sticky-edge={stickyEdge}
                      class={cn(sticky ? 'z-10' : undefined, isGridSelected && 'bg-primary/10', isGridFocused && 'ring-2 ring-inset ring-primary', tableAnatomy?.classes.cell)}
                      rowspan={span && span.rowSpan > 1 ? span.rowSpan : undefined}
                      colspan={span && span.colSpan > 1 ? span.colSpan : undefined}
                      style={joinInlineStyles(columnStickyStyle(cell.column, (resizableColumns || columnWindowPlan.isVirtualized) ? column_getSize(cell.column) : undefined), tableAnatomy?.styles.cell)}
                    >
                      {@const treeMeta = cell.column.id === firstDataColumnId && treeMetaMap ? treeMetaMap.get(String(id)) : undefined}
                      {@const isDragHandleCol = draggableRows && (dragSortKey ? cell.column.id === dragSortKey : cell.column.id === (firstDataColumnId ?? visibleCells[0]?.column.id))}
                      {#if isDragHandleCol || treeMeta}
                        <div class="flex items-center gap-1.5" style={treeMeta ? `padding-inline-start:${treeMeta.depth * 18}px` : undefined}>
                          {#if isDragHandleCol}
                            <button
                              type="button"
                              draggable={true}
                              class="inline-flex h-6 w-5 shrink-0 cursor-grab items-center justify-center rounded text-muted-foreground hover:text-foreground"
                              data-svadmin-row-drag-handle={String(id)}
                              data-drag-sort-key={dragSortKey}
                              aria-label={`Reorder row ${String(id)}`}
                              ondragstart={(e: DragEvent) => {
                                draggedRowIndex = rowIndex;
                                e.dataTransfer?.setData('text/plain', String(id));
                              }}
                              ondragend={clearDragState}
                              onkeydown={(e) => {
                                if (e.altKey && e.key === 'ArrowUp') { e.preventDefault(); void onReorderVisibleRow(rowIndex, rowIndex - 1); }
                                else if (e.altKey && e.key === 'ArrowDown') { e.preventDefault(); void onReorderVisibleRow(rowIndex, rowIndex + 1); }
                              }}
                            >
                              {#if dragSortHandlerRender}
                                {@render dragSortHandlerRender({ rowData: record, index: rowIndex, id })}
                              {:else}
                                <GripVertical class="h-3.5 w-3.5" aria-hidden="true" />
                              {/if}
                            </button>
                          {/if}
                          {#if treeMeta?.hasChildren}
                            <button
                              type="button"
                              class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
                              data-tree-expand-key={String(id)}
                              aria-expanded={expandedTreeKeys.has(String(id))}
                              aria-label={expandedTreeKeys.has(String(id)) ? i18n.t('common.collapse') : i18n.t('common.expand')}
                              onclick={(e: MouseEvent) => { e.stopPropagation(); onToggleTreeRow(String(id)); }}
                            >
                              {#if expandedTreeKeys.has(String(id))}<ChevronDown class="h-3.5 w-3.5" />{:else}<ChevronRight class="h-3.5 w-3.5" />{/if}
                            </button>
                          {:else if treeMeta}
                            <span class="inline-block w-5 shrink-0" aria-hidden="true"></span>
                          {/if}
                          <div class="min-w-0 flex-1">{@render renderedCellContent()}</div>
                        </div>
                      {:else}
                        {@render renderedCellContent()}
                      {/if}
                    </TableUI.Cell>
                  {/if}
                  {/if}
                {/each}
              </TableUI.Row>
            {/snippet}
          </ContextMenu.Trigger>
          <AutoTableRowContextMenu
            {resourceName}
            {id}
            {canEdit}
            {canShow}
            {canDelete}
            onEdit={onEditRecord}
            onShow={onOpenDetail}
            onDelete={onConfirmDelete}
          />
        </ContextMenu.Root>
        {#if expandedRowRender && rowIsExpanded(row.id)}
          <TableUI.Row data-expanded-for={row.id} class="bg-muted/10 border-b border-border/10 transition-all">
            <TableUI.Cell colspan={visibleCells.length}>
              {@render expandedRowRender({ record })}
            </TableUI.Cell>
          </TableUI.Row>
        {/if}
      {:else}
        <TableUI.Row>
          <TableUI.Cell colspan={Math.max(1, visibleLeafColumnIds.length)} class="h-48 text-center">
            {#if emptyState}
              {@render emptyState()}
            {:else}
              {@render defaultEmptyState()}
            {/if}
          </TableUI.Cell>
        </TableUI.Row>
      {/each}
      {#if virtualWindow && virtualWindow.bottomSpacerHeight > 0}
        <TableUI.Row aria-hidden="true" data-virtual-spacer="bottom">
          <TableUI.Cell colspan={Math.max(1, visibleLeafColumnIds.length)} style="height:{virtualWindow.bottomSpacerHeight}px;padding:0;border:0;" />
        </TableUI.Row>
      {/if}
    </TableUI.Body>
    {#if summary || (summaryColumns && summaryColumns.length > 0) || serverSummaryRow}
      <TableDualSummaryFooter
        columnIds={visibleLeafColumnIds}
        leafColumns={table_getAllLeafColumns(tbl).filter((col) => isColumnVisible(col.id))}
        {stickyEdgeIds}
        {resizableColumns}
        hasColumnGroups={Boolean(columnGroups?.length)}
        {summaryColumns}
        rows={pageRecordsData.map((r) => copyTableRecordForKey(r, primaryKey))}
        pageSummaryRow={summary}
        fixed={summaryFixed}
        {serverSummaryRow}
        {serverSummaryLabel}
        footerClass={tableAnatomy?.classes.footer}
        footerStyle={tableAnatomy?.styles.footer}
      />
    {/if}
  </TableUI.Root>
  {#if rangeAgg && rangeAgg.cellCount > 1}
    <div class="flex flex-wrap items-center gap-3 border-t border-border bg-muted/40 px-3 py-1.5 text-xs tabular-nums text-muted-foreground" role="status" data-testid="svadmin-table-range-status">
      <span>Cells: <strong class="text-foreground">{rangeAgg.cellCount}</strong></span>
      {#if rangeAgg.numericCount > 0}
        <span>Sum: <strong class="text-foreground">{rangeAgg.sum}</strong></span>
        <span>Avg: <strong class="text-foreground">{rangeAgg.avg}</strong></span>
        <span>Min: <strong class="text-foreground">{rangeAgg.min}</strong></span>
        <span>Max: <strong class="text-foreground">{rangeAgg.max}</strong></span>
      {/if}
    </div>
  {/if}
  {#if !virtual && !stickyHeader && horizontalScrollWidth > containerViewportWidth + 2}
    <div
      bind:this={stickyScrollbarEl}
      class="svadmin-sticky-x-scrollbar sticky bottom-0 z-25 h-3 w-full overflow-x-auto overflow-y-hidden border-t border-border bg-card/86"
      data-testid="svadmin-sticky-horizontal-scrollbar"
      aria-hidden="true"
      onscroll={(e) => {
        const bar = e.currentTarget as HTMLDivElement;
        const scroller = getTableScrollContainer();
        if (scroller && syncingScrollSource !== 'table' && Math.abs(scroller.scrollLeft - bar.scrollLeft) > 0.5) {
          syncingScrollSource = 'bar';
          scroller.scrollLeft = bar.scrollLeft;
          containerScrollLeft = bar.scrollLeft;
          queueMicrotask(() => { if (syncingScrollSource === 'bar') syncingScrollSource = null; });
        }
      }}
    >
      <div style={`width:${horizontalScrollWidth}px;height:1px;`}></div>
    </div>
  {/if}
</div>
