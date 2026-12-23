<script module lang="ts">
  export type {
    ProListEditable,
    ProListExpandable,
    ProListGridConfig,
    ProListMetaField,
    ProListMetas,
    ProListPaginationConfig,
    ProListProps,
    ProListRequestParams,
    ProListRequestResult,
    ProListRowSelection,
    ProListViewMode,
  } from './pro-list-types.js';
</script>

<script lang="ts" generics="T extends Record<string, unknown> = Record<string, unknown>">
  import { untrack } from 'svelte';
  import { Check, ChevronDown, ChevronRight, LayoutGrid, List, Loader2, Pencil, Search, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Badge } from './ui/badge/index.js';
  import { Button } from './ui/button/index.js';
  import { Checkbox } from './ui/checkbox/index.js';
  import EmptyState from './EmptyState.svelte';
  import ListPagination from './ListPagination.svelte';
  import { useComponentConfig } from './component-config.js';
  import { joinInlineStyles, resolveSemanticAnatomy } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import type {
    ProListMetaField as MetaField,
    ProListProps as ListProps,
    ProListViewMode as ViewMode,
  } from './pro-list-types.js';

  let {
    headerTitle,
    toolbarActions,
    dataSource = [],
    request,
    rowKey = 'id',
    metas,
    grid,
    viewMode: viewModeProp = $bindable<ViewMode | undefined>(undefined),
    showViewToggle = false,
    onViewModeChange,
    search = false,
    keyword = $bindable(''),
    onSearch,
    rowSelection = false,
    tableAlertOptionRender,
    expandable,
    expandedRowRender,
    editable = false,
    pagination = undefined,
    size = 'default',
    split = true,
    bordered = true,
    hoverable = false,
    loading: loadingProp = false,
    emptyText,
    onRowClick,
    classNames,
    styles: slotStyles,
    class: className = '',
    style: styleProp,
  }: ListProps<T> = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const isZh = $derived((i18n.locale ?? '').toLowerCase().startsWith('zh'));

  let internalViewMode = $state<ViewMode>(untrack(() => viewModeProp ?? (grid ? 'grid' : 'list')));
  const activeViewMode = $derived<ViewMode>(viewModeProp ?? internalViewMode);

  const paginationCfg = $derived(typeof pagination === 'object' ? pagination : undefined);
  let internalPage = $state(untrack(() => (typeof pagination === 'object' && pagination.current ? pagination.current : 1)));
  let internalPageSize = $state(
    untrack(() => (typeof pagination === 'object' ? (pagination.pageSize ?? pagination.defaultPageSize ?? 10) : 10)),
  );
  const currentPage = $derived(paginationCfg?.current ?? internalPage);
  const currentPageSize = $derived(paginationCfg?.pageSize ?? internalPageSize);

  let remoteRows = $state<readonly T[]>([]);
  let remoteTotal = $state<number | undefined>(undefined);
  let remoteLoading = $state(false);
  let reloadTick = $state(0);

  let internalSelectedKeys = $state<(string | number)[]>([]);
  const selectedKeys = $derived<readonly (string | number)[]>(
    rowSelection && rowSelection.selectedRowKeys !== undefined ? rowSelection.selectedRowKeys : internalSelectedKeys,
  );

  let internalExpandedKeys = $state<(string | number)[]>([]);
  let initializedDefaultExpand = false;
  const expandedKeys = $derived<readonly (string | number)[]>(
    expandable?.expandedRowKeys !== undefined ? expandable.expandedRowKeys : internalExpandedKeys,
  );

  let editingRowKey = $state<string | number | null>(null);
  let editDraft = $state<Record<string, string>>({});
  let savingKey = $state<string | number | null>(null);


  function resolveKey(item: T, index: number): string | number {
    if (typeof rowKey === 'function') return rowKey(item, index);
    const val = item[rowKey];
    return typeof val === 'string' || typeof val === 'number' ? val : index;
  }

  function readMetaValue(item: T, field: MetaField<T> | undefined, fallbackKey: string): unknown {
    const key = field?.dataIndex ?? fallbackKey;
    return item[key];
  }

  $effect(() => {
    const fn = request;
    if (!fn) return;
    const page = currentPage;
    const pageSize = currentPageSize;
    const kw = keyword;
    void reloadTick;
    let active = true;
    remoteLoading = true;
    void fn({ current: page, pageSize, keyword: kw })
      .then((res) => {
        if (!active) return;
        remoteRows = res.data ?? [];
        remoteTotal = res.total ?? res.data.length;
      })
      .finally(() => {
        if (active) remoteLoading = false;
      });
    return () => {
      active = false;
    };
  });

  export async function reload(): Promise<void> {
    reloadTick += 1;
  }

  const allSourceItems = $derived<readonly T[]>(request ? remoteRows : dataSource);

  $effect.pre(() => {
    if (!initializedDefaultExpand && expandable?.defaultExpandAllRows && allSourceItems.length > 0) {
      initializedDefaultExpand = true;
      internalExpandedKeys = allSourceItems.map((item, idx) => resolveKey(item, idx));
    }
  });

  const filteredLocalItems = $derived.by<readonly T[]>(() => {
    if (request) return allSourceItems;
    const q = keyword.trim().toLowerCase();
    if (!q) return allSourceItems;
    const searchableKeys = [
      metas?.title?.search !== false ? (metas?.title?.dataIndex ?? 'title') : null,
      metas?.subTitle?.search !== false ? (metas?.subTitle?.dataIndex ?? 'subTitle') : null,
      metas?.typeTag?.search !== false ? (metas?.typeTag?.dataIndex ?? 'typeTag') : null,
      metas?.description?.search !== false ? (metas?.description?.dataIndex ?? 'description') : null,
    ].filter((k): k is string => Boolean(k));
    return allSourceItems.filter((item) =>
      searchableKeys.some((k) => {
        const raw = item[k];
        return raw !== null && raw !== undefined && String(raw).toLowerCase().includes(q);
      }),
    );
  });

  const totalCount = $derived(request ? (remoteTotal ?? remoteRows.length) : filteredLocalItems.length);
  const effectiveItems = $derived.by<readonly T[]>(() => {
    if (pagination === false || request) return filteredLocalItems;
    const start = (currentPage - 1) * currentPageSize;
    return filteredLocalItems.slice(start, start + currentPageSize);
  });
  const isLoading = $derived(loadingProp || remoteLoading);
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'ProList',
      props: { viewMode: activeViewMode, size, split, bordered, hoverable, count: effectiveItems.length },
      baseStyles: { root: styleProp },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );

  function setViewMode(next: ViewMode): void {
    internalViewMode = next;
    if (viewModeProp !== undefined) viewModeProp = next;
    onViewModeChange?.(next);
  }

  function updateSelection(nextKeys: (string | number)[]): void {
    if (!rowSelection) return;
    if (rowSelection.selectedRowKeys === undefined) internalSelectedKeys = nextKeys;
    const keySet = new Set(nextKeys);
    const matchedRows = allSourceItems.filter((item, idx) => keySet.has(resolveKey(item, idx)));
    rowSelection.onChange?.(nextKeys, [...matchedRows]);
  }

  function toggleRowSelected(key: string | number): void {
    const exists = selectedKeys.includes(key);
    updateSelection(exists ? selectedKeys.filter((k) => k !== key) : [...selectedKeys, key]);
  }

  function cleanSelected(): void {
    updateSelection([]);
  }

  function toggleExpand(key: string | number): void {
    const exists = expandedKeys.includes(key);
    const next = exists ? expandedKeys.filter((k) => k !== key) : [...expandedKeys, key];
    if (expandable?.expandedRowKeys === undefined) internalExpandedKeys = next;
    expandable?.onExpandedRowsChange?.(next);
  }

  function beginEdit(item: T, key: string | number): void {
    if (!editable) return;
    const titleKey = metas?.title?.dataIndex ?? 'title';
    const subKey = metas?.subTitle?.dataIndex ?? 'subTitle';
    const descKey = metas?.description?.dataIndex ?? 'description';
    editingRowKey = key;
    editDraft = {
      [titleKey]: item[titleKey] != null ? String(item[titleKey]) : '',
      [subKey]: item[subKey] != null ? String(item[subKey]) : '',
      [descKey]: item[descKey] != null ? String(item[descKey]) : '',
    };
  }

  function cancelEdit(item: T, key: string | number): void {
    editingRowKey = null;
    editDraft = {};
    if (editable) editable.onCancel?.(key, item);
  }

  async function saveEdit(item: T, key: string | number): Promise<void> {
    if (!editable) return;
    const updated = { ...item, ...editDraft } as T;
    savingKey = key;
    try {
      await editable.onSave?.(key, updated, item);
      editingRowKey = null;
      editDraft = {};
    } finally {
      savingKey = null;
    }
  }

  const gridColsClass = $derived.by(() => {
    const cols = grid?.column ?? 3;
    if (cols === 1) return 'grid-cols-1';
    if (cols === 2) return 'grid-cols-1 sm:grid-cols-2';
    if (cols === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
    return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
  });
  const itemPadClass = $derived(
    size === 'small' ? 'px-3 py-2 text-xs' : size === 'large' ? 'px-5 py-4 text-sm' : 'px-4 py-3 text-sm',
  );
  const searchPlaceholder = $derived(
    typeof search === 'object' && search.placeholder
      ? search.placeholder
      : isZh
        ? '搜索列表项…'
        : 'Search list…',
  );
</script>

<div
  class={cn('svadmin-pro-list flex w-full min-w-0 flex-col gap-3 text-foreground', anatomy.classes.root, className)}
  style={anatomy.styles.root}
  data-svadmin-component="ProList"
  data-view-mode={activeViewMode}
  data-size={size}
>
  {#if headerTitle || search || showViewToggle || toolbarActions}
    <div
      class={cn('flex flex-wrap items-center justify-between gap-2', anatomy.classes.toolbar)}
      style={anatomy.styles.toolbar}
      data-testid="pro-list-toolbar"
    >
      <div class="flex min-w-0 items-center gap-2">
        {#if headerTitle}
          <div class="truncate text-base font-semibold text-foreground">
            {#if typeof headerTitle === 'string'}{headerTitle}{:else}{@render headerTitle()}{/if}
          </div>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-2 ms-auto">
        {#if search}
          <div
            class={cn(
              'flex h-8 w-56 items-center gap-1.5 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2)] px-2.5 text-sm transition-colors hover:bg-[var(--svadmin-fill-3)] focus-within:border-[var(--ring)] focus-within:bg-card',
              anatomy.classes.search,
            )}
            style={anatomy.styles.search}
          >
            <Search class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              type="search"
              data-testid="pro-list-search-input"
              class="min-w-0 flex-1 border-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              bind:value={keyword}
              oninput={() => {
                internalPage = 1;
                onSearch?.(keyword);
              }}
            />
          </div>
        {/if}

        {#if showViewToggle}
          <div
            class="inline-flex h-8 items-center rounded-[2px] bg-[var(--svadmin-fill-2)] p-0.5"
            role="group"
            aria-label={isZh ? '视图模式' : 'View mode'}
            data-testid="pro-list-view-toggle"
          >
            <button
              type="button"
              data-testid="pro-list-view-list"
              aria-pressed={activeViewMode === 'list'}
              aria-label={isZh ? '列表视图' : 'List view'}
              class={cn(
                'inline-flex size-7 items-center justify-center rounded-[2px] border-0 transition-colors cursor-pointer',
                activeViewMode === 'list' ? 'bg-card text-primary shadow-2xs' : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
              onclick={() => setViewMode('list')}
            >
              <List class="size-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="pro-list-view-grid"
              aria-pressed={activeViewMode === 'grid'}
              aria-label={isZh ? '网格视图' : 'Grid view'}
              class={cn(
                'inline-flex size-7 items-center justify-center rounded-[2px] border-0 transition-colors cursor-pointer',
                activeViewMode === 'grid' ? 'bg-card text-primary shadow-2xs' : 'bg-transparent text-muted-foreground hover:text-foreground',
              )}
              onclick={() => setViewMode('grid')}
            >
              <LayoutGrid class="size-3.5" aria-hidden="true" />
            </button>
          </div>
        {/if}

        {#if toolbarActions}
          {@render toolbarActions()}
        {/if}
      </div>
    </div>
  {/if}

  {#if rowSelection && selectedKeys.length > 0}
    {@const selectedSet = new Set(selectedKeys)}
    {@const selectedRows = allSourceItems.filter((item, idx) => selectedSet.has(resolveKey(item, idx)))}
    <div
      class={cn(
        'flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-[var(--primary-light-1,var(--accent))] px-3.5 py-2 text-xs text-foreground',
        anatomy.classes.alert,
      )}
      style={anatomy.styles.alert}
      role="status"
      data-testid="pro-list-selection-alert"
    >
      <span class="font-medium">
        {isZh ? `已选择 ${selectedKeys.length} 项` : `Selected ${selectedKeys.length} items`}
      </span>
      <div class="flex items-center gap-2">
        {#if tableAlertOptionRender}
          {@render tableAlertOptionRender({ selectedRowKeys: selectedKeys, selectedRows, onCleanSelected: cleanSelected })}
        {/if}
        <button
          type="button"
          data-testid="pro-list-clear-selection"
          class="border-0 bg-transparent p-0 text-xs font-medium text-primary hover:underline cursor-pointer"
          onclick={cleanSelected}
        >
          {isZh ? '取消选择' : 'Clear selection'}
        </button>
      </div>
    </div>
  {/if}

  {#if isLoading && effectiveItems.length === 0}
    <div class="flex items-center justify-center gap-2 rounded-md border border-border bg-card py-12 text-xs text-muted-foreground" role="status">
      <Loader2 class="size-4 animate-spin" aria-hidden="true" />
      <span>{i18n.t('common.loading')}</span>
    </div>
  {:else if effectiveItems.length === 0}
    <div class="rounded-md border border-border bg-card py-8">
      <EmptyState title={emptyText ?? i18n.t('common.noData')} />
    </div>
  {:else}
    <div
      class={cn(
        activeViewMode === 'grid'
          ? cn('grid gap-3', gridColsClass)
          : cn(
              'flex flex-col overflow-hidden rounded-md bg-card',
              bordered && 'border border-border',
              split && 'divide-y divide-border',
            ),
        anatomy.classes.list,
      )}
      style={joinInlineStyles(
        activeViewMode === 'grid' && grid?.gutter ? `gap:${grid.gutter}px` : undefined,
        anatomy.styles.list,
      )}
      data-testid="pro-list-container"
    >
      {#each effectiveItems as item, index (resolveKey(item, index))}
        {@const key = resolveKey(item, index)}
        {@const isSelected = Boolean(rowSelection && selectedKeys.includes(key))}
        {@const isExpanded = Boolean(expandedRowRender && expandedKeys.includes(key))}
        {@const isEditing = editingRowKey === key}
        {@const titleField = metas?.title}
        {@const subTitleField = metas?.subTitle}
        {@const tagField = metas?.typeTag}
        {@const avatarField = metas?.avatar}
        {@const descField = metas?.description}
        {@const contentField = metas?.content}
        {@const actionsField = metas?.actions}
        {@const extraField = metas?.extra}
        {@const titleVal = readMetaValue(item, titleField, 'title')}
        {@const subTitleVal = readMetaValue(item, subTitleField, 'subTitle')}
        {@const tagVal = readMetaValue(item, tagField, 'typeTag')}
        {@const avatarVal = readMetaValue(item, avatarField, 'avatar')}
        {@const descVal = readMetaValue(item, descField, 'description')}
        {@const contentVal = readMetaValue(item, contentField, 'content')}
        {@const extraVal = readMetaValue(item, extraField, 'extra')}

        <div
          class={cn(
            'transition-colors',
            activeViewMode === 'grid'
              ? cn(
                  'flex flex-col justify-between rounded-md border border-border bg-card',
                  hoverable && 'hover:border-primary/40 hover:shadow-sm',
                )
              : cn(hoverable && 'hover:bg-[var(--svadmin-fill-1,var(--muted))]'),
            isSelected && 'bg-[var(--primary-light-1,var(--accent))]/40',
            itemPadClass,
            anatomy.classes.item,
          )}
          style={anatomy.styles.item}
          data-testid="pro-list-item"
          data-row-key={String(key)}
        >
          <div class={cn('flex min-w-0 gap-3', activeViewMode === 'grid' ? 'flex-col' : 'items-start justify-between')}>
            <div class="flex min-w-0 flex-1 items-start gap-3">
              {#if rowSelection}
                <div class="pt-0.5" onclick={(e) => e.stopPropagation()} role="presentation">
                  <Checkbox
                    checked={isSelected}
                    aria-label={`Select ${String(titleVal ?? key)}`}
                    onCheckedChange={() => toggleRowSelected(key)}
                  />
                </div>
              {/if}

              {#if expandedRowRender}
                <button
                  type="button"
                  data-testid="pro-list-expand-toggle"
                  aria-expanded={isExpanded}
                  aria-label={isExpanded ? 'Collapse item' : 'Expand item'}
                  class="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground cursor-pointer"
                  onclick={(e) => {
                    e.stopPropagation();
                    toggleExpand(key);
                  }}
                >
                  {#if isExpanded}
                    <ChevronDown class="size-3.5" aria-hidden="true" />
                  {:else}
                    <ChevronRight class="size-3.5" aria-hidden="true" />
                  {/if}
                </button>
              {/if}

              {#if avatarField?.render || avatarVal}
                <div class={cn('shrink-0', anatomy.classes.avatar)} style={anatomy.styles.avatar}>
                  {#if avatarField?.render}
                    {@render avatarField.render({ item, index, value: avatarVal })}
                  {:else if typeof avatarVal === 'string' && (avatarVal.startsWith('http') || avatarVal.startsWith('/') || avatarVal.startsWith('data:'))}
                    <img src={avatarVal} alt="" class="size-9 rounded-full object-cover border border-border" />
                  {:else}
                    <span class="inline-flex size-9 items-center justify-center rounded-full bg-[var(--primary-light-1,var(--accent))] text-xs font-semibold text-primary">
                      {String(avatarVal).slice(0, 2).toUpperCase()}
                    </span>
                  {/if}
                </div>
              {/if}

              <div class="flex min-w-0 flex-1 flex-col gap-1">
                <div class={cn('flex flex-wrap items-center gap-2', anatomy.classes.header)} style={anatomy.styles.header}>
                  {#if isEditing && titleField?.editable !== false}
                    {@const tKey = titleField?.dataIndex ?? 'title'}
                    <input
                      type="text"
                      data-testid="pro-list-edit-title"
                      aria-label="Edit title"
                      class="h-7 min-w-36 rounded-[2px] border border-[var(--ring)] bg-card px-2 text-sm text-foreground outline-none"
                      value={editDraft[tKey] ?? ''}
                      onclick={(e) => e.stopPropagation()}
                      oninput={(e) => {
                        editDraft = { ...editDraft, [tKey]: (e.currentTarget as HTMLInputElement).value };
                      }}
                    />
                  {:else if titleField?.render}
                    <div class={cn('font-medium text-foreground', anatomy.classes.title)} style={anatomy.styles.title}>
                      {@render titleField.render({ item, index, value: titleVal })}
                    </div>
                  {:else if titleVal !== undefined && titleVal !== null}
                    {#if onRowClick}
                      <button
                        type="button"
                        class={cn('border-0 bg-transparent p-0 text-start font-medium text-foreground hover:text-primary cursor-pointer', anatomy.classes.title)}
                        style={anatomy.styles.title}
                        onclick={() => onRowClick(item, index)}
                      >
                        {String(titleVal)}
                      </button>
                    {:else}
                      <span class={cn('font-medium text-foreground', anatomy.classes.title)} style={anatomy.styles.title}>
                        {String(titleVal)}
                      </span>
                    {/if}
                  {/if}

                  {#if subTitleField?.render}
                    <span class="text-xs text-muted-foreground">
                      {@render subTitleField.render({ item, index, value: subTitleVal })}
                    </span>
                  {:else if subTitleVal !== undefined && subTitleVal !== null && subTitleVal !== ''}
                    <span class="text-xs text-muted-foreground">{String(subTitleVal)}</span>
                  {/if}

                  {#if tagField?.render}
                    {@render tagField.render({ item, index, value: tagVal })}
                  {:else if tagVal !== undefined && tagVal !== null && tagVal !== ''}
                    <Badge variant="subtle" class="text-xs">{String(tagVal)}</Badge>
                  {/if}
                </div>

                {#if isEditing && descField?.editable !== false && (descField || descVal !== undefined)}
                  {@const dKey = descField?.dataIndex ?? 'description'}
                  <input
                    type="text"
                    data-testid="pro-list-edit-description"
                    aria-label="Edit description"
                    class="h-7 w-full rounded-[2px] border border-border bg-card px-2 text-xs text-foreground outline-none focus:border-[var(--ring)]"
                    value={editDraft[dKey] ?? ''}
                    onclick={(e) => e.stopPropagation()}
                    oninput={(e) => {
                      editDraft = { ...editDraft, [dKey]: (e.currentTarget as HTMLInputElement).value };
                    }}
                  />
                {:else if descField?.render}
                  <div class={cn('text-xs text-muted-foreground', anatomy.classes.description)} style={anatomy.styles.description}>
                    {@render descField.render({ item, index, value: descVal })}
                  </div>
                {:else if descVal !== undefined && descVal !== null && descVal !== ''}
                  <p class={cn('m-0 text-xs text-muted-foreground line-clamp-2', anatomy.classes.description)} style={anatomy.styles.description}>
                    {String(descVal)}
                  </p>
                {/if}
              </div>
            </div>

            <div class={cn('flex flex-wrap items-center gap-3 shrink-0', activeViewMode === 'grid' && 'justify-between border-t border-border/60 pt-2.5 mt-1')}>
              {#if contentField?.render}
                <div class={cn('text-xs text-muted-foreground', anatomy.classes.content)} style={anatomy.styles.content}>
                  {@render contentField.render({ item, index, value: contentVal })}
                </div>
              {:else if contentVal !== undefined && contentVal !== null && contentVal !== ''}
                <div class={cn('text-xs text-muted-foreground', anatomy.classes.content)} style={anatomy.styles.content}>
                  {String(contentVal)}
                </div>
              {/if}

              {#if extraField?.render}
                {@render extraField.render({ item, index, value: extraVal })}
              {:else if extraVal !== undefined && extraVal !== null && extraVal !== ''}
                <span class="text-xs text-muted-foreground">{String(extraVal)}</span>
              {/if}

              <div
                class={cn('inline-flex items-center gap-1', anatomy.classes.actions)}
                style={anatomy.styles.actions}
                onclick={(e) => e.stopPropagation()}
                role="presentation"
              >
                {#if editable}
                  {#if isEditing}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      data-testid="pro-list-save-edit"
                      aria-label={i18n.t('common.save')}
                      disabled={savingKey === key}
                      onclick={() => void saveEdit(item, key)}
                    >
                      <Check class="size-3.5 text-primary" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      data-testid="pro-list-cancel-edit"
                      aria-label={i18n.t('common.cancel')}
                      onclick={() => cancelEdit(item, key)}
                    >
                      <X class="size-3.5 text-muted-foreground" />
                    </Button>
                  {:else}
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      data-testid="pro-list-start-edit"
                      aria-label={i18n.t('common.edit')}
                      onclick={() => beginEdit(item, key)}
                    >
                      <Pencil class="size-3.5 text-muted-foreground" />
                    </Button>
                  {/if}
                {/if}
                {#if actionsField?.render}
                  {@render actionsField.render({ item, index, value: readMetaValue(item, actionsField, 'actions') })}
                {/if}
              </div>
            </div>
          </div>

          {#if isExpanded && expandedRowRender}
            <div class="mt-2.5 border-t border-border/60 pt-2.5 text-xs text-muted-foreground" data-testid="pro-list-expanded-content">
              {@render expandedRowRender({ item, index })}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}

  {#if pagination !== false && totalCount > 0}
    <div class={cn('pt-1', anatomy.classes.footer)} style={anatomy.styles.footer}>
      <ListPagination
        total={totalCount}
        current={currentPage}
        pageSize={currentPageSize}
        showSizeChanger={paginationCfg?.showSizeChanger}
        showQuickJumper={paginationCfg?.showQuickJumper}
        onChange={(nextPage, nextPageSize) => {
          internalPage = nextPage;
          if (nextPageSize !== undefined) internalPageSize = nextPageSize;
        }}
      />
    </div>
  {/if}
</div>
