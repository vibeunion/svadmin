<script lang="ts">
  import { untrack } from 'svelte';
  import RangeSlider, { type RangeSliderValue } from './RangeSlider.svelte';
  import { cn } from '../utils.js';

  interface Props {
    value?: number | [number, number] | RangeSliderValue;
    defaultValue?: number | [number, number] | RangeSliderValue;
    range?: boolean;
    draggableTrack?: boolean;
    vertical?: boolean;
    showTicks?: boolean;
    showInput?: boolean;
    formatTooltip?: (value: number) => string;
    min?: number;
    max?: number;
    step?: number;
    id?: string;
    name?: string;
    disabled?: boolean;
    required?: boolean;
    invalid?: boolean;
    describedby?: string;
    ariaLabel?: string;
    showValue?: boolean;
    tooltipVisible?: boolean;
    reverse?: boolean;
    marks?: Record<number, string>;
    class?: string;
    onChange?: (value: number) => void;
    onchange?: (value: number) => void;
    onRangeChange?: (value: RangeSliderValue) => void;
  }

  let {
    value = $bindable(),
    defaultValue = 0,
    range = false,
    draggableTrack = false,
    vertical = false,
    showTicks = false,
    showInput = false,
    formatTooltip,
    min = 0,
    max = 100,
    step = 1,
    id,
    name,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    ariaLabel,
    showValue = false,
    tooltipVisible = false,
    reverse = false,
    marks,
    class: className = '',
    onChange,
    onchange,
    onRangeChange,
  }: Props = $props();

  const isRangeMode = $derived(range || Array.isArray(value) || (typeof value === 'object' && value !== null));
  const initialRangeVal = $derived.by((): RangeSliderValue => {
    const src = value ?? defaultValue;
    if (Array.isArray(src)) return { min: Number(src[0] ?? min), max: Number(src[1] ?? max) };
    if (typeof src === 'object' && src !== null) return src;
    return { min, max };
  });

  const emitChange = (next: number): void => {
    onchange?.(next);
    onChange?.(next);
  };

  let internalValue = $state(untrack(() => (typeof defaultValue === 'number' ? defaultValue : min)));
  const effectiveValue = $derived(typeof value === 'number' ? value : internalValue);

  const boundsValid = $derived(
    Number.isFinite(min) && Number.isFinite(max) && min < max
      && Number.isFinite(step) && step > 0,
  );
  const normalizedValue = $derived(
    boundsValid ? Math.min(max, Math.max(min, Number.isFinite(effectiveValue) ? effectiveValue : min)) : min,
  );
  const isValueVisible = $derived(showValue || tooltipVisible);
  const pct = $derived(boundsValid ? ((normalizedValue - min) / (max - min)) * 100 : 0);
  const tickValues = $derived.by(() => {
    if (!showTicks || !boundsValid) return [];
    const total = Math.floor((max - min) / step);
    if (total <= 0 || total > 50) return [];
    return Array.from({ length: total + 1 }, (_, idx) => Number((min + idx * step).toFixed(6)));
  });

  function commitNumber(next: number): void {
    if (disabled || !boundsValid || !Number.isFinite(next)) return;
    const clamped = Math.min(max, Math.max(min, next));
    if (typeof value === 'number' || value === undefined) {
      if (value !== undefined) value = clamped;
      else internalValue = clamped;
    }
    emitChange(clamped);
  }

  function handleInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    commitNumber(Number(input.value));
  }
</script>

{#if isRangeMode}
  <RangeSlider
    value={initialRangeVal}
    {min}
    {max}
    {step}
    {disabled}
    {invalid}
    {describedby}
    {ariaLabel}
    {showValue}
    {tooltipVisible}
    {formatTooltip}
    {vertical}
    {showTicks}
    {showInput}
    {draggableTrack}
    {reverse}
    {marks}
    class={className}
    onChange={(next) => {
      if (Array.isArray(value)) value = [next.min, next.max];
      else if (typeof value === 'object' && value !== null) value = next;
      onRangeChange?.(next);
    }}
  />
{:else}
<div
  class={cn('svadmin-slider', vertical && 'svadmin-slider--vertical', className)}
  data-invalid={invalid ? 'true' : undefined}
  data-reverse={reverse ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
  style={reverse ? 'direction: rtl;' : undefined}
>
  <div class="svadmin-slider__control">
    <div class="relative flex-1 flex items-center">
      {#if tooltipVisible}
        <span
          class="pointer-events-none absolute -top-6 -translate-x-1/2 rounded border border-border bg-popover px-1.5 py-0.5 text-xs text-popover-foreground shadow"
          style={`left:${pct}%;`}
        >
          {formatTooltip ? formatTooltip(normalizedValue) : normalizedValue}
        </span>
      {/if}
      <input
        {id}
        {name}
        type="range"
        value={normalizedValue}
        {min}
        {max}
        {step}
        {disabled}
        {required}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedby}
        aria-valuetext={isValueVisible ? String(normalizedValue) : undefined}
        oninput={handleInput}
      />
    </div>
    {#if showInput}
      <input
        type="number"
        {min}
        {max}
        {step}
        {disabled}
        value={normalizedValue}
        aria-label={ariaLabel ? `${ariaLabel} input` : 'Slider input'}
        class="svadmin-input h-7 w-16 text-xs"
        onchange={(e) => commitNumber(Number((e.currentTarget as HTMLInputElement).value))}
      />
    {/if}
    {#if isValueVisible}<output for={id}>{normalizedValue}</output>{/if}
  </div>
  {#if tickValues.length > 0}
    <div class="relative h-2" data-slot="slider-ticks">
      {#each tickValues as t (t)}
        <span class="absolute top-0 h-1.5 w-px bg-border" style={`left:${((t - min) / (max - min)) * 100}%;`}></span>
      {/each}
    </div>
  {/if}
  {#if marks && Object.keys(marks).length > 0}
    <div data-slot="slider-marks">
      {#each Object.entries(marks) as [markVal, label] (markVal)}
        {@const valNum = Number(markVal)}
        {@const pctMark = boundsValid ? Math.min(100, Math.max(0, ((valNum - min) / (max - min)) * 100)) : 0}
        <button
          type="button"
          class="svadmin-slider__mark"
          style={`left: ${pctMark}%;`}
          disabled={disabled}
          onclick={() => commitNumber(valNum)}
        >
          {label}
        </button>
      {/each}
    </div>
  {/if}
</div>
{/if}

<style>
  .svadmin-slider {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    inline-size: 100%;
  }

  .svadmin-slider__control {
    display: flex;
    align-items: center;
    gap: 8px;
    inline-size: 100%;
  }

  .svadmin-slider input {
    min-inline-size: 0;
    flex: 1 1 auto;
    accent-color: var(--primary);
  }

  .svadmin-slider output {
    min-inline-size: 3ch;
    color: var(--muted-foreground);
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  .svadmin-slider[data-invalid='true'] input {
    accent-color: var(--destructive);
  }
</style>
