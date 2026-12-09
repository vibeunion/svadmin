<script lang="ts">
  import { untrack } from 'svelte';
  import type { ValueEnumMap } from '@svadmin/core';
  import CheckboxGroup, { type CheckboxGroupOption } from '../CheckboxGroup.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell, { type FieldOption } from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, normalizeProFormFieldName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  type CheckboxValue = (string | number)[];

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: CheckboxValue | undefined;
    options?: readonly CheckboxGroupOption<string | number>[] | undefined;
    valueEnum?: ValueEnumMap | undefined;
    dict?: string | undefined;
    request?: (() => Promise<readonly FieldOption[]>) | undefined;
    direction?: 'horizontal' | 'vertical' | undefined;
    showSelectAll?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((value: CheckboxValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<CheckboxValue>([]),
    options,
    valueEnum,
    dict,
    request,
    direction = 'horizontal',
    showSelectAll = false,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived<CheckboxValue>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return Array.isArray(raw) ? (raw as CheckboxValue) : [];
    })(),
  );

  function updateValue(next: CheckboxValue): void {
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
  options={options as readonly FieldOption[] | undefined}
  {valueEnum}
  {dict}
  {request}
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, invalid, resolvedOptions })}
    <CheckboxGroup
      name={htmlName}
      ariaLabel={label ?? htmlName ?? 'Checkbox'}
      options={options && options.length > 0
        ? options
        : resolvedOptions.map((opt) => ({
            label: opt.label,
            value: opt.value,
            ...(opt.disabled === undefined ? {} : { disabled: opt.disabled }),
          }))}
      {direction}
      {showSelectAll}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
