<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, MoreHorizontal } from '@lucide/svelte';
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

  const buttonDimClass = $derived(
    resolvedSize === 'mini'
      ? 'min-w-6 h-6 px-1 text-xs'
      : resolvedSize === 'small'
        ? 'min-w-7 h-7 px-1.5 text-[13px]'
        : resolvedSize === 'large'
          ? 'min-w-9 h-9 px-2.5 text-[15px]'
          : 'min-w-8 h-8 px-2 text-sm',
  );
  const flatInputDimClass = $derived(
    resolvedSize === 'mini'
      ? 'h-6 text-xs'
      : resolvedSize === 'small'
        ? 'h-7 text-[13px]'
        : resolvedSize === 'large'
          ? 'h-9 text-sm'
          : 'h-8 text-sm',
  );
  const metaTextClass = $derived(
    resolvedSize === 'mini' ? 'text-xs' : 'text-[13px]',
  );
  const flatControlSurfaceClass =
    'rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2)] text-foreground transition-colors hover:bg-[var(--svadmin-fill-3)] focus-visible:border-[var(--ring)] focus-visible:bg-card focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]';

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Pagination',
      props: { page: resolvedPage, totalPages, total, size: resolvedSize, simple: resolvedSimple, disabled: resolvedDisabled },
      baseClasses: {
        root: 'svadmin-list-pagination flex flex-wrap items-center gap-3 min-w-0 text-foreground',
        item: cn(
          'svadmin-list-pagination__page inline-flex items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
          buttonDimClass,
        ),
        prev: cn(
          'svadmin-list-pagination__control inline-flex items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
          buttonDimClass,
        ),
        next: cn(
          'svadmin-list-pagination__control inline-flex items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
          buttonDimClass,
        ),
        jumper: cn('svadmin-list-pagination__jumper inline-flex items-center gap-1.5 text-muted-foreground', metaTextClass),
        summary: cn('svadmin-list-pagination__summary m-0 text-muted-foreground', metaTextClass),
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );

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
    class={cn(
      anatomy.classes.root,
      align === 'start' ? 'justify-start' : align === 'center' ? 'justify-center' : 'justify-end',
      resolvedDisabled && 'svadmin-list-pagination--disabled pointer-events-none text-[var(--svadmin-text-4)]',
      className,
    )}
    style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.root)}
    class:svadmin-list-pagination--mini={resolvedSize === 'mini'}
    class:svadmin-list-pagination--small={resolvedSize === 'small'}
    class:svadmin-list-pagination--large={resolvedSize === 'large'}
    data-size={resolvedSize}
    data-align={align}
    data-responsive={responsive ? 'true' : undefined}
    data-disabled={resolvedDisabled ? 'true' : undefined}
    role={paginated ? 'navigation' : 'group'}
    aria-label={listText(i18n, 'listPagination.navigation', { label: label || 'list' })}
  >
    {#if resolvedShowSummary || showPageSizeControl}
      <div class={cn('svadmin-list-pagination__info flex flex-wrap items-center gap-3 text-muted-foreground', metaTextClass)}>
        {#if resolvedShowSummary}<span class={anatomy.classes.summary} style={anatomy.styles.summary}>{summaryText}</span>{/if}
        {#if showPageSizeControl}
          <span class="svadmin-list-pagination__size inline-flex items-center gap-1.5">
            {pageSizeLabel ?? listText(i18n, 'listPagination.pageSizeLabel')}
            <span class="relative inline-flex items-center">
              <select
                disabled={resolvedDisabled}
                aria-label={listText(i18n, 'listPagination.pageSizeAria', { label: label || 'list' })}
                value={resolvedPageSizeValue}
                class={cn(
                  flatControlSurfaceClass,
                  flatInputDimClass,
                  'appearance-none ps-2.5 pe-6 cursor-pointer',
                )}
                onchange={(event) => { if (!resolvedDisabled) emitPageSizeChange(Number((event.currentTarget as HTMLSelectElement).value)); }}
              >
                {#each resolvedPageSizeOptions as sz (sz)}<option value={sz}>{listText(i18n, 'listPagination.pageSizeOption', { size: sz })}</option>{/each}
              </select>
              <ChevronDown class="pointer-events-none absolute inset-e-1.5 size-3.5 text-muted-foreground" aria-hidden="true" />
            </span>
          </span>
        {/if}
      </div>
    {/if}
    {#if paginated}
      <div class="svadmin-list-pagination__controls flex flex-wrap items-center gap-1">
        <button
          type="button"
          class={anatomy.classes.prev}
          style={anatomy.styles.prev}
          disabled={resolvedDisabled || resolvedPage <= 1}
          title={listText(i18n, resolvedPage <= 1 ? 'listPagination.firstPage' : 'listPagination.previous')}
          aria-label={listText(i18n, 'listPagination.previousAria', { label: label || 'list' })}
          onclick={() => { if (!resolvedDisabled) emitPageChange(resolvedPage - 1); }}
        >
          <ChevronLeft size={14} class="rtl:rotate-180" aria-hidden="true" />
        </button>
        {#if resolvedSimple}
          <span class={cn('svadmin-list-pagination__simple inline-flex min-w-24 items-center justify-center gap-1.5 text-muted-foreground', metaTextClass)}>
            <input
              type="number"
              min="1"
              max={totalPages}
              value={resolvedPage}
              disabled={resolvedDisabled}
              aria-label={listText(i18n, 'listPagination.jumpToAria', { label: label || 'list' })}
              class={cn('svadmin-list-pagination__simple-input w-12 px-1.5 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none', flatControlSurfaceClass, flatInputDimClass)}
              onchange={jump}
              onkeydown={(event) => { if (event.key === 'Enter') jump(event); }}
            />
            <span class="tabular-nums">/ {totalPages}</span>
          </span>
        {:else}
          <div class="svadmin-list-pagination__pages flex flex-wrap items-center gap-2 min-w-0" role="group" aria-label={listText(i18n, 'listPagination.pageList', { label: label || 'list' })}>
            {#each items as item (typeof item === 'number' ? item : item)}
              {#if item === 'prev-jump' || item === 'next-jump'}
                {@const jumpTarget = item === 'prev-jump' ? Math.max(1, resolvedPage - 5) : Math.min(totalPages, resolvedPage + 5)}
                <button
                  type="button"
                  data-pagination-ellipsis={item === 'prev-jump' ? 'prev' : 'next'}
                  class={cn(
                    'svadmin-list-pagination__ellipsis group/ellipsis inline-flex items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] hover:text-primary disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)]',
                    buttonDimClass,
                  )}
                  disabled={resolvedDisabled}
                  aria-label={listText(i18n, item === 'prev-jump' ? 'listPagination.jumpPrev5' : 'listPagination.jumpNext5')}
                  onclick={() => { if (!resolvedDisabled) emitPageChange(jumpTarget); }}
                >
                  <MoreHorizontal class="size-3.5 group-hover/ellipsis:hidden" aria-hidden="true" />
                  {#if item === 'prev-jump'}
                    <ChevronsLeft class="hidden size-3.5 text-primary rtl:rotate-180 group-hover/ellipsis:inline-block" aria-hidden="true" />
                  {:else}
                    <ChevronsRight class="hidden size-3.5 text-primary rtl:rotate-180 group-hover/ellipsis:inline-block" aria-hidden="true" />
                  {/if}
                </button>
              {:else}
                {@const isActive = item === resolvedPage}
                <button
                  type="button"
                  class={cn(
                    anatomy.classes.item,
                    isActive && 'svadmin-list-pagination__page--active !bg-[var(--primary-light-1,var(--accent))] !text-primary font-medium disabled:!bg-[var(--primary-light-1,var(--accent))] disabled:!text-primary disabled:cursor-default',
                  )}
                  style={anatomy.styles.item}
                  aria-label={listText(i18n, 'listPagination.pageAria', { label: label || 'list', page: item })}
                  aria-current={isActive ? 'page' : undefined}
                  title={listText(i18n, isActive ? 'listPagination.currentPage' : 'listPagination.goToPage', { page: item })}
                  disabled={resolvedDisabled || isActive}
                  onclick={() => { if (!resolvedDisabled) emitPageChange(item); }}
                >
                  {#if itemRender}{@render itemRender({ page: item, type: 'page', originalElement: String(item) })}{:else}{item}{/if}
                </button>
              {/if}
            {/each}
          </div>
          {#if resolvedShowJumper}
            <label class={anatomy.classes.jumper} style={anatomy.styles.jumper}>
              <span>{listText(i18n, 'listPagination.jumpTo')}</span>
              <input
                type="number"
                min="1"
                max={totalPages}
                value={resolvedPage}
                disabled={resolvedDisabled}
                aria-label={listText(i18n, 'listPagination.jumpToAria', { label: label || 'list' })}
                class={cn('w-14 px-2 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none', flatControlSurfaceClass, flatInputDimClass)}
                onchange={jump}
                onkeydown={(event) => { if (event.key === 'Enter') jump(event); }}
              />
            </label>
          {/if}
        {/if}
        <button
          type="button"
          class={anatomy.classes.next}
          style={anatomy.styles.next}
          disabled={resolvedDisabled || resolvedPage >= totalPages}
          title={listText(i18n, resolvedPage >= totalPages ? 'listPagination.lastPage' : 'listPagination.next')}
          aria-label={listText(i18n, 'listPagination.nextAria', { label: label || 'list' })}
          onclick={() => { if (!resolvedDisabled) emitPageChange(resolvedPage + 1); }}
        >
          <ChevronRight size={14} class="rtl:rotate-180" aria-hidden="true" />
        </button>
      </div>
    {/if}
  </div>
{:else if resolvedShowSummary}
  <p
    {...restProps}
    class={cn(anatomy.classes.summary, className)}
    style={joinInlineStyles(typeof styleProp === 'string' ? styleProp : undefined, anatomy.styles.summary)}
    class:svadmin-list-pagination--mini={resolvedSize === 'mini'}
    class:svadmin-list-pagination--small={resolvedSize === 'small'}
    class:svadmin-list-pagination--large={resolvedSize === 'large'}
    data-size={resolvedSize}
  >{summaryText}</p>
{/if}
