<script module lang="ts">
  /* eslint-disable no-import-assign */
  export type {
    ListItem,
    ProListActionItem,
    ProListCardProps,
    ProListEditableActionContext,
    ProListEditableConfig,
    ProListGridConfig,
    ProListMetaFieldConfig,
    ProListMetas,
    ProListMetaSpec,
    ProListPaginationConfig,
    ProListProps,
    ProListRowSelection,
    ProListToolbarConfig,
  } from './item-list-helpers.js';
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { captureAdminContext, readURLState, useList, writeURLState, type Sort } from '@svadmin/core';
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Search, LayoutGrid, List, Loader2 } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import ItemListRow from './ItemListRow.svelte';
  import ListPagination from './ListPagination.svelte';
  import VirtualList from './VirtualList.svelte';
  import { resolveSizeToken, useComponentConfig, useRenderEmpty } from './component-config.js';
  import {
    buildItemListGridStyle,
    filterItemListBySearch,
    mapRecordWithMetas,
    resolveItemListGridCols,
    type ListItem,
    type ProListProps,
  } from './item-list-helpers.js';
  import { cn } from '../utils.js';

  let {
    items: itemsProp = [],
    dataSource,
    resource,
    request,
    metas,
    bordered = false,
    split = true,
    loading = false,
    scrollLoading = false,
    hoverable = false,
    size: sizeProp,
    emptyText,
    rowKey = 'id',
    titleField = 'title',
    descriptionField = 'description',
    grid = $bindable(false),
    allowViewSwitch = false,
    searchable = false,
    searchPlaceholder,
    selectable = false,
    selectedKeys = $bindable<string[]>([]),
    expandable = false,
    expandedKeys = $bindable<string[]>([]),
    pagination = false,
    virtualList = false,
    virtual = false,
    itemHeight,
    viewportHeight,
    toolbar,
    itemCardProps,
    rowSelection,
    onMetaAction,
    itemLayout = 'horizontal',
    showActions = 'always',
    showExtra = 'always',
    editable,
    actionRef,
    loadMore,
    onReachBottom,
    syncWithLocation = false,
    sorters: sortersProp,
    header,
    footer,
    batchActions,
    actions,
    extraSlot,
    expandedRowRender,
    onSelectionChange,
    renderItem,
    children,
    class: className = '',
  }: ProListProps & {
    syncWithLocation?: boolean | undefined;
    sorters?: Sort[] | undefined;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();
  const size = $derived.by((): 'small' | 'default' | 'large' => {
    const token = resolveSizeToken(sizeProp, config);
    return token === 'mini' ? 'small' : token;
  });
  const hasResource = untrack(() => Boolean(resource));
  const shouldCaptureContext = untrack(() => Boolean(resource || syncWithLocation));
  let adminContext: ReturnType<typeof captureAdminContext> | undefined;
  if (shouldCaptureContext) {
    try {
      adminContext = captureAdminContext();
    } catch {
      adminContext = undefined;
    }
  }
  const boundContract = $derived(
    hasResource && resource && adminContext
      ? adminContext.resources.find((r) => r.name === resource)?.contract
      : undefined,
  );

  function readLocationUrlState(): { page?: number; pageSize?: number; search?: string; sorters?: Sort[] } {
    if (!syncWithLocation || typeof window === 'undefined') return {};
    if (adminContext?.routerProvider) return readURLState(adminContext);
    const sp = new URLSearchParams(window.location.search);
    const out: { page?: number; pageSize?: number; search?: string; sorters?: Sort[] } = {};
    const p = parseInt(sp.get('page') ?? '', 10);
    if (!isNaN(p) && p > 0) out.page = p;
    const ps = parseInt(sp.get('pageSize') ?? '', 10);
    if (!isNaN(ps) && ps > 0) out.pageSize = ps;
    const q = sp.get('q');
    if (q) out.search = q;
    const sortField = sp.get('sort');
    const sortOrder = sp.get('order');
    if (sortField) out.sorters = [{ field: sortField, order: sortOrder === 'desc' ? 'desc' : 'asc' }];
    return out;
  }

  function writeLocationUrlState(next: { page: number; pageSize: number; search: string; sorters: Sort[] }): void {
    if (!syncWithLocation || typeof window === 'undefined') return;
    if (adminContext?.routerProvider) {
      writeURLState({
        page: next.page,
        pageSize: next.pageSize,
        search: next.search || undefined,
        sorters: next.sorters,
      }, adminContext);
      return;
    }
    const url = new URL(window.location.href);
    if (next.page > 1) url.searchParams.set('page', String(next.page));
    else url.searchParams.delete('page');
    if (next.pageSize !== 10) url.searchParams.set('pageSize', String(next.pageSize));
    else url.searchParams.delete('pageSize');
    if (next.search) url.searchParams.set('q', next.search);
    else url.searchParams.delete('q');
    if (next.sorters.length > 0 && next.sorters[0]) {
      url.searchParams.set('sort', next.sorters[0].field);
      url.searchParams.set('order', next.sorters[0].order);
    } else {
      url.searchParams.delete('sort');
      url.searchParams.delete('order');
    }
    window.history.replaceState({}, '', url.toString());
  }

  const initialLocationState = untrack(() => readLocationUrlState());
  const paginationObj = $derived(typeof pagination === 'object' && pagination !== null ? pagination : undefined);
  let internalPage = $state(untrack(() => initialLocationState.page ?? (typeof pagination === 'object' && pagination ? (pagination.current ?? pagination.defaultCurrent ?? 1) : 1)));
  let internalPageSize = $state(untrack(() => initialLocationState.pageSize ?? (typeof pagination === 'object' && pagination ? (pagination.pageSize ?? pagination.defaultPageSize ?? 10) : 10)));
  const currentPage = $derived(paginationObj?.current ?? internalPage);
  const pageSize = $derived(paginationObj?.pageSize ?? internalPageSize);
  const isZhLocale = $derived((i18n.locale ?? '').toLowerCase().startsWith('zh'));
  let searchQuery = $state(untrack(() => initialLocationState.search ?? ''));
  let internalSorters = $state<Sort[]>(untrack(() => initialLocationState.sorters ?? []));
  const effectiveSorters = $derived<Sort[]>(sortersProp ?? internalSorters);
  let lastUrlSyncSignature = untrack(() => JSON.stringify({
    page: internalPage,
    pageSize: internalPageSize,
    search: searchQuery.trim(),
    sorters: sortersProp ?? internalSorters,
  }));
  $effect(() => {
    if (!syncWithLocation) return;
    const payload = {
      page: currentPage,
      pageSize,
      search: searchQuery.trim(),
      sorters: effectiveSorters,
    };
    const sig = JSON.stringify(payload);
    if (sig === lastUrlSyncSignature) return;
    lastUrlSyncSignature = sig;
    writeLocationUrlState(payload);
  });
  let requestItems = $state<ListItem[]>([]);
  let requestTotal = $state(0);
  let requestLoading = $state(false);
  let requestError = $state<string | null>(null);
  let reloadTick = $state(0);
  let requestEpoch = 0;

  $effect(() => {
    actionRef?.({
      reload: () => { reloadTick += 1; },
      reset: () => { searchQuery = ''; internalPage = 1; internalSorters = []; reloadTick += 1; },
    });
  });

  $effect(() => {
    void reloadTick;
    const fn = request;
    if (!fn) return;
    const params = {
      page: currentPage,
      pageSize,
      search: searchQuery.trim(),
      ...(effectiveSorters.length > 0 ? { sorters: effectiveSorters } : {}),
    };
    const epoch = ++requestEpoch;
    requestLoading = true;
    requestError = null;
    fn(params)
      .then((res) => {
        if (epoch !== requestEpoch) return;
        requestItems = (res.data ?? []).map((entry) => mapRecordWithMetas(entry, metas, rowKey, titleField, descriptionField));
        requestTotal = res.total ?? requestItems.length;
      })
      .catch((err: unknown) => {
        if (epoch === requestEpoch) {
          requestError = err instanceof Error && err.message ? err.message : i18n.t('common.operationFailed');
        }
      })
      .finally(() => {
        if (epoch === requestEpoch) requestLoading = false;
      });
  });

  const listQuery = untrack(() => Boolean(hasResource && boundContract))
    ? useList(definedReactiveOptions({
        get resource() {
          if (!boundContract) throw new TypeError('Missing resource contract');
          return boundContract;
        },
        get pagination() { return { current: currentPage, pageSize }; },
        get sorters() { return effectiveSorters; },
      }))
    : undefined;

  const remoteItems = $derived.by((): ListItem[] => {
    const queryResult = listQuery?.data as { data?: Record<string, unknown>[]; total?: number } | undefined;
    const records = queryResult?.data ?? [];
    return records.map((entry) => mapRecordWithMetas(entry, metas, rowKey, titleField, descriptionField));
  });

  const rawItems: ListItem[] = $derived(
    request
      ? requestItems
      : hasResource
        ? remoteItems
        : (dataSource ?? itemsProp).map((item): ListItem =>
            metas
              ? mapRecordWithMetas(item, metas, rowKey, titleField, descriptionField)
              : typeof rowKey === 'string' && rowKey === 'id'
                  && typeof item.id === 'string'
                  && typeof item.title === 'string'
                ? item
                : mapRecordWithMetas(item, undefined, rowKey, titleField, descriptionField),
          ),
  );
  const effectiveSearchable = $derived(searchable || Boolean(metas?.search) || Boolean(toolbar?.search));
  const effectiveSelectable = $derived(selectable || Boolean(rowSelection));
  const effectiveSelectedKeys = $derived(rowSelection?.selectedRowKeys ?? selectedKeys);
  let seededDefaultSelection = false;
  $effect(() => {
    if (seededDefaultSelection) return;
    if (rowSelection?.defaultSelectedRowKeys?.length && !rowSelection.selectedRowKeys) {
      seededDefaultSelection = true;
      if (selectedKeys.length === 0) {
        selectedKeys = [...rowSelection.defaultSelectedRowKeys];
      }
    } else if (rowSelection) {
      seededDefaultSelection = true;
    }
  });

  const allItems = $derived.by(() => {
    if (request) return rawItems;
    const filtered = filterItemListBySearch(rawItems, searchQuery, metas);
    if (effectiveSorters.length === 0) return filtered;
    return [...filtered].sort((a, b) => {
      for (const s of effectiveSorters) {
        const av = (a as unknown as Record<string, unknown>)[s.field] ?? a.meta?.[s.field];
        const bv = (b as unknown as Record<string, unknown>)[s.field] ?? b.meta?.[s.field];
        if (av === bv) continue;
        const cmp = typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av ?? '').localeCompare(String(bv ?? ''));
        if (cmp !== 0) return s.order === 'desc' ? -cmp : cmp;
      }
      return 0;
    });
  });
  const paginatedItems = $derived.by(() => {
    if (!pagination || hasResource || request) return allItems;
    const start = (currentPage - 1) * pageSize;
    return allItems.slice(start, start + pageSize);
  });
  const effectiveTotal = $derived(
    paginationObj?.total !== undefined
      ? paginationObj.total
      : request
      ? requestTotal
      : hasResource
        ? ((listQuery?.data as { total?: number } | undefined)?.total ?? allItems.length)
        : allItems.length,
  );
  const isLoading = $derived(loading || requestLoading || Boolean(listQuery?.isLoading));

  function clearSelection(): void {
    if (rowSelection?.selectedRowKeys === undefined) {
      selectedKeys = [];
    }
    onSelectionChange?.([]);
    rowSelection?.onChange?.([], []);
  }

  const gridObj = $derived(typeof grid === 'object' ? grid : null);
  const gridStyle = $derived(buildItemListGridStyle(grid));
  const virtualGridCols = $derived(resolveItemListGridCols(grid));

  function toggleSelect(item: ListItem): void {
    const id = item.id;
    const next = rowSelection?.type === 'radio'
      ? [id]
      : effectiveSelectedKeys.includes(id)
        ? effectiveSelectedKeys.filter((k) => k !== id)
        : [...effectiveSelectedKeys, id];
    if (rowSelection?.selectedRowKeys === undefined) {
      selectedKeys = next;
    }
    onSelectionChange?.(next);
    if (rowSelection?.onChange) {
      const selectedRows = rawItems.filter((entry) => next.includes(entry.id));
      rowSelection.onChange(next, selectedRows);
    }
  }

  const virtualActive = $derived(virtual || Boolean(virtualList));
  const virtualCfg = $derived({
    itemHeight: itemHeight ?? (typeof virtualList === 'object' ? virtualList.itemHeight : undefined) ?? 56,
    height: viewportHeight ?? (typeof virtualList === 'object' ? virtualList.height : undefined) ?? 360,
  });
  const hasScrollContainer = $derived(Boolean(onReachBottom || scrollLoading) && !virtualActive);
  const listContainerStyle = $derived.by(() => {
    const parts: string[] = [];
    if (gridStyle) parts.push(gridStyle);
    if (hasScrollContainer) parts.push(`max-height: ${viewportHeight ?? 384}px;`);
    return parts.join(' ') || undefined;
  });

  function toggleExpand(id: string): void {
    expandedKeys = expandedKeys.includes(id)
      ? expandedKeys.filter((k) => k !== id)
      : [...expandedKeys, id];
  }

  let internalEditableKeys = $state<string[]>([]);
  const effectiveEditableKeys = $derived(editable?.editableKeys ?? internalEditableKeys);

  function startEditableItem(targetItem: ListItem): void {
    const nextKeys = editable?.type === 'single'
      ? [targetItem.id]
      : effectiveEditableKeys.includes(targetItem.id)
        ? effectiveEditableKeys
        : [...effectiveEditableKeys, targetItem.id];
    if (editable?.editableKeys === undefined) internalEditableKeys = nextKeys;
    editable?.onChange?.(nextKeys, rawItems.filter((entry) => nextKeys.includes(entry.id)));
  }

  function stopEditableItem(targetItem: ListItem, cancelled: boolean, snapshot: Record<string, unknown>): void {
    const nextKeys = effectiveEditableKeys.filter((k) => k !== targetItem.id);
    if (editable?.editableKeys === undefined) internalEditableKeys = nextKeys;
    if (cancelled) void editable?.onCancel?.(targetItem.id, snapshot, targetItem.meta ?? {});
    editable?.onChange?.(nextKeys, rawItems.filter((entry) => nextKeys.includes(entry.id)));
  }

  const useComposableChildren = $derived(
    Boolean(children && !dataSource && itemsProp.length === 0 && !resource && !request),
  );

  function handleContainerScroll(event: Event): void {
    if (!onReachBottom) return;
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    if (target.scrollHeight - target.scrollTop - target.clientHeight <= 24) onReachBottom();
  }

  function estimateVirtualItemHeight(item: ListItem): number {
    let est = virtualCfg.itemHeight;
    if (itemLayout === 'vertical') est = Math.max(est, 112);
    if (expandedRowRender && expandedKeys.includes(item.id)) est += 88;
    if (editable && effectiveEditableKeys.includes(item.id)) est += 40;
    return est;
  }
</script>

<div
  data-svadmin-component="ProList"
  data-size={size}
  data-hoverable={hoverable ? 'true' : undefined}
  class={cn('svadmin-pro-list', bordered && 'rounded-md border border-border bg-card', className)}
>
  {#if header || toolbar || effectiveSearchable || allowViewSwitch}
    <div class={cn('flex flex-wrap items-center justify-between gap-2 px-4 py-3 font-medium text-sm text-foreground', split && 'border-b border-border')} data-svadmin-prolist-toolbar>
      {#if header}
        <div>{@render header()}</div>
      {:else if toolbar?.title || toolbar?.subTitle || toolbar?.menu}
        <div class="flex flex-wrap items-center gap-3">
          {#if toolbar.title}<span class="font-semibold text-foreground">{toolbar.title}</span>{/if}
          {#if toolbar.subTitle}<span class="text-xs text-muted-foreground font-normal">{toolbar.subTitle}</span>{/if}
          {#if toolbar.menu?.items?.length}
            <div class="flex items-center gap-1 rounded-md border border-border/60 bg-muted/40 p-0.5" data-prolist-toolbar-menu>
              {#each toolbar.menu.items as menuOpt (menuOpt.key)}
                {@const active = (toolbar.menu.activeKey ?? toolbar.menu.items[0]?.key) === menuOpt.key}
                <button
                  type="button"
                  class="rounded px-2.5 py-1 text-xs font-medium {active ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}"
                  onclick={() => toolbar.menu?.onChange?.(menuOpt.key)}
                >
                  {menuOpt.label}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}
      <div class="ms-auto flex items-center gap-2">
        {#if toolbar?.filter}{@render toolbar.filter()}{/if}
        {#if effectiveSearchable}
          <div class="relative">
            <Search class="pointer-events-none absolute start-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              data-svadmin-prolist-search
              bind:value={searchQuery}
              oninput={() => { internalPage = 1; toolbar?.search?.onSearch?.(searchQuery); }}
              placeholder={toolbar?.search?.placeholder ?? searchPlaceholder ?? i18n.t('common.search')}
              class="h-7.5 w-48 rounded-md border border-input bg-background ps-8 pe-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        {/if}
        {#if toolbar?.actions}{@render toolbar.actions()}{/if}
        {#if allowViewSwitch}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            data-svadmin-prolist-view-switch
            aria-label={grid ? (isZhLocale ? '切换到列表视图' : 'Switch to list view') : (isZhLocale ? '切换到卡片视图' : 'Switch to card view')}
            onclick={() => { grid = !grid; }}
          >
            {#if grid}<List class="h-3.5 w-3.5" />{:else}<LayoutGrid class="h-3.5 w-3.5" />{/if}
          </Button>
        {/if}
      </div>
    </div>
  {/if}

  {#if effectiveSelectedKeys.length > 0 && batchActions}
    <div data-svadmin-prolist-batch-bar class="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2 text-xs">
      <span class="font-medium text-foreground">
        {isZhLocale ? `已选择 ${effectiveSelectedKeys.length} 项` : `${effectiveSelectedKeys.length} selected`}
      </span>
      <div class="flex items-center gap-2">
        {@render batchActions({ selectedKeys: effectiveSelectedKeys, clear: clearSelection })}
      </div>
    </div>
  {/if}

  {#if requestError}
    <div class="px-4 py-3 text-xs text-destructive" role="alert" data-svadmin-prolist-error>{requestError}</div>
  {:else if isLoading}
    <div class="space-y-2 p-4" role="status" aria-busy="true">
      {#each [1, 2, 3] as row (row)}<Skeleton class="h-12 w-full" />{/each}
    </div>
  {:else if useComposableChildren}
    <ul
      class={cn(
        'svadmin-item-list m-0 list-none rounded-[var(--radius)] border border-border bg-card p-0',
        grid &&
          'grid grid-cols-[repeat(var(--il-cols,1),minmax(0,1fr))] p-3 sm:grid-cols-[repeat(var(--il-cols-sm,var(--il-cols,2)),minmax(0,1fr))] md:grid-cols-[repeat(var(--il-cols-md,var(--il-cols-sm,2)),minmax(0,1fr))] lg:grid-cols-[repeat(var(--il-cols-lg,var(--il-cols-md,3)),minmax(0,1fr))] xl:grid-cols-[repeat(var(--il-cols-xl,var(--il-cols-lg,3)),minmax(0,1fr))] 2xl:grid-cols-[repeat(var(--il-cols-2xl,var(--il-cols-xl,3)),minmax(0,1fr))]',
        hasScrollContainer && 'overflow-y-auto',
      )}
      data-list-composable="true"
      data-grid={grid ? 'true' : undefined}
      data-list-scrollable={hasScrollContainer ? 'true' : undefined}
      style={listContainerStyle}
      onscroll={handleContainerScroll}
    >
      {@render (children as Snippet)()}
    </ul>
  {:else if paginatedItems.length === 0}
    {#if renderEmpty && emptyText === undefined}
      <div class="px-4 py-6 text-center text-sm text-muted-foreground">{@render renderEmpty()}</div>
    {:else}
      <div class="px-4 py-6 text-center text-sm text-muted-foreground">{emptyText ?? i18n.t('common.noData')}</div>
    {/if}
  {:else if virtualActive}
    <div data-list-virtual="true" data-grid={grid ? 'true' : undefined}>
      <VirtualList
        items={paginatedItems}
        itemHeight={virtualCfg.itemHeight}
        estimatedItemHeight={virtualCfg.itemHeight}
        variableHeight={true}
        getEstimatedHeight={estimateVirtualItemHeight}
        columns={grid ? virtualGridCols : 1}
        gridGap={gridObj?.gutter ?? 12}
        height={virtualCfg.height}
        keyField={(item) => item.id}
        {...(onReachBottom ? { onendreached: onReachBottom } : {})}
      >
        {#snippet children(item, itemIndex)}
          {@const cardProps = typeof itemCardProps === 'function' ? itemCardProps(item, itemIndex) : itemCardProps}
          <ItemListRow
            {item} {itemIndex} asLi={false} {metas} {itemLayout} {size} {hoverable} grid={Boolean(grid)} {split}
            selectable={effectiveSelectable} {rowSelection} {expandable}
            isExpanded={expandedKeys.includes(item.id)} isSelected={effectiveSelectedKeys.includes(item.id)}
            {cardProps} {showActions} {showExtra} {editable}
            isEditing={Boolean(editable) && effectiveEditableKeys.includes(item.id)}
            onStartEdit={startEditableItem} onStopEdit={stopEditableItem}
            {renderItem} children={children as Snippet<[ListItem]> | undefined}
            {actions} {extraSlot} {expandedRowRender}
            onToggleSelect={toggleSelect} onToggleExpand={toggleExpand} {onMetaAction}
          />
        {/snippet}
      </VirtualList>
    </div>
  {:else}
    <ul
      class={cn(
        'svadmin-item-list m-0 list-none rounded-[var(--radius)] border border-border bg-card p-0',
        grid &&
          'grid grid-cols-[repeat(var(--il-cols,1),minmax(0,1fr))] p-3 sm:grid-cols-[repeat(var(--il-cols-sm,var(--il-cols,2)),minmax(0,1fr))] md:grid-cols-[repeat(var(--il-cols-md,var(--il-cols-sm,2)),minmax(0,1fr))] lg:grid-cols-[repeat(var(--il-cols-lg,var(--il-cols-md,3)),minmax(0,1fr))] xl:grid-cols-[repeat(var(--il-cols-xl,var(--il-cols-lg,3)),minmax(0,1fr))] 2xl:grid-cols-[repeat(var(--il-cols-2xl,var(--il-cols-xl,3)),minmax(0,1fr))]',
        hasScrollContainer && 'overflow-y-auto',
      )}
      data-grid={grid ? 'true' : undefined}
      data-list-scrollable={hasScrollContainer ? 'true' : undefined}
      style={listContainerStyle}
      onscroll={handleContainerScroll}
    >
      {#each paginatedItems as item, itemIndex (item.id)}
        {@const cardProps = typeof itemCardProps === 'function' ? itemCardProps(item, itemIndex) : itemCardProps}
        <ItemListRow
          {item} {itemIndex} asLi={true} {metas} {itemLayout} {size} {hoverable} grid={Boolean(grid)} {split}
          selectable={effectiveSelectable} {rowSelection} {expandable}
          isExpanded={expandedKeys.includes(item.id)} isSelected={effectiveSelectedKeys.includes(item.id)}
          {cardProps} {showActions} {showExtra} {editable}
          isEditing={Boolean(editable) && effectiveEditableKeys.includes(item.id)}
          onStartEdit={startEditableItem} onStopEdit={stopEditableItem}
          {renderItem} children={children as Snippet<[ListItem]> | undefined}
          {actions} {extraSlot} {expandedRowRender}
          onToggleSelect={toggleSelect} onToggleExpand={toggleExpand} {onMetaAction}
        />
      {/each}
    </ul>
  {/if}

  {#if scrollLoading && !isLoading}
    <div class="flex items-center justify-center gap-2 px-4 py-2 text-xs text-muted-foreground" role="status" data-list-scroll-loading="true">
      <Loader2 class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      <span>{i18n.t('common.loading')}</span>
    </div>
  {/if}

  {#if pagination}
    {@const totalPagesCount = Math.max(1, Math.ceil(effectiveTotal / pageSize))}
    <div class={cn('px-4 py-2', split && 'border-t border-border')}>
      <ListPagination
        current={currentPage} {pageSize} total={effectiveTotal} totalPages={totalPagesCount}
        hideOnSinglePage={paginationObj?.hideOnSinglePage ?? false}
        {...(paginationObj?.pageSizeOptions ? { pageSizeOptions: paginationObj.pageSizeOptions } : {})}
        {...(paginationObj?.showQuickJumper !== undefined ? { showQuickJumper: paginationObj.showQuickJumper } : {})}
        {...(paginationObj?.showSizeChanger !== undefined ? { showSizeChanger: paginationObj.showSizeChanger } : {})}
        {...(paginationObj?.showTotal !== undefined ? { showTotal: paginationObj.showTotal } : {})}
        {...(paginationObj?.simple !== undefined ? { simple: paginationObj.simple } : {})}
        onPageChange={(nextPage) => { internalPage = nextPage; paginationObj?.onChange?.(nextPage, pageSize); }}
        onPageSizeChange={(nextSize) => { internalPageSize = nextSize; internalPage = 1; paginationObj?.onShowSizeChange?.(1, nextSize); paginationObj?.onChange?.(1, nextSize); }}
      />
    </div>
  {/if}

  {#if loadMore}
    <div class={cn('px-4 py-3 text-center', split && 'border-t border-border')} data-list-load-more="true">{@render loadMore()}</div>
  {/if}

  {#if footer}
    <div class={cn('px-4 py-3 text-xs text-muted-foreground', split && 'border-t border-border')}>{@render footer()}</div>
  {/if}
</div>
