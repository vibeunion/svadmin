<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowDown, ArrowUp, ArrowUpDown, RotateCw } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { componentText } from './component-messages.js';
  import { cn } from '../utils.js';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';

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
    height?: number;
    overscan?: number;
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
    onColumnResize?: (key: string, width: number) => void;
    class?: string;
    rowSnippet?: Snippet<[Record<string, unknown>, number]>;
  }

  let {
    items = [],
    columns,
    itemHeight = 44,
    height = 360,
    overscan = 4,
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
    onColumnResize,
    class: className = '',
    rowSnippet,
  }: Props = $props();

  let scrollTop = $state(0);
  let viewport: HTMLDivElement | undefined = $state();
  let headerEl: HTMLDivElement | undefined = $state();
  let columnWidths = $state<Record<string, number>>({});
  let observedScope = untrack(() => scopeKey);
  const i18n = useTranslation();

  const SELECT_COL_WIDTH = 44;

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
    const base = w ? `width: ${w}; flex-shrink: 0;` : (hasFixedColumns ? `width: ${effectiveColWidthPx(col)}px; flex-shrink: 0;` : 'flex: 1; min-width: 0;');
    if (col.fixed === 'left') {
      return `${base} position: sticky; inset-inline-start: ${stickyOffsets.left.get(col.key) ?? 0}px; z-index: ${isHeader ? 20 : 10};`;
    }
    if (col.fixed === 'right') {
      return `${base} position: sticky; inset-inline-end: ${stickyOffsets.right.get(col.key) ?? 0}px; z-index: ${isHeader ? 20 : 10};`;
    }
    return isHeader && (resizableColumns || col.resizable) ? `${base} position: relative;` : base;
  }

  function handleScroll(e: Event) {
    const target = e.currentTarget;
    if (target instanceof HTMLElement) {
      scrollTop = target.scrollTop;
      if (headerEl && headerEl.scrollLeft !== target.scrollLeft) {
        headerEl.scrollLeft = target.scrollLeft;
      }
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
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
    event.preventDefault();
    event.stopPropagation();
    if (typeof window === 'undefined') return;
    const headerCell = (event.currentTarget as HTMLElement).parentElement;
    const measured = headerCell ? headerCell.getBoundingClientRect().width : 0;
    const startWidth = columnWidths[col.key] ?? (measured > 0 ? Math.round(measured) : effectiveColWidthPx(col));
    const startX = event.clientX;
    const minW = Math.max(48, col.minWidth ?? 60);
    const onMove = (moveEvent: PointerEvent | MouseEvent) => {
      const nextWidth = Math.min(1200, Math.max(minW, Math.round(startWidth + (moveEvent.clientX - startX))));
      columnWidths = { ...columnWidths, [col.key]: nextWidth };
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      const finalW = columnWidths[col.key];
      if (finalW !== undefined) onColumnResize?.(col.key, finalW);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }

  function resetColumnWidth(col: VirtualTableColumn): void {
    if (col.key in columnWidths) {
      const { [col.key]: _drop, ...rest } = columnWidths;
      columnWidths = rest;
    }
  }

  // 固定高度窗口有明确尺寸上限，防止异常配置退化成全量 DOM。
  const normalizedItemHeight = $derived(Number.isFinite(itemHeight) && itemHeight > 0
    ? Math.min(1000, Math.max(16, Math.floor(itemHeight))) : 44);
  const normalizedHeight = $derived(Number.isFinite(height) && height > 0
    ? Math.min(4000, Math.max(16, Math.floor(height))) : 360);
  const normalizedOverscan = $derived(Number.isFinite(overscan) && overscan >= 0
    ? Math.min(100, Math.floor(overscan)) : 4);
  const identities = $derived.by(() => {
    const keys: string[] = [];
    const seen = new Set<string>();
    for (const [index, item] of items.entries()) {
      const id = item[rowKey];
      if (id != null && typeof id !== 'string' && (typeof id !== 'number' || !Number.isFinite(id))) return undefined;
      const key = id == null ? `index:${index}` : `${typeof id}:${id}`;
      if (seen.has(key)) return undefined;
      seen.add(key);
      keys.push(key);
    }
    return keys;
  });
  const displayError = $derived(error || (identities === undefined ? i18n.t('virtualTable.invalidKeys') : ''));
  const available = $derived(!loading && !displayError);

  const sortedEntries = $derived.by(() => {
    const base = items.map((item, idx) => ({
      item,
      key: identities?.[idx] ?? `index:${idx}`,
      rawId: (item[rowKey] as string | number | undefined) ?? idx,
    }));
    const activeSort = sort;
    if (!activeSort || !columns.some((c) => c.key === activeSort.key && c.sortable)) return base;
    return [...base].sort((a, b) => {
      const av = a.item[activeSort.key];
      const bv = b.item[activeSort.key];
      if (av === bv) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = typeof av === 'number' && typeof bv === 'number'
        ? av - bv
        : String(av).localeCompare(String(bv));
      return activeSort.direction === 'desc' ? -cmp : cmp;
    });
  });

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

  const totalHeight = $derived(available ? sortedEntries.length * normalizedItemHeight : 0);
  const boundedScrollTop = $derived(Math.min(
    Math.max(0, Number.isFinite(scrollTop) ? scrollTop : 0),
    Math.max(0, totalHeight - normalizedHeight),
  ));
  const startIndex = $derived(Math.max(0, Math.floor(boundedScrollTop / normalizedItemHeight) - normalizedOverscan));
  const endIndex = $derived(Math.min(sortedEntries.length, Math.ceil((boundedScrollTop + normalizedHeight) / normalizedItemHeight) + normalizedOverscan));
  const visibleSlice = $derived(
    (available ? sortedEntries.slice(startIndex, endIndex) : []).map((entry, idx) => ({
      item: entry.item,
      rawId: entry.rawId,
      index: startIndex + idx,
      top: (startIndex + idx) * normalizedItemHeight,
      key: entry.key,
    }))
  );

  $effect.pre(() => {
    if (scopeKey !== observedScope) {
      observedScope = scopeKey;
      scrollTop = 0;
      if (viewport) viewport.scrollTop = 0;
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

<div role="table" aria-label={ariaLabel ?? i18n.t('virtualTable.label')}
  aria-rowcount={(available ? sortedEntries.length : 0) + 1} aria-colcount={columns.length + (selectable ? 1 : 0)} aria-busy={loading}
  class={cn('svadmin-virtual-table w-full rounded-md border border-border bg-card shadow-xs overflow-hidden flex flex-col text-xs', className)}>
  <!-- Sticky Header -->
  <div bind:this={headerEl} class="overflow-hidden border-b border-border/80 bg-muted/40 shrink-0">
    <div role="row" aria-rowindex="1" class={cn('font-semibold text-muted-foreground flex items-center h-10 px-4 select-none', hasFixedColumns && 'min-w-max')}>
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
      {#each columns as col (col.key)}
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
      {/each}
    </div>
  </div>

  <!-- Virtual Scroll Viewport -->
  <!-- 只读表格的滚动区域需要独立焦点；方向键只滚动，不伪装成可编辑网格。 -->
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
    class="svadmin-virtual-table__viewport svadmin-sticky-scroll-host overflow-y-auto relative w-full"
    style="height: {normalizedHeight}px; min-height: 0; flex-shrink: 0; overflow: auto;"
    onscroll={handleScroll}
    onkeydown={handleKeydown}
  >
    <div role="rowgroup" style="height: {totalHeight}px; width: 100%; position: relative;" class={hasFixedColumns ? 'min-w-max' : ''}>
      {#key scopeKey}
      {#each visibleSlice as { item, rawId, index, top, key } (key)}
        {@const rowSelected = selectable && selectedSet.has(rawId)}
        <div
          role="row"
          aria-rowindex={index + 2}
          data-selected={rowSelected ? 'true' : undefined}
          class={cn(
            'absolute start-0 end-0 flex items-center px-4 border-b border-border/40 transition-colors',
            rowSelected ? 'bg-primary/5' : 'hover:bg-muted/30',
            hasFixedColumns && 'min-w-max',
          )}
          style="top: {top}px; height: {normalizedItemHeight}px; overflow: hidden;"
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
            {#each columns as col (col.key)}
              <div
                role="cell"
                data-fixed={col.fixed}
                style={colStyle(col, false)}
                class={cn(
                  'truncate px-2 font-medium text-foreground',
                  col.fixed && 'bg-card',
                  col.align === 'right' ? 'text-right' : col.align === 'left' ? 'text-left' : col.align === 'center' ? 'text-center' : 'text-start',
                )}
              >
                {item[col.key] ?? '—'}
              </div>
            {/each}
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

  <!-- Footer Info -->
  <div class="flex items-center justify-between px-4 py-2 border-t border-border/60 bg-muted/20 text-[11px] text-muted-foreground shrink-0">
    <span>{i18n.t('virtualTable.totalRows', { count: String(available ? sortedEntries.length : 0) })}</span>
  </div>
</div>
