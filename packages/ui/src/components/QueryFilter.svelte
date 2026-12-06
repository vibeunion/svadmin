<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './ConfigProvider.svelte';
  import { componentText } from './component-messages.js';
  import { cn } from '../utils';

  export interface QueryFilterProps {
    /** Number of columns in the grid layout (1 - 4, default: 3) */
    cols?: 1 | 2 | 3 | 4;
    /** Initial collapsed state when uncontrolled */
    defaultCollapsed?: boolean;
    /** Controlled collapsed state */
    collapsed?: boolean;
    /** Callback triggered when collapsed state changes */
    oncollapse?: (collapsed: boolean) => void;
    /** Callback triggered when search/filter form is submitted */
    onsubmit?: (event?: SubmitEvent) => void;
    /** Callback alias for onsubmit */
    onSearch?: (event?: SubmitEvent) => void;
    /** Callback triggered when reset button is clicked */
    onreset?: () => void;
    /** Callback alias for onreset */
    onReset?: () => void;
    /** Label text for search button (default: '查询') */
    searchBtnText?: string;
    /** Search button text alias */
    searchText?: string;
    /** Label text for reset button (default: '重置') */
    resetBtnText?: string;
    /** Reset button text alias */
    resetText?: string;
    /** Text for collapse button (default: '收起') */
    collapseText?: string;
    /** Text for expand button (default: '展开') */
    expandText?: string;
    /** Explicit locale override when using localized QueryFilter labels */
    locale?: string;
    /** Loading state for search action */
    loading?: boolean;
    /** Search loading state alias */
    searchLoading?: boolean;
    /** Whether to show the expand/collapse toggle button (default: true) */
    showCollapseButton?: boolean;
    /** Whether to show the reset button (default: true) */
    showResetButton?: boolean;
    /** Label layout mode: horizontal, vertical, or inline (default: 'horizontal') */
    layout?: 'horizontal' | 'vertical' | 'inline';
    /** Content slot containing form filter items */
    children?: Snippet;
    /** Custom extra action buttons slot next to search/reset */
    extra?: Snippet;
    /** Preserve hidden filter DOM/values when collapsed (default: true). */
    preserve?: boolean;
    /** Custom collapse toggle render snippet. */
    collapseRender?: Snippet<[{ collapsed: boolean; toggle: () => void }]>;
    /** Custom footer / action bar render snippet. */
    footerRender?: Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]>;
    /** Custom class for the wrapper container */
    class?: string;
  }

  let {
    cols = 3,
    defaultCollapsed = true,
    collapsed = $bindable(),
    oncollapse,
    onsubmit,
    onSearch,
    onreset,
    onReset,
    searchBtnText,
    searchText,
    resetBtnText,
    resetText,
    collapseText,
    expandText,
    locale,
    loading = false,
    searchLoading = false,
    showCollapseButton = true,
    showResetButton = true,
    layout = 'horizontal',
    preserve = true,
    children,
    extra,
    collapseRender,
    footerRender,
    class: className = '',
  }: QueryFilterProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const useLocalized = $derived(locale !== undefined || configActive);
  const activeLocale = $derived(locale ?? (configActive ? config.locale : i18n.locale));

  const resolvedSearchText = $derived(searchText ?? searchBtnText ?? (useLocalized ? componentText(i18n, activeLocale, 'queryFilter.search', config.localeMessages) : '查询'));
  const resolvedResetText = $derived(resetText ?? resetBtnText ?? (useLocalized ? componentText(i18n, activeLocale, 'queryFilter.reset', config.localeMessages) : '重置'));
  const resolvedExpandText = $derived(expandText ?? (useLocalized ? componentText(i18n, activeLocale, 'queryFilter.expand', config.localeMessages) : '展开'));
  const resolvedCollapseText = $derived(collapseText ?? (useLocalized ? componentText(i18n, activeLocale, 'queryFilter.collapse', config.localeMessages) : '收起'));
  const isSearchLoading = $derived(loading || searchLoading);

  // Internal collapsed state if not externally controlled
  let internalCollapsed = $state(untrack(() => defaultCollapsed));
  const isCollapsed = $derived(collapsed !== undefined ? collapsed : internalCollapsed);

  let gridEl = $state<HTMLDivElement | null>(null);
  let itemsHostEl = $state<HTMLDivElement | null>(null);
  let containerWidth = $state(0);

  $effect(() => {
    if (!gridEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      if (width > 0) containerWidth = width;
    });
    ro.observe(gridEl);
    return () => ro.disconnect();
  });

  const responsiveCols = $derived.by(() => {
    if (cols === 1) return 1;
    if (containerWidth > 0) {
      if (containerWidth < 520) return 1;
      if (containerWidth < 768) return Math.min(cols, 2);
      if (containerWidth < 1024) return Math.min(cols, 3);
    }
    return cols;
  });

  // 折叠时始终保留第一行（最多 responsiveCols - 1 项以便留出右侧操作栏）并仅用 CSS 隐藏溢出项。
  const visibleLimit = $derived(
    layout === 'inline'
      ? Number.POSITIVE_INFINITY
      : responsiveCols <= 1
        ? 1
        : Math.max(1, responsiveCols - 1),
  );

  $effect(() => {
    const host = itemsHostEl;
    if (!host) return;
    const collapsedNow = isCollapsed;
    const limit = visibleLimit;
    let childElements = Array.from(host.children) as HTMLElement[];
    if (childElements.length === 1 && childElements[0]?.tagName === 'DIV' && childElements[0].children.length > 1) {
      if (!childElements[0].style.display) childElements[0].style.display = 'contents';
      childElements = Array.from(childElements[0].children) as HTMLElement[];
    }
    for (let i = 0; i < childElements.length; i++) {
      const el = childElements[i];
      if (!el) continue;
      const shouldHide = collapsedNow && i >= limit;
      if (shouldHide) {
        el.setAttribute('data-qf-hidden', 'true');
        el.setAttribute('hidden', '');
        el.style.display = 'none';
      } else {
        el.removeAttribute('data-qf-hidden');
        el.removeAttribute('hidden');
        if (el.style.display === 'none') el.style.display = '';
      }
    }
  });

  function toggleCollapse() {
    const next = !isCollapsed;
    internalCollapsed = next;
    if (collapsed !== undefined) collapsed = next;
    oncollapse?.(next);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    onsubmit?.(event);
    onSearch?.(event);
  }

  function handleReset() {
    onreset?.();
    onReset?.();
  }

  let gridColsClass = $derived.by(() => {
    switch (cols) {
      case 1:
        return 'grid-cols-1';
      case 2:
        return 'grid-cols-1 md:grid-cols-2';
      case 4:
        return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4';
      case 3:
      default:
        return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';
    }
  });
</script>

<form
  role="search"
  aria-label="Query filter form"
  data-svadmin-component="QueryFilter"
  class={cn(
    'svadmin-query-filter group/qf relative rounded-[4px] border border-border bg-card p-4 text-card-foreground shadow-xs transition-all duration-200',
    className
  )}
  onsubmit={handleSubmit}
>
  <div
    bind:this={gridEl}
    class={cn(
      'svadmin-query-filter-grid grid gap-x-4 gap-y-3.5',
      gridColsClass,
      layout === 'vertical' && 'items-start',
      layout === 'horizontal' && 'items-center',
      layout === 'inline' && 'flex flex-wrap items-center'
    )}
  >
    {#if children && (preserve || !isCollapsed)}
      <div bind:this={itemsHostEl} class="svadmin-query-filter-items contents">
        {@render children()}
      </div>
    {/if}

    <!-- Actions area -->
    <div
      class={cn(
        'svadmin-query-filter-actions flex items-center justify-end gap-2.5 pt-1 sm:pt-0 justify-self-end',
        layout !== 'inline' && 'col-end-[-1]'
      )}
    >
      {#if footerRender}
        {@render footerRender({ collapsed: isCollapsed, loading: isSearchLoading, toggle: toggleCollapse, reset: handleReset })}
      {:else}
      {#if showResetButton}
        <button
          type="button"
          aria-label={resolvedResetText}
          class="svadmin-btn-reset inline-flex h-8 items-center justify-center rounded-[4px] border border-border bg-transparent px-3 text-xs font-normal text-muted-foreground transition-colors hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
          onclick={handleReset}
        >
          <svg
            class="mr-1.5 h-3.5 w-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
          {resolvedResetText}
        </button>
      {/if}

      <button
        type="submit"
        disabled={isSearchLoading}
        aria-busy={isSearchLoading}
        aria-label={resolvedSearchText}
        class="svadmin-btn-search inline-flex h-8 items-center justify-center rounded-[4px] bg-primary px-3.5 text-xs font-medium text-primary-foreground shadow-xs transition-colors hover:bg-primary/90 active:bg-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {#if isSearchLoading}
          <svg class="mr-1.5 h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
          </svg>
        {:else}
        <svg
          class="mr-1.5 h-3.5 w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        {/if}
        {resolvedSearchText}
      </button>

      {#if extra}
        {@render extra()}
      {/if}

      {#if showCollapseButton}
        {#if collapseRender}
          {@render collapseRender({ collapsed: isCollapsed, toggle: toggleCollapse })}
        {:else}
          <button
            type="button"
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? (resolvedExpandText === '展开' ? '展开筛选' : resolvedExpandText) : (resolvedCollapseText === '收起' ? '收起筛选' : resolvedCollapseText)}
            class="svadmin-btn-collapse ml-1 inline-flex items-center text-xs font-normal text-primary transition-colors hover:text-primary/80 focus-visible:outline-none"
            onclick={toggleCollapse}
          >
            <span>{isCollapsed ? resolvedExpandText : resolvedCollapseText}</span>
            <svg
              class={cn(
                'ml-1 h-3.5 w-3.5 transition-transform duration-200',
                !isCollapsed ? 'rotate-180' : ''
              )}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        {/if}
      {/if}
      {/if}
    </div>
  </div>
</form>
