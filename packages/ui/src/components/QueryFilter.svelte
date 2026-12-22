<script lang="ts">
  import { tick, untrack, type Snippet } from 'svelte';
  import { ChevronDown, RotateCcw, Search } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { provideFormValuesContext } from './form-values-context.js';
  import type { FormRule } from './form-context.svelte.js';
  import {
    applyProFormTransforms,
    getProFormPathValue,
    normalizeProFormFieldName,
    provideProFormContext,
    readProFormValue,
    runFieldValidationRules,
    setProFormPathValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFinishFailedInfo,
    type ProFormInstance,
    type ProFormSubmitterConfig,
    type ProFormValueHook,
  } from './pro-form/pro-form-context.svelte.js';
  import { clearSchemaUrlParams, readSchemaUrlOverrides, writeSchemaUrlSnapshot, type SyncToUrlConfig } from './pro-form/schema-form-runtime-helpers.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { collectQueryFilterItemElements, restoreQueryFilterDetachedOverflow } from './pro-form/query-filter-helpers.js';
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
    onsubmit?: ((event?: SubmitEvent, values?: Record<string, unknown>) => void) | undefined;
    /** Callback alias for onsubmit */
    onSearch?: ((event?: SubmitEvent, values?: Record<string, unknown>) => void) | undefined;
    /** Callback triggered when validation fails */
    onFinishFailed?: ((info: ProFormFinishFailedInfo) => void) | undefined;
    /** Validation trigger timing for QueryFilter fields */
    validateTrigger?: 'change' | 'blur' | 'submit' | ReadonlyArray<'change' | 'blur' | 'submit'> | undefined;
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
    /** Sync draft values when initialValues changes */
    syncToInitialValues?: boolean | undefined;
    /** Sync filter values with URL query parameters (boolean or custom get/set mapper). */
    syncToUrl?: SyncToUrlConfig | undefined;
    /** Give URL query parameters higher priority than initialValues on mount. */
    syncToUrlAsImportant?: boolean | undefined;
    /** Extra static URL query parameters preserved during URL sync. */
    extraUrlParams?: Record<string, unknown> | undefined;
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
    /** Optional label alignment */
    labelAlign?: 'left' | 'right' | undefined;
    /** Whether to display dashed divider above trailing action row / between filter rows */
    split?: boolean | undefined;
    /** Action layout: inline trailing row (default) or vertical-split right column with 1px divider */
    actionsLayout?: 'inline' | 'vertical-split' | undefined;
    /** Submitter configuration matching ProForm */
    submitter?: ProFormSubmitterConfig | false | undefined;
    /** Explicit number of visible fields before collapsing (overrides cols - 1 calculation). */
    defaultColsNumber?: number | undefined;
    /** Custom footer / action bar render snippet. */
    footerRender?: Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]> | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'QueryFilter'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'QueryFilter'>> | undefined; style?: string | undefined;
    class?: string | undefined;
  }

  let {
    cols = 3,
    defaultCollapsed = true,
    collapsed = $bindable(),
    oncollapse,
    onsubmit,
    onSearch,
    onFinishFailed,
    validateTrigger = 'submit',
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
    syncToInitialValues = false,
    syncToUrl = false,
    syncToUrlAsImportant = false,
    extraUrlParams,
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
    labelAlign,
    split = false,
    actionsLayout = 'inline',
    submitter,
    defaultColsNumber, classNames, styles, style,
    class: className = '',
  }: QueryFilterProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      explicit: locale,
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const isZhLocale = $derived(activeLocale.toLowerCase().startsWith('zh'));

  const submitterObj = $derived(typeof submitter === 'object' ? submitter : undefined);
  const resolvedSearchText = $derived(
    searchText ?? searchBtnText ?? submitterObj?.searchConfig?.submitText ?? componentText(i18n, activeLocale, 'queryFilter.search', config.localeMessages),
  );
  const resolvedResetText = $derived(
    resetText ?? resetBtnText ?? submitterObj?.searchConfig?.resetText ?? componentText(i18n, activeLocale, 'queryFilter.reset', config.localeMessages),
  );
  const resolvedExpandText = $derived(expandText ?? componentText(i18n, activeLocale, 'queryFilter.expand', config.localeMessages));
  const resolvedCollapseText = $derived(collapseText ?? componentText(i18n, activeLocale, 'queryFilter.collapse', config.localeMessages));
  const isSearchLoading = $derived(loading || searchLoading || Boolean(submitterObj?.submitButtonProps?.loading));
  const effectiveShowReset = $derived(showResetButton && !submitterObj?.resetButtonProps?.hidden);

  // Internal collapsed state if not externally controlled
  let internalCollapsed = $state(untrack(() => defaultCollapsed));
  const isCollapsed = $derived(collapsed !== undefined ? collapsed : internalCollapsed);
  const resolvedFormAriaLabel = $derived(isZhLocale ? '筛选表单' : 'Query filter form');
  const resolvedCollapseAriaLabel = $derived(
    isCollapsed
      ? (isZhLocale && resolvedExpandText === '展开' ? '展开筛选' : resolvedExpandText)
      : (isZhLocale && resolvedCollapseText === '收起' ? '收起筛选' : resolvedCollapseText),
  );

  const parentProCtx = useOptionalProFormContext();
  const effectiveDisabled = $derived(disabled ?? parentProCtx?.disabled ?? false);
  const effectiveSize = $derived(size ?? parentProCtx?.size ?? 'default');
  let localValues = $state<Record<string, unknown>>(untrack(() => ({ ...initialValues })));
  let localErrors = $state<Record<string, string | undefined>>({});
  let lastInitSig = untrack(() => JSON.stringify(initialValues));
  $effect(() => {
    if (!syncToInitialValues || parentProCtx) return;
    const sig = JSON.stringify(initialValues);
    if (sig === lastInitSig) return;
    lastInitSig = sig;
    localValues = { ...initialValues };
    localErrors = {};
  });
  const qfRules = new Map<string, { path: ProFormFieldName; getRules: () => readonly FormRule[] }>();
  const qfTransforms = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const qfConvertValues = new Map<string, { path: ProFormFieldName; fn: ProFormValueHook }>();
  const qfUrlSyncedKeys = new Set<string>();
  let qfUrlSeeded = false;
  $effect(() => {
    if (qfUrlSeeded || parentProCtx) return;
    qfUrlSeeded = true;
    const patch = readSchemaUrlOverrides(syncToUrl, syncToUrlAsImportant, localValues, qfUrlSyncedKeys);
    if (Object.keys(patch).length > 0) {
      const next = syncToUrlAsImportant ? { ...localValues, ...patch } : { ...patch, ...localValues };
      for (const [k, entry] of qfConvertValues) {
        if (k in next) next[k] = entry.fn(next[k], next);
      }
      localValues = next;
    }
  });

  function hasQfTrigger(trigger: 'change' | 'blur' | 'submit'): boolean {
    return Array.isArray(validateTrigger) ? validateTrigger.includes(trigger) : validateTrigger === trigger;
  }

  function getQfValue(name: ProFormFieldName): unknown {
    if (parentProCtx) return readProFormValue(parentProCtx, name);
    return getProFormPathValue(localValues, name);
  }

  function getQfAllValues(): Record<string, unknown> {
    const raw = parentProCtx ? parentProCtx.values : localValues;
    return applyProFormTransforms(raw, qfTransforms);
  }

  function setQfValue(name: ProFormFieldName, next: unknown): void {
    const key = normalizeProFormFieldName(name) ?? '';
    const converter = qfConvertValues.get(key);
    const converted = converter ? converter.fn(next, parentProCtx ? parentProCtx.values : localValues) : next;
    if (parentProCtx) {
      writeProFormValue(parentProCtx, name, converted);
      if (hasQfTrigger('change')) {
        void parentProCtx.validateField(name);
      }
      return;
    }
    localValues = setProFormPathValue(localValues, name, converted);
    if (key && localErrors[key]) {
      const { [key]: _drop, ...rest } = localErrors;
      localErrors = rest;
    }
    if (key && hasQfTrigger('change')) {
      void validateQfField(name);
    }
  }

  async function validateQfField(name: ProFormFieldName): Promise<boolean> {
    if (parentProCtx) return parentProCtx.validateField(name);
    const key = normalizeProFormFieldName(name) ?? '';
    const entry = qfRules.get(key);
    if (!entry) return true;
    const msg = await runFieldValidationRules(key, getProFormPathValue(localValues, entry.path), entry.getRules(), localValues);
    if (msg) {
      localErrors = { ...localErrors, [key]: msg };
      return false;
    }
    if (localErrors[key]) {
      const { [key]: _drop, ...rest } = localErrors;
      localErrors = rest;
    }
    return true;
  }

  async function validateQfFields(names?: ProFormFieldName[]): Promise<Record<string, unknown>> {
    if (parentProCtx?.formRef) {
      return parentProCtx.formRef.validateFields(names);
    }
    const targetKeys = names && names.length > 0
      ? names.map((n) => normalizeProFormFieldName(n) ?? '').filter(Boolean)
      : [...qfRules.keys()];
    const nextErr: Record<string, string | undefined> = names && names.length > 0 ? { ...localErrors } : {};
    const errorFields: Array<{ name: string; errors: string[] }> = [];
    for (const key of targetKeys) {
      const entry = qfRules.get(key);
      if (!entry) continue;
      const msg = await runFieldValidationRules(key, getProFormPathValue(localValues, entry.path), entry.getRules(), localValues);
      if (msg) {
        nextErr[key] = msg;
        errorFields.push({ name: key, errors: [msg] });
      } else {
        Reflect.deleteProperty(nextErr, key);
      }
    }
    localErrors = nextErr;
    const transformed = getQfAllValues();
    if (errorFields.length > 0) {
      const err: ProFormFinishFailedInfo = { values: transformed, errorFields };
      throw err;
    }
    return transformed;
  }

  async function validateQfAll(): Promise<boolean> {
    if (parentProCtx) return parentProCtx.validateAll();
    try {
      await validateQfFields();
      return true;
    } catch {
      return false;
    }
  }

  const qfFormInstance: ProFormInstance = {
    getFieldValue: getQfValue,
    getFieldsValue: getQfAllValues,
    setFieldValue: setQfValue,
    setFieldsValue: (patch) => { for (const [k, v] of Object.entries(patch)) setQfValue(k, v); },
    resetFields: (names) => {
      if (!names || names.length === 0) { handleReset(); return; }
      for (const n of names) setQfValue(n, getProFormPathValue(initialValues, n));
    },
    validateFields: validateQfFields,
    validateAll: validateQfAll,
    submit: async () => { await submitQueryFilter(); },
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
    get labelWidth() { return labelWidth; },
    get labelAlign() { return labelAlign; },
    get grid() { return false; },
    get colProps() { return undefined; },
    get submitting() { return isSearchLoading; },
    get validateTrigger() { return validateTrigger; },
    get formRef() { return qfFormInstance; },
    getValue: getQfValue,
    setValue: setQfValue,
    getPathValue: getQfValue,
    setPathValue: setQfValue,
    registerField: (n, getRules) => {
      if (parentProCtx) return parentProCtx.registerField(n, getRules);
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      qfRules.set(key, { path: n, getRules });
      return () => qfRules.delete(key);
    },
    registerTransform: (n, fn) => {
      if (parentProCtx?.registerTransform) return parentProCtx.registerTransform(n, fn);
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      qfTransforms.set(key, { path: n, fn });
      return () => qfTransforms.delete(key);
    },
    registerConvertValue: (n, fn) => {
      if (parentProCtx?.registerConvertValue) return parentProCtx.registerConvertValue(n, fn);
      const key = normalizeProFormFieldName(n) ?? '';
      if (!key) return () => {};
      qfConvertValues.set(key, { path: n, fn });
      return () => qfConvertValues.delete(key);
    },
    notifyFieldBlur: (n) => {
      if (parentProCtx?.notifyFieldBlur) {
        parentProCtx.notifyFieldBlur(n);
        return;
      }
      if (hasQfTrigger('blur')) {
        void validateQfField(n);
      }
    },
    validateField: validateQfField,
    validateAll: validateQfAll,
    reset: () => handleReset(),
    submit: async () => { await submitQueryFilter(); },
  });

  let gridEl = $state<HTMLDivElement | null>(null);
  let itemsHostEl = $state<HTMLDivElement | null>(null);
  let containerWidth = $state(0);
  let realFieldCount = $state(0);
  let hiddenFieldCount = $state(0);
  let visibleSpanSum = $state(0);
  let domRevision = $state(0);
  let itemsObserver: MutationObserver | null = null;
  const detachedOverflow: Array<{ el: HTMLElement; parent: HTMLElement; index: number }> = [];

  $effect(() => {
    const host = itemsHostEl;
    if (!host || typeof MutationObserver === 'undefined') {
      itemsObserver = null;
      return;
    }
    const mo = new MutationObserver(() => {
      domRevision += 1;
    });
    itemsObserver = mo;
    mo.observe(host, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      if (itemsObserver === mo) itemsObserver = null;
    };
  });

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

  const slotMap = $derived(resolveSemanticAnatomy({ component: 'QueryFilter', props: { cols, collapsed: isCollapsed, layout, split, actionsLayout, disabled: effectiveDisabled, size: effectiveSize }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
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

  $effect(() => {
    void domRevision;
    const host = itemsHostEl;
    if (!host) {
      detachedOverflow.length = 0;
      realFieldCount = 0;
      hiddenFieldCount = 0;
      visibleSpanSum = 0;
      return;
    }
    const collapsedNow = isCollapsed;
    const preserveNow = preserve;
    const limit = visibleLimit;
    const maxCols = responsiveCols;
    const inlineMode = layout === 'inline';
    itemsObserver?.disconnect();
    try {
      restoreQueryFilterDetachedOverflow(detachedOverflow);
      const childElements = collectQueryFilterItemElements(host);
      realFieldCount = childElements.length;
      let hidden = 0;
      let usedSpan = 0;
      let visibleSpan = 0;
      for (let i = 0; i < childElements.length; i++) {
        const el = childElements[i];
        if (!el) continue;
        const rawColSize = Number(el.getAttribute('data-col-size') ?? el.dataset['colSize'] ?? '1');
        const colSpan = inlineMode
          ? 1
          : Math.max(1, Math.min(maxCols, Number.isFinite(rawColSize) && rawColSize > 0 ? Math.round(rawColSize) : 1));
        if (!inlineMode) {
          el.style.gridColumn = colSpan > 1 ? `span ${colSpan} / span ${colSpan}` : '';
        }
        const exceedsSpanBudget = defaultColsNumber === undefined && i > 0 && usedSpan + colSpan > limit;
        const exceedsCountLimit = defaultColsNumber !== undefined && i >= limit;
        const shouldHide = collapsedNow && (exceedsCountLimit || exceedsSpanBudget);
        if (shouldHide) {
          hidden += 1;
          if (!preserveNow) {
            const parent = el.parentElement;
            if (parent) {
              el.removeAttribute('data-qf-hidden');
              el.removeAttribute('hidden');
              if (el.style.display === 'none') el.style.display = '';
              detachedOverflow.push({ el, parent, index: i });
              el.remove();
            }
          } else {
            el.setAttribute('data-qf-hidden', 'true');
            el.setAttribute('aria-hidden', 'true');
            el.setAttribute('inert', '');
            el.style.display = '';
          }
        } else {
          usedSpan += colSpan;
          visibleSpan += colSpan;
          el.removeAttribute('data-qf-hidden');
          el.removeAttribute('aria-hidden');
          el.removeAttribute('inert');
          el.removeAttribute('hidden');
          if (el.style.display === 'none') el.style.display = '';
        }
      }
      hiddenFieldCount = hidden;
      visibleSpanSum = visibleSpan;
    } finally {
      itemsObserver?.takeRecords();
      itemsObserver?.observe(host, { childList: true, subtree: true });
    }
  });

  const actionsOnFullRow = $derived(
    layout !== 'inline' && (realFieldCount === 0 || (visibleSpanSum > 0 && visibleSpanSum % responsiveCols === 0)),
  );
  const actionsGridSpan = $derived(
    layout === 'inline'
      ? undefined
      : actionsOnFullRow
        ? responsiveCols
        : Math.max(1, responsiveCols - (visibleSpanSum % responsiveCols)),
  );
  const actionsGridStyle = $derived(
    layout === 'inline'
      ? undefined
      : actionsOnFullRow
        ? 'grid-column: 1 / -1;'
        : `grid-column: span ${actionsGridSpan} / -1;`,
  );

  const canShowCollapse = $derived(showCollapseButton && realFieldCount > visibleLimit);

  function toggleCollapse() {
    const next = !isCollapsed;
    internalCollapsed = next;
    if (collapsed !== undefined) collapsed = next;
    oncollapse?.(next);
  }

  async function submitQueryFilter(event?: SubmitEvent): Promise<void> {
    if (effectiveDisabled) return;
    try {
      const payload = await validateQfFields();
      writeSchemaUrlSnapshot(syncToUrl, syncToUrlAsImportant, payload, qfUrlSyncedKeys, extraUrlParams);
      onsubmit?.(event, payload);
      onSearch?.(event, payload);
    } catch (err) {
      onFinishFailed?.(err as ProFormFinishFailedInfo);
    }
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    void submitQueryFilter(event);
  }

  function handleReset() {
    const prevInitSig = JSON.stringify(initialValues);
    const knownKeys = Object.keys(localValues);
    if (parentProCtx) parentProCtx.reset();
    else { localValues = { ...initialValues }; localErrors = {}; }
    clearSchemaUrlParams(syncToUrl, syncToUrlAsImportant, qfUrlSyncedKeys, knownKeys, extraUrlParams);
    onreset?.();
    onReset?.();
    if (!parentProCtx) {
      void tick().then(() => {
        if (JSON.stringify(initialValues) !== prevInitSig) {
          localValues = { ...initialValues };
          localErrors = {};
        }
      });
    }
  }

  let gridColsClass = $derived(
    cols === 1 ? 'grid-cols-1'
      : cols === 2 ? 'grid-cols-1 md:grid-cols-2'
        : cols === 4 ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
          : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  );
</script>

<form
  role="search"
  aria-label={resolvedFormAriaLabel}
  data-svadmin-component="QueryFilter"
  data-layout={layout}
  data-label-width={labelWidth !== undefined ? String(labelWidth) : undefined}
  data-label-align={labelAlign}
  data-split={split ? 'true' : undefined}
  data-actions-layout={actionsLayout}
  style={[labelWidthStyle, slotMap.styles.root].filter(Boolean).join('') || undefined}
  class={cn(
    'svadmin-query-filter group/qf relative rounded-[4px] border border-border bg-card p-4 text-card-foreground transition-all duration-200',
    split && 'svadmin-query-filter--split',
    actionsLayout === 'vertical-split' && 'svadmin-query-filter--vertical-split',
    slotMap.classes.root,
    className
  )}
  onsubmit={handleSubmit}
>
  <div
    bind:this={gridEl}
    class={cn(
      'svadmin-query-filter-grid grid gap-x-4 gap-y-3.5',
      actionsLayout !== 'vertical-split' && gridColsClass,
      layout === 'vertical' && 'items-start',
      layout === 'horizontal' && 'items-center',
      layout === 'inline' && 'flex flex-wrap items-center'
    )}
  >
    {#if children}
      <div
        bind:this={itemsHostEl}
        class={cn(
          'svadmin-query-filter-items',
          actionsLayout === 'vertical-split' ? `grid gap-x-4 gap-y-3.5 ${gridColsClass}` : 'contents',
          slotMap.classes.fields,
        )}
        style={slotMap.styles.fields}
        data-total-fields={realFieldCount}
        data-hidden-fields={hiddenFieldCount}
      >
        {@render children()}
      </div>
    {/if}

    <!-- Actions area -->
    <div
      style={[actionsLayout === 'vertical-split' ? undefined : actionsGridStyle, slotMap.styles.actions].filter(Boolean).join(' ') || undefined}
      data-qf-actions-full-row={actionsLayout !== 'vertical-split' && actionsOnFullRow ? 'true' : undefined}
      class={cn(
        'svadmin-query-filter-actions',
        slotMap.classes.actions,
        actionsLayout === 'vertical-split'
          ? 'flex flex-col items-stretch justify-start gap-2 border-s border-border ps-4'
          : 'flex flex-wrap items-center justify-end gap-2 pt-1 sm:pt-0 justify-self-end w-full',
        actionsLayout !== 'vertical-split' && split && actionsOnFullRow && realFieldCount > 0 && 'border-t border-dashed border-border/70 pt-3'
      )}
    >
      {#if footerRender}
        {@render footerRender({ collapsed: isCollapsed, loading: isSearchLoading, toggle: toggleCollapse, reset: handleReset })}
      {:else}
      {#if optionRender === false || submitter === false}
        <!-- Default Submit/Reset buttons hidden when optionRender === false or submitter === false -->
      {:else if submitterObj?.render}
        {@render submitterObj.render({
          submit: () => void submitQueryFilter(),
          reset: handleReset,
          submitting: isSearchLoading,
          values: getQfAllValues(),
        })}
      {:else if typeof optionRender === 'function'}
        {@render optionRender()}
      {:else}
        <Button
          type="submit"
          variant="default"
          loading={isSearchLoading}
          disabled={effectiveDisabled || Boolean(submitterObj?.submitButtonProps?.disabled)}
          aria-label={resolvedSearchText}
          class={cn('svadmin-btn-search', actionsLayout === 'vertical-split' && 'w-full')}
        >
          {#if !isSearchLoading}
            <Search class="h-3.5 w-3.5" aria-hidden="true" />
          {/if}
          <span>{resolvedSearchText}</span>
        </Button>

        {#if effectiveShowReset}
          <Button
            type="button"
            variant="secondary"
            disabled={effectiveDisabled || Boolean(submitterObj?.resetButtonProps?.disabled)}
            aria-label={resolvedResetText}
            class={cn('svadmin-btn-reset', actionsLayout === 'vertical-split' && 'w-full')}
            onclick={handleReset}
          >
            <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{resolvedResetText}</span>
          </Button>
        {/if}
      {/if}

      {#if extra}
        {@render extra()}
      {/if}
      {#if canShowCollapse}
        {#if collapseRender}
          {@render collapseRender({ collapsed: isCollapsed, toggle: toggleCollapse })}
        {:else}
          <Button
            type="button"
            variant="text"
            size="sm"
            aria-expanded={!isCollapsed}
            aria-label={resolvedCollapseAriaLabel}
            class={cn("svadmin-btn-collapse gap-1 px-1.5", slotMap.classes.collapseTrigger)} style={slotMap.styles.collapseTrigger}
            onclick={toggleCollapse}
          >
            <span>{isCollapsed ? resolvedExpandText : resolvedCollapseText}</span>
            <ChevronDown
              class={cn(
                'h-3.5 w-3.5 transition-transform duration-200',
                !isCollapsed && 'rotate-180'
              )}
              aria-hidden="true"
            />
          </Button>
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
  .svadmin-query-filter--vertical-split .svadmin-query-filter-grid {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: start;
  }
  @media (max-width: 48rem) {
    .svadmin-query-filter--vertical-split .svadmin-query-filter-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .svadmin-query-filter--vertical-split .svadmin-query-filter-actions {
      flex-direction: row;
      border-inline-start: 0;
      border-block-start: 1px solid var(--border);
      padding-inline-start: 0;
      padding-block-start: 0.75rem;
    }
  }

  .svadmin-query-filter-items > :global(*) {
    transition: opacity 0.22s ease, max-height 0.24s ease, transform 0.22s ease, visibility 0.22s ease;
    max-height: 24rem;
    opacity: 1;
    transform: translateY(0);
    visibility: visible;
  }

  .svadmin-query-filter-items > :global([data-qf-hidden="true"]),
  .svadmin-query-filter-items :global([data-qf-hidden="true"]) {
    max-height: 0;
    opacity: 0;
    overflow: hidden;
    visibility: hidden;
    pointer-events: none;
    margin: 0;
    padding-top: 0;
    padding-bottom: 0;
    transform: translateY(-4px);
  }
</style>
