<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import RangeSlider, { type RangeSliderValue } from './RangeSlider.svelte';
  import { cn } from '../utils.js';

  interface Props {
    value?: number | [number, number] | RangeSliderValue | undefined;
    defaultValue?: number | [number, number] | RangeSliderValue | undefined;
    range?: boolean | undefined;
    draggableTrack?: boolean | undefined;
    vertical?: boolean | undefined;
    showTicks?: boolean | undefined;
    showInput?: boolean | undefined;
    formatTooltip?: ((value: number) => string) | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | null | undefined;
    id?: string | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    ariaLabel?: string | undefined;
    showValue?: boolean | undefined;
    tooltipVisible?: boolean | undefined;
    reverse?: boolean | undefined;
    marks?: Record<number, string> | undefined;
    class?: string | undefined;
    onChange?: ((value: number) => void) | undefined;
    onchange?: ((value: number) => void) | undefined;
    onRangeChange?: ((value: RangeSliderValue) => void) | undefined;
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
    tooltipVisible = undefined,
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

  const isMarksOnly = $derived(step === null);
  const markKeys = $derived(
    marks ? Object.keys(marks).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b) : [],
  );

  const boundsValid = $derived(
    Number.isFinite(min) && Number.isFinite(max) && min < max
      && (isMarksOnly || (typeof step === 'number' && Number.isFinite(step) && step > 0)),
  );

  function decimalPrecision(n: number): number {
    const s = String(n);
    const idx = s.indexOf('.');
    return idx === -1 ? 0 : s.length - idx - 1;
  }

  function snapToMarks(candidate: number): number {
    const clamped = Math.min(max, Math.max(min, candidate));
    if (!isMarksOnly || markKeys.length === 0) return clamped;
    let closest = markKeys[0] ?? clamped;
    let bestDiff = Math.abs(closest - clamped);
    for (const key of markKeys) {
      const diff = Math.abs(key - clamped);
      if (diff < bestDiff) {
        bestDiff = diff;
        closest = key;
      }
    }
    return Math.min(max, Math.max(min, closest));
  }

  function quantizeValue(candidate: number): number {
    const clamped = Math.min(max, Math.max(min, candidate));
    if (isMarksOnly || typeof step !== 'number' || step <= 0) {
      return snapToMarks(clamped);
    }
    const steps = Math.round((clamped - min) / step);
    const precision = Math.max(decimalPrecision(min), decimalPrecision(step));
    const snapped = Number((min + steps * step).toFixed(precision));
    return Math.min(max, Math.max(min, snapped));
  }

  const normalizedValue = $derived(
    boundsValid ? Math.min(max, Math.max(min, Number.isFinite(effectiveValue) ? effectiveValue : min)) : min,
  );
  const pct = $derived(boundsValid ? ((normalizedValue - min) / (max - min)) * 100 : 0);
  const displayPct = $derived(reverse ? 100 - pct : pct);
  const tickValues = $derived.by(() => {
    if (!showTicks || !boundsValid) return [];
    if (isMarksOnly || step === null) {
      return markKeys.filter((k) => k >= min && k <= max);
    }
    const total = Math.floor((max - min) / step);
    if (total <= 0 || total > 50) return [];
    return Array.from({ length: total + 1 }, (_, idx) => Number((min + idx * step).toFixed(6)));
  });

  let trackEl = $state<HTMLDivElement | null>(null);
  let hovered = $state(false);
  let dragging = $state(false);
  const showTooltip = $derived(
    tooltipVisible === true || (tooltipVisible === undefined && (hovered || dragging)),
  );

  function commitNumber(next: number, snapStep = false): void {
    if (disabled || !boundsValid || !Number.isFinite(next)) return;
    const clamped = snapStep ? quantizeValue(next) : snapToMarks(next);
    if (typeof value === 'number' || value === undefined) {
      if (value !== undefined) value = clamped;
      else internalValue = clamped;
    }
    emitChange(clamped);
  }

  function valueFromPointer(clientX: number, clientY: number): number {
    if (!trackEl || !boundsValid) return min;
    const rect = trackEl.getBoundingClientRect();
    let ratio: number;
    if (vertical) {
      const height = rect.height > 0 ? rect.height : 100;
      ratio = 1 - (clientY - rect.top) / height;
    } else {
      const width = rect.width > 0 ? rect.width : 100;
      ratio = (clientX - rect.left) / width;
    }
    ratio = Math.min(1, Math.max(0, ratio));
    if (reverse) ratio = 1 - ratio;
    return quantizeValue(min + ratio * (max - min));
  }

  function handlePointerMove(event: PointerEvent): void {
    commitNumber(valueFromPointer(event.clientX, event.clientY), true);
  }

  function stopDrag(): void {
    dragging = false;
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', handlePointerMove);
    window.removeEventListener('pointerup', stopDrag);
    window.removeEventListener('pointercancel', stopDrag);
  }

  function startDrag(event: PointerEvent): void {
    if (disabled || !boundsValid) return;
    event.preventDefault();
    stopDrag();
    dragging = true;
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', stopDrag);
      window.addEventListener('pointercancel', stopDrag);
    }
  }

  function handleTrackPointerDown(event: PointerEvent): void {
    if (disabled || !boundsValid) return;
    commitNumber(valueFromPointer(event.clientX, event.clientY), true);
    startDrag(event);
  }

  function handleThumbPointerDown(event: PointerEvent): void {
    if (disabled || !boundsValid) return;
    event.stopPropagation();
    (event.currentTarget as HTMLElement).focus?.();
    startDrag(event);
  }

  function handleThumbKeyDown(event: KeyboardEvent): void {
    if (disabled || !boundsValid) return;
    const stepUnit = typeof step === 'number' && step > 0 ? step : 1;
    const bigStep = Math.max(stepUnit, (max - min) / 10);
    const leftInc = reverse && !vertical;
    const downInc = reverse && vertical;

    if (event.key === 'Home') {
      event.preventDefault();
      commitNumber(isMarksOnly && markKeys.length > 0 ? (markKeys[0] ?? min) : min, true);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      commitNumber(isMarksOnly && markKeys.length > 0 ? (markKeys[markKeys.length - 1] ?? max) : max, true);
      return;
    }

    let deltaDir: number;
    let stepSize = stepUnit;
    if (event.key === 'ArrowRight') deltaDir = leftInc ? -1 : 1;
    else if (event.key === 'ArrowLeft') deltaDir = leftInc ? 1 : -1;
    else if (event.key === 'ArrowUp') deltaDir = downInc ? -1 : 1;
    else if (event.key === 'ArrowDown') deltaDir = downInc ? 1 : -1;
    else if (event.key === 'PageUp') { deltaDir = 1; stepSize = bigStep; }
    else if (event.key === 'PageDown') { deltaDir = -1; stepSize = bigStep; }
    else return;

    event.preventDefault();
    if (isMarksOnly && markKeys.length > 0) {
      const validMarks = markKeys.filter((k) => k >= min && k <= max);
      if (validMarks.length === 0) return;
      const currentIdx = validMarks.findIndex((k) => k >= normalizedValue);
      const baseIdx = currentIdx === -1 ? validMarks.length - 1 : currentIdx;
      const targetIdx = deltaDir > 0
        ? Math.min(validMarks.length - 1, validMarks[baseIdx] === normalizedValue ? baseIdx + 1 : baseIdx)
        : Math.max(0, validMarks[baseIdx] === normalizedValue ? baseIdx - 1 : baseIdx - 1);
      commitNumber(validMarks[targetIdx] ?? normalizedValue, true);
      return;
    }
    commitNumber(normalizedValue + deltaDir * stepSize, true);
  }

  onDestroy(stopDrag);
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
  data-disabled={disabled ? 'true' : undefined}
  data-required={required ? 'true' : undefined}
  data-reverse={reverse ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
>
  <div class="svadmin-slider__control">
    {#if name}
      <input type="hidden" {name} value={normalizedValue} {disabled} {required} />
    {/if}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={trackEl}
      class={cn('svadmin-slider__track', vertical && 'svadmin-slider__track--vertical')}
      data-slot="slider-track"
      onpointerdown={handleTrackPointerDown}
      onpointerenter={() => { hovered = true; }}
      onpointerleave={() => { hovered = false; }}
    >
      <div class="svadmin-slider__rail">
        <div
          class="svadmin-slider__range"
          data-slot="slider-range"
          style={vertical
            ? `bottom:${reverse ? 100 - pct : 0}%;height:${pct}%;`
            : `left:${reverse ? 100 - pct : 0}%;width:${pct}%;`}
        ></div>
      </div>
      {#if showTooltip}
        <span
          class={cn(
            'pointer-events-none absolute z-10 rounded border border-border bg-popover px-1.5 py-0.5 text-xs text-popover-foreground shadow',
            vertical ? 'left-full ml-2 translate-y-1/2' : '-top-7 -translate-x-1/2',
          )}
          data-slot="slider-tooltip"
          style={vertical ? `bottom:${displayPct}%;` : `left:${displayPct}%;`}
        >
          {formatTooltip ? formatTooltip(normalizedValue) : normalizedValue}
        </span>
      {/if}
      <div
        {id}
        role="slider"
        tabindex={disabled ? -1 : 0}
        class="svadmin-slider__thumb"
        aria-label={ariaLabel}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={normalizedValue}
        aria-valuetext={formatTooltip ? formatTooltip(normalizedValue) : String(normalizedValue)}
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-disabled={disabled ? 'true' : undefined}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedby}
        data-value={normalizedValue}
        style={vertical ? `bottom:${displayPct}%;` : `left:${displayPct}%;`}
        onpointerdown={handleThumbPointerDown}
        onkeydown={handleThumbKeyDown}
      ></div>
    </div>
    {#if showInput}
      <input
        type="number"
        {min}
        {max}
        step={isMarksOnly ? 'any' : step}
        {disabled}
        value={normalizedValue}
        aria-label={ariaLabel ? `${ariaLabel} input` : 'Slider input'}
        class="svadmin-input h-7 w-16 text-xs"
        onchange={(e) => commitNumber(Number((e.currentTarget as HTMLInputElement).value))}
      />
    {/if}
    {#if showValue}<output for={id}>{normalizedValue}</output>{/if}
  </div>
  {#if tickValues.length > 0}
    <div class={cn('relative', vertical ? 'h-full w-2' : 'h-2')} data-slot="slider-ticks">
      {#each tickValues as t (t)}
        {@const tPct = ((t - min) / (max - min)) * 100}
        {@const posPct = reverse ? 100 - tPct : tPct}
        <span
          class={cn('absolute bg-border', vertical ? 'left-0 h-px w-1.5' : 'top-0 h-1.5 w-px')}
          style={vertical ? `bottom:${posPct}%;` : `left:${posPct}%;`}
        ></span>
      {/each}
    </div>
  {/if}
  {#if marks && Object.keys(marks).length > 0}
    <div class={cn('relative', vertical ? 'h-full min-w-8' : 'h-5')} data-slot="slider-marks">
      {#each Object.entries(marks) as [markVal, label] (markVal)}
        {@const valNum = Number(markVal)}
        {@const rawPctMark = boundsValid ? Math.min(100, Math.max(0, ((valNum - min) / (max - min)) * 100)) : 0}
        {@const pctMark = reverse ? 100 - rawPctMark : rawPctMark}
        <button
          type="button"
          class="svadmin-slider__mark"
          style={vertical ? `bottom: ${pctMark}%;` : `left: ${pctMark}%;`}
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

  .svadmin-slider__track {
    position: relative;
    display: flex;
    align-items: center;
    flex: 1 1 auto;
    min-inline-size: 0;
    block-size: 20px;
    cursor: pointer;
    touch-action: none;
    user-select: none;
  }

  .svadmin-slider__rail {
    position: relative;
    inline-size: 100%;
    block-size: 4px;
    border-radius: 9999px;
    background: var(--svadmin-fill-3, var(--muted));
    overflow: hidden;
  }

  .svadmin-slider__range {
    position: absolute;
    inset-block: 0;
    border-radius: 9999px;
    background: var(--primary);
  }

  .svadmin-slider__thumb {
    position: absolute;
    top: 50%;
    inline-size: 14px;
    block-size: 14px;
    border: 2px solid var(--primary);
    border-radius: 9999px;
    background: var(--background);
    box-shadow: var(--svadmin-shadow-control, 0 1px 2px rgb(0 0 0 / 0.1));
    transform: translate(-50%, -50%);
    transition: transform var(--svadmin-duration-1, 0.1s) ease-out;
    cursor: grab;
  }

  .svadmin-slider__thumb:hover:not([aria-disabled='true']) {
    transform: translate(-50%, -50%) scale(1.15);
  }

  .svadmin-slider__thumb:focus-visible {
    outline: var(--svadmin-focus-width, 2px) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset, 2px);
  }

  .svadmin-slider[data-invalid='true'] .svadmin-slider__range {
    background: var(--destructive);
  }

  .svadmin-slider[data-invalid='true'] .svadmin-slider__thumb {
    border-color: var(--destructive);
  }

  .svadmin-slider[data-disabled='true'] .svadmin-slider__track,
  .svadmin-slider[data-disabled='true'] .svadmin-slider__thumb {
    cursor: not-allowed;
  }

  .svadmin-slider[data-disabled='true'] .svadmin-slider__range {
    background: var(--svadmin-text-4, var(--muted-foreground));
  }

  .svadmin-slider[data-disabled='true'] .svadmin-slider__thumb {
    border-color: var(--svadmin-text-4, var(--muted-foreground));
    background: var(--svadmin-fill-2, var(--muted));
  }

  .svadmin-slider output {
    min-inline-size: 3ch;
    color: var(--muted-foreground);
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  .svadmin-slider--vertical {
    inline-size: auto;
    block-size: 200px;
    flex-direction: row;
    align-items: center;
  }

  .svadmin-slider--vertical .svadmin-slider__control {
    flex-direction: column;
    block-size: 100%;
    inline-size: auto;
  }

  .svadmin-slider__track--vertical {
    justify-content: center;
    inline-size: 20px;
    block-size: 100%;
  }

  .svadmin-slider__track--vertical .svadmin-slider__rail {
    inline-size: 4px;
    block-size: 100%;
  }

  .svadmin-slider__track--vertical .svadmin-slider__range {
    inset-block: auto;
    inset-inline: 0;
  }

  .svadmin-slider__track--vertical .svadmin-slider__thumb {
    top: auto;
    left: 50%;
    transform: translate(-50%, 50%);
  }

  .svadmin-slider__track--vertical .svadmin-slider__thumb:hover:not([aria-disabled='true']) {
    transform: translate(-50%, 50%) scale(1.15);
  }
</style>
