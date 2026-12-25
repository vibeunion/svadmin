<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import RangeSlider, { type RangeSliderValue } from '../RangeSlider.svelte';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormRangeSliderProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: RangeSliderValue | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | null | undefined;
    showValue?: boolean | undefined;
    showTicks?: boolean | undefined;
    showInput?: boolean | undefined;
    draggableTrack?: boolean | undefined;
    marks?: Record<number, string> | undefined;
    formatTooltip?: ((value: number) => string) | undefined;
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
    onchange?: ((value: RangeSliderValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable<RangeSliderValue | undefined>(undefined),
    min = 0,
    max = 100,
    step = 1,
    showValue = true,
    showTicks = false,
    showInput = false,
    draggableTrack = false,
    marks,
    formatTooltip,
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
  }: ProFormRangeSliderProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentValue = $derived<RangeSliderValue>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      if (raw && typeof raw === 'object' && 'min' in raw && 'max' in raw) {
        const rec = raw as { min: unknown; max: unknown };
        const lo = Number(rec.min);
        const hi = Number(rec.max);
        if (Number.isFinite(lo) && Number.isFinite(hi)) {
          return { min: lo, max: hi };
        }
      }
      if (Array.isArray(raw) && raw.length >= 2) {
        const lo = Number(raw[0]);
        const hi = Number(raw[1]);
        if (Number.isFinite(lo) && Number.isFinite(hi)) {
          return { min: lo, max: hi };
        }
      }
      return value ?? { min, max };
    })(),
  );

  function updateValue(next: RangeSliderValue): void {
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
  value={currentValue}
>
  {#snippet children({ disabled: fieldDisabled, invalid })}
    <RangeSlider
      minName={htmlName ? `${htmlName}_min` : undefined}
      maxName={htmlName ? `${htmlName}_max` : undefined}
      ariaLabel={label ?? htmlName ?? 'Range'}
      {min}
      {max}
      {step}
      {showValue}
      {showTicks}
      {showInput}
      {draggableTrack}
      {marks}
      {formatTooltip}
      disabled={fieldDisabled}
      {invalid}
      value={currentValue}
      onchange={updateValue}
    />
  {/snippet}
</ProFormFieldShell>
