<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { captureAdminContext, useList } from '@svadmin/core';
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronRight, Search, LayoutGrid, List } from '@lucide/svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import { Skeleton } from './ui/skeleton/index.js';
  import ListPagination from './ListPagination.svelte';
  import { cn } from '../utils.js';

  export interface ProListMetas {
    avatar?: string;
    title?: string;
    subTitle?: string;
    description?: string;
    content?: string;
    actions?: string;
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
    emptyText?: string;
    rowKey?: string;
    titleField?: string;
    descriptionField?: string;
    grid?: boolean | { cols?: 1 | 2 | 3 | 4 };
    allowViewSwitch?: boolean;
    searchable?: boolean;
    searchPlaceholder?: string;
    selectable?: boolean;
    selectedKeys?: string[];
    expandable?: boolean;
    expandedKeys?: string[];
    pagination?: boolean | { pageSize?: number };
    header?: Snippet;
    footer?: Snippet;
    batchActions?: Snippet<[{ selectedKeys: string[]; clear: () => void }]>;
    actions?: Snippet<[ListItem]>;
    extraSlot?: Snippet<[ListItem]>;
    expandedRowRender?: Snippet<[ListItem]>;
    onSelectionChange?: (keys: string[]) => void;
    children?: Snippet<[ListItem]>;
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
    header,
    footer,
    batchActions,
    actions,
    extraSlot,
    expandedRowRender,
    onSelectionChange,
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
  let requestEpoch = 0;

  function mapRecordWithMetas(record: ListItem | Record<string, unknown>): ListItem {
    const rec = record as Record<string, unknown>;
    const tKey = metas?.title ?? titleField;
    const dKey = metas?.description ?? descriptionField;
    const base: ListItem = {
      id: String(rec[rowKey] ?? rec['id'] ?? ''),
      title: String(rec[tKey] ?? rec['name'] ?? rec[rowKey] ?? ''),
      meta: rec,
    };
    const subVal = metas?.subTitle ? rec[metas.subTitle] : rec['subTitle'];
    if (subVal !== undefined && subVal !== null) base.subTitle = String(subVal);
    const descVal = rec[dKey];
    if (descVal !== undefined && descVal !== null) base.description = String(descVal);
    const avVal = metas?.avatar ? rec[metas.avatar] : rec['avatar'];
    if (avVal !== undefined && avVal !== null) base.avatar = String(avVal);
    const contentVal = metas?.content ? rec[metas.content] : rec['content'];
    if (contentVal !== undefined && contentVal !== null) base.content = String(contentVal);
    if (Array.isArray(rec['tags'])) base.tags = rec['tags'].map(String);
    if (rec['extra'] != null) base.extra = String(rec['extra']);
    if (typeof rec['disabled'] === 'boolean') base.disabled = rec['disabled'];
    return base;
  }

  function resolveItemActionList(item: ListItem): string[] {
    const actionsKey = metas?.actions;
    if (!actionsKey || !item.meta) return [];
    const raw = item.meta[actionsKey];
    if (Array.isArray(raw)) return raw.map(String).filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) return [raw.trim()];
    return [];
  }

  $effect(() => {
    const fn = request;
    if (!fn) return;
    const params = { page: currentPage, pageSize, search: searchQuery.trim() };
    const epoch = ++requestEpoch;
    requestLoading = true;
    fn(params)
      .then((res) => {
        if (epoch !== requestEpoch) return;
        requestItems = (res.data ?? []).map(mapRecordWithMetas);
        requestTotal = res.total ?? requestItems.length;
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
  const allItems = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || request) return rawItems;
    return rawItems.filter((item) =>
      item.title.toLowerCase().includes(q)
      || (item.description && item.description.toLowerCase().includes(q))
      || (item.subTitle && item.subTitle.toLowerCase().includes(q)),
    );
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
  }

  const gridClass = $derived.by(() => {
    if (!grid) return '';
    const cols = typeof grid === 'object' ? (grid.cols ?? 3) : 3;
    if (cols === 1) return 'grid grid-cols-1 gap-3';
    if (cols === 2) return 'grid grid-cols-1 sm:grid-cols-2 gap-3';
    if (cols === 4) return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3';
    return 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3';
  });

  function toggleSelect(id: string): void {
    const next = selectedKeys.includes(id)
      ? selectedKeys.filter((k) => k !== id)
      : [...selectedKeys, id];
    selectedKeys = next;
    onSelectionChange?.(next);
  }

  function toggleExpand(id: string): void {
    expandedKeys = expandedKeys.includes(id)
      ? expandedKeys.filter((k) => k !== id)
      : [...expandedKeys, id];
  }
</script>

<div
  data-svadmin-component="ProList"
  class={cn(
    'svadmin-pro-list',
    bordered && 'rounded-md border border-border bg-card',
    className,
  )}
>
  {#if header || searchable || allowViewSwitch}
    <div class={cn('flex flex-wrap items-center justify-between gap-2 px-4 py-3 font-medium text-sm text-foreground', split && 'border-b border-border')}>
      {#if header}
        <div>{@render header()}</div>
      {/if}
      <div class="ml-auto flex items-center gap-2">
        {#if searchable}
          <div class="relative">
            <Search class="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="search"
              data-svadmin-prolist-search
              bind:value={searchQuery}
              oninput={() => { currentPage = 1; }}
              placeholder={searchPlaceholder ?? i18n.t('common.search')}
              class="h-7.5 w-48 rounded-md border border-input bg-background pl-8 pr-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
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

  {#if selectedKeys.length > 0 && batchActions}
    <div data-svadmin-prolist-batch-bar class="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2 text-xs">
      <span class="font-medium text-foreground">{selectedKeys.length} selected</span>
      <div class="flex items-center gap-2">
        {@render batchActions({ selectedKeys, clear: clearSelection })}
      </div>
    </div>
  {/if}

  {#if isLoading}
    <div class="space-y-2 p-4" role="status" aria-busy="true">
      {#each [1, 2, 3] as row (row)}
        <Skeleton class="h-12 w-full" />
      {/each}
    </div>
  {:else if paginatedItems.length === 0}
    <div class="px-4 py-6 text-center text-sm text-muted-foreground">
      {emptyText ?? i18n.t('common.noData')}
    </div>
  {:else}
    <ul class={cn('svadmin-item-list m-0 p-0 list-none', gridClass, grid && 'p-3')}>
      {#each paginatedItems as item (item.id)}
        {@const isExpanded = expandedKeys.includes(item.id)}
        {@const isSelected = selectedKeys.includes(item.id)}
        <li
          data-list-item-id={item.id}
          class={cn(
            'svadmin-item-list__item px-4 py-3',
            grid ? 'rounded-md border border-border bg-card' : split && 'border-b border-border last:border-b-0',
            isSelected && 'bg-accent/50',
          )}
        >
          {#if children}
            {@render children(item)}
          {:else}
            <div class="flex items-start justify-between gap-3">
              <div class="flex min-w-0 flex-1 items-start gap-3">
                {#if selectable}
                  <Checkbox
                    checked={isSelected}
                    disabled={item.disabled}
                    aria-label={item.title}
                    onCheckedChange={() => toggleSelect(item.id)}
                  />
                {/if}
                {#if expandable}
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-label={item.title}
                    class="mt-0.5 rounded p-0.5 text-muted-foreground hover:bg-muted"
                    onclick={() => toggleExpand(item.id)}
                  >
                    <ChevronRight class={cn('h-4 w-4 transition-transform', isExpanded && 'rotate-90')} />
                  </button>
                {/if}
                {#if item.avatar}
                  <Avatar src={item.avatar} alt={item.title} fallback={item.title.charAt(0).toUpperCase()} size="sm" />
                {/if}
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="svadmin-item-list__title m-0 font-medium text-sm text-foreground">{item.title}</p>
                    {#if item.subTitle}
                      <span class="text-xs text-muted-foreground">{item.subTitle}</span>
                    {/if}
                    {#if item.tags?.length}
                      {#each item.tags as tag (tag)}
                        <span class="inline-flex items-center rounded border border-border bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{tag}</span>
                      {/each}
                    {/if}
                  </div>
                  {#if item.description}
                    <p class="svadmin-item-list__description m-0 mt-1 text-xs text-muted-foreground">{item.description}</p>
                  {/if}
                  {#if item.content}
                    <div class="mt-1.5 text-xs text-foreground/90">{item.content}</div>
                  {/if}
                </div>
              </div>
              <div class="flex shrink-0 items-center gap-2">
                {#if extraSlot}
                  {@render extraSlot(item)}
                {:else if item.extra}
                  <span class="text-xs text-muted-foreground">{item.extra}</span>
                {/if}
                {#if actions}
                  <div class="flex items-center gap-1">
                    {@render actions(item)}
                  </div>
                {:else}
                  {@const metaActions = resolveItemActionList(item)}
                  {#if metaActions.length > 0}
                    <div class="flex items-center gap-1" data-list-meta-actions={item.id}>
                      {#each metaActions as actionLabel (actionLabel)}
                        <span class="inline-flex items-center rounded border border-border bg-muted/40 px-2 py-0.5 text-xs text-foreground">
                          {actionLabel}
                        </span>
                      {/each}
                    </div>
                  {/if}
                {/if}
              </div>
            </div>
            {#if expandable && isExpanded}
              <div class="mt-2 border-t border-border/60 pt-2 pl-7 text-xs text-muted-foreground" data-list-expanded={item.id}>
                {#if expandedRowRender}
                  {@render expandedRowRender(item)}
                {:else if item.description}
                  {item.description}
                {/if}
              </div>
            {/if}
          {/if}
        </li>
      {/each}
    </ul>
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

  {#if footer}
    <div class={cn('px-4 py-3 text-xs text-muted-foreground', split && 'border-t border-border')}>
      {@render footer()}
    </div>
  {/if}
</div>
