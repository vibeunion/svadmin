<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './ConfigProvider.svelte';
  import { componentText } from './component-messages.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import type { FormRule } from './form-context.svelte.js';
  import {
    provideProFormContext,
    runFieldValidationRules,
    useOptionalProFormContext,
    type ProFormInstance,
  } from './pro-form/pro-form-context.svelte.js';
  import { cn } from '../utils';

  export interface QueryFilterProps {
    /** Number of columns in the grid layout (1 - 4, default: 3) */
    cols?: 1 | 2 | 3 | 4;
    /** Initial collapsed state when uncontrolled */
    defaultCollapsed?: boolean;
    /** Controlled collapsed state */
    collapsed?: boolean | undefined;
    /** Callback triggered when collapsed state changes */
    oncollapse?: ((collapsed: boolean) => void) | undefined;
    /** Callback triggered when search/filter form is submitted */
    onsubmit?: ((event?: SubmitEvent) => void) | undefined;
    /** Callback alias for onsubmit */
    onSearch?: ((event?: SubmitEvent) => void) | undefined;
    /** Callback triggered when reset button is clicked */
    onreset?: (() => void) | undefined;
    /** Callback alias for onreset */
    onReset?: (() => void) | undefined;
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
    /** Disable all filter fields and actions */
    disabled?: boolean | undefined;
    /** Size tier */
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    /** Initial values for fields inside QueryFilter */
    initialValues?: Record<string, unknown> | undefined;
    /** Form ref */
    formRef?: ((form: ProFormInstance) => void) | undefined;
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
    collapseRender?: Snippet<[{ collapsed: boolean; toggle: () => void }]> | undefined;
    /** Optional custom option render snippet, or false to hide default action buttons. */
    optionRender?: false | Snippet | undefined;
    /** Optional label width forwarded by search config. */
    labelWidth?: number | string | undefined;
    /** Explicit number of visible fields before collapsing (overrides cols - 1 calculation). */
    defaultColsNumber?: number | undefined;
    /** Custom footer / action bar render snippet. */
    footerRender?: Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]> | undefined;
    /** Custom class for the wrapper container */
    class?: string | undefined;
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
    disabled,
    size,
    initialValues = {},
    formRef,
    showCollapseButton = true,
    showResetButton = true,
    layout = 'horizontal',
    preserve = true,
    children,
    extra,
    optionRender,
    collapseRender,
    footerRender,
    labelWidth,
    defaultColsNumber,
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

  const parentProCtx = useOptionalProFormContext();
  const effectiveDisabled = $derived(disabled ?? parentProCtx?.disabled ?? false);
  const effectiveSize = $derived(size ?? parentProCtx?.size ?? 'default');
  let localValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let localErrors = $state<Record<string, string | undefined>>({});
  const qfRules = new Map<string, () => readonly FormRule[]>();

  function setQfValue(name: string, next: unknown): void {
    if (parentProCtx) {
      parentProCtx.setValue(name, next);
      return;
    }
    localValues = { ...localValues, [name]: next };
    if (localErrors[name]) {
      const { [name]: _drop, ...rest } = localErrors;
      localErrors = rest;
    }
  }

  async function validateQfAll(): Promise<boolean> {
    if (parentProCtx) return parentProCtx.validateAll();
    const nextErr: Record<string, string | undefined> = {};
    let ok = true;
    for (const [k, getter] of qfRules.entries()) {
      const msg = await runFieldValidationRules(k, localValues[k], getter(), localValues);
      if (msg) { nextErr[k] = msg; ok = false; }
    }
    localErrors = nextErr;
    return ok;
  }

  const qfFormInstance: ProFormInstance = {
    getFieldValue: (n) => (parentProCtx ? parentProCtx.getValue(n) : localValues[n]),
    getFieldsValue: () => ({ ...(parentProCtx ? parentProCtx.values : localValues) }),
    setFieldValue: setQfValue,
    setFieldsValue: (patch) => { for (const [k, v] of Object.entries(patch)) setQfValue(k, v); },
    resetFields: (names) => {
      if (!names || names.length === 0) { handleReset(); return; }
      for (const n of names) setQfValue(n, initialValues[n]);
    },
    validateFields: async () => ({ ...(parentProCtx ? parentProCtx.values : localValues) }),
    validateAll: validateQfAll,
    submit: async () => { onsubmit?.(); onSearch?.(); },
    reset: () => handleReset(),
  };

  $effect(() => {
    formRef?.(qfFormInstance);
  });

  if (!parentProCtx) {
    provideFormValuesContext({
      get values() { return localValues; },
      setFieldValue: setQfValue,
    });
  }

  provideProFormContext({
    get values() { return parentProCtx ? parentProCtx.values : localValues; },
    get errors() { return parentProCtx ? parentProCtx.errors : localErrors; },
    get readonly() { return parentProCtx?.readonly ?? false; },
    get disabled() { return effectiveDisabled; },
    get size() { return effectiveSize; },
    get layout() { return layout; },
    get grid() { return false; },
    get colProps() { return undefined; },
    get submitting() { return isSearchLoading; },
    get formRef() { return qfFormInstance; },
    getValue: (n) => (parentProCtx ? parentProCtx.getValue(n) : localValues[n]),
    setValue: setQfValue,
    registerField: (n, getRules) => {
      if (parentProCtx) return parentProCtx.registerField(n, getRules);
      qfRules.set(n, getRules);
      return () => qfRules.delete(n);
    },
    validateField: async (n) => {
      if (parentProCtx) return parentProCtx.validateField(n);
      const getter = qfRules.get(n);
      if (!getter) return true;
      const msg = await runFieldValidationRules(n, localValues[n], getter(), localValues);
      if (msg) { localErrors = { ...localErrors, [n]: msg }; return false; }
      return true;
    },
    validateAll: validateQfAll,
    reset: () => handleReset(),
    submit: async () => { onsubmit?.(); onSearch?.(); },
  });

  let gridEl = $state<HTMLDivElement | null>(null);
  let itemsHostEl = $state<HTMLDivElement | null>(null);
  let containerWidth = $state(0);
  let realFieldCount = $state(0);
  let hiddenFieldCount = $state(0);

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

  const labelWidthStyle = $derived.by(() => {
    if (labelWidth === undefined || labelWidth === '') return undefined;
    const css = typeof labelWidth === 'number' ? `${labelWidth}px` : String(labelWidth);
    return `--svadmin-qf-label-width:${css};--svadmin-form-label-width:${css};`;
  });

  // 折叠时始终保留第一行（或 defaultColsNumber 指定的数量）并仅用 CSS 隐藏溢出项。
  const visibleLimit = $derived(
    defaultColsNumber !== undefined
      ? Math.max(1, defaultColsNumber)
      : layout === 'inline'
        ? Number.POSITIVE_INFINITY
        : responsiveCols <= 1
          ? 1
          : Math.max(1, responsiveCols - 1),
  );

  function collectFilterItemElements(host: HTMLElement): HTMLElement[] {
    let elements = Array.from(host.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== 'STYLE',
    );
    while (
      elements.length === 1
      && (elements[0]?.tagName === 'DIV' || elements[0]?.tagName === 'FIELDSET')
      && !elements[0].hasAttribute('data-svadmin-pro-field')
      && !elements[0].hasAttribute('data-svadmin-field')
      && !elements[0].classList.contains('svadmin-auto-table__filter-item')
      && elements[0].children.length > 0
    ) {
      if (!elements[0].style.display) elements[0].style.display = 'contents';
      elements = Array.from(elements[0].children).filter(
        (node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== 'STYLE',
      );
    }
    return elements;
  }

  $effect(() => {
    const host = itemsHostEl;
    if (!host) {
      realFieldCount = 0;
      hiddenFieldCount = 0;
      return;
    }
    const collapsedNow = isCollapsed;
    const limit = visibleLimit;
    const childElements = collectFilterItemElements(host);
    realFieldCount = childElements.length;
    let hidden = 0;
    for (let i = 0; i < childElements.length; i++) {
      const el = childElements[i];
      if (!el) continue;
      const shouldHide = collapsedNow && i >= limit;
      if (shouldHide) {
        hidden += 1;
        el.setAttribute('data-qf-hidden', 'true');
        el.setAttribute('hidden', '');
        el.style.display = 'none';
      } else {
        el.removeAttribute('data-qf-hidden');
        el.removeAttribute('hidden');
        if (el.style.display === 'none') el.style.display = '';
      }
    }
    hiddenFieldCount = hidden;
  });

  const canShowCollapse = $derived(showCollapseButton && (realFieldCount === 0 || realFieldCount > visibleLimit));

  function toggleCollapse() {
    const next = !isCollapsed;
    internalCollapsed = next;
    if (collapsed !== undefined) collapsed = next;
    oncollapse?.(next);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (effectiveDisabled) return;
    onsubmit?.(event);
    onSearch?.(event);
  }

  function handleReset() {
    if (parentProCtx) {
      parentProCtx.reset();
    } else {
      localValues = { ...initialValues };
      localErrors = {};
    }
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
  data-layout={layout}
  data-label-width={labelWidth !== undefined ? String(labelWidth) : undefined}
  style={labelWidthStyle}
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
      <div
        bind:this={itemsHostEl}
        class="svadmin-query-filter-items contents"
        data-total-fields={realFieldCount}
        data-hidden-fields={hiddenFieldCount}
      >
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
      {#if optionRender === false}
        <!-- Default Submit/Reset buttons hidden when optionRender === false -->
      {:else if typeof optionRender === 'function'}
        {@render optionRender()}
      {:else}
        {#if showResetButton}
          <button
            type="button"
            aria-label={resolvedResetText}
            class="svadmin-btn-reset inline-flex h-8 items-center justify-center rounded-[4px] border border-border bg-transparent px-3 text-xs font-normal text-muted-foreground transition-colors hover:bg-muted active:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
            onclick={handleReset}
          >
            <svg
              class="me-1.5 h-3.5 w-3.5"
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
            <svg class="me-1.5 h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
            </svg>
          {:else}
          <svg
            class="me-1.5 h-3.5 w-3.5"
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
      {/if}

      {#if extra}
        {@render extra()}
      {/if}

      {#if canShowCollapse}
        {#if collapseRender}
          {@render collapseRender({ collapsed: isCollapsed, toggle: toggleCollapse })}
        {:else}
          <button
            type="button"
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? (resolvedExpandText === '展开' ? '展开筛选' : resolvedExpandText) : (resolvedCollapseText === '收起' ? '收起筛选' : resolvedCollapseText)}
            class="svadmin-btn-collapse ms-1 inline-flex items-center text-xs font-normal text-primary transition-colors hover:text-primary/80 focus-visible:outline-none"
            onclick={toggleCollapse}
          >
            <span>{isCollapsed ? resolvedExpandText : resolvedCollapseText}</span>
            <svg
              class={cn(
                'ms-1 h-3.5 w-3.5 transition-transform duration-200',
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

<style>
  .svadmin-query-filter[data-layout="horizontal"][data-label-width] :global(.svadmin-pro-field > label),
  .svadmin-query-filter[data-layout="horizontal"][data-label-width] :global(.svadmin-auto-table__filter-item > label) {
    width: var(--svadmin-qf-label-width);
    flex-shrink: 0;
  }
</style>
