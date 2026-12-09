<script lang="ts">
  import type { Snippet } from 'svelte';
  import { getContext, hasContext, untrack } from 'svelte';
  import { HelpCircle } from '@lucide/svelte';
  import { useDict, valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
  import type { FormRule } from '../form-context.svelte.js';
  import { gridColStyle, type ProFormColProps } from '../auto-form-pro-utils.js';
  import { useBreakpoint } from '../../breakpoint.svelte.js';
  import FieldRenderer from '../FieldRenderer.svelte';
  import { scheduleRemoteOptionsLoad, type RemoteOptionsRequest } from '../fieldComponentMap.js';
  import { cn } from '../../utils.js';
  import {
    resolveProFormWidthStyle,
    useOptionalProFormContext,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export interface FieldOption {
    label: string;
    value: string | number;
    disabled?: boolean | undefined;
  }

  interface Props {
    name?: string | undefined;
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
    value?: unknown;
    valueType?: FieldDefinition['type'] | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    options?: readonly FieldOption[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: RemoteOptionsRequest | undefined;
    params?: Record<string, unknown> | undefined;
    dependencies?: readonly string[] | undefined;
    debounceTime?: number | undefined;
    clearOnDependencyChange?: boolean | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    class?: string | undefined;
    children: Snippet<[{
      controlId: string;
      disabled: boolean;
      readonly: boolean;
      invalid: boolean;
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
    class: className = '',
    children,
    renderReadonly,
  }: Props = $props();

  const FIELDSET_CTX_KEY = Symbol.for('svadmin-pro-form-fieldset');
  const fieldSetCtx = hasContext(FIELDSET_CTX_KEY)
    ? getContext<{ allocateIndex: () => number }>(FIELDSET_CTX_KEY)
    : undefined;
  const allocatedTupleIndex = untrack(() => (!name && fieldSetCtx ? fieldSetCtx.allocateIndex() : undefined));
  const resolvedFieldName = $derived(name ?? (allocatedTupleIndex !== undefined ? String(allocatedTupleIndex) : undefined));

  const ctx = useOptionalProFormContext();
  const bp = useBreakpoint();
  const fieldId = $props.id();
  const controlId = $derived(resolvedFieldName ? `pro-form-${resolvedFieldName}-${fieldId}` : `pro-form-${fieldId}`);
  const effectiveReadonly = $derived(readonlyProp ?? ctx?.readonly ?? false);
  const effectiveDisabled = $derived(disabledProp ?? (typeof fieldProps?.['disabled'] === 'boolean' ? fieldProps['disabled'] : undefined) ?? ctx?.disabled ?? false);
  const effectiveError = $derived(resolvedFieldName ? ctx?.errors[resolvedFieldName] : undefined);
  const isRequired = $derived(required || rules.some((r) => Boolean(r.required)));

  const dictHandle = untrack(() => dict) ? useDict(untrack(() => dict as string)) : undefined;
  let requestOptions = $state<readonly FieldOption[]>([]);
  const depSig = $derived(dependencies && ctx ? JSON.stringify(dependencies.map((d) => ctx.getValue(d))) : '');
  const requestSig = $derived(JSON.stringify({ params: params ?? null, depSig }));
  let lastDepSig = untrack(() => depSig);
  let depDirty = false;

  $effect.pre(() => {
    const nextDep = depSig;
    if (nextDep === lastDepSig) return;
    lastDepSig = nextDep;
    depDirty = true;
    if (clearOnDependencyChange === true && resolvedFieldName && ctx) {
      untrack(() => ctx.setValue(resolvedFieldName, undefined));
    }
  });

  $effect(() => {
    void requestSig;
    const isDepChange = depDirty;
    return scheduleRemoteOptionsLoad(
      request, params, dependencies, (d) => ctx?.getValue(d), debounceTime,
      (res) => {
        requestOptions = res as readonly FieldOption[];
        if (isDepChange && clearOnDependencyChange !== false && resolvedFieldName && ctx) {
          const cur = ctx.getValue(resolvedFieldName);
          if (cur !== undefined && cur !== null && cur !== '' && !Array.isArray(cur)
            && !res.some((o) => String(o.value) === String(cur))) {
            ctx.setValue(resolvedFieldName, undefined);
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
      required && !rules.some((r) => r.required)
        ? [{ required: true, message: `${label ?? targetName} is required` }, ...rules]
        : rules;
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
  const readonlyFieldDef = $derived<FieldDefinition | undefined>(
    valueType
      ? {
          key: name ?? controlId,
          label: label ?? '',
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

{#if !hidden}
  <div
    data-svadmin-pro-field={name ?? controlId}
    data-readonly={effectiveReadonly ? 'true' : undefined}
    style={activeColStyle}
    class={cn(
      'svadmin-pro-field flex gap-1.5',
      ctx?.layout === 'horizontal' ? 'sm:flex-row sm:items-start sm:gap-3' : 'flex-col',
      className,
    )}
  >
    {#if label}
      <label
        for={controlId}
        class={cn(
          'inline-flex items-center gap-1 text-xs font-medium text-foreground',
          ctx?.layout === 'horizontal' && 'sm:w-32 sm:shrink-0 sm:pt-2',
        )}
      >
        {#if isRequired}
          <span class="text-destructive" aria-hidden="true">*</span>
        {/if}
        <span>{label}</span>
        {#if tooltip}
          <span title={tooltip} class="inline-flex text-muted-foreground" aria-label={tooltip}>
            <HelpCircle class="size-3.5" aria-hidden="true" />
          </span>
        {/if}
      </label>
    {/if}

    <div class="min-w-0 flex-1 space-y-1">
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
          onfocusout={() => {
            if (name && ctx && !effectiveDisabled) ctx.notifyFieldBlur?.(name);
          }}
        >
          {@render children({
            controlId,
            disabled: effectiveDisabled,
            readonly: effectiveReadonly,
            invalid: Boolean(effectiveError),
            resolvedOptions,
            fieldProps: fieldProps ?? {},
          })}
        </div>
      {/if}

      {#if effectiveError}
        <p class="text-xs text-destructive" role="alert" data-pro-form-error>{effectiveError}</p>
      {:else if help}
        <p class="text-xs text-muted-foreground">{help}</p>
      {/if}

      {#if extra}
        <div class="text-xs text-muted-foreground">
          {#if typeof extra === 'function'}
            {@render extra()}
          {:else}
            {extra}
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/if}
