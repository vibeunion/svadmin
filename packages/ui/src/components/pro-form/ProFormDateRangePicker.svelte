<script lang="ts">
  import { untrack } from 'svelte';
  import DateRangePicker from '../DateRangePicker.svelte';
  import type { DateRangeInputValue } from '../DateRangeInput.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    buildDateRangeTransformHook,
    normalizeProFormFieldName,
    readProFormValue,
    toDateRangeInputObject,
    writeProFormValue,
    useOptionalProFormContext,
    type ProFormFieldName,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form-context.svelte.js';

  export type ProFormDateRangeValue = DateRangeInputValue | [string | null, string | null];

  interface Props {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: ProFormDateRangeValue | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    colSize?: number | undefined;
    dataFormat?: string | ((value: string | null) => string) | undefined;
    valueFormat?: 'object' | 'tuple' | undefined;
    transformKeys?: readonly [string, string] | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    onchange?: ((value: ProFormDateRangeValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<ProFormDateRangeValue>({ start: null, end: null }),
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    colSize,
    dataFormat,
    valueFormat,
    transformKeys,
    convertValue,
    transform,
    onchange,
  }: Props = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const storedRaw = $derived(activeName && ctx ? readProFormValue(ctx, activeName) : value);
  const currentValue = $derived<DateRangeInputValue>(toDateRangeInputObject(storedRaw));
  const effectiveTransform = $derived(
    buildDateRangeTransformHook({ dataFormat, valueFormat, transformKeys, transform }),
  );

  function updateValue(next: DateRangeInputValue): void {
    const emitTuple = valueFormat === 'tuple' || (valueFormat === undefined && Array.isArray(storedRaw));
    const nextOut: ProFormDateRangeValue = emitTuple ? [next.start, next.end] : next;
    value = nextOut;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextOut);
    onchange?.(nextOut);
  }
</script>

<ProFormFieldShell name={activeName} {label} {tooltip} {required} {rules} {readonly} {disabled} {hidden} {width} {colProps} {colSize} {convertValue} transform={effectiveTransform} value={currentValue} valueType="daterange">
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    <DateRangePicker
      startId={controlId}
      startName={htmlName}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
  {#snippet renderReadonly({ value: val })}
    {@const rng = toDateRangeInputObject(val)}
    <span>{rng.start || '—'} ~ {rng.end || '—'}</span>
  {/snippet}
</ProFormFieldShell>
