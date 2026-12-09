<script lang="ts">
  import DatePicker, { type DatePickerMode } from '../DatePicker.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: string | null | undefined;
    picker?: DatePickerMode | undefined;
    format?: string | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: string | null) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<string | null | undefined>(null),
    picker = 'date',
    format,
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    convertValue,
    transform,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const currentValue = $derived<string | null>(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : value;
      return typeof raw === 'string' && raw ? raw : null;
    })(),
  );

  function updateValue(next: string | null): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {convertValue} {transform} value={currentValue} valueType="date">
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <DatePicker
      id={controlId}
      {name}
      {picker}
      {format}
      {placeholder}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
