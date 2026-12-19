<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronLeft, ChevronRight } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig, DEFAULT_PAGE_SIZE_OPTIONS } from './component-config.js';
  import { listText } from './list-i18n.js';
  import { listPaginationSlots } from './list-pagination.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    page?: number | undefined;
    current?: number | undefined;
    defaultCurrent?: number | undefined;
    totalPages?: number | undefined;
    total: number;
    label?: string | undefined;
    rangeStart?: number | undefined;
    rangeEnd?: number | undefined;
    pageSize?: number | undefined;
    defaultPageSize?: number | undefined;
    pageSizeOptions?: readonly number[] | undefined;
    pageSizeLabel?: string | undefined;
    showSummary?: boolean | undefined;
    showTotal?: boolean | ((total: number, range: [number, number]) => string) | undefined;
    hideOnSinglePage?: boolean | undefined;
    sizeCanChange?: boolean | undefined;
    showSizeChanger?: boolean | undefined;
    bufferSize?: number | undefined;
    showLessItems?: boolean | undefined;
    responsive?: boolean | undefined;
    itemRender?: Snippet<[{ page: number; type: 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next'; originalElement: string }]> | undefined;
    simple?: boolean | undefined;
    showJumper?: boolean | undefined;
    showQuickJumper?: boolean | undefined;
    align?: 'start' | 'center' | 'end' | undefined;
    disabled?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    onPageChange?: (page: number) => void;
    onChange?: ((page: number, pageSize?: number) => void) | undefined;
    onPageSizeChange?: ((pageSize: number) => void) | undefined;
    class?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Pagination'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Pagination'>> | undefined;
  };

  let {
    page,
    current,
    defaultCurrent,
    totalPages: totalPagesProp,
    total,
    label = '',
    rangeStart = 0,
    rangeEnd = 0,
    pageSize,
    defaultPageSize,
    pageSizeOptions,
    pageSizeLabel,
    showSummary,
    showTotal,
    hideOnSinglePage = false,
    sizeCanChange,
    showSizeChanger,
    bufferSize = 1,
    showLessItems = false,
    responsive = false,
    itemRender,
    simple,
    showJumper,
    showQuickJumper,
    align = 'end',
    disabled: disabledProp,
    size,
    onPageChange,
    onChange,
    onPageSizeChange,
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
    ...restProps
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();

  function booleanDefault(value: unknown): boolean | undefined {
    return typeof value === 'boolean' ? value : undefined;
  }

  function numberList(value: unknown): readonly number[] | undefined {
    if (!Array.isArray(value) || value.length === 0) return undefined;
    if (value.some((item) => typeof item !== 'number' || !Number.isFinite(item))) return undefined;
    return value;
  }

  function numberDefault(value: unknown): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }

  function stringSize(value: unknown): 'mini' | 'small' | 'default' | 'large' | undefined {
    return value === 'mini' || value === 'small' || value === 'default' || value === 'large' ? value : undefined;
  }

  let internalPage = $state(untrack(() => defaultCurrent ?? 1));
  let internalPageSize = $state(untrack(() => defaultPageSize));
  const isPageControlled = $derived(page !== undefined || current !== undefined);
  const isPageSizeControlled = $derived(pageSize !== undefined);
  const resolvedDisabled = $derived(Boolean(disabledProp ?? config.componentDisabled ?? false));

  const paginationDefaults = $derived(config.pagination);
  const paginationComponentDefaults = $derived(config.componentDefaults['Pagination'] ?? {});
  const resolvedPageSizeOptions = $derived(
    pageSizeOptions
      ?? paginationDefaults.pageSizeOptions
      ?? numberList(paginationComponentDefaults['pageSizeOptions'])
      ?? DEFAULT_PAGE_SIZE_OPTIONS,
  );
  const resolvedShowSummary = $derived(
    showSummary
      ?? (typeof showTotal === 'function' ? true : showTotal)
      ?? paginationDefaults.showSummary
      ?? booleanDefault(paginationComponentDefaults['showSummary'])
      ?? true,
  );
  const resolvedSimple = $derived(
    simple
      ?? paginationDefaults.simple
      ?? booleanDefault(paginationComponentDefaults['simple'])
      ?? false,
  );
  const resolvedShowJumper = $derived(
    showQuickJumper
      ?? showJumper
      ?? paginationDefaults.showJumper
      ?? booleanDefault(paginationComponentDefaults['showJumper'])
      ?? false,
  );
  const resolvedSizeCanChange = $derived(sizeCanChange ?? showSizeChanger ?? false);
  const resolvedPageSize = $derived(
    (isPageSizeControlled ? pageSize : internalPageSize)
      ?? defaultPageSize
      ?? paginationDefaults.pageSize
      ?? numberDefault(paginationComponentDefaults['pageSize']),
  );
  const resolvedSize = $derived(
    size
      ?? paginationDefaults.size
      ?? stringSize(paginationComponentDefaults['size'])
      ?? (config.componentSize === 'mini' ? 'mini' : (config.density === 'compact' || config.componentSize === 'sm' ? 'small' : config.componentSize === 'lg' ? 'large' : 'default')),
  );

  const totalPages = $derived(
    totalPagesProp ?? Math.max(1, Math.ceil((total ?? 0) / (resolvedPageSize || 10))),
  );
  const resolvedBufferSize = $derived(showLessItems ? 1 : bufferSize);
  const resolvedPage = $derived(
    Math.max(1, Math.min(totalPages, page ?? current ?? internalPage)),
  );
  const items = $derived(listPaginationSlots(resolvedPage, totalPages, resolvedBufferSize));
  const paginated = $derived(totalPages > 1);
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Pagination',
      props: { page: resolvedPage, totalPages, total, size: resolvedSize, simple: resolvedSimple, disabled: resolvedDisabled },
      baseClasses: {
        root: 'svadmin-list-pagination',
        item: 'svadmin-list-pagination__page',
        prev: 'svadmin-list-pagination__control inline-flex items-center justify-center',
        next: 'svadmin-list-pagination__control inline-flex items-center justify-center',
        jumper: 'svadmin-list-pagination__jumper',
        summary: 'svadmin-list-pagination__summary',
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  // 条数选择独立于页码和汇总文字，扩大每页条数后仍能切回原来的值。
  const showPageSizeControl = $derived(Boolean((resolvedSizeCanChange || onPageSizeChange || onChange) && (resolvedPageSize !== undefined || resolvedSizeCanChange)));
  const resolvedPageSizeValue = $derived(resolvedPageSize ?? resolvedPageSizeOptions[0] ?? 10);
  const effectiveRangeStart = $derived(rangeStart || (total > 0 ? (resolvedPage - 1) * resolvedPageSizeValue + 1 : 0));
  const effectiveRangeEnd = $derived(rangeEnd || Math.min(total, resolvedPage * resolvedPageSizeValue));
  const summaryText = $derived.by(() => {
    if (typeof showTotal === 'function') {
      return showTotal(total, [effectiveRangeStart, effectiveRangeEnd]);
    }
    return paginated
      ? listText(i18n, 'listPagination.range', { start: effectiveRangeStart, end: effectiveRangeEnd, total })
      : listText(i18n, 'common.total', { total });
  });

  const emitPageChange = (nextPage: number): void => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    if (!isPageControlled) internalPage = clamped;
    onPageChange?.(clamped);
    onChange?.(clamped, resolvedPageSize);
  };
  const emitPageSizeChange = (nextPageSize: number): void => {
    if (!isPageSizeControlled) {
      internalPageSize = nextPageSize;
      const nextTotalPages = totalPagesProp ?? Math.max(1, Math.ceil((total ?? 0) / (nextPageSize || 10)));
      if (!isPageControlled && internalPage > nextTotalPages) {
        internalPage = nextTotalPages;
      }
    }
    onPageSizeChange?.(nextPageSize);
    onChange?.(resolvedPage, nextPageSize);
  };

  function jump(event: Event): void {
    if (resolvedDisabled) return;
    const input = event.currentTarget as HTMLInputElement;
    const next = Number(input.value);
    if (!Number.isFinite(next)) { input.value = String(resolvedPage); return; }
    const clamped = Math.max(1, Math.min(totalPages, Math.trunc(next)));
    input.value = String(clamped);
    if (clamped !== resolvedPage) emitPageChange(clamped);
  }
</script>

{#if hideOnSinglePage && totalPages <= 1}
  <!-- hidden on single page -->
{:else if paginated || showPageSizeControl}
  <div
    {...restProps}
    class={cn(anatomy.classes.root, className)}
    style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy.styles.root)}
    class:svadmin-list-pagination--mini={resolvedSize === 'mini'}
    class:svadmin-list-pagination--small={resolvedSize === 'small'}
    class:svadmin-list-pagination--large={resolvedSize === 'large'}
    class:svadmin-list-pagination--disabled={resolvedDisabled}
    data-size={resolvedSize}
    data-align={align}
    data-responsive={responsive ? 'true' : undefined}
    data-disabled={resolvedDisabled ? 'true' : undefined}
    role={paginated ? 'navigation' : 'group'}
    aria-label={listText(i18n, 'listPagination.navigation', { label: label || 'list' })}
  >
    {#if resolvedShowSummary || showPageSizeControl}
      <div class="svadmin-list-pagination__info">
        {#if resolvedShowSummary}<span class={anatomy.classes.summary} style={anatomy.styles.summary}>{summaryText}</span>{/if}
        {#if showPageSizeControl}
          <span class="svadmin-list-pagination__size">{pageSizeLabel ?? listText(i18n, 'listPagination.pageSizeLabel')}
            <select
              disabled={resolvedDisabled}
              aria-label={listText(i18n, 'listPagination.pageSizeAria', { label: label || 'list' })}
              value={resolvedPageSizeValue}
              onchange={(event) => { if (!resolvedDisabled) emitPageSizeChange(Number((event.currentTarget as HTMLSelectElement).value)); }}
            >
              {#each resolvedPageSizeOptions as size (size)}<option value={size}>{listText(i18n, 'listPagination.pageSizeOption', { size })}</option>{/each}
            </select>
          </span>
        {/if}
      </div>
    {/if}
    {#if paginated}<div class="svadmin-list-pagination__controls">
      <button type="button" class={anatomy.classes.prev} style={anatomy.styles.prev} disabled={resolvedDisabled || resolvedPage <= 1}
        title={listText(i18n, resolvedPage <= 1 ? 'listPagination.firstPage' : 'listPagination.previous')}
        aria-label={listText(i18n, 'listPagination.previousAria', { label: label || 'list' })}
        onclick={() => { if (!resolvedDisabled) emitPageChange(resolvedPage - 1); }}><ChevronLeft size={14} class="rtl:rotate-180" aria-hidden="true" /></button>
      {#if resolvedSimple}
        <span class="svadmin-list-pagination__simple inline-flex items-center justify-center gap-1.5">
          <input
            type="number"
            min="1"
            max={totalPages}
            value={resolvedPage}
            disabled={resolvedDisabled}
            aria-label={listText(i18n, 'listPagination.jumpToAria', { label: label || 'list' })}
            class="svadmin-list-pagination__simple-input"
            onchange={jump}
            onkeydown={(event) => { if (event.key === 'Enter') jump(event); }}
          />
          <span>/ {totalPages}</span>
        </span>
      {:else}
        <div class="svadmin-list-pagination__pages" role="group" aria-label={listText(i18n, 'listPagination.pageList', { label: label || 'list' })}>
          {#each items as item (typeof item === 'number' ? item : item)}
            {#if item === 'prev-jump' || item === 'next-jump'}
              {@const jumpTarget = item === 'prev-jump' ? Math.max(1, resolvedPage - 5) : Math.min(totalPages, resolvedPage + 5)}
              <button
                type="button"
                class="svadmin-list-pagination__ellipsis hover:text-primary cursor-pointer"
                disabled={resolvedDisabled}
                aria-label={listText(i18n, item === 'prev-jump' ? 'listPagination.jumpPrev5' : 'listPagination.jumpNext5')}
                onclick={() => { if (!resolvedDisabled) emitPageChange(jumpTarget); }}
              ><span class="inline-block rtl:rotate-180" aria-hidden="true">{item === 'prev-jump' ? '«' : '»'}</span></button>
            {:else}
              <button type="button" class={anatomy.classes.item} style={anatomy.styles.item}
                class:svadmin-list-pagination__page--active={item === resolvedPage}
                aria-label={listText(i18n, 'listPagination.pageAria', { label: label || 'list', page: item })}
                aria-current={item === resolvedPage ? 'page' : undefined}
                title={listText(i18n, item === resolvedPage ? 'listPagination.currentPage' : 'listPagination.goToPage', { page: item })}
                disabled={resolvedDisabled || item === resolvedPage}
                onclick={() => { if (!resolvedDisabled) emitPageChange(item); }}>
                {#if itemRender}{@render itemRender({ page: item, type: 'page', originalElement: String(item) })}{:else}{item}{/if}
              </button>
            {/if}
          {/each}
        </div>
        {#if resolvedShowJumper}
          <label class={anatomy.classes.jumper} style={anatomy.styles.jumper}>
            <span>{listText(i18n, 'listPagination.jumpTo')}</span>
            <input type="number" min="1" max={totalPages} value={resolvedPage}
              disabled={resolvedDisabled}
              aria-label={listText(i18n, 'listPagination.jumpToAria', { label: label || 'list' })}
              onchange={jump} onkeydown={(event) => { if (event.key === 'Enter') jump(event); }} />
          </label>
        {/if}
      {/if}
      <button type="button" class={anatomy.classes.next} style={anatomy.styles.next} disabled={resolvedDisabled || resolvedPage >= totalPages}
        title={listText(i18n, resolvedPage >= totalPages ? 'listPagination.lastPage' : 'listPagination.next')}
        aria-label={listText(i18n, 'listPagination.nextAria', { label: label || 'list' })}
        onclick={() => { if (!resolvedDisabled) emitPageChange(resolvedPage + 1); }}><ChevronRight size={14} class="rtl:rotate-180" aria-hidden="true" /></button>
    </div>{/if}
  </div>
{:else if resolvedShowSummary}
  <p
    {...restProps}
    class={cn(anatomy.classes.summary, className)}
    style={joinInlineStyles(typeof styleProp === "string" ? styleProp : undefined, anatomy.styles.summary)}
    class:svadmin-list-pagination--mini={resolvedSize === 'mini'}
    class:svadmin-list-pagination--small={resolvedSize === 'small'}
    class:svadmin-list-pagination--large={resolvedSize === 'large'}
    data-size={resolvedSize}
  >{summaryText}</p>
{/if}

<style>
  .svadmin-list-pagination { display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: .75rem; min-width: 0; color: var(--foreground); }
  .svadmin-list-pagination[data-align='start'] { justify-content: flex-start; }
  .svadmin-list-pagination[data-align='center'] { justify-content: center; }
  .svadmin-list-pagination__simple-input { width: 3rem; height: 1.75rem; padding: 0 .35rem; border: 1px solid var(--border); border-radius: 2px; background: var(--background); color: var(--foreground); font: inherit; font-size: .8125rem; text-align: center; outline: none; }
  .svadmin-list-pagination--disabled { opacity: 1; color: var(--svadmin-text-4); pointer-events: none; }
  .svadmin-list-pagination__info { display: flex; align-items: center; flex-wrap: wrap; gap: .75rem; font-size: .8125rem; color: var(--muted-foreground); }
  .svadmin-list-pagination__size { display: inline-flex; align-items: center; gap: .35rem; }
  .svadmin-list-pagination__size select {
    height: 2rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm, .25rem);
    background-color: var(--background);
    color: inherit;
    padding-block: 0;
    padding-inline: .5rem 1.75rem;
    font: inherit;
    font-size: .8125rem;
    appearance: none;
    -webkit-appearance: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%234E5969' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 0.45rem center;
    background-size: 0.75rem 0.75rem;
    outline: none;
    cursor: pointer;
    transition: border-color var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }
  .svadmin-list-pagination__size select:focus-visible,
  .svadmin-list-pagination__jumper input:focus-visible {
    border-color: var(--ring);
    outline: var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent);
    outline-offset: var(--svadmin-focus-offset);
  }
  :is(.dark, [data-color-scheme="dark"]) .svadmin-list-pagination__size select {
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23B3B3B3' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
  }
  .svadmin-list-pagination__controls { display: flex; align-items: center; flex-wrap: var(--svadmin-list-pagination-wrap, wrap); gap: .25rem; }
  .svadmin-list-pagination__pages { display: flex; align-items: center; flex-wrap: var(--svadmin-list-pagination-wrap, wrap); min-width: 0; gap: var(--svadmin-list-pagination-gap, .5rem); }
  .svadmin-list-pagination__control,
  .svadmin-list-pagination__page {
    min-width: 2rem;
    height: 2rem;
    padding: 0 .625rem;
    border: 0;
    border-radius: 2px;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    font-size: .875rem;
    transition: background-color var(--svadmin-motion-fast) var(--svadmin-motion-easing), color var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }
  .svadmin-list-pagination__page { padding: 0 .5rem; }
  .svadmin-list-pagination__control:hover:not(:disabled),
  .svadmin-list-pagination__page:hover:not(:disabled) { background: var(--svadmin-fill-1, var(--muted)); color: var(--muted-foreground); }
  .svadmin-list-pagination__page--active,
  .svadmin-list-pagination__page--active:disabled { background: var(--primary-light-1, var(--accent)); color: var(--primary); opacity: 1; }
  .svadmin-list-pagination__control:disabled,
  .svadmin-list-pagination__page:disabled { opacity: 1; color: var(--svadmin-text-4); cursor: not-allowed; }
  .svadmin-list-pagination__control:focus-visible,
  .svadmin-list-pagination__page:focus-visible {
    outline: var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-list-pagination__ellipsis { min-width: 1.5rem; text-align: center; color: var(--muted-foreground); }
  .svadmin-list-pagination__simple { min-width: 6rem; color: var(--muted-foreground); font-size: .8125rem; text-align: center; }
  .svadmin-list-pagination__jumper { display: inline-flex; align-items: center; gap: .35rem; color: var(--muted-foreground); font-size: .8125rem; }
  .svadmin-list-pagination__jumper input { width: 3.5rem; height: 2rem; padding: 0 .4rem; border: 1px solid var(--border); border-radius: 2px; background: var(--background); color: var(--foreground); font: inherit; font-size: .875rem; outline: none; }
  .svadmin-list-pagination__summary { margin: 0; font-size: .8125rem; color: var(--muted-foreground); }

  /* mini size (24px) */
  .svadmin-list-pagination--mini .svadmin-list-pagination__control,
  .svadmin-list-pagination--mini .svadmin-list-pagination__page {
    min-width: 1.5rem;
    height: 1.5rem;
    padding: 0 .25rem;
    font-size: .75rem;
  }
  .svadmin-list-pagination--mini .svadmin-list-pagination__size select {
    height: 1.5rem;
    font-size: .75rem;
    padding-block: 0;
    padding-inline: .35rem 1.25rem;
    background-size: .625rem .625rem;
    background-position: right 0.25rem center;
  }
  .svadmin-list-pagination--mini .svadmin-list-pagination__jumper input {
    width: 2.75rem;
    height: 1.5rem;
    font-size: .75rem;
    padding: 0 .25rem;
  }
  .svadmin-list-pagination--mini .svadmin-list-pagination__info,
  .svadmin-list-pagination--mini .svadmin-list-pagination__simple,
  .svadmin-list-pagination--mini .svadmin-list-pagination__jumper,
  .svadmin-list-pagination--mini.svadmin-list-pagination__summary {
    font-size: .75rem;
  }

  /* small size (28px) */
  .svadmin-list-pagination--small .svadmin-list-pagination__control,
  .svadmin-list-pagination--small .svadmin-list-pagination__page {
    min-width: 1.75rem;
    height: 1.75rem;
    padding: 0 .375rem;
    font-size: .8125rem;
  }
  .svadmin-list-pagination--small .svadmin-list-pagination__size select {
    height: 1.75rem;
    font-size: .8125rem;
    padding-block: 0;
    padding-inline: .4rem 1.5rem;
    background-size: .6875rem .6875rem;
    background-position: right 0.35rem center;
  }
  .svadmin-list-pagination--small .svadmin-list-pagination__jumper input {
    width: 3rem;
    height: 1.75rem;
    font-size: .8125rem;
    padding: 0 .3rem;
  }
  .svadmin-list-pagination--small .svadmin-list-pagination__info,
  .svadmin-list-pagination--small .svadmin-list-pagination__simple,
  .svadmin-list-pagination--small .svadmin-list-pagination__jumper,
  .svadmin-list-pagination--small.svadmin-list-pagination__summary {
    font-size: .8125rem;
  }

  /* large size (36px) */
  .svadmin-list-pagination--large .svadmin-list-pagination__control,
  .svadmin-list-pagination--large .svadmin-list-pagination__page {
    min-width: 2.25rem;
    height: 2.25rem;
    padding: 0 .625rem;
    font-size: .9375rem;
  }
  .svadmin-list-pagination--large .svadmin-list-pagination__size select {
    height: 2.25rem;
    font-size: .875rem;
    padding-block: 0;
    padding-inline: .625rem 1.75rem;
  }
  :global([dir='rtl']) .svadmin-list-pagination__size select {
    background-position: left 0.45rem center;
  }
  :global([dir='rtl']) .svadmin-list-pagination--mini .svadmin-list-pagination__size select {
    background-position: left 0.25rem center;
  }
  :global([dir='rtl']) .svadmin-list-pagination--small .svadmin-list-pagination__size select {
    background-position: left 0.35rem center;
  }
  .svadmin-list-pagination--large .svadmin-list-pagination__jumper input {
    width: 4rem;
    height: 2.25rem;
    font-size: .9375rem;
  }
</style>
