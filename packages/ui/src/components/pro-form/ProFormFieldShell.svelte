<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { HelpCircle } from '@lucide/svelte';
  import { useDict, valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
  import type { FormRule } from '../form-context.svelte.js';
  import { gridColStyle, resolveResponsiveColSpan, type ProFormColProps } from '../auto-form-pro-utils.js';
  import { useBreakpoint } from '../../breakpoint.svelte.js';
  import FieldRenderer from '../FieldRenderer.svelte';
  import { scheduleRemoteOptionsLoad, type RemoteOptionsRequest } from '../fieldComponentMap.js';
  import { cn } from '../../utils.js';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    resolveProFormWidthStyle,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface FieldOption {
    label: string;
    value: string | number;
    disabled?: boolean | undefined;
  }

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    extra?: string | Snippet | undefined;
    help?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    colSize?: number | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    labelWidth?: number | string | undefined;
    labelAlign?: 'left' | 'right' | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    value?: unknown;
    valueType?: FieldDefinition['type'] | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    options?: readonly FieldOption[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: RemoteOptionsRequest | undefined;
    params?: Record<string, unknown> | undefined;
    dependencies?: readonly ProFormFieldName[] | undefined;
    debounceTime?: number | undefined;
    clearOnDependencyChange?: boolean | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    class?: string | undefined;
    children: Snippet<[{
      controlId: string;
      disabled: boolean;
      readonly: boolean;
      invalid: boolean;
      error: string | undefined;
      resolvedOptions: readonly FieldOption[];
      fieldProps: Record<string, unknown>;
    }]>;
    renderReadonly?: Snippet<[{ value: unknown; resolvedOptions: readonly FieldOption[] }]> | undefined;
  }

  let {
    name,
    label,
    tooltip,
    extra,
    help,
    required = false,
    rules = [],
    readonly: readonlyProp,
    disabled: disabledProp,
    hidden = false,
    width,
    colProps,
    colSize,
    layout: layoutProp,
    labelWidth: labelWidthProp,
    labelAlign: labelAlignProp,
    labelCol: labelColProp,
    wrapperCol: wrapperColProp,
    value,
    valueType,
    convertValue,
    transform,
    options,
    valueEnum,
    dict,
    request,
    params,
    dependencies,
    debounceTime = 0,
    clearOnDependencyChange,
    fieldProps,
    addonBefore,
    addonAfter,
    formItemProps,
    class: className = '',
    children,
    renderReadonly,
  }: Props = $props();

  const allocatedTupleIndex = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const resolvedFieldName = $derived(name ?? allocatedTupleIndex);
  const resolvedFieldKey = $derived(normalizeProFormFieldName(resolvedFieldName));

  const ctx = useOptionalProFormContext();
  const bp = useBreakpoint();
  const fieldId = $props.id();
  const controlId = $derived(resolvedFieldKey ? `pro-form-${resolvedFieldKey}-${fieldId}` : `pro-form-${fieldId}`);
  const effectiveReadonly = $derived(readonlyProp ?? ctx?.readonly ?? false);
  const effectiveDisabled = $derived(disabledProp ?? (typeof fieldProps?.['disabled'] === 'boolean' ? fieldProps['disabled'] : undefined) ?? ctx?.disabled ?? false);
  const effectiveError = $derived(resolvedFieldKey ? ctx?.errors[resolvedFieldKey] : undefined);
  const effectiveLabel = $derived(label ?? (typeof formItemProps?.['label'] === 'string' ? formItemProps['label'] : undefined));
  const effectiveTooltip = $derived(tooltip ?? (typeof formItemProps?.['tooltip'] === 'string' ? formItemProps['tooltip'] : undefined));
  const effectiveExtra = $derived(extra ?? (formItemProps?.['extra'] as string | Snippet | undefined));
  const effectiveHelp = $derived(help ?? (typeof formItemProps?.['help'] === 'string' ? formItemProps['help'] : undefined));
  const effectiveHidden = $derived(hidden || Boolean(formItemProps?.['hidden']));
  const effectiveRules = $derived(
    rules.length > 0
      ? rules
      : Array.isArray(formItemProps?.['rules'])
        ? (formItemProps['rules'] as readonly FormRule[])
        : rules,
  );
  const effectiveRequiredFlag = $derived(required || Boolean(formItemProps?.['required']));
  const isRequired = $derived(effectiveRequiredFlag || effectiveRules.some((r) => Boolean(r.required)));
  const formItemClass = $derived(typeof formItemProps?.['class'] === 'string' ? formItemProps['class'] : undefined);
  const formItemStyle = $derived(typeof formItemProps?.['style'] === 'string' ? formItemProps['style'] : undefined);

  const dictHandle = untrack(() => dict) ? useDict(untrack(() => dict as string)) : undefined;
  let requestOptions = $state<readonly FieldOption[]>([]);
  const normalizedDependencies = $derived(
    dependencies?.map((d) => normalizeProFormFieldName(d) ?? '').filter(Boolean),
  );
  const dependencyPathByKey = $derived.by(() => {
    const map = new Map<string, ProFormFieldName>();
    if (dependencies) {
      for (const dep of dependencies) {
        const key = normalizeProFormFieldName(dep);
        if (key) map.set(key, dep);
      }
    }
    return map;
  });
  const depSig = $derived(dependencies && ctx ? JSON.stringify(dependencies.map((d) => readProFormValue(ctx, d))) : '');
  const requestSig = $derived(JSON.stringify({ params: params ?? null, depSig }));
  let lastDepSig = untrack(() => depSig);
  let depDirty = false;

  $effect.pre(() => {
    const nextDep = depSig;
    if (nextDep === lastDepSig) return;
    lastDepSig = nextDep;
    depDirty = true;
    if (clearOnDependencyChange === true && resolvedFieldName && ctx) {
      untrack(() => writeProFormValue(ctx, resolvedFieldName, undefined));
    }
  });

  $effect(() => {
    void requestSig;
    const isDepChange = depDirty;
    return scheduleRemoteOptionsLoad(
      request, params, normalizedDependencies,
      (d) => (ctx ? readProFormValue(ctx, dependencyPathByKey.get(d) ?? d) : undefined),
      debounceTime,
      (res) => {
        requestOptions = res as readonly FieldOption[];
        if (isDepChange && clearOnDependencyChange !== false && resolvedFieldName && ctx) {
          const cur = readProFormValue(ctx, resolvedFieldName);
          if (cur !== undefined && cur !== null && cur !== '' && !Array.isArray(cur)
            && !res.some((o) => String(o.value) === String(cur))) {
            writeProFormValue(ctx, resolvedFieldName, undefined);
          }
        }
        depDirty = false;
      },
      () => { requestOptions = []; },
    );
  });

  const resolvedOptions = $derived.by<readonly FieldOption[]>(() => {
    if (options && options.length > 0) return options;
    if (Array.isArray(fieldProps?.['options']) && fieldProps['options'].length > 0) {
      return fieldProps['options'] as readonly FieldOption[];
    }
    if (valueEnum) return valueEnumToOptions(valueEnum);
    if (dictHandle && dictHandle.items.length > 0) {
      return dictHandle.items.map((item) => ({ label: item.label, value: item.value, disabled: item.disabled }));
    }
    return requestOptions;
  });

  $effect(() => {
    if (!ctx || !resolvedFieldName) return;
    const targetName = resolvedFieldName;
    const combinedRules = (): readonly FormRule[] =>
      effectiveRequiredFlag && !effectiveRules.some((r) => r.required)
        ? [{ required: true, message: `${effectiveLabel ?? targetName} is required` }, ...effectiveRules]
        : effectiveRules;
    return ctx.registerField(targetName, combinedRules);
  });

  $effect(() => {
    if (!ctx || !resolvedFieldName || !transform) return;
    return ctx.registerTransform?.(resolvedFieldName, transform);
  });

  $effect(() => {
    if (!ctx || !resolvedFieldName || !convertValue) return;
    return ctx.registerConvertValue?.(resolvedFieldName, convertValue);
  });

  const readonlyDisplay = $derived.by(() => {
    if (value === undefined || value === null || value === '') return '—';
    if (Array.isArray(value)) {
      return value
        .map((entry) => resolvedOptions.find((o) => String(o.value) === String(entry))?.label ?? String(entry))
        .join(', ');
    }
    const matched = resolvedOptions.find((o) => String(o.value) === String(value));
    if (matched) return matched.label;
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  });

  const activeColStyle = $derived(
    ctx?.grid ? (gridColStyle(colProps ?? ctx.colProps, bp.current) ?? 'grid-column: span 24 / span 24;') : undefined,
  );
  const widthStyle = $derived(resolveProFormWidthStyle(width));
  const noStyle = $derived(Boolean(formItemProps?.['noStyle']));
  const effectiveLayout = $derived(
    layoutProp ?? (formItemProps?.['layout'] as 'vertical' | 'horizontal' | 'inline' | undefined) ?? ctx?.layout ?? 'vertical',
  );
  const effectiveLabelWidth = $derived(
    labelWidthProp ?? (formItemProps?.['labelWidth'] as number | string | undefined) ?? ctx?.labelWidth,
  );
  const effectiveLabelAlign = $derived(
    labelAlignProp ?? (formItemProps?.['labelAlign'] as 'left' | 'right' | undefined) ?? ctx?.labelAlign ?? 'left',
  );
  const effectiveLabelCol = $derived(
    labelColProp ?? (formItemProps?.['labelCol'] as ProFormColProps | undefined) ?? ctx?.labelCol,
  );
  const effectiveWrapperCol = $derived(
    wrapperColProp ?? (formItemProps?.['wrapperCol'] as ProFormColProps | undefined) ?? ctx?.wrapperCol,
  );
  const labelStyle = $derived.by(() => {
    if (effectiveLayout !== 'horizontal') return undefined;
    if (effectiveLabelWidth !== undefined && effectiveLabelWidth !== '') {
      const css = typeof effectiveLabelWidth === 'number' ? `${effectiveLabelWidth}px` : String(effectiveLabelWidth);
      return `width: ${css}; flex-shrink: 0;`;
    }
    const span = resolveResponsiveColSpan(effectiveLabelCol, bp.current);
    if (span && Number.isFinite(span)) {
      const pct = Math.round((Math.max(1, Math.min(24, span)) / 24) * 10000) / 100;
      return `width: ${pct}%; flex-shrink: 0;`;
    }
    return undefined;
  });
  const wrapperColStyle = $derived.by(() => {
    if (effectiveLayout !== 'horizontal') return undefined;
    const span = resolveResponsiveColSpan(effectiveWrapperCol, bp.current);
    if (span && Number.isFinite(span)) {
      const pct = Math.round((Math.max(1, Math.min(24, span)) / 24) * 10000) / 100;
      return `flex: 0 0 ${pct}%; max-width: ${pct}%;`;
    }
    return undefined;
  });
  const readonlyFieldDef = $derived<FieldDefinition | undefined>(
    valueType
      ? {
          key: resolvedFieldKey ?? controlId,
          label: effectiveLabel ?? '',
          type: valueType,
          options: resolvedOptions.map((o) => ({
            label: o.label,
            value: o.value,
            ...(o.disabled !== undefined ? { disabled: o.disabled } : {}),
          })),
          ...(valueEnum ? { valueEnum } : {}),
          ...(dict ? { dict } : {}),
        }
      : undefined,
  );
</script>

{#if !effectiveHidden}
  {#snippet controlContent()}
    {#if effectiveReadonly}
      <div class="min-h-8 flex items-center text-sm text-foreground" data-pro-form-readonly>
        {#if renderReadonly}
          {@render renderReadonly({ value, resolvedOptions })}
        {:else if readonlyFieldDef}
          <div class="[&_.svadmin-field>label]:sr-only [&_.svadmin-field]:space-y-0">
            <FieldRenderer field={readonlyFieldDef} {value} readonly={true} nativeSubmit={false} onchange={() => {}} />
          </div>
        {:else}
          <span>{readonlyDisplay}</span>
        {/if}
      </div>
    {:else}
      <div
        style={widthStyle}
        class={cn((addonBefore || addonAfter) && 'flex items-stretch')}
        onfocusout={() => {
          if (resolvedFieldName && ctx && !effectiveDisabled) ctx.notifyFieldBlur?.(resolvedFieldName);
        }}
      >
        {#if addonBefore}
          <span
            data-pro-form-addon="before"
            class="inline-flex shrink-0 items-center rounded-s-md border border-e-0 border-input bg-muted px-2.5 text-xs text-muted-foreground"
          >
            {#if typeof addonBefore === 'function'}{@render addonBefore()}{:else}{addonBefore}{/if}
          </span>
        {/if}
        <div
          class={cn(
            'min-w-0 flex-1',
            addonBefore && '[&_input]:rounded-s-none [&_textarea]:rounded-s-none [&_button]:rounded-s-none [&_[data-slot="select-trigger"]]:rounded-s-none [&_[role="combobox"]]:rounded-s-none',
            addonAfter && '[&_input]:rounded-e-none [&_textarea]:rounded-e-none [&_button]:rounded-e-none [&_[data-slot="select-trigger"]]:rounded-e-none [&_[role="combobox"]]:rounded-e-none',
          )}
        >
          {@render children({
            controlId,
            disabled: effectiveDisabled,
            readonly: effectiveReadonly,
            invalid: Boolean(effectiveError),
            error: effectiveError,
            resolvedOptions,
            fieldProps: fieldProps ?? {},
          })}
        </div>
        {#if addonAfter}
          <span
            data-pro-form-addon="after"
            class="inline-flex shrink-0 items-center rounded-e-md border border-s-0 border-input bg-muted px-2.5 text-xs text-muted-foreground"
          >
            {#if typeof addonAfter === 'function'}{@render addonAfter()}{:else}{addonAfter}{/if}
          </span>
        {/if}
      </div>
    {/if}
  {/snippet}

  {#if noStyle}
    <div
      data-svadmin-pro-field={resolvedFieldKey ?? controlId}
      data-readonly={effectiveReadonly ? 'true' : undefined}
      data-col-size={colSize !== undefined ? String(colSize) : undefined}
      data-no-style="true"
      style={[activeColStyle, formItemStyle].filter(Boolean).join('; ') || undefined}
      class={cn('min-w-0', formItemClass, className)}
    >
      {@render controlContent()}
    </div>
  {:else}
    <div
      data-svadmin-pro-field={resolvedFieldKey ?? controlId}
      data-readonly={effectiveReadonly ? 'true' : undefined}
      data-col-size={colSize !== undefined ? String(colSize) : undefined}
      style={[activeColStyle, formItemStyle].filter(Boolean).join('; ') || undefined}
      class={cn(
        'svadmin-pro-field flex gap-1.5',
        effectiveLayout === 'horizontal' ? 'sm:flex-row sm:items-center sm:gap-3' : 'flex-col',
        formItemClass,
        className,
      )}
    >
      {#if effectiveLabel}
        <label
          for={controlId}
          style={labelStyle}
          class={cn(
            'inline-flex items-center gap-1 text-xs font-medium text-foreground',
            effectiveLayout === 'horizontal' && !labelStyle && 'sm:w-32 sm:shrink-0',
            effectiveLayout === 'horizontal' && effectiveLabelAlign === 'right' && 'sm:justify-end sm:text-end',
          )}
        >
          {#if isRequired}
            <span class="text-destructive" aria-hidden="true">*</span>
          {/if}
          <span>{effectiveLabel}</span>
          {#if effectiveTooltip}
            <span title={effectiveTooltip} class="inline-flex text-muted-foreground" aria-label={effectiveTooltip}>
              <HelpCircle class="size-3.5" aria-hidden="true" />
            </span>
          {/if}
        </label>
      {/if}

      <div class="min-w-0 flex-1 space-y-1" style={wrapperColStyle}>
        {@render controlContent()}

        {#if effectiveError}
          <p class="text-xs text-destructive" role="alert" data-pro-form-error>{effectiveError}</p>
        {:else if effectiveHelp}
          <p class="text-xs text-muted-foreground">{effectiveHelp}</p>
        {/if}

        {#if effectiveExtra}
          <div class="text-xs text-muted-foreground">
            {#if typeof effectiveExtra === 'function'}
              {@render effectiveExtra()}
            {:else}
              {effectiveExtra}
            {/if}
          </div>
        {/if}
      </div>
    </div>
  {/if}
{/if}
