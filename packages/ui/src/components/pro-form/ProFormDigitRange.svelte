<script lang="ts">
  import DigitRangeInput, { type DigitRangeValue } from '../DigitRangeInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: DigitRangeValue | null | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    onchange?: ((value: DigitRangeValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<DigitRangeValue | null | undefined>([null, null]),
    min,
    max,
    step,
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
  const currentValue = $derived<DigitRangeValue | null>(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : value;
      return Array.isArray(raw) ? [raw[0] ?? null, raw[1] ?? null] : null;
    })(),
  );

  function updateValue(next: DigitRangeValue): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} value={currentValue}>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <DigitRangeInput
      id={controlId}
      {name}
      {min}
      {max}
      {step}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
