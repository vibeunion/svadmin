<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, ChevronRight, RotateCw } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';
  import {
    bindVirtualColumnResize, collectExpandableVirtualRowKeys, flattenVirtualTreeRows,
    persistVirtualColumnWidthsToStorage, readVirtualColumnWidthsFromStorage,
    resolveVirtualSummaryCells, type VirtualTableSummaryProp, type VirtualTreeFlatEntry,
  } from './virtual-table-helpers.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import {
    computeVirtualColumns,
    computeVirtualRange,
    formatGridRangeAsTsv,
    isCellInGridRange,
    moveGridCellFocus,
    type GridCellRange,
  } from '../virtual-window.js';
  import { cn } from '../utils.js';

  export interface VirtualTableColumn {
    key: string;
    label: string;
    width?: string;
    minWidth?: number;
    align?: 'left' | 'center' | 'right';
    fixed?: 'left' | 'right';
    sortable?: boolean;
    resizable?: boolean;
  }

  export interface VirtualTableSortState {
    key: string;
    direction: 'asc' | 'desc';
  }

  interface Props {
    items?: Record<string, unknown>[];
    columns: VirtualTableColumn[];
    itemHeight?: number;
    /** 可选动态行高计算函数；提供时走前缀和 O(log N) 二分检索。 */
    rowHeight?: ((item: Record<string, unknown>, index: number) => number) | undefined;
    height?: number;
    overscan?: number;
    /** 启用横向列虚拟化（50~200+ 超宽列场景），同时保留 sticky 左右冻结列。 */
    columnVirtualization?: boolean | undefined;
    columnOverscan?: number | undefined;
    /** 启用电子表格式方向键/Shift 区域选区与 Ctrl/Cmd+C TSV 复制。 */
    cellNavigation?: boolean | undefined;
    onCellCopy?: ((tsv: string, range: GridCellRange) => void) | undefined;
    rowKey?: string;
    scopeKey?: string | number;
    ariaLabel?: string;
    loading?: boolean;
    error?: string | undefined;
    onRetry?: () => void;
    selectable?: boolean;
    selectedKeys?: (string | number)[];
    onSelectionChange?: (keys: (string | number)[]) => void;
    sort?: VirtualTableSortState | undefined;
    onSortChange?: (sort: VirtualTableSortState | undefined) => void;
    resizableColumns?: boolean;
    /** 列宽拖拽本地持久化存储键（如 'svadmin:orders:col-widths'）。 */
    columnWidthsStorageKey?: string | undefined;
    onColumnResize?: (key: string, width: number) => void;
    /** 树形子节点字段名（默认 'children'）；当行数据包含对象数组时自动启用分层折叠展开。 */
    childrenColumnName?: string | undefined;
    /** `childrenColumnName` 的便捷别名。 */
    childrenKey?: string | undefined;
    expandedRowKeys?: (string | number)[] | undefined;
    defaultExpandedRowKeys?: (string | number)[] | undefined;
    defaultExpandAllRows?: boolean | undefined;
    onExpandedRowsChange?: ((keys: (string | number)[]) => void) | undefined;
    /** 树形层级每级缩进像素（默认 16）。 */
    indentSize?: number | undefined;
    /** 吸底粘性汇总行（支持列键映射对象或聚合函数，与横向虚拟列及冻结列同步滚动）。 */
    summary?: VirtualTableSummaryProp | undefined;
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Table'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Table'>> | undefined;
    rowSnippet?: Snippet<[Record<string, unknown>, number]>;
  }

  let {
    items = [],
    columns,
    itemHeight = 44,
    rowHeight,
    height = 360,
    overscan = 4,
    columnVirtualization = false,
    columnOverscan = 2,
    cellNavigation = false,
    onCellCopy,
    rowKey = 'id',
    scopeKey,
    ariaLabel,
    loading = false,
    error,
    onRetry,
    selectable = false,
    selectedKeys = $bindable([]),
    onSelectionChange,
    sort = $bindable(undefined),
    onSortChange,
    resizableColumns = false,
    columnWidthsStorageKey,
    onColumnResize,
    childrenColumnName = 'children',
    childrenKey,
    expandedRowKeys = $bindable(undefined),
    defaultExpandedRowKeys,
    defaultExpandAllRows = false,
    onExpandedRowsChange,
    indentSize = 16,
    summary,
    class: className = '',
    classNames,
    styles,
    rowSnippet,
  }: Props = $props();

  let scrollTop = $state(0);
  let scrollLeft = $state(0);
  let viewportWidth = $state(960);
  let cellRange = $state<GridCellRange | null>(null);
  let viewport: HTMLDivElement | undefined = $state();
  let headerEl: HTMLDivElement | undefined = $state();
  let summaryEl: HTMLDivElement | undefined = $state();
  let columnWidths = $state<Record<string, number>>({});
  const effectiveChildrenCol = $derived(childrenKey ?? childrenColumnName);
  let lastLoadedWidthKey = '';
  $effect(() => {
    const key = columnWidthsStorageKey ?? '';
    if (!key || key === lastLoadedWidthKey) return;
    lastLoadedWidthKey = key;
    const restored = readVirtualColumnWidthsFromStorage(key);
    if (restored) columnWidths = restored;
  });
  let observedScope = untrack(() => scopeKey);
  const i18n = useTranslation();
  const config = useComponentConfig();

  const SELECT_COL_WIDTH = 44;

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Table',
      props: {
        loading,
        selectable,
        resizableColumns,
        columnVirtualization,
        cellNavigation,
        rowCount: items.length,
        columnCount: columns.length,
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function parseWidthPx(raw: string | undefined, fallback = 140): number {
    if (!raw) return fallback;
    const m = /^(\d+(?:\.\d+)?)px$/i.exec(raw.trim());
    return m ? Number(m[1]) : fallback;
  }

  function effectiveColWidth(col: VirtualTableColumn): string | undefined {
    const custom = columnWidths[col.key];
    if (custom !== undefined) return `${custom}px`;
    return col.width;
  }

  function effectiveColWidthPx(col: VirtualTableColumn): number {
    const custom = columnWidths[col.key];
    if (custom !== undefined) return custom;
    return parseWidthPx(col.width, 140);
  }

  const hasFixedColumns = $derived(columns.some((c) => c.fixed === 'left' || c.fixed === 'right'));
  const useWideLayout = $derived(hasFixedColumns || columnVirtualization);

  const columnIndexMap = $derived.by(() => {
    const map = new Map<string, number>();
    columns.forEach((col, idx) => map.set(col.key, idx));
    return map;
  });

  const colWindow = $derived(
    computeVirtualColumns({
      columns,
      getColumnWidthPx: effectiveColWidthPx,
      scrollLeft,
      viewportWidth,
      enabled: Boolean(columnVirtualization),
      overscan: columnOverscan,
      leadingFixedOffsetPx: selectable ? SELECT_COL_WIDTH : 0,
    }),
  );

  const stickyOffsets = $derived.by(() => {
    const left = new Map<string, number>();
    const right = new Map<string, number>();
    let accLeft = selectable && columns.some((c) => c.fixed === 'left') ? SELECT_COL_WIDTH : 0;
    for (const col of columns) {
      if (col.fixed === 'left') {
        left.set(col.key, accLeft);
        accLeft += effectiveColWidthPx(col);
      }
    }
    let accRight = 0;
    for (let i = columns.length - 1; i >= 0; i -= 1) {
      const col = columns[i];
      if (col && col.fixed === 'right') {
        right.set(col.key, accRight);
        accRight += effectiveColWidthPx(col);
      }
    }
    return { left, right };
  });

  function colStyle(col: VirtualTableColumn, isHeader: boolean): string {
    const w = effectiveColWidth(col);
    const base = w ? `width: ${w}; flex-shrink: 0;` : (useWideLayout ? `width: ${effectiveColWidthPx(col)}px; flex-shrink: 0;` : 'flex: 1; min-width: 0;');
    const slotStyle = isHeader ? anatomy.styles.headerCell : anatomy.styles.cell;
    let layout = base;
    if (col.fixed === 'left') {
      layout = `${base} position: sticky; inset-inline-start: ${stickyOffsets.left.get(col.key) ?? 0}px; z-index: ${isHeader ? 20 : 10};`;
    } else if (col.fixed === 'right') {
      layout = `${base} position: sticky; inset-inline-end: ${stickyOffsets.right.get(col.key) ?? 0}px; z-index: ${isHeader ? 20 : 10};`;
    } else if (isHeader && (resizableColumns || col.resizable)) {
      layout = `${base} position: relative;`;
    }
    return joinInlineStyles(layout, slotStyle) ?? layout;
  }

  function handleScroll(e: Event) {
    const target = e.currentTarget;
    if (target instanceof HTMLElement) {
      scrollTop = target.scrollTop;
      scrollLeft = target.scrollLeft;
      if (target.clientWidth > 0) viewportWidth = target.clientWidth;
      if (headerEl && headerEl.scrollLeft !== target.scrollLeft) {
        headerEl.scrollLeft = target.scrollLeft;
      }
      if (summaryEl && summaryEl.scrollLeft !== target.scrollLeft) {
        summaryEl.scrollLeft = target.scrollLeft;
      }
    }
  }

  function handleViewportClick(event: MouseEvent): void {
    if (!cellNavigation) return;
    const target = event.target instanceof Element ? event.target : null;
    const cellEl = target?.closest<HTMLElement>('[data-virtual-cell]');
    const rowEl = cellEl?.closest<HTMLElement>('[data-virtual-row-index]');
    const colKey = cellEl?.getAttribute('data-virtual-cell');
    const rowIndexAttr = rowEl?.getAttribute('data-virtual-row-index');
    if (!colKey || rowIndexAttr === null || rowIndexAttr === undefined) return;
    const rowIndex = Number.parseInt(rowIndexAttr, 10);
    if (!Number.isFinite(rowIndex)) return;
    const colIndex = columnIndexMap.get(colKey) ?? 0;
    const coord = { rowIndex, colIndex };
    cellRange = event.shiftKey && cellRange
      ? { anchor: cellRange.anchor, focus: coord }
      : { anchor: coord, focus: coord };
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (cellNavigation && available && sortedEntries.length > 0 && columns.length > 0) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'c') {
        const activeRange = cellRange ?? { anchor: { rowIndex: 0, colIndex: 0 }, focus: { rowIndex: 0, colIndex: 0 } };
        const tsv = formatGridRangeAsTsv(
          sortedEntries.map((entry) => entry.item),
          columns.map((c) => c.key),
          activeRange,
        );
        event.preventDefault();
        onCellCopy?.(tsv, activeRange);
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText(tsv).catch(() => undefined);
        }
        return;
      }
      if (!event.altKey && !event.metaKey && !event.ctrlKey) {
        const current = cellRange?.focus ?? { rowIndex: 0, colIndex: 0 };
        const pageRows = Math.max(1, Math.floor(normalizedHeight / normalizedItemHeight));
        const moved = moveGridCellFocus(current, event.key, sortedEntries.length, columns.length, pageRows);
        if (moved) {
          event.preventDefault();
          cellRange = event.shiftKey && cellRange
            ? { anchor: cellRange.anchor, focus: moved }
            : { anchor: moved, focus: moved };
          const approxTop = moved.rowIndex * normalizedItemHeight;
          const approxBottom = approxTop + normalizedItemHeight;
          if (approxTop < boundedScrollTop) {
            scrollTop = approxTop;
          } else if (approxBottom > boundedScrollTop + normalizedHeight) {
            scrollTop = Math.min(Math.max(0, totalHeight - normalizedHeight), approxBottom - normalizedHeight);
          }
          return;
        }
      }
    }

    if (event.target !== event.currentTarget || event.altKey || event.metaKey || event.ctrlKey) return;
    let next: number;
    switch (event.key) {
      case 'ArrowDown': next = boundedScrollTop + normalizedItemHeight; break;
      case 'ArrowUp': next = boundedScrollTop - normalizedItemHeight; break;
      case 'PageDown': next = boundedScrollTop + normalizedHeight; break;
      case 'PageUp': next = boundedScrollTop - normalizedHeight; break;
      case 'Home': next = 0; break;
      case 'End': next = totalHeight - normalizedHeight; break;
      default: return;
    }
    event.preventDefault();
    scrollTop = Math.min(Math.max(0, next), Math.max(0, totalHeight - normalizedHeight));
  }

  function toggleSort(col: VirtualTableColumn): void {
    if (!col.sortable) return;
    const next: VirtualTableSortState | undefined = !sort || sort.key !== col.key
      ? { key: col.key, direction: 'asc' }
      : sort.direction === 'asc'
        ? { key: col.key, direction: 'desc' }
        : undefined;
    sort = next;
    onSortChange?.(next);
  }

  function startColumnResize(event: PointerEvent | MouseEvent, col: VirtualTableColumn): void {
    const headerCell = (event.currentTarget as HTMLElement).parentElement;
    const measured = headerCell ? headerCell.getBoundingClientRect().width : 0;
    const startWidth = columnWidths[col.key] ?? (measured > 0 ? Math.round(measured) : effectiveColWidthPx(col));
    bindVirtualColumnResize(event, {
      startWidth,
      minWidth: col.minWidth ?? 60,
      onWidth: (nextWidth) => { columnWidths = { ...columnWidths, [col.key]: nextWidth }; },
      onEnd: () => { persistVirtualColumnWidthsToStorage(columnWidthsStorageKey, columnWidths); const finalW = columnWidths[col.key]; if (finalW !== undefined) onColumnResize?.(col.key, finalW); },
    });
  }

  function resetColumnWidth(col: VirtualTableColumn): void {
    if (col.key in columnWidths) {
      const { [col.key]: _drop, ...rest } = columnWidths;
      columnWidths = rest;
      persistVirtualColumnWidthsToStorage(columnWidthsStorageKey, rest);
    }
  }

  // 固定高度窗口有明确尺寸上限，防止异常配置退化成全量 DOM。
  const normalizedItemHeight = $derived(Number.isFinite(itemHeight) && itemHeight > 0
    ? Math.min(1000, Math.max(16, Math.floor(itemHeight))) : 44);
  const normalizedHeight = $derived(Number.isFinite(height) && height > 0
    ? Math.min(4000, Math.max(16, Math.floor(height))) : 360);
  const normalizedOverscan = $derived(Number.isFinite(overscan) && overscan >= 0
    ? Math.min(100, Math.floor(overscan)) : 4);
  let internalExpandedKeys = $state<(string | number)[]>(
    untrack(() =>
      expandedRowKeys !== undefined
        ? []
        : defaultExpandAllRows && effectiveChildrenCol
          ? collectExpandableVirtualRowKeys(items, rowKey, effectiveChildrenCol)
          : defaultExpandedRowKeys
            ? [...defaultExpandedRowKeys]
            : [],
    ),
  );

  const activeExpandedKeys = $derived(expandedRowKeys !== undefined ? expandedRowKeys : internalExpandedKeys);
  const expandedKeySet = $derived(new Set<string | number>(activeExpandedKeys));
  const sortableKeySet = $derived(new Set(columns.filter((c) => c.sortable).map((c) => c.key)));

  function toggleExpandRow(id: string | number, event: MouseEvent): void {
    event.stopPropagation();
    const next = expandedKeySet.has(id)
      ? activeExpandedKeys.filter((k) => k !== id)
      : [...activeExpandedKeys, id];
    if (expandedRowKeys !== undefined) {
      expandedRowKeys = next;
    } else {
      internalExpandedKeys = next;
    }
    onExpandedRowsChange?.(next);
  }

  const flattenedTree = $derived(
    flattenVirtualTreeRows({
      items,
      rowKey,
      childrenColumnName: effectiveChildrenCol,
      expandedKeySet,
      sort,
      sortableKeys: sortableKeySet,
    }),
  );
  const displayError = $derived(error || (flattenedTree.hasInvalidKeys ? i18n.t('virtualTable.invalidKeys') : ''));
  const available = $derived(!loading && !displayError);
  const sortedEntries = $derived(flattenedTree.entries);
  const summaryCells = $derived(available ? resolveVirtualSummaryCells(summary, items) : null);

  const selectedSet = $derived(new Set(selectedKeys));
  const allRowIds = $derived(sortedEntries.map((entry) => entry.rawId));
  const allSelected = $derived(allRowIds.length > 0 && allRowIds.every((id) => selectedSet.has(id)));
  const someSelected = $derived(!allSelected && allRowIds.some((id) => selectedSet.has(id)));

  function toggleSelectAll(): void {
    const next = allSelected ? [] : [...allRowIds];
    selectedKeys = next;
    onSelectionChange?.(next);
  }

  function toggleSelectRow(id: string | number): void {
    const next = selectedSet.has(id)
      ? selectedKeys.filter((k) => k !== id)
      : [...selectedKeys, id];
    selectedKeys = next;
    onSelectionChange?.(next);
  }

  const rowWindow = $derived.by(() => {
    if (!available || sortedEntries.length === 0) {
      return { totalSize: 0, startIndex: 0, endIndex: 0, beforeSpacer: 0, afterSpacer: 0, items: [] };
    }
    return computeVirtualRange({
      count: sortedEntries.length,
      scrollOffset: Number.isFinite(scrollTop) ? scrollTop : 0,
      viewportSize: normalizedHeight,
      defaultItemSize: normalizedItemHeight,
      overscan: normalizedOverscan,
      getItemSize: rowHeight
        ? (idx) => {
            const entry = sortedEntries[idx];
            return entry ? rowHeight(entry.item, idx) : normalizedItemHeight;
          }
        : undefined,
    });
  });

  const totalHeight = $derived(rowWindow.totalSize);
  const boundedScrollTop = $derived(Math.min(
    Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0),
    Math.max(0, totalHeight - normalizedHeight),
  ));

  const visibleSlice = $derived(
    rowWindow.items.map((vItem) => {
      const entry = sortedEntries[vItem.index];
      return {
        entry,
        item: entry?.item ?? {},
        rawId: entry?.rawId ?? vItem.index,
        depth: entry?.depth ?? 0,
        hasChildren: entry?.hasChildren ?? false,
        expanded: entry?.expanded ?? false,
        index: vItem.index,
        top: vItem.start,
        size: vItem.size,
        key: entry?.key ?? `index:${vItem.index}`,
      };
    }),
  );

  $effect(() => {
    if (!viewport || typeof ResizeObserver === 'undefined') return;
    if (viewport.clientWidth > 0) viewportWidth = viewport.clientWidth;
    const ro = new ResizeObserver(() => {
      if (viewport && viewport.clientWidth > 0) viewportWidth = viewport.clientWidth;
    });
    ro.observe(viewport);
    return () => ro.disconnect();
  });

  $effect.pre(() => {
    if (scopeKey !== observedScope) {
      observedScope = scopeKey;
      scrollTop = 0;
      scrollLeft = 0;
      cellRange = null;
      if (viewport) {
        viewport.scrollTop = 0;
        viewport.scrollLeft = 0;
      }
    }
  });
  $effect(() => {
    const top = boundedScrollTop;
    if (viewport && viewport.scrollTop !== top) viewport.scrollTop = top;
    if (scrollTop !== top) scrollTop = top;
  });
  let scrollStartEdge = $state(false);
  let scrollEndEdge = $state(false);
  $effect(() => observeHorizontalScrollEdges(viewport, (start, end) => {
    scrollStartEdge = start;
    scrollEndEdge = end;
  }));
</script>

{#snippet renderHeaderCol(col: VirtualTableColumn)}
  {@const activeDir = sort?.key === col.key ? sort.direction : undefined}
  <div
    role="columnheader"
    data-virtual-col={col.key}
    data-fixed={col.fixed}
    aria-sort={col.sortable ? (activeDir === 'asc' ? 'ascending' : activeDir === 'desc' ? 'descending' : 'none') : undefined}
    style={colStyle(col, true)}
    class={cn(
      'truncate px-2 flex items-center gap-1 h-full',
      col.fixed && 'bg-muted',
      col.align === 'right' ? 'justify-end text-right' : col.align === 'left' ? 'justify-start text-left' : col.align === 'center' ? 'justify-center text-center' : 'text-start',
      anatomy.classes.headerCell,
    )}
  >
    {#if col.sortable}
      <button
        type="button"
        data-virtual-sort={col.key}
        class="inline-flex items-center gap-1 font-semibold hover:text-foreground focus-visible:outline-none truncate"
        onclick={() => toggleSort(col)}
      >
        <span class="truncate">{col.label}</span>
        {#if activeDir === 'asc'}
          <ArrowUp class="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {:else if activeDir === 'desc'}
          <ArrowDown class="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
        {:else}
          <ArrowUpDown class="h-3.5 w-3.5 shrink-0 opacity-45" aria-hidden="true" />
        {/if}
      </button>
    {:else}
      <span class="truncate">{col.label}</span>
    {/if}
    {#if resizableColumns || col.resizable}
      <button
        type="button"
        data-virtual-resize={col.key}
        aria-label={componentText(i18n, i18n.locale, 'table.resizeColumn')}
        class="absolute inset-y-1 end-0 w-1.5 cursor-col-resize rounded hover:bg-primary/40"
        onpointerdown={(e) => startColumnResize(e, col)}
        ondblclick={() => resetColumnWidth(col)}
      ></button>
    {/if}
  </div>
{/snippet}

{#snippet renderBodyCell(col: VirtualTableColumn, item: Record<string, unknown>, rowIndex: number, treeMeta?: VirtualTreeFlatEntry)}
  {@const colIdx = columnIndexMap.get(col.key) ?? 0}
  {@const inRange = cellNavigation && isCellInGridRange(cellRange, rowIndex, colIdx)}
  {@const isFocused = cellNavigation && cellRange?.focus.rowIndex === rowIndex && cellRange?.focus.colIndex === colIdx}
  {@const isTreeCol = colIdx === 0 && treeMeta !== undefined && (treeMeta.depth > 0 || treeMeta.hasChildren)}
  <div
    role="cell"
    data-virtual-cell={col.key}
    data-fixed={col.fixed}
    data-cell-selected={inRange ? 'true' : undefined}
    data-cell-focused={isFocused ? 'true' : undefined}
    style={joinInlineStyles(colStyle(col, false), isTreeCol ? `padding-inline-start: calc(0.5rem + ${treeMeta.depth * Math.max(8, indentSize)}px)` : undefined)}
    class={cn(
      'truncate px-2 font-medium text-foreground h-full flex items-center gap-1',
      col.fixed && 'bg-card',
      col.align === 'right' ? 'justify-end text-right' : col.align === 'left' ? 'justify-start text-left' : col.align === 'center' ? 'justify-center text-center' : 'text-start',
      inRange && 'bg-primary/10',
      isFocused && 'ring-1 ring-inset ring-primary',
      anatomy.classes.cell,
    )}
  >
    {#if colIdx === 0 && treeMeta?.hasChildren}
      <button
        type="button"
        data-virtual-tree-toggle={String(treeMeta.rawId)}
        aria-expanded={treeMeta.expanded}
        aria-label={treeMeta.expanded ? 'Collapse row' : 'Expand row'}
        class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground"
        onclick={(e) => toggleExpandRow(treeMeta.rawId, e)}
      >
        {#if treeMeta.expanded}
          <ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />
        {:else}
          <ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />
        {/if}
      </button>
    {:else if isTreeCol}
      <span class="inline-block w-4 shrink-0" aria-hidden="true"></span>
    {/if}
    <span class="truncate">{item[col.key] ?? '—'}</span>
  </div>
{/snippet}

{#snippet renderSummaryCol(col: VirtualTableColumn, cells: Readonly<Record<string, string | number>>)}
  <div
    role="cell"
    data-virtual-summary-cell={col.key}
    data-fixed={col.fixed}
    style={colStyle(col, false)}
    class={cn(
      'truncate px-2 font-semibold text-foreground h-full flex items-center bg-muted/35',
      col.fixed && 'bg-muted',
      col.align === 'right' ? 'justify-end text-right' : col.align === 'left' ? 'justify-start text-left' : col.align === 'center' ? 'justify-center text-center' : 'text-start',
    )}
  >
    <span class="truncate">{cells[col.key] ?? ''}</span>
  </div>
{/snippet}

<div
  role="table"
  aria-label={ariaLabel ?? i18n.t('virtualTable.label')}
  aria-rowcount={(available ? sortedEntries.length : 0) + 1}
  aria-colcount={columns.length + (selectable ? 1 : 0)}
  aria-busy={loading}
  data-column-virtualized={columnVirtualization ? 'true' : undefined}
  data-cell-navigation={cellNavigation ? 'true' : undefined}
  style={anatomy.styles.root}
  class={cn('svadmin-virtual-table w-full rounded-md max-[26.25rem]:rounded-[var(--radius-sm)] border border-border bg-card shadow-xs overflow-hidden flex flex-col text-xs', anatomy.classes.root, className)}
>
  <!-- Sticky Header -->
  <div bind:this={headerEl} style={anatomy.styles.header} class={cn('overflow-hidden border-b border-border/80 bg-muted/40 shrink-0', anatomy.classes.header)}>
    <div role="row" aria-rowindex="1" class={cn('font-semibold text-muted-foreground flex items-center h-10 px-4 select-none', useWideLayout && 'min-w-max')}>
      {#if selectable}
        <div
          role="columnheader"
          data-virtual-select-header
          style="width: {SELECT_COL_WIDTH}px; flex-shrink: 0;{columns.some((c) => c.fixed === 'left') ? ' position: sticky; inset-inline-start: 0px; z-index: 20;' : ''}"
          class="flex items-center justify-center bg-muted/40"
        >
          <Checkbox
            aria-label={i18n.t('common.selectAllOnPage')}
            checked={allSelected}
            indeterminate={someSelected}
            onCheckedChange={toggleSelectAll}
          />
        </div>
      {/if}
      {#if columnVirtualization}
        {#each colWindow.pinnedLeft as col (col.key)}{@render renderHeaderCol(col)}{/each}
        {#if colWindow.leftSpacerPx > 0}
          <div role="presentation" aria-hidden="true" data-virtual-col-spacer="left" style="width: {colWindow.leftSpacerPx}px; flex-shrink: 0;"></div>
        {/if}
        {#each colWindow.visibleCenter as col (col.key)}{@render renderHeaderCol(col)}{/each}
        {#if colWindow.rightSpacerPx > 0}
          <div role="presentation" aria-hidden="true" data-virtual-col-spacer="right" style="width: {colWindow.rightSpacerPx}px; flex-shrink: 0;"></div>
        {/if}
        {#each colWindow.pinnedRight as col (col.key)}{@render renderHeaderCol(col)}{/each}
      {:else}
        {#each columns as col (col.key)}{@render renderHeaderCol(col)}{/each}
      {/if}
    </div>
  </div>

  <!-- Virtual Scroll Viewport -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={viewport}
    role="region"
    tabindex="0"
    aria-label={ariaLabel ?? i18n.t('virtualTable.label')}
    data-testid="virtual-table-viewport"
    data-scroll-start-edge={scrollStartEdge ? 'true' : undefined}
    data-scroll-end-edge={scrollEndEdge ? 'true' : undefined}
    class={cn('svadmin-virtual-table__viewport svadmin-sticky-scroll-host [&_thead]:print:table-header-group print:overflow-visible print:max-h-none print:h-auto relative w-full max-[26.25rem]:min-h-32 touch-pan-y overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] data-[scroll-start-edge=true]:[&_:is([data-fixed=left],[data-sticky-edge=left])]:shadow-[6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)] data-[scroll-end-edge=true]:[&_:is([data-fixed=right],[data-sticky-edge=right])]:shadow-[-6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)]', anatomy.classes.viewport)}
    style={joinInlineStyles(`height: ${normalizedHeight}px; min-height: 0; flex-shrink: 0; overflow: auto`, anatomy.styles.viewport)}
    onscroll={handleScroll}
    onkeydown={handleKeydown}
    onclick={handleViewportClick}
  >
    <div
      role="rowgroup"
      class={cn(useWideLayout && 'min-w-max', anatomy.classes.body)}
      style={joinInlineStyles(`height: ${totalHeight}px; width: ${columnVirtualization ? `${colWindow.totalWidthPx}px` : '100%'}; position: relative`, anatomy.styles.body)}
    >
      {#key scopeKey}
      {#each visibleSlice as { entry, item, rawId, depth, hasChildren, expanded, index, top, size, key } (key)}
        {@const rowSelected = selectable && selectedSet.has(rawId)}
        <div
          role="row"
          aria-rowindex={index + 2}
          aria-level={depth > 0 || hasChildren ? depth + 1 : undefined}
          aria-expanded={hasChildren ? expanded : undefined}
          data-virtual-row-index={index}
          data-tree-depth={depth > 0 || hasChildren ? depth : undefined}
          data-selected={rowSelected ? 'true' : undefined}
          class={cn(
            'absolute start-0 end-0 flex items-center px-4 border-b border-border/40 transition-colors',
            rowSelected ? 'bg-primary/5' : 'hover:bg-muted/30',
            useWideLayout && 'min-w-max',
            anatomy.classes.row,
          )}
          style={joinInlineStyles(`top: ${top}px; height: ${size}px; overflow: hidden`, anatomy.styles.row)}
        >
          {#if rowSnippet}
            {@render rowSnippet(item, index)}
          {:else}
            {#if selectable}
              <div
                role="cell"
                style="width: {SELECT_COL_WIDTH}px; flex-shrink: 0;{columns.some((c) => c.fixed === 'left') ? ' position: sticky; inset-inline-start: 0px; z-index: 10;' : ''}"
                class="flex items-center justify-center bg-card"
              >
                <Checkbox
                  aria-label={i18n.t('common.selectRow', { id: String(rawId) })}
                  checked={rowSelected}
                  onCheckedChange={() => toggleSelectRow(rawId)}
                />
              </div>
            {/if}
            {#if columnVirtualization}
              {#each colWindow.pinnedLeft as col (col.key)}{@render renderBodyCell(col, item, index, entry)}{/each}
              {#if colWindow.leftSpacerPx > 0}
                <div role="presentation" aria-hidden="true" data-virtual-col-spacer="left" style="width: {colWindow.leftSpacerPx}px; flex-shrink: 0;"></div>
              {/if}
              {#each colWindow.visibleCenter as col (col.key)}{@render renderBodyCell(col, item, index, entry)}{/each}
              {#if colWindow.rightSpacerPx > 0}
                <div role="presentation" aria-hidden="true" data-virtual-col-spacer="right" style="width: {colWindow.rightSpacerPx}px; flex-shrink: 0;"></div>
              {/if}
              {#each colWindow.pinnedRight as col (col.key)}{@render renderBodyCell(col, item, index, entry)}{/each}
            {:else}
              {#each columns as col (col.key)}{@render renderBodyCell(col, item, index, entry)}{/each}
            {/if}
          {/if}
        </div>
      {/each}
      {/key}
    </div>
    {#if loading}
      <div role="status">{i18n.t('common.loading')}</div>
    {:else if displayError}
      <div role="alert">{displayError}</div>
      {#if error && onRetry}
        <Button type="button" variant="ghost" size="sm" onclick={onRetry}>
          <RotateCw aria-hidden="true" />{i18n.t('common.retry')}
        </Button>
      {/if}
    {:else if items.length === 0}
      <div role="status">{i18n.t('common.noData')}</div>
    {/if}
  </div>

  {#if summaryCells}
    <div
      bind:this={summaryEl}
      data-testid="virtual-table-summary"
      class="overflow-hidden border-t border-border/80 bg-muted/35 shrink-0"
    >
      <div
        role="row"
        data-testid="virtual-table-summary-row"
        class={cn('font-semibold text-foreground flex items-center h-9 px-4 select-none', useWideLayout && 'min-w-max')}
      >
        {#if selectable}
          <div
            role="cell"
            style="width: {SELECT_COL_WIDTH}px; flex-shrink: 0;{columns.some((c) => c.fixed === 'left') ? ' position: sticky; inset-inline-start: 0px; z-index: 10;' : ''}"
            class="flex items-center justify-center bg-muted/35"
          ></div>
        {/if}
        {#if columnVirtualization}
          {#each colWindow.pinnedLeft as col (col.key)}{@render renderSummaryCol(col, summaryCells)}{/each}
          {#if colWindow.leftSpacerPx > 0}
            <div role="presentation" aria-hidden="true" data-virtual-col-spacer="left" style="width: {colWindow.leftSpacerPx}px; flex-shrink: 0;"></div>
          {/if}
          {#each colWindow.visibleCenter as col (col.key)}{@render renderSummaryCol(col, summaryCells)}{/each}
          {#if colWindow.rightSpacerPx > 0}
            <div role="presentation" aria-hidden="true" data-virtual-col-spacer="right" style="width: {colWindow.rightSpacerPx}px; flex-shrink: 0;"></div>
          {/if}
          {#each colWindow.pinnedRight as col (col.key)}{@render renderSummaryCol(col, summaryCells)}{/each}
        {:else}
          {#each columns as col (col.key)}{@render renderSummaryCol(col, summaryCells)}{/each}
        {/if}
      </div>
    </div>
  {/if}

  <!-- Footer Info -->
  <div
    style={anatomy.styles.footer}
    class={cn('flex items-center justify-between px-4 py-2 border-t border-border/60 bg-muted/20 text-[11px] text-muted-foreground shrink-0', anatomy.classes.footer)}
  >
    <span>{i18n.t('virtualTable.totalRows', { count: String(available ? sortedEntries.length : 0) })}</span>
  </div>
</div>
