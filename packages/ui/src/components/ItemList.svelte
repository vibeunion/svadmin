<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { captureAdminContext, useList, type ValueEnumMap } from '@svadmin/core';
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Search, LayoutGrid, List, Loader2 } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import ItemListRow from './ItemListRow.svelte';
  import ListPagination from './ListPagination.svelte';
  import VirtualList from './VirtualList.svelte';
  import { cn } from '../utils.js';

  export interface ProListActionItem {
    key?: string | undefined;
    label: string;
    disabled?: boolean | undefined;
    onClick?: ((item: ListItem) => void) | undefined;
  }

  export interface ProListMetaFieldConfig {
    dataIndex?: string | undefined;
    valueType?: string | undefined;
    valueEnum?: ValueEnumMap | undefined;
    search?: boolean | undefined;
    onAction?: ((action: { key: string; label: string }, item: ListItem) => void) | undefined;
    render?: Snippet<[{ item: ListItem; record: Record<string, unknown> }]> | undefined;
  }

  export type ProListMetaSpec = string | ProListMetaFieldConfig;

  export interface ProListMetas {
    avatar?: ProListMetaSpec;
    title?: ProListMetaSpec;
    subTitle?: ProListMetaSpec;
    description?: ProListMetaSpec;
    content?: ProListMetaSpec;
    extra?: ProListMetaSpec;
    actions?: ProListMetaSpec;
    search?: ProListMetaSpec;
  }

  export interface ProListCardProps {
    bordered?: boolean | undefined;
    hoverable?: boolean | undefined;
    shadow?: boolean | undefined;
    class?: string | undefined;
  }

  export interface ProListGridConfig {
    cols?: 1 | 2 | 3 | 4 | number | undefined;
    column?: number | undefined;
    gutter?: number | [number, number] | undefined;
    xs?: number | undefined;
    sm?: number | undefined;
    md?: number | undefined;
    lg?: number | undefined;
    xl?: number | undefined;
    xxl?: number | undefined;
  }

  export interface ProListToolbarConfig {
    title?: string | undefined;
    subTitle?: string | undefined;
    search?: { placeholder?: string | undefined; onSearch?: ((value: string) => void) | undefined } | undefined;
    actions?: Snippet | undefined;
    filter?: Snippet | undefined;
    menu?: { items: Array<{ key: string; label: string }>; activeKey?: string | undefined; onChange?: ((key: string) => void) | undefined } | undefined;
  }

  export interface ProListRowSelection {
    selectedRowKeys?: string[] | undefined;
    defaultSelectedRowKeys?: string[] | undefined;
    type?: 'checkbox' | 'radio' | undefined;
    onChange?: ((selectedRowKeys: string[], selectedRows: ListItem[]) => void) | undefined;
    getCheckboxProps?: ((item: ListItem) => { disabled?: boolean | undefined }) | undefined;
  }

  export interface ListItem {
    id: string;
    title: string;
    subTitle?: string;
    description?: string;
    content?: string;
    avatar?: string;
    tags?: string[];
    extra?: string;
    disabled?: boolean;
    meta?: Record<string, unknown>;
  }

  export interface ProListProps {
    items?: ListItem[];
    dataSource?: ListItem[];
    resource?: string;
    request?: (params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem | Record<string, unknown>>; total: number }>;
    metas?: ProListMetas;
    bordered?: boolean;
    split?: boolean;
    loading?: boolean;
    scrollLoading?: boolean;
    hoverable?: boolean;
    size?: 'small' | 'default' | 'large';
    emptyText?: string;
    rowKey?: string;
    titleField?: string;
    descriptionField?: string;
    grid?: boolean | ProListGridConfig;
    allowViewSwitch?: boolean;
    searchable?: boolean;
    searchPlaceholder?: string;
    selectable?: boolean;
    selectedKeys?: string[];
    expandable?: boolean;
    expandedKeys?: string[];
    pagination?: boolean | { pageSize?: number };
    virtualList?: boolean | { itemHeight?: number; height?: number };
    virtual?: boolean | undefined;
    itemHeight?: number | undefined;
    viewportHeight?: number | undefined;
    toolbar?: ProListToolbarConfig | undefined;
    itemCardProps?: ProListCardProps | ((item: ListItem, index: number) => ProListCardProps) | undefined;
    rowSelection?: ProListRowSelection | undefined;
    onMetaAction?: ((action: { key: string; label: string }, item: ListItem) => void) | undefined;
    itemLayout?: 'horizontal' | 'vertical';
    showActions?: 'hover' | 'always';
    showExtra?: 'hover' | 'always';
    editable?: {
      onSave?: (key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> | void;
      onDelete?: (key: string, row: Record<string, unknown>) => Promise<void> | void;
    } | undefined;
    actionRef?: ((actions: { reload: () => void; reset: () => void }) => void) | undefined;
    loadMore?: Snippet;
    onReachBottom?: () => void;
    header?: Snippet;
    footer?: Snippet;
    batchActions?: Snippet<[{ selectedKeys: string[]; clear: () => void }]>;
    actions?: Snippet<[ListItem]>;
    extraSlot?: Snippet<[ListItem]>;
    expandedRowRender?: Snippet<[ListItem]>;
    onSelectionChange?: (keys: string[]) => void;
    renderItem?: Snippet<[ListItem]>;
    children?: Snippet | Snippet<[ListItem]>;
    class?: string;
  }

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
    size = 'default',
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
  }: ProListProps = $props();

  const i18n = useTranslation();
  const hasResource = untrack(() => Boolean(resource));
  const adminContext = hasResource ? captureAdminContext() : undefined;
  const boundContract = $derived(
    hasResource && resource && adminContext
      ? adminContext.resources.find((r) => r.name === resource)?.contract
      : undefined,
  );

  let currentPage = $state(1);
  let pageSize = $state(untrack(() => (typeof pagination === 'object' && pagination.pageSize ? pagination.pageSize : 10)));
  let searchQuery = $state('');
  let requestItems = $state<ListItem[]>([]);
  let requestTotal = $state(0);
  let requestLoading = $state(false);
  let requestError = $state<string | null>(null);
  let reloadTick = $state(0);
  let requestEpoch = 0;

  function metaKey(spec: ProListMetaSpec | undefined, fallback: string): string {
    if (typeof spec === 'string') return spec;
    return spec?.dataIndex ?? fallback;
  }
  function metaConfig(spec: ProListMetaSpec | undefined): ProListMetaFieldConfig | undefined {
    return spec && typeof spec === 'object' ? spec : undefined;
  }

  function mapRecordWithMetas(record: ListItem | Record<string, unknown>): ListItem {
    const rec = record as Record<string, unknown>;
    const nestedMeta =
      rec['meta'] && typeof rec['meta'] === 'object' && !Array.isArray(rec['meta'])
        ? (rec['meta'] as Record<string, unknown>)
        : undefined;
    const readRec = (key: string): unknown => rec[key] ?? nestedMeta?.[key];
    const tKey = metaKey(metas?.title, titleField);
    const dKey = metaKey(metas?.description, descriptionField);
    const base: ListItem = {
      id: String(rec[rowKey] ?? rec['id'] ?? ''),
      title: String(readRec(tKey) ?? rec['name'] ?? rec[rowKey] ?? ''),
      meta: nestedMeta ? { ...rec, ...nestedMeta } : rec,
    };
    const subKey = metaKey(metas?.subTitle, 'subTitle');
    const subVal = readRec(subKey);
    if (subVal !== undefined && subVal !== null) base.subTitle = String(subVal);
    const descVal = readRec(dKey);
    if (descVal !== undefined && descVal !== null) base.description = String(descVal);
    const avKey = metaKey(metas?.avatar, 'avatar');
    const avVal = readRec(avKey);
    if (avVal !== undefined && avVal !== null) base.avatar = String(avVal);
    const cKey = metaKey(metas?.content, 'content');
    const contentVal = readRec(cKey);
    if (contentVal !== undefined && contentVal !== null) base.content = String(contentVal);
    if (Array.isArray(rec['tags'])) base.tags = rec['tags'].map(String);
    const eKey = metaKey(metas?.extra, 'extra');
    const extraVal = readRec(eKey);
    if (extraVal != null) base.extra = String(extraVal);
    if (typeof rec['disabled'] === 'boolean') base.disabled = rec['disabled'];
    return base;
  }

  $effect(() => {
    actionRef?.({
      reload: () => { reloadTick += 1; },
      reset: () => { searchQuery = ''; currentPage = 1; reloadTick += 1; },
    });
  });

  $effect(() => {
    void reloadTick;
    const fn = request;
    if (!fn) return;
    const params = { page: currentPage, pageSize, search: searchQuery.trim() };
    const epoch = ++requestEpoch;
    requestLoading = true;
    requestError = null;
    fn(params)
      .then((res) => {
        if (epoch !== requestEpoch) return;
        requestItems = (res.data ?? []).map(mapRecordWithMetas);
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
      }))
    : undefined;

  const remoteItems = $derived.by((): ListItem[] => {
    const queryResult = listQuery?.data as { data?: Record<string, unknown>[]; total?: number } | undefined;
    const records = queryResult?.data ?? [];
    return records.map(mapRecordWithMetas);
  });

  const rawItems = $derived(
    request
      ? requestItems
      : hasResource
        ? remoteItems
        : (dataSource ?? itemsProp).map((item) => (metas ? mapRecordWithMetas(item) : item)),
  );
  const effectiveSearchable = $derived(searchable || Boolean(metas?.search) || Boolean(toolbar?.search));
  const effectiveSelectable = $derived(selectable || Boolean(rowSelection));
  const effectiveSelectedKeys = $derived(rowSelection?.selectedRowKeys ?? selectedKeys);
  $effect(() => {
    if (rowSelection?.defaultSelectedRowKeys?.length && selectedKeys.length === 0 && !rowSelection.selectedRowKeys) {
      selectedKeys = [...rowSelection.defaultSelectedRowKeys];
    }
  });

  const allItems = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || request) return rawItems;
    const titleSearchable = metaConfig(metas?.title)?.search !== false;
    const subSearchable = metaConfig(metas?.subTitle)?.search !== false;
    const descSearchable = metaConfig(metas?.description)?.search !== false;
    const contentSearchable = metaConfig(metas?.content)?.search !== false;
    const extraSearchable = metaConfig(metas?.extra)?.search !== false;
    const customSearchKey = metas?.search ? metaKey(metas.search, '') : '';
    return rawItems.filter((item) => {
      if (titleSearchable && item.title.toLowerCase().includes(q)) return true;
      if (descSearchable && item.description && item.description.toLowerCase().includes(q)) return true;
      if (subSearchable && item.subTitle && item.subTitle.toLowerCase().includes(q)) return true;
      if (contentSearchable && item.content && item.content.toLowerCase().includes(q)) return true;
      if (extraSearchable && item.extra && item.extra.toLowerCase().includes(q)) return true;
      if (customSearchKey && item.meta && String(item.meta[customSearchKey] ?? '').toLowerCase().includes(q)) return true;
      return false;
    });
  });
  const paginatedItems = $derived.by(() => {
    if (!pagination || hasResource || request) return allItems;
    const start = (currentPage - 1) * pageSize;
    return allItems.slice(start, start + pageSize);
  });
  const effectiveTotal = $derived(
    request
      ? requestTotal
      : hasResource
        ? ((listQuery?.data as { total?: number } | undefined)?.total ?? allItems.length)
        : allItems.length,
  );
  const isLoading = $derived(loading || requestLoading || Boolean(listQuery?.isLoading));

  function clearSelection(): void {
    selectedKeys = [];
    onSelectionChange?.([]);
    rowSelection?.onChange?.([], []);
  }

  const gridObj = $derived(typeof grid === 'object' ? grid : null);
  const gridStyle = $derived.by(() => {
    if (!grid) return undefined;
    const baseCols = Math.max(1, gridObj?.column ?? gridObj?.cols ?? 3);
    const hasExplicitBreakpoints = Boolean(
      gridObj && (gridObj.xs || gridObj.sm || gridObj.md || gridObj.lg || gridObj.xl || gridObj.xxl),
    );
    const xsCols = gridObj?.xs ?? (gridObj?.column && !hasExplicitBreakpoints ? baseCols : 1);
    const smCols = gridObj?.sm ?? (hasExplicitBreakpoints ? xsCols : Math.min(2, baseCols));
    const mdCols = gridObj?.md ?? smCols;
    const lgCols = gridObj?.lg ?? (hasExplicitBreakpoints ? mdCols : baseCols);
    const xlCols = gridObj?.xl ?? lgCols;
    const xxlCols = gridObj?.xxl ?? xlCols;
    const gx = gridObj?.gutter !== undefined ? (Array.isArray(gridObj.gutter) ? gridObj.gutter[0] : gridObj.gutter) : 12;
    const gy = gridObj?.gutter !== undefined ? (Array.isArray(gridObj.gutter) ? gridObj.gutter[1] : gridObj.gutter) : 12;
    return `--il-cols: ${xsCols}; --il-cols-sm: ${smCols}; --il-cols-md: ${mdCols}; --il-cols-lg: ${lgCols}; --il-cols-xl: ${xlCols}; --il-cols-2xl: ${xxlCols}; column-gap: ${gx}px; row-gap: ${gy}px;`;
  });

  function toggleSelect(item: ListItem): void {
    const id = item.id;
    const next = rowSelection?.type === 'radio'
      ? [id]
      : effectiveSelectedKeys.includes(id)
        ? effectiveSelectedKeys.filter((k) => k !== id)
        : [...effectiveSelectedKeys, id];
    selectedKeys = next;
    onSelectionChange?.(next);
    if (rowSelection?.onChange) {
      const selectedRows = rawItems.filter((entry) => next.includes(entry.id));
      rowSelection.onChange(next, selectedRows);
    }
  }

  const virtualActive = $derived((virtual || Boolean(virtualList)) && !grid);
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

  const useComposableChildren = $derived(
    Boolean(children && !dataSource && itemsProp.length === 0 && !resource && !request),
  );

  function handleContainerScroll(event: Event): void {
    if (!onReachBottom) return;
    const target = event.currentTarget as HTMLElement | null;
    if (!target) return;
    if (target.scrollHeight - target.scrollTop - target.clientHeight <= 24) {
      onReachBottom();
    }
  }
</script>

<div
  data-svadmin-component="ProList"
  data-size={size}
  data-hoverable={hoverable ? 'true' : undefined}
  class={cn(
    'svadmin-pro-list',
    bordered && 'rounded-md border border-border bg-card',
    className,
  )}
>
  {#if header || toolbar || effectiveSearchable || allowViewSwitch}
    <div class={cn('flex flex-wrap items-center justify-between gap-2 px-4 py-3 font-medium text-sm text-foreground', split && 'border-b border-border')} data-svadmin-prolist-toolbar>
      {#if header}
        <div>{@render header()}</div>
      {:else if toolbar?.title || toolbar?.subTitle || toolbar?.menu}
        <div class="flex flex-wrap items-center gap-3">
          {#if toolbar.title}
            <span class="font-semibold text-foreground">{toolbar.title}</span>
          {/if}
          {#if toolbar.subTitle}
            <span class="text-xs text-muted-foreground font-normal">{toolbar.subTitle}</span>
          {/if}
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
        {#if toolbar?.filter}
          {@render toolbar.filter()}
        {/if}
        {#if effectiveSearchable}
          <div class="relative">
            <Search class="pointer-events-none absolute start-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              data-svadmin-prolist-search
              bind:value={searchQuery}
              oninput={() => {
                currentPage = 1;
                toolbar?.search?.onSearch?.(searchQuery);
              }}
              placeholder={toolbar?.search?.placeholder ?? searchPlaceholder ?? i18n.t('common.search')}
              class="h-7.5 w-48 rounded-md border border-input bg-background ps-8 pe-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
        {/if}
        {#if toolbar?.actions}
          {@render toolbar.actions()}
        {/if}
        {#if allowViewSwitch}
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            data-svadmin-prolist-view-switch
            aria-label={grid ? 'Switch to list view' : 'Switch to card view'}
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
      <span class="font-medium text-foreground">{effectiveSelectedKeys.length} selected</span>
      <div class="flex items-center gap-2">
        {@render batchActions({ selectedKeys: effectiveSelectedKeys, clear: clearSelection })}
      </div>
    </div>
  {/if}

  {#if requestError}
    <div class="px-4 py-3 text-xs text-destructive" role="alert" data-svadmin-prolist-error>{requestError}</div>
  {:else if isLoading}
    <div class="space-y-2 p-4" role="status" aria-busy="true">
      {#each [1, 2, 3] as row (row)}
        <Skeleton class="h-12 w-full" />
      {/each}
    </div>
  {:else if useComposableChildren}
    <ul
      class={cn('svadmin-item-list m-0 p-0 list-none', grid && 'grid p-3', hasScrollContainer && 'overflow-y-auto')}
      data-list-composable="true"
      data-grid={grid ? 'true' : undefined}
      data-list-scrollable={hasScrollContainer ? 'true' : undefined}
      style={listContainerStyle}
      onscroll={handleContainerScroll}
    >
      {@render (children as Snippet)()}
    </ul>
  {:else if paginatedItems.length === 0}
    <div class="px-4 py-6 text-center text-sm text-muted-foreground">
      {emptyText ?? i18n.t('common.noData')}
    </div>
  {:else if virtualActive}
    <div data-list-virtual="true">
      <VirtualList
        items={paginatedItems}
        itemHeight={virtualCfg.itemHeight}
        height={virtualCfg.height}
        {...(onReachBottom ? { onendreached: onReachBottom } : {})}
      >
        {#snippet children(item, itemIndex)}
          {@const cardProps = typeof itemCardProps === 'function' ? itemCardProps(item, itemIndex) : itemCardProps}
          <ItemListRow
            {item}
            {itemIndex}
            asLi={false}
            {metas}
            {itemLayout}
            {size}
            {hoverable}
            grid={false}
            {split}
            selectable={effectiveSelectable}
            {rowSelection}
            {expandable}
            isExpanded={expandedKeys.includes(item.id)}
            isSelected={effectiveSelectedKeys.includes(item.id)}
            {cardProps}
            {showActions}
            {showExtra}
            {editable}
            {renderItem}
            children={children as Snippet<[ListItem]> | undefined}
            {actions}
            {extraSlot}
            {expandedRowRender}
            onToggleSelect={toggleSelect}
            onToggleExpand={toggleExpand}
            {onMetaAction}
          />
        {/snippet}
      </VirtualList>
    </div>
  {:else}
    <ul
      class={cn('svadmin-item-list m-0 p-0 list-none', grid && 'grid p-3', hasScrollContainer && 'overflow-y-auto')}
      data-grid={grid ? 'true' : undefined}
      data-list-scrollable={hasScrollContainer ? 'true' : undefined}
      style={listContainerStyle}
      onscroll={handleContainerScroll}
    >
      {#each paginatedItems as item, itemIndex (item.id)}
        {@const cardProps = typeof itemCardProps === 'function' ? itemCardProps(item, itemIndex) : itemCardProps}
        <ItemListRow
          {item}
          {itemIndex}
          asLi={true}
          {metas}
          {itemLayout}
          {size}
          {hoverable}
          grid={Boolean(grid)}
          {split}
          selectable={effectiveSelectable}
          {rowSelection}
          {expandable}
          isExpanded={expandedKeys.includes(item.id)}
          isSelected={effectiveSelectedKeys.includes(item.id)}
          {cardProps}
          {showActions}
          {showExtra}
          {editable}
          {renderItem}
          children={children as Snippet<[ListItem]> | undefined}
          {actions}
          {extraSlot}
          {expandedRowRender}
          onToggleSelect={toggleSelect}
          onToggleExpand={toggleExpand}
          {onMetaAction}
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

  {#if pagination && effectiveTotal > pageSize}
    <div class={cn('px-4 py-2', split && 'border-t border-border')}>
      <ListPagination
        current={currentPage}
        {pageSize}
        total={effectiveTotal}
        totalPages={Math.max(1, Math.ceil(effectiveTotal / pageSize))}
        onPageChange={(nextPage) => { currentPage = nextPage; }}
        onPageSizeChange={(nextSize) => { pageSize = nextSize; currentPage = 1; }}
      />
    </div>
  {/if}

  {#if loadMore}
    <div class={cn('px-4 py-3 text-center', split && 'border-t border-border')} data-list-load-more="true">
      {@render loadMore()}
    </div>
  {/if}

  {#if footer}
    <div class={cn('px-4 py-3 text-xs text-muted-foreground', split && 'border-t border-border')}>
      {@render footer()}
    </div>
  {/if}
</div>

<style>
  .svadmin-item-list[data-grid='true'] {
    display: grid;
    grid-template-columns: repeat(var(--il-cols, 1), minmax(0, 1fr));
  }
  @media (min-width: 640px) {
    .svadmin-item-list[data-grid='true'] { grid-template-columns: repeat(var(--il-cols-sm, var(--il-cols, 2)), minmax(0, 1fr)); }
  }
  @media (min-width: 768px) {
    .svadmin-item-list[data-grid='true'] { grid-template-columns: repeat(var(--il-cols-md, var(--il-cols-sm, 2)), minmax(0, 1fr)); }
  }
  @media (min-width: 1024px) {
    .svadmin-item-list[data-grid='true'] { grid-template-columns: repeat(var(--il-cols-lg, var(--il-cols-md, 3)), minmax(0, 1fr)); }
  }
  @media (min-width: 1280px) {
    .svadmin-item-list[data-grid='true'] { grid-template-columns: repeat(var(--il-cols-xl, var(--il-cols-lg, 3)), minmax(0, 1fr)); }
  }
  @media (min-width: 1536px) {
    .svadmin-item-list[data-grid='true'] { grid-template-columns: repeat(var(--il-cols-2xl, var(--il-cols-xl, 3)), minmax(0, 1fr)); }
  }
</style>
