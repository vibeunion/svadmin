<script lang="ts">
  import MoneyInput from '../MoneyInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: number | null | undefined;
    currency?: string | undefined;
    minorUnits?: boolean | undefined;
    min?: number | undefined;
    max?: number | undefined;
    precision?: number | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: number | null) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable(null),
    currency = 'USD',
    minorUnits = false,
    min,
    max,
    precision,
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
  const currentValue = $derived<number | null>(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : value;
      return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    })(),
  );

  function updateValue(next: number | null): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {convertValue} {transform} value={currentValue} valueType="money">
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <MoneyInput
      id={controlId}
      {name}
      {placeholder}
      {currency}
      {minorUnits}
      {min}
      {max}
      {precision}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
