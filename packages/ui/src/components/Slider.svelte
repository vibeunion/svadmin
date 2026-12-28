<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import RangeSlider, { type RangeSliderValue } from './RangeSlider.svelte';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { isRtlDirection, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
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
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Slider'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Slider'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onChange?(value: number | [number, number]): void;
    onchange?(value: number | [number, number]): void;
    onChangeComplete?(value: number | [number, number]): void;
    onAfterChange?(value: number | [number, number]): void;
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
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    ariaLabel,
    showValue = false,
    tooltipVisible = undefined,
    reverse = false,
    marks,
    classNames,
    styles,
    style,
    class: className = '',
    onChange,
    onchange,
    onChangeComplete,
    onAfterChange,
    onRangeChange,
  }: Props = $props();

  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(undefined, config, formCtx?.size()));
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Slider', props: { range, vertical, disabled, invalid, reverse, size: resolvedSize }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  const isRangeMode = $derived(range || Array.isArray(value) || (typeof value === 'object' && value !== null) || Array.isArray(defaultValue) || (typeof defaultValue === 'object' && defaultValue !== null));
  const initialRangeVal = $derived.by((): RangeSliderValue => {
    const src = value ?? defaultValue;
    if (Array.isArray(src)) return { min: Number(src[0] ?? min), max: Number(src[1] ?? max) };
    if (typeof src === 'object' && src !== null) return src;
    return { min, max };
  });
  let internalRangeTuple = $state<[number, number] | undefined>(undefined);

  const emitChange = (next: number): void => {
    (onchange as ((v: number) => void) | undefined)?.(next);
    (onChange as ((v: number) => void) | undefined)?.(next);
  };

  const emitComplete = (next: number | [number, number]): void => {
    (onChangeComplete as ((v: number | [number, number]) => void) | undefined)?.(next);
    (onAfterChange as ((v: number | [number, number]) => void) | undefined)?.(next);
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

  function isRtlTrack(): boolean {
    return isRtlDirection(trackEl, config.direction);
  }
  const isRtl = $derived(config.direction === 'rtl' || isRtlDirection(trackEl, config.direction));
  const startProp = $derived(isRtl ? 'inset-inline-start' : 'left');

  const i18n = useTranslation();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));
  const sliderInputLabel = $derived(componentText(i18n, activeLocale, 'slider.input', config.localeMessages));

  function valueFromPointer(clientX: number, clientY: number): number {
    if (!trackEl || !boundsValid) return min;
    const rect = trackEl.getBoundingClientRect();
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

  function handlePointerMove(event: PointerEvent): void {
    commitNumber(valueFromPointer(event.clientX, event.clientY), true);
  }

  function stopDrag(): void {
    const wasDragging = dragging;
    dragging = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDrag);
      window.removeEventListener('pointercancel', stopDrag);
    }
    if (wasDragging) {
      emitComplete(normalizedValue);
    }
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
    const leftInc = !vertical && (isRtlTrack() ? !reverse : reverse);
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
    value={Array.isArray(value)
      ? { min: Number(value[0] ?? min), max: Number(value[1] ?? max) }
      : typeof value === 'object' && value !== null
        ? value
        : internalRangeTuple
          ? { min: internalRangeTuple[0], max: internalRangeTuple[1] }
          : initialRangeVal}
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
    class={cn(slotMap.classes.root, className)}
    onChange={(next) => {
      const tuple: [number, number] = [next.min, next.max];
      if (Array.isArray(value)) {
        value = tuple;
      } else if (typeof value === 'object' && value !== null) {
        value = next;
      } else {
        internalRangeTuple = tuple;
        if (range && value === undefined) value = tuple;
      }
      if (Array.isArray(value) || range) {
        (onchange as ((v: [number, number]) => void) | undefined)?.(tuple);
        (onChange as ((v: [number, number]) => void) | undefined)?.(tuple);
      }
      onRangeChange?.(next);
    }}
    onChangeComplete={(next) => {
      emitComplete([next.min, next.max]);
    }}
  />
{:else}
  <div
    class={cn(
      'svadmin-slider flex w-full flex-col items-stretch gap-1',
      vertical && 'svadmin-slider--vertical h-[200px] w-auto flex-row items-center',
      slotMap.classes.root,
      className,
    )}
    style={slotMap.styles.root}
    data-invalid={invalid ? 'true' : undefined}
    data-disabled={disabled ? 'true' : undefined}
    data-required={required ? 'true' : undefined}
    data-size={resolvedSize}
    data-reverse={reverse ? 'true' : undefined}
    data-vertical={vertical ? 'true' : undefined}
    data-dragging={dragging ? 'true' : undefined}
  >
    <div
      class={cn(
        'svadmin-slider__control flex w-full items-center gap-2',
        vertical && 'h-full w-auto flex-col',
      )}
    >
      {#if name}
        <input type="hidden" {name} value={normalizedValue} {disabled} {required} />
      {/if}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        bind:this={trackEl}
        class={cn(
          'svadmin-slider__track relative flex h-5 min-w-0 flex-auto touch-none items-center select-none',
          disabled ? 'cursor-not-allowed' : 'cursor-pointer',
          vertical && 'svadmin-slider__track--vertical h-full w-5 justify-center',
          slotMap.classes.track,
        )}
        style={slotMap.styles.track}
        data-slot="slider-track"
        onpointerdown={handleTrackPointerDown}
        onpointerenter={() => { hovered = true; }}
        onpointerleave={() => { hovered = false; }}
      >
        <div
          class={cn(
            'svadmin-slider__rail relative h-1 w-full overflow-hidden rounded-full bg-[var(--svadmin-slider-rail-bg,var(--svadmin-fill-3,var(--muted)))]',
            vertical && 'h-full w-1',
          )}
        >
          <div
            class={cn(
              'svadmin-slider__range absolute rounded-full',
              vertical ? 'inset-x-0' : 'inset-y-0',
              disabled
                ? 'bg-[var(--svadmin-text-4,var(--muted-foreground))]'
                : invalid
                  ? 'bg-destructive'
                  : 'bg-[var(--svadmin-slider-track-bg,var(--primary))]',
              slotMap.classes.range,
            )}
            data-slot="slider-range"
            style={[vertical ? `bottom:${reverse ? 100 - pct : 0}%;height:${pct}%;` : `${startProp}:${reverse ? 100 - pct : 0}%;width:${pct}%;`, slotMap.styles.range].filter(Boolean).join(';')}
          ></div>
        </div>
        {#if showTooltip}
          <span
            class={cn(
              'svadmin-slider__tooltip pointer-events-none absolute z-10 rounded bg-[var(--svadmin-tooltip-bg,var(--popover))] px-2 py-0.5 text-xs whitespace-nowrap text-[var(--svadmin-text-white,var(--popover-foreground))] shadow-md',
              vertical ? 'start-full ms-2 translate-y-1/2' : '-top-8 -translate-x-1/2 rtl:translate-x-1/2',
            )}
            data-slot="slider-tooltip"
            style={vertical ? `bottom:${displayPct}%;` : `${startProp}:${displayPct}%;`}
          >
            {formatTooltip ? formatTooltip(normalizedValue) : normalizedValue}
          </span>
        {/if}
        <div
          {id}
          role="slider"
          tabindex={disabled ? -1 : 0}
          class={cn(
            'svadmin-slider__thumb absolute h-[var(--svadmin-slider-thumb-size,14px)] w-[var(--svadmin-slider-thumb-size,14px)] rounded-full border-2 shadow-control transition-transform duration-100 ease-out focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring',
            vertical
              ? 'left-1/2 -translate-x-1/2 translate-y-1/2'
              : 'top-1/2 -translate-x-1/2 -translate-y-1/2 rtl:translate-x-1/2',
            disabled
              ? 'cursor-not-allowed border-[var(--svadmin-text-4,var(--muted-foreground))] bg-[var(--svadmin-fill-2,var(--muted))]'
              : invalid
                ? 'cursor-grab border-destructive bg-[var(--svadmin-bg-2,var(--background))] hover:scale-[1.15] hover:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))] focus-visible:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))] data-[dragging=true]:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--danger-light-2,color-mix(in_srgb,var(--destructive)_20%,transparent))]'
                : 'cursor-grab border-[var(--svadmin-slider-thumb-border-color,var(--primary))] bg-[var(--svadmin-bg-2,var(--background))] hover:scale-[1.15] hover:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))] focus-visible:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))] data-[dragging=true]:shadow-[var(--svadmin-shadow-control),0_0_0_4px_var(--primary-light-2,color-mix(in_srgb,var(--primary)_20%,transparent))]',
            slotMap.classes.thumb,
          )}
          aria-label={ariaLabel}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={normalizedValue}
          aria-valuetext={formatTooltip ? formatTooltip(normalizedValue) : String(normalizedValue)}
          aria-orientation={vertical ? 'vertical' : 'horizontal'}
          aria-disabled={disabled ? 'true' : undefined}
          aria-invalid={invalid ? 'true' : undefined}
          aria-describedby={describedby}
          data-dragging={dragging ? 'true' : undefined}
          data-value={normalizedValue}
          style={vertical ? `bottom:${displayPct}%;` : `${startProp}:${displayPct}%;`}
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
          aria-label={ariaLabel ? `${ariaLabel} ${sliderInputLabel}` : sliderInputLabel}
          class="svadmin-input h-7 w-16 rounded-[2px] border-transparent bg-[var(--svadmin-fill-2)] text-xs hover:bg-[var(--svadmin-fill-3)] focus:border-[var(--ring)] focus:bg-[var(--card)]"
          onchange={(e) => commitNumber(Number((e.currentTarget as HTMLInputElement).value))}
        />
      {/if}
      {#if showValue}<output for={id} class="min-w-[3ch] text-end text-muted-foreground tabular-nums">{normalizedValue}</output>{/if}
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
          {@const rawPctMark = boundsValid ? Math.min(100, Math.max(0, ((valNum - min) / (max - min)) * 100)) : 0}
          {@const pctMark = reverse ? 100 - rawPctMark : rawPctMark}
          <button
            type="button"
            class={cn('svadmin-slider__mark absolute -translate-x-1/2 rtl:translate-x-1/2 border-0 bg-transparent p-0 text-sm leading-none text-muted-foreground enabled:cursor-pointer enabled:hover:text-foreground disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)]', slotMap.classes.mark)}
            style={[vertical ? `bottom: ${pctMark}%;` : `${startProp}: ${pctMark}%;`, slotMap.styles.mark].filter(Boolean).join(';')}
            {disabled}
            onclick={() => commitNumber(valNum)}
          >
            {label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
{/if}
