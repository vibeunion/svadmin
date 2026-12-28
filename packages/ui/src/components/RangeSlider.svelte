<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { isRtlDirection, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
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
    step?: number | null | undefined;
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
    onChangeComplete?: ((value: RangeSliderValue) => void) | undefined;
  }

  let {
    value = $bindable(),
    defaultValue = { min: 0, max: 100 },
    min = 0,
    max = 100,
    step = 1,
    minName,
    maxName,
    disabled: disabledProp,
    invalid = false,
    describedby,
    ariaLabel,
    showValue = false,
    tooltipVisible = undefined,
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
    onChangeComplete,
  }: Props = $props();

  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(undefined, config, formCtx?.size()));
  const emitChange = (result: RangeSliderValue): void => {
    onchange?.(result);
    onChange?.(result);
  };

  let internalValue = $state(untrack(() => defaultValue));
  const effectiveValue = $derived(value !== undefined ? value : internalValue);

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

  const lower = $derived(boundsValid ? Math.min(max, Math.max(min, effectiveValue.min)) : min);
  const upper = $derived(boundsValid ? Math.min(max, Math.max(lower, effectiveValue.max)) : max);
  const lowerPct = $derived(boundsValid ? ((lower - min) / (max - min)) * 100 : 0);
  const upperPct = $derived(boundsValid ? ((upper - min) / (max - min)) * 100 : 100);
  const lowerDisplayPct = $derived(reverse ? 100 - lowerPct : lowerPct);
  const upperDisplayPct = $derived(reverse ? 100 - upperPct : upperPct);
  const tickValues = $derived.by(() => {
    if (!showTicks || !boundsValid) return [];
    if (isMarksOnly || step === null) {
      return markKeys.filter((k) => k >= min && k <= max);
    }
    const total = Math.floor((max - min) / step);
    if (total <= 0 || total > 50) return [];
    return Array.from({ length: total + 1 }, (_, idx) => Number((min + idx * step).toFixed(6)));
  });

  function commitRange(result: RangeSliderValue): void {
    if (value !== undefined) value = result;
    else internalValue = result;
    emitChange(result);
  }

  function update(part: 'min' | 'max', raw: string | number, quantize = false): void {
    if (disabled || !boundsValid) return;
    const parsed = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(parsed)) return;
    const next = quantize ? quantizeValue(parsed) : snapToMarks(parsed);
    const result = part === 'min'
      ? { min: Math.min(next, upper), max: upper }
      : { min: lower, max: Math.max(next, lower) };
    commitRange(result);
  }

  let tracksEl = $state<HTMLDivElement | null>(null);
  let hoveredThumb = $state<'min' | 'max' | null>(null);
  let draggingThumb = $state<'min' | 'max' | null>(null);
  let draggingSegment = $state(false);
  const showMinTooltip = $derived(
    tooltipVisible === true || (tooltipVisible === undefined && (hoveredThumb === 'min' || draggingThumb === 'min' || draggingSegment)),
  );
  const showMaxTooltip = $derived(
    tooltipVisible === true || (tooltipVisible === undefined && (hoveredThumb === 'max' || draggingThumb === 'max' || draggingSegment)),
  );

  function isRtlTrack(): boolean {
    return isRtlDirection(tracksEl, config.direction);
  }
  const isRtl = $derived(config.direction === 'rtl' || isRtlDirection(tracksEl, config.direction));
  const startProp = $derived(isRtl ? 'inset-inline-start' : 'left');

  const i18n = useTranslation();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));
  const minLabelText = $derived(componentText(i18n, activeLocale, 'rangeSlider.minLabel', config.localeMessages));
  const maxLabelText = $derived(componentText(i18n, activeLocale, 'rangeSlider.maxLabel', config.localeMessages));
  const minInputText = $derived(componentText(i18n, activeLocale, 'rangeSlider.minInput', config.localeMessages));
  const maxInputText = $derived(componentText(i18n, activeLocale, 'rangeSlider.maxInput', config.localeMessages));

  function valueFromPointer(clientX: number, clientY: number): number {
    if (!tracksEl || !boundsValid) return min;
    const rect = tracksEl.getBoundingClientRect();
    let ratio: number;
    if (vertical) {
      const height = rect.height > 0 ? rect.height : 100;
      ratio = 1 - (clientY - rect.top) / height;
    } else {
      const width = rect.width > 0 ? rect.width : 100;
      ratio = isRtlTrack() ? (rect.right - clientX) / width : (clientX - rect.left) / width;
    }
    ratio = Math.min(1, Math.max(0, ratio));
    if (reverse) ratio = 1 - ratio;
    return quantizeValue(min + ratio * (max - min));
  }

  function nearestThumb(targetValue: number): 'min' | 'max' {
    const distMin = Math.abs(targetValue - lower);
    const distMax = Math.abs(targetValue - upper);
    if (distMin === distMax) {
      return targetValue > upper ? 'max' : 'min';
    }
    return distMin < distMax ? 'min' : 'max';
  }

  function handleThumbPointerMove(event: PointerEvent): void {
    if (!draggingThumb) return;
    update(draggingThumb, valueFromPointer(event.clientX, event.clientY), true);
  }

  let activeSegmentCleanup: (() => void) | null = null;

  function stopThumbDrag(): void {
    const wasDragging = draggingThumb !== null;
    draggingThumb = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', handleThumbPointerMove);
      window.removeEventListener('pointerup', stopThumbDrag);
      window.removeEventListener('pointercancel', stopThumbDrag);
    }
    if (wasDragging) {
      onChangeComplete?.({ min: lower, max: upper });
    }
  }

  function startThumbDrag(part: 'min' | 'max', event: PointerEvent): void {
    if (disabled || !boundsValid) return;
    event.preventDefault();
    stopThumbDrag();
    draggingThumb = part;
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', handleThumbPointerMove);
      window.addEventListener('pointerup', stopThumbDrag);
      window.addEventListener('pointercancel', stopThumbDrag);
    }
  }

  function handleTrackPointerDown(event: PointerEvent): void {
    if (disabled || !boundsValid) return;
    const nextVal = valueFromPointer(event.clientX, event.clientY);
    const part = nearestThumb(nextVal);
    update(part, nextVal, true);
    startThumbDrag(part, event);
  }

  function handleMarkClick(valNum: number): void {
    if (disabled || !boundsValid) return;
    const part = nearestThumb(valNum);
    update(part, valNum, false);
  }

  function handleThumbKeyDown(part: 'min' | 'max', event: KeyboardEvent): void {
    if (disabled || !boundsValid) return;
    const current = part === 'min' ? lower : upper;
    const boundMin = part === 'min' ? min : lower;
    const boundMax = part === 'min' ? upper : max;
    const stepUnit = typeof step === 'number' && step > 0 ? step : 1;
    const bigStep = Math.max(stepUnit, (max - min) / 10);
    const leftInc = !vertical && (isRtlTrack() ? !reverse : reverse);
    const downInc = reverse && vertical;

    if (event.key === 'Home') {
      event.preventDefault();
      update(part, boundMin, true);
      return;
    }
    if (event.key === 'End') {
      event.preventDefault();
      update(part, boundMax, true);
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
      const validMarks = markKeys.filter((k) => k >= boundMin && k <= boundMax);
      if (validMarks.length === 0) return;
      const currentIdx = validMarks.findIndex((k) => k >= current);
      const baseIdx = currentIdx === -1 ? validMarks.length - 1 : currentIdx;
      const targetIdx = deltaDir > 0
        ? Math.min(validMarks.length - 1, validMarks[baseIdx] === current ? baseIdx + 1 : baseIdx)
        : Math.max(0, validMarks[baseIdx] === current ? baseIdx - 1 : baseIdx - 1);
      update(part, validMarks[targetIdx] ?? current, true);
      return;
    }
    update(part, current + deltaDir * stepSize, true);
  }

  function startDragSegment(event: PointerEvent): void {
    if (!draggableTrack || disabled || !boundsValid || !tracksEl) return;
    event.stopPropagation();
    event.preventDefault();
    activeSegmentCleanup?.();
    const rect = tracksEl.getBoundingClientRect();
    const spanPx = vertical ? (rect.height || 100) : (rect.width || 100);
    const startPos = vertical ? event.clientY : event.clientX;
    const initLo = lower;
    const initHi = upper;
    const widthUnits = initHi - initLo;
    const stepUnit = typeof step === 'number' && step > 0 ? step : 1;
    const dirSign = (vertical ? 1 : (isRtlTrack() ? -1 : 1)) * (reverse ? -1 : 1);
    draggingSegment = true;
    const onMove = (ev: PointerEvent) => {
      const curPos = vertical ? ev.clientY : ev.clientX;
      const deltaRatio = ((vertical ? -(curPos - startPos) : (curPos - startPos)) * dirSign) / spanPx;
      const deltaUnits = Math.round((deltaRatio * (max - min)) / stepUnit) * stepUnit;
      const rawLo = Math.max(min, Math.min(max - widthUnits, initLo + deltaUnits));
      const nextLo = isMarksOnly ? Math.min(max - widthUnits, snapToMarks(rawLo)) : rawLo;
      const nextHi = isMarksOnly ? Math.max(nextLo, snapToMarks(nextLo + widthUnits)) : nextLo + widthUnits;
      commitRange({ min: nextLo, max: nextHi });
    };
    const cleanup = () => {
      const wasDragging = draggingSegment;
      draggingSegment = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', cleanup);
      window.removeEventListener('pointercancel', cleanup);
      activeSegmentCleanup = null;
      if (wasDragging) {
        onChangeComplete?.({ min: lower, max: upper });
      }
    };
    activeSegmentCleanup = cleanup;
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', cleanup);
    window.addEventListener('pointercancel', cleanup);
  }

  const thumbClass = $derived(
    cn(
      'svadmin-range-slider__thumb absolute z-[2] h-[var(--svadmin-slider-thumb-size,14px)] w-[var(--svadmin-slider-thumb-size,14px)] rounded-full border-2 shadow-control transition-transform duration-100 ease-out focus-visible:z-[3] focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring',
      vertical
        ? 'left-1/2 -translate-x-1/2 translate-y-1/2'
        : 'top-1/2 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2',
      disabled
        ? 'cursor-not-allowed border-[var(--svadmin-text-4,var(--muted-foreground))] bg-[var(--svadmin-fill-2,var(--muted))]'
        : invalid
          ? 'cursor-grab border-destructive bg-[var(--svadmin-bg-2,var(--background))] hover:scale-[1.15] hover:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))] focus-visible:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))] data-[dragging=true]:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))]'
          : 'cursor-grab border-[var(--svadmin-slider-thumb-border-color,var(--primary))] bg-[var(--svadmin-bg-2,var(--background))] hover:scale-[1.15] hover:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))] focus-visible:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))] data-[dragging=true]:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))]',
    ),
  );

  onDestroy(() => {
    stopThumbDrag();
    activeSegmentCleanup?.();
  });
</script>

<div
  class={cn(
    'svadmin-range-slider flex w-full flex-col items-stretch gap-1',
    vertical && 'svadmin-range-slider--vertical h-[200px] w-auto flex-row items-center',
    className,
  )}
  data-invalid={invalid ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-size={resolvedSize}
  data-reverse={reverse ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
  data-draggable-track={draggableTrack ? 'true' : undefined}
  data-dragging={draggingThumb !== null || draggingSegment ? 'true' : undefined}
>
  <div
    class={cn(
      'svadmin-range-slider__control flex w-full items-center gap-2',
      vertical && 'h-full w-auto flex-col',
    )}
  >
    {#if minName}<input type="hidden" name={minName} value={lower} {disabled} />{/if}
    {#if maxName}<input type="hidden" name={maxName} value={upper} {disabled} />{/if}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={tracksEl}
      class={cn(
        'svadmin-range-slider__tracks relative flex h-5 min-w-0 flex-auto touch-none items-center select-none',
        disabled ? 'cursor-not-allowed' : 'cursor-pointer',
        vertical && 'svadmin-range-slider__tracks--vertical h-full w-5 justify-center',
      )}
      data-slot="slider-track"
      onpointerdown={handleTrackPointerDown}
    >
      <div
        class={cn(
          'svadmin-range-slider__rail relative h-1 w-full rounded-full bg-[var(--svadmin-slider-rail-bg,var(--svadmin-fill-3,var(--muted)))]',
          vertical && 'h-full w-1',
        )}
      >
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class={cn(
            'svadmin-range-slider__active-bar absolute rounded-full',
            vertical ? 'inset-x-0' : 'inset-y-0',
            draggableTrack && !disabled && 'is-draggable cursor-grab',
            disabled
              ? 'bg-[var(--svadmin-text-4,var(--muted-foreground))]'
              : invalid
                ? 'bg-destructive'
                : 'bg-[var(--svadmin-slider-track-bg,var(--primary))]',
          )}
          data-slot="slider-range"
          data-range-draggable-segment={draggableTrack ? 'true' : undefined}
          style={vertical
            ? `bottom:${Math.min(lowerDisplayPct, upperDisplayPct)}%;height:${Math.max(0, upperPct - lowerPct)}%;`
            : `${startProp}:${Math.min(lowerDisplayPct, upperDisplayPct)}%;width:${Math.max(0, upperPct - lowerPct)}%;`}
          onpointerdown={draggableTrack ? startDragSegment : undefined}
        ></div>
      </div>

      {#if showMinTooltip}
        <span
          class={cn(
            'svadmin-range-slider__tooltip pointer-events-none absolute z-10 rounded bg-[var(--svadmin-tooltip-bg,var(--popover))] px-2 py-0.5 text-xs whitespace-nowrap text-[var(--svadmin-text-white,var(--popover-foreground))] shadow-md',
            vertical ? 'start-full ms-2 translate-y-1/2' : '-top-8 -translate-x-1/2 rtl:translate-x-1/2',
          )}
          data-slot="slider-tooltip"
          style={vertical ? `bottom:${lowerDisplayPct}%;` : `${startProp}:${lowerDisplayPct}%;`}
        >{formatTooltip ? formatTooltip(lower) : lower}</span>
      {/if}
      {#if showMaxTooltip}
        <span
          class={cn(
            'svadmin-range-slider__tooltip pointer-events-none absolute z-10 rounded bg-[var(--svadmin-tooltip-bg,var(--popover))] px-2 py-0.5 text-xs whitespace-nowrap text-[var(--svadmin-text-white,var(--popover-foreground))] shadow-md',
            vertical ? 'start-full ms-2 translate-y-1/2' : '-top-8 -translate-x-1/2 rtl:translate-x-1/2',
          )}
          data-slot="slider-tooltip"
          style={vertical ? `bottom:${upperDisplayPct}%;` : `${startProp}:${upperDisplayPct}%;`}
        >{formatTooltip ? formatTooltip(upper) : upper}</span>
      {/if}

      <div
        role="slider"
        tabindex={disabled ? -1 : 0}
        class={thumbClass}
        data-thumb="min"
        data-dragging={draggingThumb === 'min' ? 'true' : undefined}
        data-value={lower}
        aria-label={ariaLabel ? `${ariaLabel} ${minLabelText}` : minLabelText}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={lower}
        aria-valuetext={formatTooltip ? formatTooltip(lower) : String(lower)}
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-disabled={disabled ? 'true' : undefined}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedby}
        style={vertical ? `bottom:${lowerDisplayPct}%;` : `${startProp}:${lowerDisplayPct}%;`}
        onpointerenter={() => { hoveredThumb = 'min'; }}
        onpointerleave={() => { if (hoveredThumb === 'min') hoveredThumb = null; }}
        onpointerdown={(event) => {
          event.stopPropagation();
          (event.currentTarget as HTMLElement).focus?.();
          startThumbDrag('min', event);
        }}
        onkeydown={(event) => handleThumbKeyDown('min', event)}
      ></div>
      <div
        role="slider"
        tabindex={disabled ? -1 : 0}
        class={thumbClass}
        data-thumb="max"
        data-dragging={draggingThumb === 'max' ? 'true' : undefined}
        data-value={upper}
        aria-label={ariaLabel ? `${ariaLabel} ${maxLabelText}` : maxLabelText}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={upper}
        aria-valuetext={formatTooltip ? formatTooltip(upper) : String(upper)}
        aria-orientation={vertical ? 'vertical' : 'horizontal'}
        aria-disabled={disabled ? 'true' : undefined}
        aria-invalid={invalid ? 'true' : undefined}
        aria-describedby={describedby}
        style={vertical ? `bottom:${upperDisplayPct}%;` : `${startProp}:${upperDisplayPct}%;`}
        onpointerenter={() => { hoveredThumb = 'max'; }}
        onpointerleave={() => { if (hoveredThumb === 'max') hoveredThumb = null; }}
        onpointerdown={(event) => {
          event.stopPropagation();
          (event.currentTarget as HTMLElement).focus?.();
          startThumbDrag('max', event);
        }}
        onkeydown={(event) => handleThumbKeyDown('max', event)}
      ></div>
    </div>
    {#if showInput}
      <div class="flex items-center gap-1">
        <input type="number" {min} max={upper} step={isMarksOnly ? 'any' : step} {disabled} value={lower} aria-label={minInputText} class="svadmin-input h-7 w-14 rounded-[2px] border-transparent bg-[var(--svadmin-fill-2)] text-xs hover:bg-[var(--svadmin-fill-3)] focus:border-[var(--ring)] focus:bg-[var(--card)]" onchange={(e) => update('min', (e.currentTarget as HTMLInputElement).value)} />
        <span class="text-xs text-muted-foreground">-</span>
        <input type="number" min={lower} {max} step={isMarksOnly ? 'any' : step} {disabled} value={upper} aria-label={maxInputText} class="svadmin-input h-7 w-14 rounded-[2px] border-transparent bg-[var(--svadmin-fill-2)] text-xs hover:bg-[var(--svadmin-fill-3)] focus:border-[var(--ring)] focus:bg-[var(--card)]" onchange={(e) => update('max', (e.currentTarget as HTMLInputElement).value)} />
      </div>
    {/if}
    {#if showValue}<output class="min-w-[7ch] text-end text-muted-foreground tabular-nums">{lower} - {upper}</output>{/if}
  </div>
  {#if tickValues.length > 0}
    <div class={cn('relative', vertical ? 'h-full w-2' : 'h-2')} data-slot="slider-ticks">
      {#each tickValues as t (t)}
        {@const tPct = ((t - min) / (max - min)) * 100}
        {@const posPct = reverse ? 100 - tPct : tPct}
        <span
          class={cn('absolute bg-border', vertical ? 'start-0 h-px w-1.5' : 'top-0 h-1.5 w-px')}
          style={vertical ? `bottom:${posPct}%;` : `${startProp}:${posPct}%;`}
        ></span>
      {/each}
    </div>
  {/if}
  {#if marks && Object.keys(marks).length > 0}
    <div class={cn('relative select-none', vertical ? 'h-full min-w-8' : 'h-5 w-full')} data-slot="slider-marks">
      {#each Object.entries(marks) as [markVal, label] (markVal)}
        {@const valNum = Number(markVal)}
        {@const rawPct = boundsValid ? Math.min(100, Math.max(0, ((valNum - min) / (max - min)) * 100)) : 0}
        {@const posPct = reverse ? 100 - rawPct : rawPct}
        <button
          type="button"
          class="svadmin-slider__mark absolute -translate-x-1/2 rtl:translate-x-1/2 border-0 bg-transparent p-0 text-sm leading-none text-muted-foreground enabled:cursor-pointer enabled:hover:text-foreground disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)]"
          style={vertical ? `bottom: ${posPct}%;` : `${startProp}: ${posPct}%;`}
          {disabled}
          onclick={() => handleMarkClick(valNum)}
        >
          {label}
        </button>
      {/each}
    </div>
  {/if}
</div>
