<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { valueEnumToOptions, type FieldDefinition, type ValueEnumMap } from '@svadmin/core';
  import { cn } from '../utils.js';
  import FieldDisplay from './FieldDisplay.svelte';
  import FieldRenderer from './FieldRenderer.svelte';
  import {
    normalizeValueType,
    scheduleRemoteOptionsLoad,
    type RemoteFieldOption,
    type RemoteOptionsRequest,
  } from './fieldComponentMap.js';
  import { useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';

  export interface ProFieldProps {
    mode?: 'read' | 'edit' | undefined;
    valueType?: string | undefined;
    valueEnum?: ValueEnumMap | undefined;
    options?: readonly RemoteFieldOption[] | undefined;
    text?: unknown;
    value?: unknown;
    fieldProps?: Record<string, unknown> | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    request?: RemoteOptionsRequest | undefined;
    params?: Record<string, unknown> | undefined;
    dependencies?: readonly string[] | undefined;
    debounceTime?: number | undefined;
    emptyText?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    label?: string | undefined;
    render?: Snippet<[{ text: unknown; mode: 'read' | 'edit'; props: Record<string, unknown> }]> | undefined;
    renderFormItem?: Snippet<[{ text: unknown; mode: 'read' | 'edit'; value: unknown; onchange: (next: unknown) => void; props: Record<string, unknown> }]> | undefined;
    children?: Snippet | undefined;
    onchange?: ((val: unknown) => void) | undefined;
    class?: string | undefined;
  }

  let {
    mode = 'read',
    valueType = 'text',
    valueEnum,
    options,
    text,
    value = $bindable(),
    fieldProps,
    formItemProps,
    request,
    params,
    dependencies,
    debounceTime = 0,
    emptyText = '—',
    readonly = false,
    disabled = false,
    invalid = false,
    id,
    name,
    label,
    render,
    renderFormItem,
    children,
    onchange,
    class: className = '',
  }: ProFieldProps = $props();

  const ctx = useOptionalProFormContext();
  const effectiveMode = $derived<'read' | 'edit'>(readonly ? 'read' : mode);
  const normalizedType = $derived(normalizeValueType(valueType));

  let requestOptions = $state<readonly RemoteFieldOption[]>([]);
  const requestSig = $derived(JSON.stringify({
    params: params ?? null,
    deps: dependencies?.map((d) => [d, ctx?.getValue(d)]) ?? [],
  }));
  $effect(() => {
    void requestSig;
    return scheduleRemoteOptionsLoad(
      request,
      params,
      dependencies,
      (d) => ctx?.getValue(d),
      debounceTime,
      (res) => { requestOptions = res; },
      () => { requestOptions = []; },
    );
  });

  const resolvedOptions = $derived.by(() => {
    if (Array.isArray(fieldProps?.['options'])) return fieldProps['options'] as RemoteFieldOption[];
    if (options && options.length > 0) return [...options];
    if (valueEnum) return valueEnumToOptions(valueEnum);
    return [...requestOptions];
  });

  const effectiveValue = $derived(
    value !== undefined
      ? value
      : text !== undefined
        ? text
        : name && ctx
          ? ctx.getValue(name)
          : undefined,
  );

  function handleEditChange(next: unknown): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }

  const normalizedFieldOptions = $derived(
    resolvedOptions.map((o) => ({
      label: o.label,
      value: o.value,
      ...(o.disabled !== undefined ? { disabled: o.disabled } : {}),
    })),
  );

  const fieldDefinition = $derived<FieldDefinition>({
    key: name ?? 'pro-field',
    label: label ?? '',
    type: normalizedType as FieldDefinition['type'],
    ...(normalizedFieldOptions.length > 0 ? { options: normalizedFieldOptions } : {}),
    ...(valueEnum ? { valueEnum } : {}),
    ...(typeof fieldProps?.['min'] === 'number' ? { min: fieldProps['min'] } : {}),
    ...(typeof fieldProps?.['max'] === 'number' ? { max: fieldProps['max'] } : {}),
    ...(typeof fieldProps?.['step'] === 'number' ? { step: fieldProps['step'] } : {}),
    ...(typeof fieldProps?.['currency'] === 'string' ? { currency: fieldProps['currency'] } : {}),
    ...(Array.isArray(fieldProps?.['treeOptions']) ? { treeOptions: fieldProps['treeOptions'] as NonNullable<FieldDefinition['treeOptions']> } : {}),
    ...(Array.isArray(fieldProps?.['cascaderOptions']) ? { cascaderOptions: fieldProps['cascaderOptions'] as NonNullable<FieldDefinition['cascaderOptions']> } : {}),
    ...(typeof fieldProps?.['multiple'] === 'boolean' ? { multiple: fieldProps['multiple'] } : {}),
    ...(formItemProps?.['required'] ? { required: true } : {}),
  });
</script>

<div
  data-svadmin-component="ProField"
  data-pro-field-mode={effectiveMode}
  data-pro-field-type={valueType}
  class={cn('svadmin-pro-field-atom inline-flex items-center max-w-full', className)}
>
  {#if effectiveMode === 'read'}
    {#if render}
      {@render render({ text: effectiveValue, mode: 'read', props: fieldProps ?? {} })}
    {:else if valueType === 'option'}
      {@const optionActions = Array.isArray(fieldProps?.['actions']) ? fieldProps['actions'] as Array<{ label?: string; href?: string; onClick?: () => void; onclick?: () => void }> : Array.isArray(effectiveValue) ? (effectiveValue as Array<{ label?: string; href?: string; onClick?: () => void; onclick?: () => void }>) : undefined}
      <span class="inline-flex items-center gap-2" data-pro-field-option>
        {#if children}
          {@render children()}
        {:else if optionActions && optionActions.length > 0}
          {#each optionActions as act, idx (idx)}
            {#if typeof act === 'string'}
              <span class="text-sm text-primary">{act}</span>
            {:else if act && typeof act === 'object'}
              {#if act.href}
                <a href={act.href} class="text-sm text-primary hover:underline">{act.label ?? act.href}</a>
              {:else}
                <button type="button" class="text-sm text-primary hover:underline" onclick={() => { act.onClick?.(); act.onclick?.(); }}>{act.label ?? ''}</button>
              {/if}
            {/if}
          {/each}
        {:else if resolvedOptions.length > 0}
          {#each resolvedOptions as act (act.value)}
            <span class="text-sm text-primary">{act.label}</span>
          {/each}
        {/if}
      </span>
    {:else if (effectiveValue === undefined || effectiveValue === null || effectiveValue === '')
      && !['index', 'indexBorder', 'progress', 'rate', 'rating', 'switch', 'boolean'].includes(valueType)}
      <span class="text-sm text-muted-foreground">{emptyText}</span>
    {:else}
      <FieldDisplay
        type={valueType}
        value={effectiveValue}
        options={resolvedOptions}
        {valueEnum}
        {fieldProps}
        resourceName={typeof fieldProps?.['resource'] === 'string' ? fieldProps['resource'] : undefined}
      />
    {/if}
  {:else if renderFormItem}
    {@render renderFormItem({
      text: effectiveValue,
      mode: 'edit',
      value: effectiveValue,
      onchange: handleEditChange,
      props: fieldProps ?? {},
    })}
  {:else}
    <div class={cn('w-full', !label && '[&_.svadmin-field>label]:sr-only [&_.svadmin-field]:space-y-0')}>
      <FieldRenderer
        field={fieldDefinition}
        value={effectiveValue}
        nativeSubmit={false}
        disabled={disabled || Boolean(fieldProps?.['disabled'])}
        {invalid}
        {...definedOptions({ id, fieldProps, request, params, dependencies, debounceTime })}
        onchange={handleEditChange}
      />
    </div>
  {/if}
</div>
