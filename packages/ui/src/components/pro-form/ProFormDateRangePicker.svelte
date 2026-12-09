<script lang="ts">
  import DateRangePicker from '../DateRangePicker.svelte';
  import type { DateRangeInputValue } from '../DateRangeInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { useOptionalProFormContext, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: string | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: DateRangeInputValue | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: DateRangeInputValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<DateRangeInputValue>({ start: null, end: null }),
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
  const currentValue = $derived<DateRangeInputValue>(
    (() => {
      const raw = name && ctx ? ctx.getValue(name) : value;
      return raw && typeof raw === 'object' ? (raw as DateRangeInputValue) : { start: null, end: null };
    })(),
  );

  function updateValue(next: DateRangeInputValue): void {
    value = next;
    if (name && ctx) ctx.setValue(name, next);
    onchange?.(next);
  }
</script>

<ProFormFieldShell {name} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {convertValue} {transform} value={currentValue} valueType="daterange">
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <DateRangePicker
      startId={controlId}
      startName={name}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
  {#snippet renderReadonly({ value: val })}
    {@const rng = val as DateRangeInputValue | undefined}
    <span>{rng?.start || '—'} ~ {rng?.end || '—'}</span>
  {/snippet}
</ProFormFieldShell>
