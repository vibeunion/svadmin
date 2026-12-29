<script lang="ts">
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import type { Snippet } from 'svelte';
  import { onDestroy, tick, untrack } from 'svelte';
  import { snapshotPlainData } from '@svadmin/core/schema';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, ChevronDown, Folder, File, RotateCw } from '@lucide/svelte';
  import {
    filterTreeTableData, indexTreeTable, sortTreeTableData, treeTableSelection,
    type TreeTableId, type TreeTableNode, type TreeTableSort,
  } from '../tree-table-model.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Input } from './ui/input/index.js';
  import { cn } from '../utils.js';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';
  import {
    compileMultiLevelTreeTableHeaders,
    computeVirtualClampedCellMergeMatrix,
  } from './tree-table-virtual.js';

  export interface TreeTableColumn {
    key: string;
    label: string;
    width?: string;
    sortable?: boolean;
    fixed?: 'left' | 'right';
    children?: TreeTableColumn[];
    onCell?: (
      record: Record<string, unknown>,
      rowIndex: number,
    ) => { rowSpan?: number; colSpan?: number } | undefined;
  }

  interface Props {
    data: Record<string, unknown>[];
    columns: TreeTableColumn[];
    primaryKey?: string;
    childrenKey?: string;
    selectable?: boolean;
    selectedKeys?: (string | number)[];
    onselect?: (selectedKeys: (string | number)[]) => void;
    rowActions?: Snippet<[{ record: Record<string, unknown>; id: string | number }]>;
    customCell?: Snippet<[{ column: TreeTableColumn; record: Record<string, unknown>; value: unknown }]>;
    scopeKey?: string | number;
    ariaLabel?: string;
    loading?: boolean;
    disabled?: boolean;
    error?: string;
    onRetry?: () => void;
    filterText?: string;
    filterable?: boolean;
    filterPlaceholder?: string;
    filterKeys?: string[];
    sort?: TreeTableSort | undefined;
    onsortchange?: (sort: TreeTableSort | undefined) => void;
    page?: number;
    pageSize?: number;
    onpagechange?: (page: number) => void;
    loadChildren?: (record: Record<string, unknown>, id: TreeTableId) => Promise<Record<string, unknown>[]>;
    canLoadChildren?: (record: Record<string, unknown>) => boolean;
    virtualized?: boolean;
    height?: number;
    rowHeight?: number;
    overscan?: number;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'TreeTable'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'TreeTable'>> | undefined;
    class?: string;
  }

  let {
    data = [],
    columns = [],
    primaryKey = 'id',
    childrenKey = 'children',
    selectable = false,
    selectedKeys = $bindable([]),
    onselect,
    rowActions,
    customCell,
    scopeKey,
    ariaLabel,
    loading = false,
    disabled = false,
    error,
    onRetry,
    filterText = $bindable(''),
    filterable = false,
    filterPlaceholder,
    filterKeys,
    sort = $bindable(),
    onsortchange,
    page = $bindable(1),
    pageSize = 0,
    onpagechange,
    loadChildren,
    canLoadChildren,
    virtualized = false,
    height = 360,
    rowHeight = 40,
    overscan = 4,
    classNames,
    styles,
    class: className = '',
  }: Props = $props();
  const ttConfig = useComponentConfig();
  const ttAnatomy = $derived(resolveSemanticAnatomy({ component: 'TreeTable', props: {}, configClassNames: ttConfig.semanticClassNames, configStyles: ttConfig.semanticStyles, classNames, styles }));

  let expandedKeys = $state<Set<string | number>>(new Set());
  let loadedChildren = $state<Map<TreeTableId, Record<string, unknown>[]>>(new Map());
  let childLoadingKeys = $state<Set<TreeTableId>>(new Set());
  let childErrors = $state<Map<TreeTableId, string>>(new Map());
  let tableRoot: HTMLTableElement | undefined = $state();
  let focusedKey = $state<TreeTableId>();
  let scrollTop = $state(0);
  let viewport: HTMLDivElement | undefined = $state();
  let observedScope = untrack(() => scopeKey);
  let observedPage = untrack(() => page);
  let generation = 0;
  let mounted = true;
  const captureLoadScope = () => ({ data, scopeKey, loadChildren, canLoadChildren, primaryKey, childrenKey, disabled, loading, error });
  let loadScope = $state.raw(untrack(captureLoadScope));
  function sameLoadScope(scope: ReturnType<typeof captureLoadScope>): boolean {
    return scope.data === data && scope.scopeKey === scopeKey && scope.loadChildren === loadChildren
      && scope.canLoadChildren === canLoadChildren && scope.primaryKey === primaryKey
      && scope.childrenKey === childrenKey && scope.disabled === disabled
      && scope.loading === loading && scope.error === error;
  }
  onDestroy(() => { mounted = false; generation++; });
  const i18n = useTranslation();
  const baseIndex = $derived(indexTreeTable(data, primaryKey, childrenKey));
  const fullIndex = $derived(baseIndex.valid
    ? indexTreeTable(data, primaryKey, childrenKey, sameLoadScope(loadScope) ? loadedChildren : undefined)
    : baseIndex);
  const mergedData = $derived.by(() => {
    if (!fullIndex.valid) return [];
    // 完整索引先校验循环和数量；逆序重建后再进行筛选、排序和分页。
    const records = new Map<TreeTableId, Record<string, unknown>>();
    const roots: Record<string, unknown>[] = [];
    for (const node of [...fullIndex.nodes.values()].reverse()) {
      const children = node.children.map(id => records.get(id)).filter(
        (record): record is Record<string, unknown> => record !== undefined,
      );
      records.set(node.id, { ...node.record, [childrenKey]: children });
    }
    for (const node of fullIndex.nodes.values()) {
      const record = records.get(node.id);
      if (node.parent === undefined && record) roots.push(record);
    }
    return roots;
  });
  const compiledHeaders = $derived(compileMultiLevelTreeTableHeaders(columns));
  const leafColumns = $derived(compiledHeaders.leafColumns);
  const filteredData = $derived(filterTreeTableData(
    mergedData, filterText, filterKeys ?? leafColumns.map(column => column.key), childrenKey,
  ));
  const sortedData = $derived(sortTreeTableData(filteredData, sort, childrenKey));
  const normalizedPageSize = $derived(
    Number.isSafeInteger(pageSize) && pageSize > 0 ? Math.min(pageSize, 1000) : 0,
  );
  const pageCount = $derived(normalizedPageSize > 0 ? Math.max(1, Math.ceil(sortedData.length / normalizedPageSize)) : 1);
  const normalizedPage = $derived(Math.min(pageCount, Number.isSafeInteger(page) && page > 0 ? page : 1));
  const pagedData = $derived(normalizedPageSize > 0
    ? sortedData.slice((normalizedPage - 1) * normalizedPageSize, normalizedPage * normalizedPageSize)
    : sortedData);
  const index = $derived(indexTreeTable(pagedData, primaryKey, childrenKey));
  const columnsValid = $derived.by(() => {
    const ordering = sort;
    return leafColumns.length > 0
      && leafColumns.every(column => typeof column.key === 'string' && column.key.length > 0)
      && new Set(leafColumns.map(column => column.key)).size === leafColumns.length
      && (!ordering || (leafColumns.some(column => column.key === ordering.key) && ['asc', 'desc'].includes(ordering.direction)));
  });
  const hasInvalidData = $derived(!fullIndex.valid || !index.valid || !columnsValid);
  // 宿主传入的 error 可能包含 provider/internal diagnostic，只映射为稳定本地化文案；
  // 本地数据/列校验失败优先保留更具体、可操作的 invalidData 说明。
  const displayError = $derived(hasInvalidData
    ? i18n.t('treeTable.invalidData')
    : (error ? i18n.t('common.operationFailed') : ''));
  const available = $derived(!loading && !displayError);
  const selection = $derived(treeTableSelection(fullIndex.nodes, new Set(selectedKeys)));
  function isExpanded(id: TreeTableId): boolean {
    return expandedKeys.has(id) || filterText.trim().length > 0;
  }
  function needsChildren(id: TreeTableId): boolean {
    const node = fullIndex.nodes.get(id);
    return !!node && !!loadChildren && !loadedChildren.has(id)
      && (canLoadChildren?.(node.record) ?? !Array.isArray(node.record[childrenKey]));
  }
  const flattenedRows = $derived.by(() => {
    if (!available) return [];
    const visible = new Set<TreeTableId>();
    const rows: (TreeTableNode & { hasChildren: boolean; isExpanded: boolean })[] = [];
    for (const node of index.nodes.values()) {
      if (node.parent !== undefined && (!visible.has(node.parent) || !isExpanded(node.parent))) continue;
      visible.add(node.id);
      const canLoad = needsChildren(node.id);
      rows.push({
        ...node,
        hasChildren: node.children.length > 0 || canLoad,
        isExpanded: isExpanded(node.id),
      });
    }
    return rows;
  });
  const normalizedRowHeight = $derived(Number.isFinite(rowHeight) && rowHeight >= 24
    ? Math.min(Math.floor(rowHeight), 500) : 40);
  const normalizedHeight = $derived(Number.isFinite(height) && height >= normalizedRowHeight * 2
    ? Math.min(Math.floor(height), 4000) : Math.max(360, normalizedRowHeight * 2));
  const normalizedOverscan = $derived(Number.isSafeInteger(overscan) && overscan >= 0
    ? Math.min(overscan, 100) : 4);
  const maxScroll = $derived(Math.max(0, (flattenedRows.length + 1) * normalizedRowHeight - normalizedHeight));
  const boundedScrollTop = $derived(Math.max(0, Math.min(Number.isFinite(scrollTop) ? scrollTop : 0, maxScroll)));
  const windowStart = $derived(virtualized
    ? Math.max(0, Math.floor(boundedScrollTop / normalizedRowHeight) - normalizedOverscan) : 0);
  const windowEnd = $derived(virtualized
    ? Math.min(flattenedRows.length, Math.ceil((boundedScrollTop + normalizedHeight) / normalizedRowHeight) + normalizedOverscan)
    : flattenedRows.length);
  const renderedRows = $derived(flattenedRows.slice(windowStart, windowEnd));
  const focusTarget = $derived(renderedRows.some(row => row.id === focusedKey) ? focusedKey : renderedRows[0]?.id);
  const cellCount = $derived(leafColumns.length + (selectable ? 1 : 0) + (rowActions ? 1 : 0));
  const hasCellMerges = $derived(leafColumns.some((col) => typeof col.onCell === 'function'));
  const mergeMatrix = $derived(
    hasCellMerges
      ? computeVirtualClampedCellMergeMatrix(
          renderedRows.map((r, idx) => ({ record: r.record, globalIndex: windowStart + idx })),
          leafColumns,
        )
      : null,
  );

  function nodeKey(id: TreeTableId): string {
    return `${typeof id}:${String(id)}`;
  }

  async function focusRow(id: TreeTableId | undefined): Promise<void> {
    if (id === undefined) return;
    const epoch = generation;
    const position = flattenedRows.findIndex(item => item.id === id);
    if (position < 0) return;
    if (virtualized) {
      const top = position * normalizedRowHeight;
      const bottom = top + normalizedRowHeight;
      if (top < boundedScrollTop) scrollTop = top;
      else if (bottom > boundedScrollTop + normalizedHeight - normalizedRowHeight) {
        scrollTop = Math.min(maxScroll, bottom - normalizedHeight + normalizedRowHeight);
      }
      await tick();
    }
    if (!mounted || epoch !== generation || !available) return;
    tableRoot?.querySelector<HTMLElement>(`[data-tree-key="${CSS.escape(nodeKey(id))}"]`)?.focus();
  }

  function handleKeydown(event: KeyboardEvent, row: TreeTableNode): void {
    if (disabled || event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const position = flattenedRows.findIndex(item => item.id === row.id);
    switch (event.key) {
      case 'ArrowDown': focusRow(flattenedRows[position + 1]?.id); break;
      case 'ArrowUp': focusRow(flattenedRows[position - 1]?.id); break;
      case 'Home': focusRow(flattenedRows[0]?.id); break;
      case 'End': focusRow(flattenedRows.at(-1)?.id); break;
      case 'ArrowRight':
        if ((!isExpanded(row.id) && row.children.length) || needsChildren(row.id)) toggleExpand(row.id);
        else focusRow(row.children[0]);
        break;
      case 'ArrowLeft':
        if (expandedKeys.has(row.id)) toggleExpand(row.id);
        else focusRow(row.parent);
        break;
      case ' ':
      case 'Enter':
        if (selectable) toggleSelect(row.id);
        else return;
        break;
      default: return;
    }
    event.preventDefault();
  }

  async function loadNodeChildren(row: TreeTableNode): Promise<void> {
    const loader = loadChildren;
    if (!loader || !available || disabled || childLoadingKeys.has(row.id) || !needsChildren(row.id)) return;
    const scope = captureLoadScope();
    const epoch = generation;
    const current = () => mounted && generation === epoch && sameLoadScope(scope);
    childLoadingKeys = new Set([...childLoadingKeys, row.id]);
    const errors = new Map(childErrors);
    errors.delete(row.id);
    childErrors = errors;
    try {
      const rawChildren: unknown = snapshotPlainData(await loader(row.record, row.id));
      if (!current()) return;
      if (!Array.isArray(rawChildren) || !rawChildren.every((child): child is Record<string, unknown> =>
        typeof child === 'object' && child !== null && !Array.isArray(child))) {
        throw new Error('Invalid children');
      }
      const children: Record<string, unknown>[] = rawChildren;
      const candidate = new Map(loadedChildren);
      candidate.set(row.id, children);
      if (!indexTreeTable(data, primaryKey, childrenKey, candidate).valid) throw new Error('Invalid children');
      loadedChildren = candidate;
    } catch {
      if (current()) childErrors = new Map([...childErrors, [row.id, i18n.t('treeTable.loadFailed')]]);
    } finally {
      if (current()) {
        const next = new Set(childLoadingKeys);
        next.delete(row.id);
        childLoadingKeys = next;
      }
    }
  }

  function toggleExpand(id: string | number) {
    if (!available || disabled || filterText.trim().length > 0) return;
    const row = fullIndex.nodes.get(id);
    const next = new Set(expandedKeys);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    expandedKeys = next;
    if (row && next.has(id)) void loadNodeChildren(row);
  }

  function cycleSort(column: TreeTableColumn): void {
    if (!available || disabled || !column.sortable) return;
    if (!sort || sort.key !== column.key) {
      sort = { key: column.key, direction: 'asc' };
    } else if (sort.direction === 'asc') {
      sort = { key: column.key, direction: 'desc' };
    } else {
      sort = undefined;
    }
    onsortchange?.(sort);
  }

  function expandAll() {
    if (!available || disabled || filterText.trim().length > 0) return;
    expandedKeys = new Set([...index.nodes.values()].filter(node => node.children.length).map(node => node.id));
  }

  function collapseAll() {
    if (!available || disabled || filterText.trim().length > 0) return;
    expandedKeys = new Set();
  }

  function toggleSelect(id: TreeTableId) {
    if (!available || disabled || !selectable || fullIndex.nodes.get(id)?.disabled) return;
    const ids = new Set<TreeTableId>();
    const stack = [id];
    while (stack.length) {
      const key = stack.pop();
      const node = key === undefined ? undefined : fullIndex.nodes.get(key);
      if (!node) continue;
      if (!node.disabled) ids.add(node.id);
      for (let child = node.children.length - 1; child >= 0; child -= 1) {
        const next = node.children[child];
        if (next !== undefined) stack.push(next);
      }
    }
    const count = selection.get(id);
    const isSelected = count !== undefined && count.selected === count.total;
    const next = isSelected ? selectedKeys.filter(key => !ids.has(key)) : [...new Set([...selectedKeys, ...ids])];
    selectedKeys = next;
    onselect?.(next);
  }

  $effect.pre(() => {
    if (!sameLoadScope(loadScope)) {
      generation++;
      loadScope = captureLoadScope();
      loadedChildren = new Map();
      childErrors = new Map();
      childLoadingKeys = new Set();
    }
  });

  $effect.pre(() => {
    const changedScope = scopeKey !== observedScope;
    const changedPage = page !== observedPage;
    observedScope = scopeKey;
    observedPage = page;
    const nodes = fullIndex.nodes;
    untrack(() => {
      if (changedScope) focusedKey = undefined;
      if (changedScope || changedPage) scrollTop = 0;
      expandedKeys = new Set(changedScope ? [] : [...expandedKeys].filter(key => nodes.has(key)));
      const next = changedScope ? [] : [...new Set(selectedKeys)].filter(key => nodes.get(key)?.disabled === false);
      if (next.length !== selectedKeys.length || next.some((key, i) => key !== selectedKeys[i])) {
        selectedKeys = next;
        onselect?.([...next]);
      }
    });
  });

  function setPage(next: number): void {
    page = next;
    scrollTop = 0;
    onpagechange?.(next);
  }
  let queryKey = untrack(() => JSON.stringify([filterText, filterKeys, sort, pageSize, scopeKey]));
  $effect.pre(() => {
    const next = JSON.stringify([filterText, filterKeys, sort, pageSize, scopeKey]);
    if (next !== queryKey) {
      queryKey = next;
      scrollTop = 0;
      untrack(() => { if (page !== 1) setPage(1); });
    }
  });
  $effect(() => {
    if (normalizedPageSize > 0 && page !== normalizedPage) setPage(normalizedPage);
  });
  $effect(() => {
    const top = virtualized ? boundedScrollTop : 0;
    if (viewport && viewport.scrollTop !== top) viewport.scrollTop = top;
    if (virtualized && scrollTop !== top) scrollTop = top;
  });
  let scrollStartEdge = $state(false);
  let scrollEndEdge = $state(false);
  $effect(() => observeHorizontalScrollEdges(viewport, (start, end) => {
    scrollStartEdge = start;
    scrollEndEdge = end;
  }));
</script>

<div class={cn('w-full space-y-2', ttAnatomy.classes.root, className)}>
  <div class="flex items-center justify-between px-1 py-1 text-xs">
    <div class="flex items-center gap-2">
      {#if filterable}
        <Input
          bind:value={filterText}
          disabled={disabled || loading}
          placeholder={filterPlaceholder ?? i18n.t('common.search')}
          aria-label={filterPlaceholder ?? i18n.t('common.search')}
        />
      {/if}
      <Button type="button" disabled={!available || disabled || filterText.trim().length > 0} variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={expandAll}>
        {i18n.t('treeTable.expandAll')}
      </Button>
      {#if normalizedPageSize > 0}
        <span role="status">{normalizedPage} / {pageCount}</span>
        <Button type="button" disabled={!available || disabled || normalizedPage <= 1} variant="ghost" size="sm"
          title={i18n.t('treeTable.previousPage')} aria-label={i18n.t('treeTable.previousPage')}
          onclick={() => setPage(normalizedPage - 1)}><ChevronLeft aria-hidden="true" /></Button>
        <Button type="button" disabled={!available || disabled || normalizedPage >= pageCount} variant="ghost" size="sm"
          title={i18n.t('treeTable.nextPage')} aria-label={i18n.t('treeTable.nextPage')}
          onclick={() => setPage(normalizedPage + 1)}><ChevronRight aria-hidden="true" /></Button>
      {/if}
      <Button type="button" disabled={!available || disabled || filterText.trim().length > 0} variant="ghost" size="sm" class="h-6 px-2 text-xs text-muted-foreground" onclick={collapseAll}>
        {i18n.t('treeTable.collapseAll')}
      </Button>
    </div>
    {#if selectable && selectedKeys.length > 0}
      <span class="text-xs text-muted-foreground">
        {i18n.t('common.selectedCount', { count: String(selectedKeys.length) })}
      </span>
    {/if}
  </div>

  {#if loading}
    <div role="status">{i18n.t('common.loading')}</div>
  {:else if displayError}
    <div role="alert">{displayError}</div>
    {#if error && onRetry}
      <Button type="button" variant="ghost" size="sm" onclick={onRetry}><RotateCw aria-hidden="true" />{i18n.t('common.retry')}</Button>
    {/if}
  {:else}
  <div bind:this={viewport} data-testid="tree-table-viewport" class:tree-table-virtual={virtualized}
    data-scroll-start-edge={scrollStartEdge ? 'true' : undefined}
    data-scroll-end-edge={scrollEndEdge ? 'true' : undefined}
    onscroll={event => { scrollTop = event.currentTarget.scrollTop; }}
    style={virtualized ? `height: ${normalizedHeight}px; overflow: auto; --tree-row-height: ${normalizedRowHeight}px;` : 'overflow-x: auto;'}
    class="svadmin-sticky-scroll-host [&_thead]:print:table-header-group print:overflow-visible print:max-h-none print:h-auto rounded-lg border border-border/80 overflow-hidden bg-card data-[scroll-start-edge=true]:[&_:is([data-fixed=left],[data-sticky-edge=left])]:shadow-[6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)] data-[scroll-end-edge=true]:[&_:is([data-fixed=right],[data-sticky-edge=right])]:shadow-[-6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)]">
    <!-- 原生表格保留列布局，treegrid 为可聚焦的层级行提供交互语义。 -->
    <!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
    <table bind:this={tableRoot} role="treegrid" aria-label={ariaLabel ?? i18n.t('treeTable.label')}
      aria-rowcount={flattenedRows.length + 1} aria-colcount={cellCount}
      aria-multiselectable={selectable ? 'true' : undefined} aria-disabled={disabled}
      class={cn('w-full border-collapse text-start text-xs', virtualized && 'table-fixed border-separate border-spacing-0')}>
      <thead class={cn('sticky top-0 z-10 border-b border-border/60 bg-muted/50 font-semibold text-muted-foreground', virtualized && 'z-1 bg-background')} data-header-depth={compiledHeaders.maxDepth}>
        {#each compiledHeaders.headerRows as hRow, hRowIdx (`hrow:${hRowIdx}`)}
          <tr>
            {#if selectable && hRowIdx === 0}
              <th rowspan={compiledHeaders.maxDepth > 1 ? compiledHeaders.maxDepth : undefined} class={cn('w-8 px-3 py-2 text-center', virtualized && 'box-border h-[var(--tree-row-height)] overflow-hidden py-0 whitespace-nowrap')}></th>
            {/if}
            {#each hRow as hCell (`${hRowIdx}:${hCell.key}`)}
              {@const col = hCell.column}
              <th
                class={cn('px-3 py-2', hCell.colSpan > 1 && 'border-b border-border/50 text-center', virtualized && 'box-border h-[var(--tree-row-height)] overflow-hidden py-0 whitespace-nowrap')}
                colspan={hCell.colSpan > 1 ? hCell.colSpan : undefined}
                rowspan={hCell.rowSpan > 1 ? hCell.rowSpan : undefined}
                style={hCell.isLeaf && col.width ? `width: ${col.width}` : ''}
                aria-sort={hCell.isLeaf && sort?.key === col.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : hCell.isLeaf && col.sortable ? 'none' : undefined}
              >
                {#if hCell.isLeaf && col.sortable}
                  <button class="tree-sort inline-flex items-center gap-1" type="button" disabled={!available || disabled} onclick={() => cycleSort(col)}
                    title={i18n.t('treeTable.sortColumn', { column: col.label })}
                    aria-label={i18n.t('treeTable.sortColumn', { column: col.label })}>
                    {col.label}
                    {#if sort?.key !== col.key}<ArrowUpDown size={14} aria-hidden="true" />
                    {:else if sort.direction === 'asc'}<ArrowUp size={14} aria-hidden="true" />
                    {:else}<ArrowDown size={14} aria-hidden="true" />{/if}
                  </button>
                {:else}
                  {hCell.label}
                {/if}
              </th>
            {/each}
            {#if rowActions && hRowIdx === 0}
              <th rowspan={compiledHeaders.maxDepth > 1 ? compiledHeaders.maxDepth : undefined} class={cn('w-20 px-3 py-2 text-end', virtualized && 'box-border h-[var(--tree-row-height)] overflow-hidden py-0 whitespace-nowrap')}>{i18n.t('common.actions')}</th>
            {/if}
          </tr>
        {/each}
      </thead>
      <tbody class="divide-y divide-border/40">
        {#if virtualized && windowStart > 0}
          <tr aria-hidden="true" class="tree-spacer"><td colspan={cellCount} class="border-0 p-0"
            style={`height: ${windowStart * normalizedRowHeight}px;`}></td></tr>
        {/if}
        {#key scopeKey}
        {#each renderedRows as row, renderedIndex (nodeKey(row.id))}
          {@const count = selection.get(row.id)}
          {@const isSelected = count !== undefined && count.total > 0 && count.selected === count.total}
          {@const partial = count !== undefined && count.selected > 0 && count.selected < count.total}
          <tr tabindex={focusTarget === row.id ? 0 : -1}
            aria-rowindex={windowStart + renderedIndex + 2}
            aria-level={row.level + 1} aria-expanded={row.hasChildren ? row.isExpanded : undefined}
            aria-busy={childLoadingKeys.has(row.id)}
            aria-disabled={disabled || row.disabled ? 'true' : undefined}
            aria-selected={selectable ? isSelected : undefined} data-tree-key={nodeKey(row.id)}
            onfocus={() => { focusedKey = row.id; }} onkeydown={event => handleKeydown(event, row)}
            class="hover:bg-muted/30 transition-colors {isSelected ? 'bg-primary/5' : ''}">
            {#if selectable}
              <td class={cn('w-8 px-3 py-2 text-center', virtualized && 'border-0 p-0')}>
                <div class={cn('tree-cell', virtualized && 'box-border flex h-[var(--tree-row-height)] items-center gap-1 overflow-hidden px-3 whitespace-nowrap [&>[role=alert]]:min-w-0 [&>[role=alert]]:truncate [&>button]:max-h-[var(--tree-row-height)] [&>button]:shrink-0')}>
                <Checkbox
                  checked={isSelected}
                  indeterminate={partial}
                  disabled={disabled || row.disabled}
                  onCheckedChange={() => toggleSelect(row.id)}
                  aria-label={i18n.t('common.selectRow', { id: String(row.id) })}
                />
                </div>
              </td>
            {/if}

            {#each leafColumns as col, colIdx (col.key)}
              {@const mergeSpec = mergeMatrix?.[renderedIndex]?.[colIdx]}
              {#if !mergeSpec?.skip}
              {@const val = row.record[col.key]}
              <td
                class={cn('px-3 py-2', virtualized && 'border-0 p-0')}
                rowspan={mergeSpec && mergeSpec.rowSpan > 1 ? mergeSpec.rowSpan : undefined}
                colspan={mergeSpec && mergeSpec.colSpan > 1 ? mergeSpec.colSpan : undefined}
                data-merged-rowspan={mergeSpec && mergeSpec.rowSpan > 1 ? mergeSpec.rowSpan : undefined}
                data-merged-colspan={mergeSpec && mergeSpec.colSpan > 1 ? mergeSpec.colSpan : undefined}
              >
                <div class={cn('tree-cell', virtualized && 'box-border flex h-[var(--tree-row-height)] items-center gap-1 overflow-hidden px-3 whitespace-nowrap [&>[role=alert]]:min-w-0 [&>[role=alert]]:truncate [&>button]:max-h-[var(--tree-row-height)] [&>button]:shrink-0')}>
                {#if colIdx === 0}
                  <!-- Primary tree node column with indent -->
                  <div
                    class={cn('tree-node-content flex items-center gap-1.5', virtualized && 'min-w-0 overflow-hidden')}
                    style="padding-inline-start: {row.level * 20}px;"
                  >
                    {#if row.hasChildren}
                      <button
                        type="button"
                        disabled={disabled || filterText.trim().length > 0}
                        class="h-5 w-5 flex items-center justify-center rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        onclick={() => toggleExpand(row.id)}
                        aria-label={`${String(val ?? row.id)}: ${i18n.t(row.isExpanded ? 'treeTable.collapse' : 'treeTable.expand')}`}
                      >
                        {#if childLoadingKeys.has(row.id)}
                          <RotateCw class="h-3.5 w-3.5" aria-label={i18n.t('common.loading')} />
                        {:else if row.isExpanded}
                          <ChevronDown class="h-3.5 w-3.5" />
                        {:else}
                          <ChevronRight class="h-3.5 w-3.5" />
                        {/if}
                      </button>
                      <Folder class="h-3.5 w-3.5 text-primary/70 shrink-0" />
                    {:else}
                      <span class="w-5 inline-block"></span>
                      <File class="h-3.5 w-3.5 text-muted-foreground/50 shrink-0" />
                    {/if}

                    {#if customCell}
                      {@render customCell({ column: col, record: row.record, value: val })}
                    {:else}
                      <span class="font-medium text-foreground truncate">{val ?? '—'}</span>
                    {/if}
                  </div>
                  {#if childErrors.has(row.id)}
                    <span role="alert" title={childErrors.get(row.id)}>{childErrors.get(row.id)}</span>
                    <Button type="button" variant="ghost" size="sm" disabled={disabled || childLoadingKeys.has(row.id)}
                      onclick={() => {
                        const node = fullIndex.nodes.get(row.id);
                        if (node) {
                          expandedKeys = new Set([...expandedKeys, row.id]);
                          void loadNodeChildren(node);
                        }
                      }}><RotateCw aria-hidden="true" />{i18n.t('common.retry')}</Button>
                  {/if}
                {:else if customCell}
                  {@render customCell({ column: col, record: row.record, value: val })}
                {:else}
                  <span class="text-foreground truncate">{val ?? '—'}</span>
                {/if}
                </div>
              </td>
              {/if}
            {/each}

            {#if rowActions}
              <td class={cn('w-20 px-3 py-2 text-end', virtualized && 'border-0 p-0')}>
                <div class={cn('tree-cell', virtualized && 'box-border flex h-[var(--tree-row-height)] items-center gap-1 overflow-hidden px-3 whitespace-nowrap [&>[role=alert]]:min-w-0 [&>[role=alert]]:truncate [&>button]:max-h-[var(--tree-row-height)] [&>button]:shrink-0')}>
                {@render rowActions({ record: row.record, id: row.id })}
                </div>
              </td>
            {/if}
          </tr>
        {:else}
          <tr>
            <td colspan={cellCount} class="py-8 text-center text-muted-foreground">
              {i18n.t('common.noData')}
            </td>
          </tr>
        {/each}
        {/key}
        {#if virtualized && windowEnd < flattenedRows.length}
          <tr aria-hidden="true" class="tree-spacer"><td colspan={cellCount} class="border-0 p-0"
            style={`height: ${(flattenedRows.length - windowEnd) * normalizedRowHeight}px;`}></td></tr>
        {/if}
      </tbody>
    </table>
  </div>
  {/if}
</div>
