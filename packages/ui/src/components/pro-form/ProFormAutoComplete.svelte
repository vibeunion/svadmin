<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import AutoComplete, { type AutoCompleteOption } from '../AutoComplete.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormAutoCompleteProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | number | null | undefined;
    options?: readonly (string | AutoCompleteOption)[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: (() => Promise<readonly FieldOption[]>) | undefined;
    allowClear?: boolean | undefined;
    freeSolo?: boolean | undefined;
    strict?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((value: string | number | null) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<string | number | null | undefined>(null),
    options,
    valueEnum,
    dict,
    request,
    allowClear = true,
    freeSolo,
    strict = false,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormAutoCompleteProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived<string | number | null>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (raw === null || raw === undefined || raw === '') return null;
      return typeof raw === 'number' ? raw : String(raw);
    })(),
  );

  function resolveAutoCompleteOptions(
    resolvedOptions: readonly FieldOption[],
  ): readonly (string | AutoCompleteOption)[] {
    if (options && options.length > 0) return options;
    return resolvedOptions.map((opt) => ({
      value: opt.value,
      label: opt.label,
      ...(opt.disabled !== undefined ? { disabled: opt.disabled } : {}),
    }));
  }

  function updateValue(next: string | number | null): void {
    value = next;
    if (activeName && ctx) writeProFormValue(ctx, activeName, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  {valueEnum}
  {dict}
  {request}
  value={currentValue}
>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid, resolvedOptions })}
    {@const resolvedPh = placeholder}
    {@const resolvedLabel = label}
    <AutoComplete
      id={controlId}
      options={resolveAutoCompleteOptions(resolvedOptions)}
      {allowClear}
      {freeSolo}
      {strict}
      disabled={fieldDisabled}
      value={currentValue}
      onchange={updateValue}
      {...(resolvedPh !== undefined ? { placeholder: resolvedPh } : {})}
      {...(resolvedLabel !== undefined ? { 'aria-label': resolvedLabel } : {})}
      {...(invalid ? { status: 'error' as const, 'aria-invalid': true } : {})}
    />
  {/snippet}
</ProFormFieldShell>
