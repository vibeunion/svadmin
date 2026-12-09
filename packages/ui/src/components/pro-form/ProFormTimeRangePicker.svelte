<script lang="ts">
  import { untrack } from 'svelte';
  import TimeRangePicker, { type TimeRangeValue } from '../TimeRangePicker.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import { allocateFieldSetSlotName, readProFormValue, writeProFormValue, useOptionalProFormContext, type ProFormFieldName, type ProFormFieldWidth, type ProFormValueHook } from './pro-form-context.svelte.js';

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: TimeRangeValue | null | undefined;
    showSecond?: boolean | undefined;
    use12Hours?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: TimeRangeValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<TimeRangeValue | null | undefined>({ start: null, end: null }),
    showSecond = true,
    use12Hours = false,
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
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const currentValue = $derived<TimeRangeValue | null>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return raw && typeof raw === 'object' ? (raw as TimeRangeValue) : null;
    })(),
  );

  function updateValue(next: TimeRangeValue): void {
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
  {convertValue}
  {transform}
  value={currentValue}
  valueType="timeRange"
>
  {#snippet children({ disabled: fieldDisabled })}
    <TimeRangePicker
      {showSecond}
      {use12Hours}
      disabled={fieldDisabled}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
  {#snippet renderReadonly({ value: val })}
    {@const rng = val as TimeRangeValue | null | undefined}
    <span>{rng?.start || '—'} ~ {rng?.end || '—'}</span>
  {/snippet}
</ProFormFieldShell>
