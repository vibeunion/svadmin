<script lang="ts">
  import { untrack } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import RichSelect, { type RichSelectValue } from '../RichSelect.svelte';
  import type { RichSelectMode, SelectOptionInput } from '../select-utils.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import type { RemoteOptionsRequest } from '../fieldComponentMap.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: RichSelectValue | undefined;
    options?: readonly SelectOptionInput[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: RemoteOptionsRequest | undefined;
    params?: Record<string, unknown> | undefined;
    dependencies?: readonly ProFormFieldName[] | undefined;
    debounceTime?: number | undefined;
    clearOnDependencyChange?: boolean | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    mode?: RichSelectMode | undefined;
    multiple?: boolean | undefined;
    showSearch?: boolean | undefined;
    allowClear?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    colSize?: number | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: RichSelectValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<RichSelectValue | undefined>(undefined),
    options,
    valueEnum,
    dict,
    request,
    params,
    dependencies,
    debounceTime = 0,
    clearOnDependencyChange,
    fieldProps,
    mode,
    multiple = false,
    showSearch = false,
    allowClear = true,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    colSize,
    convertValue,
    transform,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived<RichSelectValue>(
    (activeName && ctx ? readProFormValue(ctx, activeName) : value) as RichSelectValue,
  );

  function updateValue(next: RichSelectValue): void {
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
  {colSize}
  {convertValue}
  {transform}
  options={options as readonly FieldOption[] | undefined}
  {valueEnum}
  {dict}
  {request}
  {params}
  {dependencies}
  {debounceTime}
  {clearOnDependencyChange}
  {fieldProps}
  value={currentValue}
  valueType="select"
>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid, resolvedOptions, fieldProps: fp })}
    <RichSelect
      id={controlId}
      options={options && options.length > 0 ? options : resolvedOptions.map((o) => ({ label: o.label, value: o.value, ...(o.disabled !== undefined ? { disabled: o.disabled } : {}) }))}
      mode={(fp['mode'] as RichSelectMode | undefined) ?? mode}
      multiple={typeof fp['multiple'] === 'boolean' ? fp['multiple'] : multiple}
      showSearch={typeof fp['showSearch'] === 'boolean' ? fp['showSearch'] : showSearch}
      allowClear={typeof fp['allowClear'] === 'boolean' ? fp['allowClear'] : allowClear}
      placeholder={typeof fp['placeholder'] === 'string' ? fp['placeholder'] : placeholder}
      disabled={fieldDisabled}
      {...(invalid ? { status: 'error' as const } : {})}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
