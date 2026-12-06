<script lang="ts">
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';

  export interface RangeSliderValue {
    min: number;
    max: number;
  }

  interface Props {
    value?: RangeSliderValue | undefined;
    defaultValue?: RangeSliderValue | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    minName?: string | undefined;
    maxName?: string | undefined;
    disabled?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    ariaLabel?: string | undefined;
    showValue?: boolean | undefined;
    tooltipVisible?: boolean | undefined;
    formatTooltip?: ((value: number) => string) | undefined;
    vertical?: boolean | undefined;
    showTicks?: boolean | undefined;
    showInput?: boolean | undefined;
    draggableTrack?: boolean | undefined;
    reverse?: boolean | undefined;
    marks?: Record<number, string> | undefined;
    class?: string | undefined;
    onChange?: ((value: RangeSliderValue) => void) | undefined;
    onchange?: ((value: RangeSliderValue) => void) | undefined;
  }

  let {
    value = $bindable(),
    defaultValue = { min: 0, max: 100 },
    min = 0,
    max = 100,
    step = 1,
    minName,
    maxName,
    disabled = false,
    invalid = false,
    describedby,
    ariaLabel,
    showValue = false,
    tooltipVisible = false,
    formatTooltip,
    vertical = false,
    showTicks = false,
    showInput = false,
    draggableTrack = false,
    reverse = false,
    marks,
    class: className = '',
    onChange,
    onchange,
  }: Props = $props();

  const emitChange = (result: RangeSliderValue): void => {
    onchange?.(result);
    onChange?.(result);
  };

  let internalValue = $state(untrack(() => defaultValue));
  const effectiveValue = $derived(value !== undefined ? value : internalValue);

  const boundsValid = $derived(
    Number.isFinite(min) && Number.isFinite(max) && min < max
      && Number.isFinite(step) && step > 0,
  );
  const lower = $derived(boundsValid ? Math.min(max, Math.max(min, effectiveValue.min)) : min);
  const upper = $derived(boundsValid ? Math.min(max, Math.max(lower, effectiveValue.max)) : max);
  const isValueVisible = $derived(showValue || tooltipVisible);
  const lowerPct = $derived(boundsValid ? ((lower - min) / (max - min)) * 100 : 0);
  const upperPct = $derived(boundsValid ? ((upper - min) / (max - min)) * 100 : 100);
  const tickValues = $derived.by(() => {
    if (!showTicks || !boundsValid) return [];
    const total = Math.floor((max - min) / step);
    if (total <= 0 || total > 50) return [];
    return Array.from({ length: total + 1 }, (_, idx) => Number((min + idx * step).toFixed(6)));
  });

  function commitRange(result: RangeSliderValue): void {
    if (value !== undefined) value = result;
    else internalValue = result;
    emitChange(result);
  }

  function update(part: 'min' | 'max', raw: string): void {
    if (disabled || !boundsValid) return;
    const next = Number(raw);
    if (!Number.isFinite(next)) return;
    const result = part === 'min'
      ? { min: Math.min(next, upper), max: upper }
      : { min: lower, max: Math.max(next, lower) };
    commitRange(result);
  }

  let tracksEl = $state<HTMLDivElement | null>(null);
  function startDragSegment(event: PointerEvent): void {
    if (!draggableTrack || disabled || !boundsValid || !tracksEl) return;
    const rect = tracksEl.getBoundingClientRect();
    const spanPx = vertical ? (rect.height || 100) : (rect.width || 100);
    const startPos = vertical ? event.clientY : event.clientX;
    const initLo = lower;
    const initHi = upper;
    const widthUnits = initHi - initLo;
    const onMove = (ev: PointerEvent) => {
      const curPos = vertical ? ev.clientY : ev.clientX;
      const deltaRatio = (vertical ? -(curPos - startPos) : (curPos - startPos)) / spanPx;
      const deltaUnits = Math.round((deltaRatio * (max - min)) / step) * step;
      const nextLo = Math.max(min, Math.min(max - widthUnits, initLo + deltaUnits));
      commitRange({ min: nextLo, max: nextLo + widthUnits });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
</script>

<div
  class={cn('svadmin-range-slider', vertical && 'svadmin-range-slider--vertical', className)}
  data-invalid={invalid ? 'true' : undefined}
  data-reverse={reverse ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
  data-draggable-track={draggableTrack ? 'true' : undefined}
  style={reverse ? 'direction: rtl;' : undefined}
>
  <div class="svadmin-range-slider__control">
    {#if minName}<input type="hidden" name={minName} value={lower} />{/if}
    {#if maxName}<input type="hidden" name={maxName} value={upper} />{/if}
    <div bind:this={tracksEl} class="svadmin-range-slider__tracks">
      {#if draggableTrack}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="svadmin-range-slider__active-bar absolute top-1/2 h-1 -translate-y-1/2 rounded bg-primary/60 cursor-grab z-[1]"
          data-range-draggable-segment
          style={`left:${lowerPct}%;width:${Math.max(0, upperPct - lowerPct)}%;`}
          onpointerdown={startDragSegment}
        ></div>
      {/if}
      {#if tooltipVisible}
        <span class="pointer-events-none absolute -top-6 -translate-x-1/2 rounded bg-popover px-1.5 py-0.5 text-xs text-popover-foreground shadow border border-border" style={`left:${lowerPct}%;`}>{formatTooltip ? formatTooltip(lower) : lower}</span>
        <span class="pointer-events-none absolute -top-6 -translate-x-1/2 rounded bg-popover px-1.5 py-0.5 text-xs text-popover-foreground shadow border border-border" style={`left:${upperPct}%;`}>{formatTooltip ? formatTooltip(upper) : upper}</span>
      {/if}
      <input
        type="range"
        value={lower}
        {min}
        {max}
        {step}
        disabled={disabled}
        aria-label={ariaLabel ? `${ariaLabel} minimum` : 'Minimum'}
        aria-invalid={invalid || undefined}
        aria-describedby={describedby}
        oninput={(event) => update('min', (event.currentTarget as HTMLInputElement).value)}
      />
      <input
        type="range"
        value={upper}
        {min}
        {max}
        {step}
        disabled={disabled}
        aria-label={ariaLabel ? `${ariaLabel} maximum` : 'Maximum'}
        aria-invalid={invalid || undefined}
        aria-describedby={describedby}
        oninput={(event) => update('max', (event.currentTarget as HTMLInputElement).value)}
      />
    </div>
    {#if showInput}
      <div class="flex items-center gap-1">
        <input type="number" {min} max={upper} {step} {disabled} value={lower} aria-label="Minimum number" class="svadmin-input h-7 w-14 text-xs" onchange={(e) => update('min', (e.currentTarget as HTMLInputElement).value)} />
        <span class="text-xs text-muted-foreground">-</span>
        <input type="number" min={lower} {max} {step} {disabled} value={upper} aria-label="Maximum number" class="svadmin-input h-7 w-14 text-xs" onchange={(e) => update('max', (e.currentTarget as HTMLInputElement).value)} />
      </div>
    {/if}
    {#if isValueVisible}<output>{lower} - {upper}</output>{/if}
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
        {@const pct = boundsValid ? Math.min(100, Math.max(0, ((valNum - min) / (max - min)) * 100)) : 0}
        <span class="svadmin-slider__mark" style={`left: ${pct}%;`}>
          {label}
        </span>
      {/each}
    </div>
  {/if}
</div>

<style>
  .svadmin-range-slider {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    inline-size: 100%;
  }

  .svadmin-range-slider__control {
    display: flex;
    align-items: center;
    gap: 8px;
    inline-size: 100%;
  }

  .svadmin-range-slider__tracks {
    position: relative;
    display: grid;
    flex: 1 1 auto;
    min-inline-size: 0;
  }

  .svadmin-range-slider__tracks input {
    grid-area: 1 / 1;
    inline-size: 100%;
    margin: 0;
    accent-color: var(--primary);
    pointer-events: none;
    background: transparent;
  }

  .svadmin-range-slider__tracks input::-webkit-slider-thumb {
    pointer-events: auto;
    cursor: pointer;
  }

  .svadmin-range-slider__tracks input::-moz-range-thumb {
    pointer-events: auto;
    cursor: pointer;
  }

  .svadmin-range-slider__tracks input:focus-visible {
    pointer-events: auto;
    z-index: 2;
  }

  .svadmin-range-slider output {
    min-inline-size: 7ch;
    color: var(--muted-foreground);
    text-align: end;
    font-variant-numeric: tabular-nums;
  }
</style>
