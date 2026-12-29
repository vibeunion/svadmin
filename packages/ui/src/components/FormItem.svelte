<script lang="ts">
  import { getContext, onDestroy, onMount, setContext, type Snippet } from 'svelte';
  import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
  import { CheckCircle2, AlertTriangle, XCircle, Loader2, HelpCircle } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import PopupPortal from './ui/popup-portal.svelte';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import {
    FORM_EXTRAS_CONTEXT_KEY,
    type FormColValue,
    type FormExtrasContextValue,
    type FormFeedbackIcons,
    type ResponsiveFormColSpec,
  } from './Form.svelte';
  import {
    namePathToKey,
    useOptionalDeclarativeFormContext,
    type FormColSpec,
    type FormNamePath,
    type FormRule,
    type FormValidateTrigger,
  } from './form-context.svelte.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { createDebouncedAsyncFieldValidator, type DebouncedAsyncFieldValidator } from '../form-async-validator.js';

  interface Props {
    id?: string | undefined;
    field?: FormNamePath | undefined;
    name?: FormNamePath | undefined;
    label?: string | Snippet | undefined;
    tooltip?: string | { title?: string } | Snippet | undefined;
    initialValue?: unknown;
    rules?: FormRule[] | undefined;
    required?: boolean | undefined;
    colon?: boolean | undefined;
    dependencies?: FormNamePath[] | undefined;
    validateTrigger?: FormValidateTrigger | FormValidateTrigger[] | undefined;
    validateDebounce?: number | undefined;
    validateDebounceMs?: number | undefined;
    asyncValidator?: ((value: unknown, signal: AbortSignal) => Promise<string | null | undefined>) | undefined;
    validateFirst?: boolean | 'parallel' | undefined;
    help?: string | Snippet | undefined;
    extra?: string | Snippet | undefined;
    validateStatus?: 'success' | 'warning' | 'error' | 'validating' | undefined;
    feedback?: boolean | undefined;
    hasFeedback?: boolean | undefined;
    feedbackIcons?: FormFeedbackIcons | undefined;
    preserve?: boolean | undefined;
    disabled?: boolean | undefined;
    labelCol?: ResponsiveFormColSpec | undefined;
    wrapperCol?: ResponsiveFormColSpec | undefined;
    /** Validation message layout: `'inline'` (default) or `'popover'` (zero row-height shift for dense toolbars & editable cells). */
    errorDisplay?: 'inline' | 'popover' | undefined;
    /** Synchronous store -> control projection (e.g., epoch ms -> formatted string or `{ checked }`). */
    getValueProps?: ((storeValue: unknown) => unknown) | undefined;
    /** Synchronous control -> store normalization on every change (e.g., trim, uppercase, CSV array). */
    normalize?: ((value: unknown, prevValue: unknown, allValues: Record<string, unknown>) => unknown) | undefined;
    noStyle?: boolean | undefined;
    class?: string | undefined;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'FormItem'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'FormItem'>> | undefined;
    children?: Snippet<[{
      value: unknown;
      valueProps: Record<string, unknown>;
      error: string | undefined;
      invalid: boolean;
      disabled: boolean;
      size: 'mini' | 'small' | 'default' | 'large';
      inputId: string;
      describedBy: string | undefined;
      setValue: (next: unknown) => void;
      validate: () => Promise<string | undefined>;
    }]>;
  }

  let {
    id: idProp,
    field,
    name,
    label,
    tooltip,
    initialValue,
    rules = [],
    required = false,
    colon: colonProp,
    dependencies = [],
    validateTrigger: itemValidateTrigger,
    validateDebounce: itemValidateDebounce,
    validateDebounceMs,
    asyncValidator,
    validateFirst: itemValidateFirst,
    help,
    extra,
    validateStatus,
    feedback: feedbackProp,
    hasFeedback: hasFeedbackProp,
    feedbackIcons: feedbackIconsProp,
    preserve: preserveProp,
    disabled: disabledProp,
    labelCol: itemLabelCol,
    wrapperCol: itemWrapperCol,
    errorDisplay = 'inline',
    getValueProps,
    normalize,
    noStyle = false,
    class: className = '',
    style: styleProp,
    classNames,
    styles,
    children,
  }: Props = $props();

  let errorPopoverFocused = $state(false);
  let errorPopoverHovered = $state(false);
  const uid = $props.id();
  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const helpFallbackLabel = $derived(
    componentText(i18n, effectiveLocale, 'formItem.help', config.localeMessages),
  );
  setContext(Symbol.for('svadmin-in-form-item'), true);
  const formCtx = useOptionalDeclarativeFormContext();
  const formExtras = getContext<FormExtrasContextValue | undefined>(FORM_EXTRAS_CONTEXT_KEY);
  const resolvedField = $derived(field ?? name);
  const resolvedFieldKey = $derived(resolvedField !== undefined ? namePathToKey(resolvedField) : undefined);
  const resolvedLayout = $derived(formCtx?.layout() ?? 'vertical');
  const resolvedLabelAlign = $derived(formCtx?.labelAlign() ?? 'left');
  const resolvedRequiredSymbol = $derived(formCtx?.requiredSymbol() ?? true);
  const resolvedLabelCol = $derived<ResponsiveFormColSpec | undefined>(itemLabelCol ?? formExtras?.labelCol() ?? formCtx?.labelCol());
  const resolvedWrapperCol = $derived<ResponsiveFormColSpec | undefined>(itemWrapperCol ?? formExtras?.wrapperCol() ?? formCtx?.wrapperCol());
  const resolvedColon = $derived(colonProp ?? formCtx?.colon() ?? true);
  const resolvedFeedback = $derived(hasFeedbackProp ?? feedbackProp ?? formCtx?.feedback() ?? false);
  const resolvedFeedbackIcons = $derived(feedbackIconsProp ?? formExtras?.feedbackIcons());
  const effectiveDisabled = $derived(Boolean(disabledProp ?? formCtx?.disabled() ?? false));
  const resolvedSize = $derived(formCtx?.size() ?? 'default');
  const resolvedTriggers = $derived<FormValidateTrigger[]>(
    itemValidateTrigger !== undefined
      ? (Array.isArray(itemValidateTrigger) ? itemValidateTrigger : [itemValidateTrigger])
      : (formCtx?.validateTrigger() ?? ['submit']),
  );

  const inputId = $derived(
    idProp ?? (resolvedFieldKey ? `svadmin-form-item-${uid}-${resolvedFieldKey.replace(/[^a-zA-Z0-9_-]/g, '_')}` : `svadmin-form-item-${uid}`),
  );
  const helpId = $derived(`${inputId}-help`);
  let detectedControlId = $state<string | undefined>(undefined);
  const labelForId = $derived(detectedControlId ?? inputId);
  let tooltipOpen = $state(false);
  let tooltipTriggerEl = $state<HTMLElement | null>(null);
  let tooltipPopupEl = $state<HTMLElement | null>(null);
  let tooltipCoords = $state<{ top: number; left: number }>({ top: 0, left: 0 });
  let viewportWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);

  onMount(() => {
    if (typeof window === 'undefined') return;
    const syncViewport = () => { viewportWidth = window.innerWidth; };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  });

  $effect(() => {
    const anchor = tooltipTriggerEl;
    const floating = tooltipPopupEl;
    if (!tooltipOpen || !anchor || !floating || typeof window === 'undefined') return;
    let active = true;
    const update = async () => {
      const res = await computePosition(anchor, floating, {
        placement: 'top',
        strategy: 'fixed',
        middleware: [offset(6), flip({ padding: 8 }), shift({ padding: 8 })],
      });
      if (!active || !tooltipOpen) return;
      tooltipCoords = { top: res.y, left: res.x };
    };
    const stop = autoUpdate(anchor, floating, () => { void update(); });
    return () => { active = false; stop(); };
  });

  let registeredError = $state<string | undefined>(undefined);
  let registeredWarning = $state<string | undefined>(undefined);
  let registeredValidating = $state(false);
  const currentValue = $derived(resolvedFieldKey && formCtx ? formCtx.getFieldValue(resolvedFieldKey) : undefined);
  let asyncValidating = $state(false);
  let asyncValidationError = $state<string | undefined>(undefined);
  let asyncValidatorInstance: DebouncedAsyncFieldValidator | undefined;
  let asyncPrimed = false;
  let asyncValidatorRef: Props['asyncValidator'] = undefined;
  let asyncDebounceRef: number | undefined = undefined;
  const ASYNC_UNINITIALIZED = Symbol('svadmin-async-uninit');
  let asyncLastValue: unknown = ASYNC_UNINITIALIZED;
  $effect(() => {
    const validatorFn = asyncValidator;
    const debounceMs = validateDebounceMs;
    const valueSnapshot = currentValue;
    if (!validatorFn) {
      asyncValidatorInstance?.cancel();
      asyncValidatorInstance = undefined;
      asyncValidatorRef = undefined;
      asyncDebounceRef = debounceMs;
      asyncLastValue = valueSnapshot;
      asyncValidating = false;
      asyncValidationError = undefined;
      return;
    }
    if (validatorFn !== asyncValidatorRef || debounceMs !== asyncDebounceRef) {
      asyncValidatorInstance?.cancel();
      asyncValidatorInstance = createDebouncedAsyncFieldValidator({ validator: validatorFn, validateDebounceMs: debounceMs ?? 300 });
      asyncValidatorRef = validatorFn;
      asyncDebounceRef = debounceMs;
      if (asyncLastValue === ASYNC_UNINITIALIZED) {
        asyncPrimed = true;
        asyncLastValue = valueSnapshot;
        return;
      }
    }
    if (!asyncPrimed) {
      asyncPrimed = true;
      asyncLastValue = valueSnapshot;
      return;
    }
    if (Object.is(valueSnapshot, asyncLastValue)) return;
    asyncLastValue = valueSnapshot;
    const controller = asyncValidatorInstance;
    if (!controller) return;
    asyncValidationError = undefined;
    asyncValidating = true;
    let active = true;
    void controller.validate(valueSnapshot).then((result) => {
      if (!active) return;
      asyncValidating = false;
      asyncValidationError = typeof result === 'string' && result.trim().length > 0 ? result : undefined;
    });
    return () => {
      active = false;
      controller.cancel();
    };
  });
  const effectiveError = $derived(
    resolvedFieldKey
      ? (formCtx?.getError(resolvedFieldKey) ?? registeredError ?? asyncValidationError)
      : (registeredError ?? asyncValidationError),
  );
  const effectiveWarning = $derived(
    resolvedFieldKey ? (formCtx?.getWarning?.(resolvedFieldKey) ?? registeredWarning) : registeredWarning,
  );
  const isValidating = $derived(
    asyncValidating || registeredValidating || (resolvedFieldKey ? (formCtx?.isValidating(resolvedFieldKey) ?? false) : false),
  );
  const effectiveStatus = $derived(
    validateStatus ?? (isValidating ? 'validating' : effectiveError ? 'error' : effectiveWarning ? 'warning' : undefined),
  );
  const describedBy = $derived((effectiveError || effectiveWarning || help) ? helpId : undefined);
  const hasRequiredMark = $derived(
    required || rules.some((r) => r.required) || (resolvedFieldKey ? (formCtx?.getRules(resolvedFieldKey).some((r) => r.required) ?? false) : false),
  );
  const projectedValue = $derived.by(() => {
    if (!getValueProps) return currentValue;
    const mapped = getValueProps(currentValue);
    if (mapped && typeof mapped === 'object' && !Array.isArray(mapped) && 'value' in (mapped as Record<string, unknown>)) {
      return (mapped as Record<string, unknown>)['value'];
    }
    return mapped;
  });
  const projectedValueProps = $derived.by<Record<string, unknown>>(() => {
    if (!getValueProps) return { value: currentValue };
    const mapped = getValueProps(currentValue);
    return mapped && typeof mapped === 'object' && !Array.isArray(mapped)
      ? (mapped as Record<string, unknown>)
      : { value: mapped };
  });

  let unregister: (() => void) | undefined;
  let unsubscribeDeps: (() => void) | undefined;
  $effect(() => {
    unregister?.();
    unregister = undefined;
    unsubscribeDeps?.();
    unsubscribeDeps = undefined;
    if (!resolvedFieldKey || !formCtx) return;
    const fieldName = resolvedFieldKey;
    unregister = formCtx.registerField({
      name: fieldName,
      getRules: () => rules,
      getRequired: () => required,
      getTriggers: () => (itemValidateTrigger !== undefined ? resolvedTriggers : undefined),
      getValidateDebounce: () => itemValidateDebounce,
      getValidateFirst: () => itemValidateFirst,
      setError: (err) => { registeredError = err; },
      setWarning: (warn) => { registeredWarning = warn; },
      setValidating: (v) => { registeredValidating = v; },
      getInitialValue: () => initialValue,
      getLabel: () => (typeof label === 'string' ? label : fieldName),
    });
    if (dependencies.length > 0) {
      unsubscribeDeps = formCtx.subscribeDependencies(fieldName, dependencies, () => {
        void formCtx.validateField(fieldName);
      });
    }
  });
  onDestroy(() => {
    asyncValidatorInstance?.cancel();
    unregister?.();
    unsubscribeDeps?.();
    if (resolvedFieldKey) {
      formExtras?.unregisterFieldOnUnmount(resolvedFieldKey, preserveProp);
    }
  });

  let justSetViaSlot = false;

  function setValue(next: unknown): void {
    if (!resolvedFieldKey || !formCtx) return;
    justSetViaSlot = true;
    queueMicrotask(() => {
      justSetViaSlot = false;
    });
    const normalized = normalize
      ? normalize(next, currentValue, formCtx.getModel())
      : next;
    formCtx.setFieldValue(resolvedFieldKey, normalized);
  }

  async function validate(): Promise<string | undefined> {
    if (!resolvedFieldKey || !formCtx) return undefined;
    return formCtx.validateField(resolvedFieldKey);
  }

  function handleControlInput(): void {
    if (justSetViaSlot || !resolvedFieldKey || !formCtx) return;
    formCtx.notifyFieldChange(resolvedFieldKey);
  }

  function handleControlFocusOut(): void {
    if (!resolvedFieldKey || !formCtx) return;
    formCtx.notifyFieldBlur(resolvedFieldKey);
  }

  const activeBreakpoint = $derived<'xs' | 'sm' | 'md' | 'lg' | 'xl'>(
    viewportWidth >= 1200 ? 'xl' : viewportWidth >= 992 ? 'lg' : viewportWidth >= 768 ? 'md' : viewportWidth >= 576 ? 'sm' : 'xs',
  );

  function normalizeColVal(val: FormColValue | undefined): FormColSpec | undefined {
    if (val === undefined) return undefined;
    return typeof val === 'number' ? { span: val } : val;
  }

  function resolveResponsiveCol(col: ResponsiveFormColSpec | undefined, bp: 'xs' | 'sm' | 'md' | 'lg' | 'xl'): FormColSpec | undefined {
    if (!col) return undefined;
    const order: Array<'xs' | 'sm' | 'md' | 'lg' | 'xl'> = ['xs', 'sm', 'md', 'lg', 'xl'];
    const idx = order.indexOf(bp);
    for (let i = idx; i >= 0; i -= 1) {
      const key = order[i];
      if (!key) continue;
      const candidate = normalizeColVal(col[key]);
      if (candidate) return candidate;
    }
    return col;
  }

  function buildColStyle(col: ResponsiveFormColSpec | undefined): string | undefined {
    if (resolvedLayout !== 'horizontal' || !col) return undefined;
    const resolved = resolveResponsiveCol(col, activeBreakpoint);
    if (!resolved) return undefined;
    const parts: string[] = [];
    if (resolved.span) parts.push(`width:${Math.round((resolved.span / 24) * 100)}%;flex:0 0 auto;`);
    if (resolved.offset) parts.push(`margin-inline-start:${Math.round((resolved.offset / 24) * 100)}%;`);
    return parts.length > 0 ? parts.join('') : undefined;
  }

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'FormItem',
      props: {
        field: resolvedFieldKey,
        layout: resolvedLayout,
        labelAlign: resolvedLabelAlign,
        required: hasRequiredMark,
        status: effectiveStatus,
        disabled: effectiveDisabled,
        size: resolvedSize,
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const labelWidthStyle = $derived(joinInlineStyles(buildColStyle(resolvedLabelCol), anatomy.styles.label));
  const wrapperWidthStyle = $derived(joinInlineStyles(buildColStyle(resolvedWrapperCol), anatomy.styles.control));
  const customFeedbackIcon = $derived.by(() => {
    if (!resolvedFeedback || !effectiveStatus || !resolvedFeedbackIcons) return undefined;
    if (typeof resolvedFeedbackIcons === 'function') {
      return resolvedFeedbackIcons({ status: effectiveStatus, errors: effectiveError ? [effectiveError] : [] });
    }
    return resolvedFeedbackIcons[effectiveStatus];
  });

  function bindControlA11y(node: HTMLElement, params: { id: string; described: string | undefined; invalid: boolean }) {
    let currentParams = params;
    const sync = () => {
      const target = node.querySelector<HTMLElement>(
        'input:not([type="hidden"]), textarea, select, [role="combobox"], [role="switch"], [role="checkbox"], [role="slider"]',
      );
      if (!target) {
        detectedControlId = undefined;
        return;
      }
      if (!target.id || target.dataset['svadminAutoId'] === 'true') {
        target.id = currentParams.id;
        target.dataset['svadminAutoId'] = 'true';
      }
      detectedControlId = target.id;
      const existing = (target.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      const filtered = existing.filter((tok) => !tok.endsWith('-help'));
      if (currentParams.described && !filtered.includes(currentParams.described)) {
        filtered.push(currentParams.described);
      }
      if (filtered.length > 0) target.setAttribute('aria-describedby', filtered.join(' '));
      else target.removeAttribute('aria-describedby');
      if (currentParams.invalid) target.setAttribute('aria-invalid', 'true');
      else if (target.getAttribute('aria-invalid') === 'true' && target.dataset['svadminAutoInvalid'] === 'true') {
        target.removeAttribute('aria-invalid');
      }
      if (currentParams.invalid) target.dataset['svadminAutoInvalid'] = 'true';
    };
    sync();
    return {
      update(nextParams: { id: string; described: string | undefined; invalid: boolean }) {
        currentParams = nextParams;
        sync();
      },
    };
  }
</script>

{#if noStyle}
  {@render children?.({
    value: projectedValue,
    valueProps: projectedValueProps,
    error: effectiveError,
    invalid: Boolean(effectiveError) || effectiveStatus === 'error',
    disabled: effectiveDisabled,
    size: resolvedSize,
    inputId,
    describedBy,
    setValue,
    validate,
  })}
{:else}
  <div
    data-svadmin-component="FormItem"
    data-field={resolvedFieldKey}
    data-validate-status={effectiveStatus}
    data-validating={isValidating ? 'true' : undefined}
    data-feedback={resolvedFeedback ? 'true' : undefined}
    data-col-breakpoint={activeBreakpoint}
    style={joinInlineStyles(styleProp, anatomy.styles.root)}
    class={cn(
      'svadmin-form-item',
      resolvedLayout === 'horizontal' ? 'flex items-start gap-4' : 'flex flex-col gap-1.5',
      anatomy.classes.root,
      className,
    )}
  >
    {#if label}
      <div
        class={cn(
          'svadmin-form-item__label flex min-h-8 items-center gap-1 text-sm text-foreground',
          resolvedLabelAlign === 'right' && 'justify-end text-end',
          anatomy.classes.label,
        )}
        style={labelWidthStyle}
      >
        <label for={labelForId} class="inline-flex items-center">
          {#if hasRequiredMark && resolvedRequiredSymbol !== false && (typeof resolvedRequiredSymbol !== 'object' || resolvedRequiredSymbol.position !== 'end')}
            <span class="me-1 text-destructive" aria-hidden="true">*</span>
          {/if}
          {#if typeof label === 'string'}
            <span>{label}</span>
          {:else}
            {@render label()}
          {/if}
          {#if hasRequiredMark && typeof resolvedRequiredSymbol === 'object' && resolvedRequiredSymbol.position === 'end'}
            <span class="ms-1 text-destructive" aria-hidden="true">*</span>
          {/if}
        </label>
        {#if tooltip}
          {@const tooltipTitle = typeof tooltip === 'string' ? tooltip : (typeof tooltip === 'object' && tooltip !== null && 'title' in tooltip ? tooltip.title : undefined)}
          <span class="relative inline-flex items-center">
            <button
              bind:this={tooltipTriggerEl}
              type="button"
              data-slot="form-item-tooltip-trigger"
              class="inline-flex items-center text-muted-foreground hover:text-foreground"
              aria-label={tooltipTitle ?? helpFallbackLabel}
              title={tooltipTitle}
              onmouseenter={() => { tooltipOpen = true; }}
              onmouseleave={() => { tooltipOpen = false; }}
              onfocus={() => { tooltipOpen = true; }}
              onblur={() => { tooltipOpen = false; }}
            >
              <HelpCircle size={13} aria-hidden="true" />
            </button>
            {#if tooltipOpen}
              <PopupPortal kind="tooltip" anchor={tooltipTriggerEl}>
                <span
                  bind:this={tooltipPopupEl}
                  role="tooltip"
                  data-slot="form-item-tooltip"
                  style={`position:fixed;top:${tooltipCoords.top}px;left:${tooltipCoords.left}px;z-index:var(--svadmin-z-index-popup, 1050);`}
                  class="whitespace-nowrap rounded border border-border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-sm"
                >
                  {#if typeof tooltip === 'function'}
                    {@render tooltip()}
                  {:else}
                    {tooltipTitle ?? ''}
                  {/if}
                </span>
              </PopupPortal>
            {/if}
          </span>
        {/if}
        {#if resolvedColon && resolvedLayout === 'horizontal'}
          <span class="svadmin-form-item__colon text-muted-foreground" aria-hidden="true">:</span>
        {/if}
      </div>
    {/if}

    <div class={cn("svadmin-form-item__control min-w-0 flex-1 space-y-1", anatomy.classes.control)} style={wrapperWidthStyle}>
      <div
        role="group"
        class="svadmin-form-item__input-row relative flex items-center gap-2"
        oninput={handleControlInput}
        onfocusin={() => { errorPopoverFocused = true; }}
        onfocusout={() => { errorPopoverFocused = false; handleControlFocusOut(); }}
        onmouseenter={() => { errorPopoverHovered = true; }}
        onmouseleave={() => { errorPopoverHovered = false; }}
      >
        <div
          class="min-w-0 flex-1"
          use:bindControlA11y={{ id: inputId, described: describedBy, invalid: Boolean(effectiveError) || effectiveStatus === 'error' }}
        >
          {@render children?.({
            value: projectedValue,
            valueProps: projectedValueProps,
            error: effectiveError,
            invalid: Boolean(effectiveError) || effectiveStatus === 'error',
            disabled: effectiveDisabled,
            size: resolvedSize,
            inputId,
            describedBy,
            setValue,
            validate,
          })}
        </div>
        {#if (resolvedFeedback || errorDisplay === 'popover' || isValidating) && effectiveStatus}
          <span class="svadmin-form-item__feedback shrink-0 inline-flex items-center" data-status={effectiveStatus} aria-hidden="true">
            {#if customFeedbackIcon !== undefined}
              {#if typeof customFeedbackIcon === 'function'}
                {@render customFeedbackIcon()}
              {:else}
                {customFeedbackIcon}
              {/if}
            {:else if effectiveStatus === 'success'}
              <CheckCircle2 size={14} class="text-success" />
            {:else if effectiveStatus === 'warning'}
              <AlertTriangle size={14} class="text-warning" />
            {:else if effectiveStatus === 'error'}
              <XCircle size={14} class="text-destructive" />
            {:else if effectiveStatus === 'validating'}
              <Loader2 size={14} class="animate-spin text-primary" />
            {/if}
          </span>
        {/if}
        {#if effectiveError && errorDisplay === 'popover' && (errorPopoverFocused || errorPopoverHovered)}
          <div
            data-slot="form-item-error-popover"
            class="pointer-events-none motion-safe:[&[popover]]:opacity-0 motion-safe:[&[popover]]:-translate-y-[3px] motion-safe:[&[popover]]:[transition:opacity_var(--svadmin-motion-fast)_var(--svadmin-motion-easing),transform_var(--svadmin-motion-fast)_var(--svadmin-motion-easing),overlay_var(--svadmin-motion-fast)_allow-discrete,display_var(--svadmin-motion-fast)_allow-discrete] motion-safe:[&[popover]:popover-open]:opacity-100 motion-safe:[&[popover]:popover-open]:translate-y-0 motion-safe:starting:[&[popover]:popover-open]:opacity-0 motion-safe:starting:[&[popover]:popover-open]:-translate-y-[3px] absolute inset-x-0 bottom-full z-50 mb-1.5 w-max max-w-xs rounded border border-destructive/40 bg-popover px-2.5 py-1 text-xs text-destructive shadow-md"
          >
            {effectiveError}
          </div>
        {/if}
      </div>
      {#if effectiveError}
        {#if errorDisplay === 'popover'}
          <span id={helpId} class="sr-only" role="alert">{effectiveError}</span>
        {:else}
          <p id={helpId} class={cn("svadmin-form-item__error text-xs text-destructive", anatomy.classes.error)} style={anatomy.styles.error} role="alert">{effectiveError}</p>
        {/if}
      {:else if effectiveWarning}
        <p id={helpId} class={cn("svadmin-form-item__warning text-xs text-warning", anatomy.classes.help)} style={anatomy.styles.help} role="status">{effectiveWarning}</p>
      {:else if help}
        <p id={helpId} class={cn("svadmin-form-item__help text-xs text-muted-foreground", anatomy.classes.help)} style={anatomy.styles.help}>
          {#if typeof help === 'string'}{help}{:else}{@render help()}{/if}
        </p>
      {/if}
      {#if extra}
        <div class="svadmin-form-item__extra text-xs text-muted-foreground">
          {#if typeof extra === 'string'}{extra}{:else}{@render extra()}{/if}
        </div>
      {/if}
    </div>
  </div>
{/if}
