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
    DataTableSummaryCell,
    DataTableSummaryColumn,
  } from './data-table-helpers.js';
</script>

<script lang="ts" generics="T extends Record<string, unknown> = Record<string, unknown>">
  import { untrack } from 'svelte';
  import type {
    DataTableColumn,
    DataTablePaginationConfig,
    DataTableProps,
    DataTableSize,
    DataTableSorterState,
    DataTableSortOrder,
  } from './data-table-helpers.js';
  import { ChevronDown, ChevronRight } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import * as TableUI from './ui/table/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import ListPagination from './ListPagination.svelte';
  import DataTableFilterPopover from './DataTableFilterPopover.svelte';
  import DataTableHeader from './DataTableHeader.svelte';
  import Spin from './Spin.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveSizeToken, useComponentConfig, useRenderEmpty } from './component-config.js';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';
  import {
    applyDataTableFilters,
    applyDataTableSort,
    beginColumnResize,
    buildHeaderRows,
    collectExpandableRowKeys,
    computeKeyboardResizeWidth,
    computeLeafStickyMeta,
    computeVirtualWindow,
    flattenAllTreeRecords,
    flattenLeafColumns,
    flattenTreeData,
    getDataTableColumnKey,
    getDataTableRowKey,
    hasAnyTreeChildren,
    readDataTableCellValue,
    resolveCellMerge,
    resolveDataTableSummaryCells,
    type TreeFlatRow,
  } from './data-table-helpers.js';

  let {
    columns = [],
    data,
    dataSource,
    rowKey = 'id',
    loading = false,
    bordered = false,
    stripe = false,
    hover = true,
    size: sizeProp,
    pagination: paginationProp,
    rowSelection,
    expandable,
    childrenColumnName = 'children',
    indentSize = 16,
    resizable: resizableProp,
    virtual = false,
    virtualHeight,
    rowHeight = 44,
    spanMethod,
    scroll,
    showHeader = true,
    locale,
    empty,
    summary,
    summaryColumns,
    rowClass,
    onRow,
    onChange,
    onchange,
    class: className = '',
  }: DataTableProps<T> = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const tableDefaults = $derived(config.componentDefaults['Table'] ?? {});
  const size = $derived.by((): DataTableSize => {
    if (sizeProp !== undefined) return sizeProp;
    if (tableDefaults.density === 'compact') return 'small';
    if (tableDefaults.density === 'comfortable') return 'large';
    return resolveSizeToken(undefined, config);
  });
  const resizable = $derived(resizableProp ?? tableDefaults.resizableColumns ?? false);
  const pagination = $derived<false | DataTablePaginationConfig | undefined>(
    paginationProp !== undefined
      ? paginationProp
      : config.tablePagination === false
        ? false
        : (Object.keys(config.tablePagination).length > 0 ? { ...config.tablePagination } : undefined),
  );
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
  let resizedWidths = $state<Record<string, number>>({});
  let surfaceEl = $state<HTMLDivElement | null>(null);
  let scrollStart = $state(false);
  let scrollEnd = $state(false);
  let virtualScrollTop = $state(0);
  let virtualRowHeights = $state<Record<string, number>>({});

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
  const virtualWindow = $derived(
    computeVirtualWindow(displayRows, virtual, virtualScrollTop, effectiveVirtualHeight, effectiveRowHeight, (flatRow) => {
      const exp = Boolean(expandable?.expandedRowRender && activeExpandedSet.has(flatRow.key));
      const cacheKey = `${String(flatRow.key)}:${exp ? '1' : '0'}`;
      return virtualRowHeights[cacheKey] ?? (effectiveRowHeight + (exp ? Math.max(80, effectiveRowHeight * 2) : 0));
    }),
  );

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

  const uid = $props.id();
  const radioGroupName = `svadmin-data-table-radio-${uid}`;

  function commitSelection(nextKeys: (string | number)[]): void {
    if (rowSelection?.selectedRowKeys === undefined) internalSelectedKeys = nextKeys;
    const nextSet = new Set(nextKeys);
    const allSearchableRows = flattenAllTreeRecords(rawRows, hasTreeData, childrenColumnName);
    const selectedRows = allSearchableRows.filter((record, idx) => nextSet.has(getRowKey(record, idx)));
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

  const expandablePageEntries = $derived(
    pagedRows
      .map((record, idx) => ({ record, key: getRowKey(record, idx) }))
      .filter(({ record }) => (expandable?.rowExpandable ? expandable.rowExpandable(record) : true)),
  );
  const allPageRowsExpanded = $derived(
    expandablePageEntries.length > 0 && expandablePageEntries.every(({ key }) => activeExpandedSet.has(key)),
  );

  function toggleExpandRow(record: T, key: string | number): void {
    const isExpanded = activeExpandedSet.has(key);
    const next = isExpanded ? activeExpandedKeys.filter((k) => k !== key) : [...activeExpandedKeys, key];
    if (expandable?.expandedRowKeys === undefined) internalExpandedKeys = next;
    expandable?.onExpand?.(!isExpanded, record);
    expandable?.onExpandedRowsChange?.(next);
  }

  function toggleExpandAllRows(): void {
    if (expandablePageEntries.length === 0) return;
    const pageKeySet = new Set(expandablePageEntries.map((e) => e.key));
    const nextExpand = !allPageRowsExpanded;
    const next = nextExpand
      ? [...activeExpandedKeys, ...expandablePageEntries.map((e) => e.key).filter((k) => !activeExpandedSet.has(k))]
      : activeExpandedKeys.filter((k) => !pageKeySet.has(k));
    if (expandable?.expandedRowKeys === undefined) internalExpandedKeys = next;
    expandable?.onExpandAll?.(nextExpand, nextExpand ? expandablePageEntries.map((e) => e.record) : []);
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

  function handleColumnResizeKeydown(event: KeyboardEvent, col: DataTableColumn<T>, colKey: string): void {
    const cur = resizedWidths[colKey];
    const next = computeKeyboardResizeWidth(event, {
      ...(cur !== undefined ? { currentWidth: cur } : {}),
      ...(col.width !== undefined ? { colWidth: col.width } : {}),
      ...(col.minWidth !== undefined ? { minWidth: col.minWidth } : {}),
      ...(col.maxWidth !== undefined ? { maxWidth: col.maxWidth } : {}),
    });
    if (next !== null) resizedWidths = { ...resizedWidths, [colKey]: next };
  }

  $effect(() => {
    if (!surfaceEl) return;
    return observeHorizontalScrollEdges(surfaceEl, (start, end) => {
      scrollStart = start;
      scrollEnd = end;
    });
  });

  $effect(() => {
    if (!virtual || !surfaceEl) return;
    void virtualWindow.rows;
    void activeExpandedSet;
    const rows = surfaceEl.querySelectorAll<HTMLTableRowElement>('tr[data-row-key]');
    untrack(() => {
      let changed = false;
      const next = { ...virtualRowHeights };
      for (const tr of rows) {
        const keyAttr = tr.dataset['rowKey'];
        if (!keyAttr) continue;
        const mainH = tr.getBoundingClientRect().height;
        const nextEl = tr.nextElementSibling as HTMLElement | null;
        const hasExpanded = nextEl?.dataset['expandedFor'] === keyAttr;
        const expH = hasExpanded ? nextEl.getBoundingClientRect().height : 0;
        const totalH = Math.round(mainH + expH);
        if (totalH > 0) {
          const cacheKey = `${keyAttr}:${hasExpanded ? '1' : '0'}`;
          if (Math.abs((next[cacheKey] ?? 0) - totalH) >= 1) {
            next[cacheKey] = totalH;
            changed = true;
          }
        }
      }
      if (changed) virtualRowHeights = next;
    });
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
          <DataTableHeader
            {headerRows}
            {leafColumns}
            {stickyMeta}
            {hasDetailExpandCol}
            showExpandAll={Boolean(expandable?.showExpandAll)}
            allRowsExpanded={allPageRowsExpanded}
            expandableRowCount={expandablePageEntries.length}
            onToggleExpandAll={toggleExpandAllRows}
            {hasCellBorder}
            stickyHeader={Boolean(scroll?.y || virtual)}
            {rowSelection}
            {allPageChecked}
            {somePageChecked}
            selectableCount={selectablePageRows.length}
            {sortState}
            {effectiveFilters}
            {openFilterKey}
            {resizable}
            {resizedWidths}
            onSelectAll={handleSelectAll}
            onToggleSort={toggleSort}
            onToggleFilterPopup={(colKey, triggerEl) => {
              if (openFilterKey === colKey) {
                openFilterKey = null;
              } else {
                filterTriggerEl = triggerEl;
                openFilterKey = colKey;
              }
            }}
            onStartResize={startColumnResize}
            onResizeKeydown={handleColumnResizeKeydown}
          />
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
              style={virtual ? `min-height:${effectiveRowHeight}px;` : undefined}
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
                      {#if isExpanded}<ChevronDown class="size-3.5" aria-hidden="true" />{:else}<ChevronRight class="size-3.5 rtl:rotate-180" aria-hidden="true" />{/if}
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
                      name={radioGroupName}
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
                    title={col.ellipsis && (typeof cellVal === 'string' || typeof cellVal === 'number') ? String(cellVal) : undefined}
                    style={[leafMeta?.style, cellMerge.style].filter(Boolean).join('') || undefined}
                    class={cn(
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-end',
                      col.ellipsis && 'max-w-0 truncate',
                      size === 'mini' && 'py-[2px] px-2 text-xs',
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
                            {#if flatRow.isExpanded}<ChevronDown class="size-3.5" aria-hidden="true" />{:else}<ChevronRight class="size-3.5 rtl:rotate-180" aria-hidden="true" />{/if}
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
              <TableUI.Row data-expanded-for={String(rKey)} class="svadmin-data-table__expanded-row bg-muted/20">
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
                {:else if typeof empty === 'string'}
                  {empty}
                {:else if locale?.emptyText}
                  {locale.emptyText}
                {:else if renderEmpty}
                  {@render renderEmpty()}
                {:else}
                  {i18n.t('common.noData', undefined) ?? 'No data'}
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
        {:else if summaryColumns && summaryColumns.length > 0}
          {@const summaryCells = resolveDataTableSummaryCells(summaryColumns, leafColumns, stickyMeta, pagedRows, { hasDetailExpandCol, hasSelectionCol: Boolean(rowSelection), selectionFixed: rowSelection?.fixed })}
          <TableUI.Footer class="bg-muted/30 font-medium">
            <TableUI.Row data-svadmin-summary-columns>
              {#each summaryCells as cell (cell.key)}
                <TableUI.Cell
                  colspan={cell.colSpan}
                  sticky={cell.sticky}
                  data-sticky-edge={cell.edge}
                  style={cell.style}
                  class={cn(cell.align === 'center' && 'text-center', cell.align === 'right' && 'text-end', hasCellBorder && 'border-e border-border last:border-e-0')}
                >
                  {cell.text}
                </TableUI.Cell>
              {/each}
            </TableUI.Row>
          </TableUI.Footer>
        {/if}
      </TableUI.Root>
    </div>
  </Spin>

  {#if activeFilterColMeta}
    <DataTableFilterPopover
      col={activeFilterColMeta.col}
      colKey={activeFilterColMeta.colKey}
      anchorEl={filterTriggerEl}
      activeFilterVals={effectiveFilters[activeFilterColMeta.colKey] ?? []}
      {locale}
      resetLabel={i18n.t('common.reset', undefined) ?? 'Reset'}
      confirmLabel={i18n.t('common.confirm', undefined) ?? 'OK'}
      onSetFilterKeys={setColumnFilterKeys}
      onToggleFilterValue={toggleFilterValue}
      onResetFilter={resetColumnFilter}
      onClose={() => { openFilterKey = null; }}
    />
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
  .svadmin-data-table__resize-handle:hover,
  .svadmin-data-table__resize-handle:focus-visible {
    background: color-mix(in srgb, var(--primary) 35%, transparent);
    outline: var(--svadmin-focus-width, 2px) solid var(--ring);
    outline-offset: -1px;
  }
  .svadmin-data-table__surface[data-scroll-start='true'] :global([data-sticky-edge='left']) {
    box-shadow: 6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
  .svadmin-data-table__surface[data-scroll-end='true'] :global([data-sticky-edge='right']) {
    box-shadow: -6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
  :global([dir='rtl']) .svadmin-data-table__surface[data-scroll-start='true'] :global([data-sticky-edge='left']) {
    box-shadow: -6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
  :global([dir='rtl']) .svadmin-data-table__surface[data-scroll-end='true'] :global([data-sticky-edge='right']) {
    box-shadow: 6px 0 8px -4px color-mix(in srgb, var(--foreground) 12%, transparent);
  }
</style>
