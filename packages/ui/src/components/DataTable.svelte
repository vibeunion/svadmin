<script module lang="ts">
/* eslint-disable no-import-assign */
  export type {
    DataTableAlign,
    DataTableBorderedConfig,
    DataTableCellAttributes,
    DataTableColumn,
    DataTableExpandable,
    DataTableFilterDropdownProps,
    DataTableFilterOption,
    DataTableLocale,
    DataTablePaginationConfig,
    DataTableRowSelection,
    DataTableScrollConfig,
    DataTableSize,
    DataTableSorterState,
    DataTableSortOrder,
  } from './data-table-helpers.js';
</script>

<script lang="ts" generics="T extends Record<string, unknown> = Record<string, unknown>">
  import { untrack, type Snippet } from 'svelte';
  import type {
    DataTableBorderedConfig,
    DataTableCellAttributes,
    DataTableColumn,
    DataTableExpandable,
    DataTableLocale,
    DataTablePaginationConfig,
    DataTableRowSelection,
    DataTableScrollConfig,
    DataTableSize,
    DataTableSorterState,
    DataTableSortOrder,
  } from './data-table-helpers.js';
  import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, Filter } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as TableUI from './ui/table/index.js';
  import PopupPortal from './ui/popup-portal.svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import ListPagination from './ListPagination.svelte';
  import Spin from './Spin.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';
  import {
    applyDataTableFilters,
    applyDataTableSort,
    beginColumnResize,
    buildHeaderRows,
    collectExpandableRowKeys,
    computeLeafStickyMeta,
    flattenLeafColumns,
    flattenTreeData,
    formatWidthStyle,
    getDataTableColumnKey,
    getDataTableRowKey,
    hasAnyTreeChildren,
    readDataTableCellValue,
    resolveCellMerge,
    type TreeFlatRow,
  } from './data-table-helpers.js';

  interface Props {
    columns: DataTableColumn<T>[];
    data?: T[] | undefined;
    dataSource?: T[] | undefined;
    rowKey?: string | ((record: T) => string | number) | undefined;
    loading?: boolean | undefined;
    bordered?: boolean | DataTableBorderedConfig | undefined;
    stripe?: boolean | undefined;
    hover?: boolean | undefined;
    size?: DataTableSize | undefined;
    pagination?: false | DataTablePaginationConfig | undefined;
    rowSelection?: DataTableRowSelection<T> | undefined;
    expandable?: DataTableExpandable<T> | undefined;
    childrenColumnName?: string | undefined;
    indentSize?: number | undefined;
    resizable?: boolean | undefined;
    virtual?: boolean | undefined;
    virtualHeight?: number | undefined;
    rowHeight?: number | undefined;
    spanMethod?: ((info: { record: T; column: DataTableColumn<T>; rowIndex: number; colIndex: number }) => DataTableCellAttributes | [number, number] | undefined) | undefined;
    scroll?: DataTableScrollConfig | undefined;
    showHeader?: boolean | undefined;
    locale?: DataTableLocale | undefined;
    empty?: string | Snippet | undefined;
    summary?: Snippet<[{ data: T[] }]> | undefined;
    rowClass?: ((record: T, index: number) => string) | undefined;
    onRow?: ((record: T, index: number) => { onclick?: (event: MouseEvent) => void; ondblclick?: (event: MouseEvent) => void }) | undefined;
    onChange?: ((
      pagination: { current: number; pageSize: number },
      filters: Record<string, (string | number | boolean)[]>,
      sorter: DataTableSorterState,
    ) => void) | undefined;
    onchange?: ((
      pagination: { current: number; pageSize: number },
      filters: Record<string, (string | number | boolean)[]>,
      sorter: DataTableSorterState,
    ) => void) | undefined;
    class?: string | undefined;
  }

  let {
    columns = [],
    data,
    dataSource,
    rowKey = 'id',
    loading = false,
    bordered = false,
    stripe = false,
    hover = true,
    size = 'default',
    pagination,
    rowSelection,
    expandable,
    childrenColumnName = 'children',
    indentSize = 16,
    resizable = false,
    virtual = false,
    virtualHeight,
    rowHeight = 44,
    spanMethod,
    scroll,
    showHeader = true,
    locale,
    empty,
    summary,
    rowClass,
    onRow,
    onChange,
    onchange,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const rawRows = $derived<T[]>(dataSource ?? data ?? []);
  const leafColumns = $derived(flattenLeafColumns(columns));
  const headerRows = $derived(buildHeaderRows(columns));
  const hasTreeData = $derived(hasAnyTreeChildren(rawRows, childrenColumnName));
  const hasDetailExpandCol = $derived(Boolean(expandable && (expandable.expandedRowRender || !hasTreeData)));

  const getRowKey = (record: T, index: number) => getDataTableRowKey(record, index, rowKey);
  const getColumnKey = (col: DataTableColumn<T>, index: number) => getDataTableColumnKey(col, index);

  const tableDensity = $derived(
    size === 'mini' || size === 'small' || size === 'compact'
      ? 'compact'
      : size === 'large' || size === 'comfortable'
        ? 'comfortable'
        : 'default',
  );
  const paginationSize = $derived(size === 'mini' || size === 'small' || size === 'large' ? size : 'default');
  const hasWrapperBorder = $derived(typeof bordered === 'boolean' ? bordered : Boolean(bordered?.wrapper ?? bordered?.cell));
  const hasCellBorder = $derived(typeof bordered === 'boolean' ? bordered : Boolean(bordered?.cell));

  // Sorting, filtering, resizing, scroll & virtual states
  let sortState = $state<DataTableSorterState>(
    untrack(() => {
      const defCol = flattenLeafColumns(columns).find((c) => c.defaultSortOrder);
      return defCol ? { field: defCol.dataIndex ?? defCol.key, order: defCol.defaultSortOrder } : {};
    }),
  );
  let filterState = $state<Record<string, (string | number | boolean)[]>>({});
  let openFilterKey = $state<string | null>(null);
  let filterTriggerEl = $state<HTMLElement | null>(null);
  let filterPopupEl = $state<HTMLElement | null>(null);
  let filterCoords = $state<{ top: number; left: number }>({ top: 0, left: 0 });
  let resizedWidths = $state<Record<string, number>>({});
  let surfaceEl = $state<HTMLDivElement | null>(null);
  let scrollStart = $state(false);
  let scrollEnd = $state(false);
  let virtualScrollTop = $state(0);

  let internalPage = $state(1);
  let internalPageSize = $state(untrack(() => (typeof pagination === 'object' && pagination.pageSize) ? pagination.pageSize : 10));
  const effectivePage = $derived(typeof pagination === 'object' ? (pagination.current ?? pagination.page ?? internalPage) : internalPage);
  const effectivePageSize = $derived(typeof pagination === 'object' ? (pagination.pageSize ?? internalPageSize) : internalPageSize);

  let internalSelectedKeys = $state<(string | number)[]>(
    untrack(() => (rowSelection?.defaultSelectedRowKeys ? [...rowSelection.defaultSelectedRowKeys] : [])),
  );
  const activeSelectedKeys = $derived(rowSelection?.selectedRowKeys ?? internalSelectedKeys);
  const activeSelectedSet = $derived(new Set(activeSelectedKeys));

  let internalExpandedKeys = $state<(string | number)[]>(
    untrack(() => {
      if (expandable?.defaultExpandedRowKeys) return [...expandable.defaultExpandedRowKeys];
      if (expandable?.defaultExpandAllRows) return collectExpandableRowKeys(rawRows, childrenColumnName, rowKey, expandable.rowExpandable);
      return [];
    }),
  );
  const activeExpandedKeys = $derived(expandable?.expandedRowKeys ?? internalExpandedKeys);
  const activeExpandedSet = $derived(new Set(activeExpandedKeys));

  const effectiveFilters = $derived.by(() => {
    const merged: Record<string, (string | number | boolean)[]> = { ...filterState };
    leafColumns.forEach((col, idx) => {
      if (col.filteredValue !== undefined) merged[getColumnKey(col, idx)] = col.filteredValue;
    });
    return merged;
  });

  const filteredRows = $derived(applyDataTableFilters(rawRows, leafColumns, effectiveFilters));
  const sortedRows = $derived(applyDataTableSort(filteredRows, leafColumns, sortState.field, sortState.order));

  const isPaginationEnabled = $derived(pagination !== false);
  const resolvedTotal = $derived(typeof pagination === 'object' && pagination.total !== undefined ? pagination.total : sortedRows.length);
  const totalPages = $derived(Math.max(1, Math.ceil(resolvedTotal / Math.max(1, effectivePageSize))));
  const clampedPage = $derived(Math.min(Math.max(1, effectivePage), totalPages));
  const pagedRows = $derived.by(() => {
    if (!isPaginationEnabled) return sortedRows;
    if (typeof pagination === 'object' && pagination.total !== undefined && sortedRows.length <= effectivePageSize) return sortedRows;
    const start = (clampedPage - 1) * effectivePageSize;
    return sortedRows.slice(start, start + effectivePageSize);
  });

  const displayRows = $derived.by<TreeFlatRow<T>[]>(() => {
    if (hasTreeData) {
      return flattenTreeData(pagedRows, childrenColumnName, activeExpandedSet, rowKey);
    }
    return pagedRows.map((record, idx) => ({
      record,
      key: getRowKey(record, idx),
      depth: 0,
      hasChildren: false,
      isExpanded: false,
    }));
  });

  const effectiveVirtualHeight = $derived(virtualHeight ?? (typeof scroll?.y === 'number' ? scroll.y : 400));
  const effectiveRowHeight = $derived(Math.max(24, rowHeight));
  const virtualWindow = $derived.by(() => {
    if (!virtual) {
      return { start: 0, end: displayRows.length, topPad: 0, bottomPad: 0, rows: displayRows };
    }
    const start = Math.max(0, Math.floor(virtualScrollTop / effectiveRowHeight) - 5);
    const end = Math.min(displayRows.length, Math.ceil((virtualScrollTop + effectiveVirtualHeight) / effectiveRowHeight) + 5);
    return {
      start,
      end,
      topPad: start * effectiveRowHeight,
      bottomPad: Math.max(0, (displayRows.length - end) * effectiveRowHeight),
      rows: displayRows.slice(start, end),
    };
  });

  const stickyMeta = $derived(
    computeLeafStickyMeta(leafColumns, {
      hasExpandCol: hasDetailExpandCol,
      expandWidth: expandable?.columnWidth,
      hasSelectionCol: Boolean(rowSelection),
      selectionFixed: rowSelection?.fixed,
      selectionWidth: rowSelection?.columnWidth,
      resizedWidths,
    }),
  );

  function emitTableChange(nextPage = clampedPage, nextPageSize = effectivePageSize): void {
    const payload = { current: nextPage, pageSize: nextPageSize };
    onChange?.(payload, effectiveFilters, sortState);
    onchange?.(payload, effectiveFilters, sortState);
  }

  function toggleSort(col: DataTableColumn<T>, index: number): void {
    if (!col.sorter) return;
    const field = col.dataIndex ?? getColumnKey(col, index);
    const directions = col.sortDirections ?? ['ascend', 'descend'];
    let nextOrder: DataTableSortOrder | undefined;
    if (sortState.field !== field) nextOrder = directions[0];
    else {
      const idx = sortState.order ? directions.indexOf(sortState.order) : -1;
      nextOrder = idx >= 0 && idx + 1 < directions.length ? directions[idx + 1] : undefined;
    }
    sortState = nextOrder ? { field, order: nextOrder } : {};
    emitTableChange();
  }

  function setColumnFilterKeys(colKey: string, keys: (string | number | boolean)[]): void {
    filterState = { ...filterState, [colKey]: keys };
    internalPage = 1;
    emitTableChange(1, effectivePageSize);
  }

  function toggleFilterValue(colKey: string, val: string | number | boolean, multiple: boolean): void {
    const current = effectiveFilters[colKey] ?? [];
    const exists = current.includes(val);
    const next = multiple ? (exists ? current.filter((v) => v !== val) : [...current, val]) : (exists ? [] : [val]);
    if (!multiple) openFilterKey = null;
    setColumnFilterKeys(colKey, next);
  }

  function resetColumnFilter(colKey: string): void {
    setColumnFilterKeys(colKey, []);
    openFilterKey = null;
  }

  const selectablePageRows = $derived(pagedRows.filter((record) => !rowSelection?.getCheckboxProps?.(record)?.disabled));
  const allPageChecked = $derived(selectablePageRows.length > 0 && selectablePageRows.every((record, idx) => activeSelectedSet.has(getRowKey(record, idx))));
  const somePageChecked = $derived(selectablePageRows.some((record, idx) => activeSelectedSet.has(getRowKey(record, idx))) && !allPageChecked);

  function commitSelection(nextKeys: (string | number)[]): void {
    if (rowSelection?.selectedRowKeys === undefined) internalSelectedKeys = nextKeys;
    const nextSet = new Set(nextKeys);
    const selectedRows = rawRows.filter((record, idx) => nextSet.has(getRowKey(record, idx)));
    rowSelection?.onChange?.(nextKeys, selectedRows);
    rowSelection?.onchange?.(nextKeys, selectedRows);
  }

  function handleSelectRow(record: T, index: number, checked: boolean): void {
    if (!rowSelection) return;
    const key = getRowKey(record, index);
    if (rowSelection.type === 'radio') {
      commitSelection([key]);
      return;
    }
    const next = checked
      ? (activeSelectedSet.has(key) ? activeSelectedKeys : [...activeSelectedKeys, key])
      : activeSelectedKeys.filter((k) => k !== key);
    commitSelection(next);
  }

  function handleSelectAll(checked: boolean): void {
    if (!rowSelection || rowSelection.type === 'radio') return;
    const pageKeys = selectablePageRows.map((record, idx) => getRowKey(record, idx));
    const pageKeySet = new Set(pageKeys);
    const next = checked
      ? [...activeSelectedKeys, ...pageKeys.filter((k) => !activeSelectedSet.has(k))]
      : activeSelectedKeys.filter((k) => !pageKeySet.has(k));
    commitSelection(next);
  }

  function toggleExpandRow(record: T, key: string | number): void {
    const isExpanded = activeExpandedSet.has(key);
    const next = isExpanded ? activeExpandedKeys.filter((k) => k !== key) : [...activeExpandedKeys, key];
    if (expandable?.expandedRowKeys === undefined) internalExpandedKeys = next;
    expandable?.onExpand?.(!isExpanded, record);
    expandable?.onExpandedRowsChange?.(next);
  }

  function startColumnResize(event: PointerEvent, col: DataTableColumn<T>, colKey: string): void {
    beginColumnResize(event, {
      minWidth: col.minWidth,
      maxWidth: col.maxWidth,
      fallbackWidth: resizedWidths[colKey],
      onResize: (width) => { resizedWidths = { ...resizedWidths, [colKey]: width }; },
    });
  }

  $effect(() => {
    if (!surfaceEl) return;
    return observeHorizontalScrollEdges(surfaceEl, (start, end) => {
      scrollStart = start;
      scrollEnd = end;
    });
  });

  $effect(() => {
    const anchor = filterTriggerEl;
    const floating = filterPopupEl;
    if (!openFilterKey || !anchor || !floating || typeof window === 'undefined') return;
    let active = true;
    const update = async () => {
      const res = await computePosition(anchor, floating, {
        placement: 'bottom-end',
        strategy: 'fixed',
        middleware: [offset(4), flip({ padding: 8 }), shift({ padding: 8 })],
      });
      if (!active || !openFilterKey) return;
      filterCoords = { top: res.y, left: res.x };
    };
    const stopAuto = autoUpdate(anchor, floating, () => { void update(); });
    const onPointerDown = (event: PointerEvent) => {
      const t = event.target as Node | null;
      if (t && (anchor.contains(t) || floating.contains(t))) return;
      openFilterKey = null;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') openFilterKey = null;
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      active = false;
      stopAuto();
      document.removeEventListener('pointerdown', onPointerDown, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  });

  const totalColCount = $derived(leafColumns.length + (rowSelection ? 1 : 0) + (hasDetailExpandCol ? 1 : 0));
  const tableScrollXStyle = $derived.by(() => {
    if (!scroll?.x) return undefined;
    if (typeof scroll.x === 'number') return `min-width:${scroll.x}px;`;
    if (typeof scroll.x === 'string') return `min-width:${scroll.x};`;
    return 'min-width:max-content;';
  });
  const bodyScrollStyle = $derived.by(() => {
    if (virtual) return `max-height:${effectiveVirtualHeight}px;overflow-y:auto;`;
    if (!scroll?.y) return undefined;
    const maxH = typeof scroll.y === 'number' ? `${scroll.y}px` : scroll.y;
    return `max-height:${maxH};overflow-y:auto;`;
  });

  const activeFilterColMeta = $derived.by(() => {
    if (!openFilterKey) return null;
    const idx = leafColumns.findIndex((c, i) => getColumnKey(c, i) === openFilterKey);
    const found = idx >= 0 ? leafColumns[idx] : undefined;
    return found ? { col: found, colKey: openFilterKey } : null;
  });
</script>

<div
  class={cn('svadmin-data-table w-full min-w-0', className)}
  data-slot="data-table"
  data-svadmin-component="DataTable"
  data-size={size}
  data-bordered={hasWrapperBorder ? 'true' : undefined}
  data-stripe={stripe ? 'true' : undefined}
  data-virtual={virtual ? 'true' : undefined}
>
  <Spin {loading}>
    <div
      bind:this={surfaceEl}
      class={cn(
        'svadmin-data-table__surface overflow-x-auto overflow-y-hidden rounded-md bg-card',
        hasWrapperBorder && 'border border-border',
      )}
      data-scroll-start={scrollStart ? 'true' : undefined}
      data-scroll-end={scrollEnd ? 'true' : undefined}
      style={bodyScrollStyle}
      onscroll={(event) => {
        if (virtual) virtualScrollTop = event.currentTarget.scrollTop;
      }}
    >
      <TableUI.Root density={tableDensity} style={tableScrollXStyle}>
        {#if showHeader}
          <TableUI.Header class={cn((scroll?.y || virtual) && 'sticky top-0 z-10 bg-card')}>
            {#each headerRows as headerRow, headerRowIdx (headerRowIdx)}
              <TableUI.Row>
                {#if headerRowIdx === 0 && hasDetailExpandCol}
                  <TableUI.Head
                    rowspan={headerRows.length}
                    class={cn('w-10 text-center', hasCellBorder && 'border-e border-border')}
                    style={stickyMeta.expandStyle}
                    aria-label="Expand"
                  ></TableUI.Head>
                {/if}
                {#if headerRowIdx === 0 && rowSelection}
                  <TableUI.Head
                    rowspan={headerRows.length}
                    class={cn('w-10 text-center', hasCellBorder && 'border-e border-border')}
                    style={stickyMeta.selectionStyle}
                    sticky={rowSelection.fixed ? 'left' : false}
                    data-sticky-edge={stickyMeta.selectionEdge}
                  >
                    {#if rowSelection.type !== 'radio'}
                      <Checkbox
                        aria-label="Select all rows"
                        checked={allPageChecked}
                        indeterminate={somePageChecked}
                        disabled={selectablePageRows.length === 0}
                        onCheckedChange={handleSelectAll}
                      />
                    {/if}
                  </TableUI.Head>
                {/if}
                {#each headerRow as cell (cell.key)}
                  {@const col = cell.column}
                  {@const colKey = cell.key}
                  {@const leafMeta = cell.leafIndex !== undefined ? stickyMeta.columnMeta[cell.leafIndex] : undefined}
                  {@const sortField = col.dataIndex ?? colKey}
                  {@const activeOrder = sortState.field === sortField ? sortState.order : undefined}
                  {@const activeFilterVals = effectiveFilters[colKey] ?? []}
                  {@const canFilter = Boolean((col.filters && col.filters.length > 0) || col.filterDropdown)}
                  {@const canResize = cell.isLeaf && (col.resizable ?? resizable)}
                  <TableUI.Head
                    colspan={cell.colSpan > 1 ? cell.colSpan : undefined}
                    rowspan={cell.rowSpan > 1 ? cell.rowSpan : undefined}
                    sticky={cell.isLeaf ? (col.fixed ?? false) : false}
                    data-sticky-edge={leafMeta?.edge}
                    aria-sort={activeOrder === 'ascend' ? 'ascending' : activeOrder === 'descend' ? 'descending' : undefined}
                    class={cn(
                      'relative',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      !cell.isLeaf && 'text-center',
                      hasCellBorder && 'border-e border-border last:border-e-0',
                    )}
                    style={leafMeta?.style ?? formatWidthStyle(col.width)}
                  >
                    <div class={cn('inline-flex items-center gap-1.5', col.align === 'center' && 'justify-center', col.align === 'right' && 'justify-end')}>
                      {#if cell.isLeaf && col.sorter}
                        <button
                          type="button"
                          class="inline-flex items-center gap-1 font-medium text-inherit hover:text-primary cursor-pointer"
                          onclick={() => toggleSort(col, cell.leafIndex ?? 0)}
                        >
                          <span>{#if col.headerRender}{@render col.headerRender({ column: col })}{:else}{col.title ?? ''}{/if}</span>
                          {#if activeOrder === 'ascend'}
                            <ArrowUp class="size-3.5 text-primary" aria-hidden="true" />
                          {:else if activeOrder === 'descend'}
                            <ArrowDown class="size-3.5 text-primary" aria-hidden="true" />
                          {:else}
                            <ArrowUpDown class="size-3.5 text-muted-foreground/60" aria-hidden="true" />
                          {/if}
                        </button>
                      {:else}
                        <span>{#if col.headerRender}{@render col.headerRender({ column: col })}{:else}{col.title ?? ''}{/if}</span>
                      {/if}
                      {#if cell.isLeaf && canFilter}
                        <button
                          type="button"
                          class={cn(
                            'inline-flex items-center justify-center rounded-sm p-0.5 hover:bg-muted cursor-pointer',
                            activeFilterVals.length > 0 ? 'text-primary' : 'text-muted-foreground',
                          )}
                          aria-label={`Filter ${col.title ?? colKey}`}
                          aria-expanded={openFilterKey === colKey}
                          onclick={(e) => {
                            if (openFilterKey === colKey) {
                              openFilterKey = null;
                            } else {
                              filterTriggerEl = e.currentTarget;
                              openFilterKey = colKey;
                            }
                          }}
                        >
                          <Filter class="size-3" aria-hidden="true" />
                        </button>
                      {/if}
                    </div>
                    {#if canResize}
                      <span
                        role="separator"
                        aria-orientation="vertical"
                        aria-label={`Resize ${col.title ?? colKey}`}
                        data-column-resize-handle={colKey}
                        class="svadmin-data-table__resize-handle"
                        onpointerdown={(e) => startColumnResize(e, col, colKey)}
                      ></span>
                    {/if}
                  </TableUI.Head>
                {/each}
              </TableUI.Row>
            {/each}
          </TableUI.Header>
        {/if}

        <TableUI.Body>
          {#if virtual && virtualWindow.topPad > 0}
            <TableUI.Row aria-hidden="true" data-virtual-spacer="top">
              <TableUI.Cell colspan={totalColCount} style={`height:${virtualWindow.topPad}px;padding:0;border:0;`} />
            </TableUI.Row>
          {/if}
          {#each virtualWindow.rows as flatRow, localIdx (flatRow.key)}
            {@const rowIdx = virtualWindow.start + localIdx}
            {@const record = flatRow.record}
            {@const rKey = flatRow.key}
            {@const isSelected = rowSelection ? activeSelectedSet.has(rKey) : false}
            {@const isExpanded = activeExpandedSet.has(rKey)}
            {@const canExpand = expandable ? (expandable.rowExpandable?.(record) ?? true) : flatRow.hasChildren}
            {@const checkboxProps = rowSelection?.getCheckboxProps?.(record)}
            {@const rowHandlers = onRow?.(record, rowIdx)}
            <TableUI.Row
              data-row-key={String(rKey)}
              data-depth={hasTreeData ? flatRow.depth : undefined}
              data-state={isSelected ? 'selected' : undefined}
              style={virtual ? `height:${effectiveRowHeight}px;` : undefined}
              class={cn(
                stripe && rowIdx % 2 === 1 && 'bg-muted/30',
                !hover && 'hover:bg-transparent',
                isSelected && 'bg-primary/5',
                rowClass?.(record, rowIdx),
              )}
              onclick={rowHandlers?.onclick}
              ondblclick={rowHandlers?.ondblclick}
            >
              {#if hasDetailExpandCol}
                <TableUI.Cell class={cn('text-center', hasCellBorder && 'border-e border-border')} style={stickyMeta.expandStyle}>
                  {#if canExpand}
                    <button
                      type="button"
                      class="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                      aria-expanded={isExpanded}
                      aria-label={isExpanded ? 'Collapse row' : 'Expand row'}
                      onclick={(e) => { e.stopPropagation(); toggleExpandRow(record, rKey); }}
                    >
                      {#if isExpanded}<ChevronDown class="size-3.5" aria-hidden="true" />{:else}<ChevronRight class="size-3.5" aria-hidden="true" />{/if}
                    </button>
                  {/if}
                </TableUI.Cell>
              {/if}

              {#if rowSelection}
                <TableUI.Cell
                  class={cn('text-center', hasCellBorder && 'border-e border-border')}
                  style={stickyMeta.selectionStyle}
                  sticky={rowSelection.fixed ? 'left' : false}
                  data-sticky-edge={stickyMeta.selectionEdge}
                  onclick={(e: MouseEvent) => e.stopPropagation()}
                >
                  {#if rowSelection.type === 'radio'}
                    <input
                      type="radio"
                      name="svadmin-data-table-radio"
                      checked={isSelected}
                      disabled={checkboxProps?.disabled}
                      aria-label={`Select row ${String(rKey)}`}
                      class="accent-primary cursor-pointer"
                      onchange={() => handleSelectRow(record, rowIdx, true)}
                    />
                  {:else}
                    <Checkbox
                      checked={isSelected}
                      disabled={checkboxProps?.disabled}
                      aria-label={`Select row ${String(rKey)}`}
                      onCheckedChange={(checked) => handleSelectRow(record, rowIdx, checked)}
                    />
                  {/if}
                </TableUI.Cell>
              {/if}

              {#each leafColumns as col, colIdx (getColumnKey(col, colIdx))}
                {@const cellMerge = resolveCellMerge(col.onCell?.(record, rowIdx), spanMethod?.({ record, column: col, rowIndex: rowIdx, colIndex: colIdx }))}
                {#if !cellMerge.skip}
                  {@const cellVal = readDataTableCellValue(record, col.dataIndex)}
                  {@const leafMeta = stickyMeta.columnMeta[colIdx]}
                  {@const showTreeToggle = hasTreeData && !hasDetailExpandCol && colIdx === 0}
                  <TableUI.Cell
                    sticky={col.fixed ?? false}
                    data-sticky-edge={leafMeta?.edge}
                    rowspan={cellMerge.rowSpan > 1 ? cellMerge.rowSpan : undefined}
                    colspan={cellMerge.colSpan > 1 ? cellMerge.colSpan : undefined}
                    style={[leafMeta?.style, cellMerge.style].filter(Boolean).join('') || undefined}
                    class={cn(
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right',
                      col.ellipsis && 'max-w-0 truncate',
                      hasCellBorder && 'border-e border-border last:border-e-0',
                      cellMerge.className,
                    )}
                  >
                    {#if showTreeToggle}
                      <span class="inline-flex items-center gap-1" style:padding-inline-start={`${flatRow.depth * indentSize}px`}>
                        {#if flatRow.hasChildren}
                          <button
                            type="button"
                            class="inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                            aria-expanded={flatRow.isExpanded}
                            aria-label={flatRow.isExpanded ? 'Collapse row' : 'Expand row'}
                            onclick={(e) => { e.stopPropagation(); toggleExpandRow(record, rKey); }}
                          >
                            {#if flatRow.isExpanded}<ChevronDown class="size-3.5" aria-hidden="true" />{:else}<ChevronRight class="size-3.5" aria-hidden="true" />{/if}
                          </button>
                        {:else}
                          <span class="inline-block size-5 shrink-0" aria-hidden="true"></span>
                        {/if}
                        <span>{#if col.render}{@render col.render({ value: cellVal, record, index: rowIdx })}{:else}{cellVal ?? ''}{/if}</span>
                      </span>
                    {:else if col.render}
                      {@render col.render({ value: cellVal, record, index: rowIdx })}
                    {:else}
                      {cellVal ?? ''}
                    {/if}
                  </TableUI.Cell>
                {/if}
              {/each}
            </TableUI.Row>

            {#if expandable && isExpanded && expandable.expandedRowRender}
              <TableUI.Row class="svadmin-data-table__expanded-row bg-muted/20">
                <TableUI.Cell colspan={totalColCount} class="p-3">
                  {@render expandable.expandedRowRender({ record, index: rowIdx })}
                </TableUI.Cell>
              </TableUI.Row>
            {/if}
          {:else}
            <TableUI.Row>
              <TableUI.Cell colspan={Math.max(1, totalColCount)} class="py-8 text-center text-muted-foreground">
                {#if empty && typeof empty !== 'string'}
                  {@render empty()}
                {:else}
                  {typeof empty === 'string' ? empty : (locale?.emptyText ?? (i18n.t('common.noData', undefined) ?? 'No data'))}
                {/if}
              </TableUI.Cell>
            </TableUI.Row>
          {/each}
          {#if virtual && virtualWindow.bottomPad > 0}
            <TableUI.Row aria-hidden="true" data-virtual-spacer="bottom">
              <TableUI.Cell colspan={totalColCount} style={`height:${virtualWindow.bottomPad}px;padding:0;border:0;`} />
            </TableUI.Row>
          {/if}
        </TableUI.Body>

        {#if summary}
          <TableUI.Footer>
            {@render summary({ data: pagedRows })}
          </TableUI.Footer>
        {/if}
      </TableUI.Root>
    </div>
  </Spin>

  {#if activeFilterColMeta}
    {@const fCol = activeFilterColMeta.col}
    {@const fKey = activeFilterColMeta.colKey}
    {@const activeFilterVals = effectiveFilters[fKey] ?? []}
    <PopupPortal kind="popover" anchor={filterTriggerEl}>
      <div
        bind:this={filterPopupEl}
        data-svadmin-table-filter-dropdown={fKey}
        role="dialog"
        aria-label={`Filter ${fCol.title ?? fKey}`}
        style={`position:fixed;top:${filterCoords.top}px;left:${filterCoords.left}px;z-index:var(--svadmin-z-index-popup, 1050);`}
        class="min-w-36 rounded-md border border-border bg-popover p-1.5 text-popover-foreground shadow-md"
      >
        {#if fCol.filterDropdown}
          {@render fCol.filterDropdown({
            column: fCol,
            selectedKeys: activeFilterVals,
            setSelectedKeys: (keys) => setColumnFilterKeys(fKey, keys),
            confirm: () => { openFilterKey = null; },
            clearFilters: () => resetColumnFilter(fKey),
            close: () => { openFilterKey = null; },
          })}
        {:else if fCol.filters}
          <div class="max-h-48 overflow-y-auto space-y-1">
            {#each fCol.filters as opt (String(opt.value))}
              {@const checked = activeFilterVals.includes(opt.value)}
              <label class="flex items-center gap-2 rounded-sm px-2 py-1 text-xs hover:bg-muted cursor-pointer">
                <Checkbox {checked} onCheckedChange={() => toggleFilterValue(fKey, opt.value, fCol.filterMultiple !== false)} />
                <span>{opt.text}</span>
              </label>
            {/each}
          </div>
          <div class="mt-1.5 flex items-center justify-between border-t border-border pt-1.5 text-xs">
            <button type="button" class="text-muted-foreground hover:text-foreground cursor-pointer" onclick={() => resetColumnFilter(fKey)}>
              {locale?.filterReset ?? (i18n.t('common.reset', undefined) ?? 'Reset')}
            </button>
            <button type="button" class="font-medium text-primary cursor-pointer" onclick={() => { openFilterKey = null; }}>
              {locale?.filterConfirm ?? (i18n.t('common.confirm', undefined) ?? 'OK')}
            </button>
          </div>
        {/if}
      </div>
    </PopupPortal>
  {/if}

  {#if isPaginationEnabled && resolvedTotal > 0}
    {@const pagCfg = typeof pagination === 'object' ? pagination : {}}
    <div class="mt-3 flex justify-end">
      <ListPagination
        current={clampedPage}
        pageSize={effectivePageSize}
        total={resolvedTotal}
        showTotal={pagCfg.showTotal}
        sizeCanChange={pagCfg.sizeCanChange}
        pageSizeOptions={pagCfg.pageSizeOptions}
        showJumper={pagCfg.showJumper}
        simple={pagCfg.simple}
        hideOnSinglePage={pagCfg.hideOnSinglePage}
        size={paginationSize}
        onChange={(nextPage, nextSize) => {
          const resolvedSize = nextSize ?? effectivePageSize;
          if (pagCfg.current === undefined && pagCfg.page === undefined) internalPage = nextPage;
          if (pagCfg.pageSize === undefined && nextSize !== undefined) internalPageSize = nextSize;
          emitTableChange(nextPage, resolvedSize);
        }}
      />
    </div>
  {/if}
</div>

<style>
  .svadmin-data-table__resize-handle {
    position: absolute;
    inset-block: 0.25rem;
    inset-inline-end: 0;
    width: 6px;
    cursor: col-resize;
    user-select: none;
  }
  .svadmin-data-table__resize-handle:hover {
    background: color-mix(in srgb, var(--primary) 35%, transparent);
  }
  .svadmin-data-table__surface[data-scroll-start='true'] :global([data-sticky-edge='left']) {
    box-shadow: 6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
  .svadmin-data-table__surface[data-scroll-end='true'] :global([data-sticky-edge='right']) {
    box-shadow: -6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
</style>
