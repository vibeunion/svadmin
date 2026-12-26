<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { DateTimeDisambiguation, DateTimeValueMode } from '@svadmin/core/date-time';
  import DateRangePanelFooter from './DateRangePanelFooter.svelte';
  import type { DateTimeInputMode } from './DateTimeInput.svelte';
  import type { DateRangeInputValue, DateRangePreset } from './DateRangeInput.svelte';
  import { Button } from './ui/button/index.js';
  import { componentText, monthLabel } from './component-messages.js';
  import {
    addMonths,
    buildCalendarWeeks,
    isDateInRange,
    normalizeDateRange,
    weekdayLabelsFromStart,
    type DisabledDateContext,
  } from './date-picker-utils.js';
  import {
    buildRangeUnitsForPane,
    composeRangePickerValue,
    extractRangeCivilParts,
    formatRangePaneHeading,
    moveRangeGridDayFocus,
    resolveInitialLeftMonth,
    resolveRangeDayKeyDelta,
    shiftRangeCalendarMonth,
    type RangePanelUnit,
    type RangePanelViewMode,
  } from './date-range-panel-helpers.js';
  import { isTimeStringDisabled, type DisabledTimeConfig } from './time-picker-utils.js';
  import {
    convertCivilToZonedInstant,
    isDateOutsideAnchorRollingWindow,
    resolveRangeTimezoneLock,
    type CanonicalZonedInstant,
    type RangeAnchorSelectionContext,
  } from './date-range-timezone.js';

  interface Props {
    value: DateRangeInputValue | null | undefined;
    mode: DateTimeInputMode;
    valueMode: DateTimeValueMode;
    timeZone?: string | undefined;
    timezone?: string | undefined;
    utcOffset?: number | undefined;
    maxSpanDays?: number | undefined;
    minSpanDays?: number | undefined;
    onCanonicalUtcChange?: ((range: { start: CanonicalZonedInstant | null; end: CanonicalZonedInstant | null }) => void) | undefined;
    disambiguation?: DateTimeDisambiguation | undefined;
    min?: string | undefined;
    max?: string | undefined;
    disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
    presets?: DateRangePreset[] | undefined;
    presetAllowed: (preset: DateRangePreset) => boolean;
    showTime?: boolean | undefined;
    showSecond?: boolean | undefined;
    picker?: 'date' | 'week' | 'month' | 'quarter' | 'year' | undefined;
    allowEmpty?: boolean | [boolean, boolean] | undefined;
    needConfirm?: boolean | undefined;
    cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]> | undefined;
    disabledTime?: ((which: 'start' | 'end', info?: RangeAnchorSelectionContext) => DisabledTimeConfig) | undefined;
    locale: string;
    allowClear?: boolean | undefined;
    disabled?: boolean | undefined;
    shortcutsPosition?: 'left' | 'right' | 'bottom' | undefined;
    dayStartOfWeek?: number | undefined;
    fixedTime?: boolean | undefined;
    clearRangeOnReselect?: boolean | undefined;
    extra?: Snippet | undefined;
    onapply: (next: DateRangeInputValue) => void;
    onclear: () => void;
  }

  let {
    value,
    mode,
    valueMode,
    timeZone,
    timezone,
    utcOffset,
    maxSpanDays,
    minSpanDays,
    onCanonicalUtcChange,
    disambiguation = 'reject',
    min,
    max,
    disabledDate,
    presets = [],
    presetAllowed,
    showTime = false,
    showSecond = false,
    picker = 'date',
    allowEmpty = false,
    needConfirm = false,
    cellRender,
    disabledTime,
    locale,
    allowClear = true,
    disabled = false,
    shortcutsPosition = 'left',
    dayStartOfWeek = 1,
    fixedTime = false,
    clearRangeOnReselect = false,
    extra,
    onapply,
    onclear,
  }: Props = $props();

  const normalizedWeekStart = $derived(
    ((Math.trunc(Number.isFinite(dayStartOfWeek) ? dayStartOfWeek : 1) % 7) + 7) % 7 as 0 | 1 | 2 | 3 | 4 | 5 | 6,
  );
  const i18n = useTranslation();
  const withTime = $derived(showTime || mode === 'datetime');
  const requiresConfirm = $derived(withTime || needConfirm);
  const allowEmptyStart = $derived(Array.isArray(allowEmpty) ? allowEmpty[0] : allowEmpty);
  const allowEmptyEnd = $derived(Array.isArray(allowEmpty) ? allowEmpty[1] : allowEmpty);
  const instantMode = $derived(valueMode === 'instant');
  const weekdays = $derived.by(() => {
    const base = weekdayLabelsFromStart(locale, 0);
    return [...base.slice(normalizedWeekStart), ...base.slice(0, normalizedWeekStart)];
  });
  const isZhLocale = $derived(locale.trim().toLowerCase().startsWith('zh'));

  const copy = $derived({
    previous: componentText(i18n, locale, 'datePicker.previous'),
    next: componentText(i18n, locale, 'datePicker.next'),
    clear: componentText(i18n, locale, 'datePicker.clear'),
    confirm: componentText(i18n, locale, 'datePicker.confirm'),
    presets: componentText(i18n, locale, 'datePicker.presets'),
    startTime: componentText(i18n, locale, 'datePicker.startTime'),
    endTime: componentText(i18n, locale, 'datePicker.endTime'),
    week: componentText(i18n, locale, 'datePicker.week'),
  });

  const tzLock = $derived(resolveRangeTimezoneLock({ timezone, timeZone, utcOffset }));
  const effectiveTimeZone = $derived(tzLock.ianaZone ?? timeZone);
  const civilOptions = $derived({ instantMode, timeZone: effectiveTimeZone, showSecond });

  let viewMode = $derived<RangePanelViewMode>(
    picker === 'month' || picker === 'quarter' || picker === 'year' ? picker : 'day',
  );

  let leftMonth = $state(untrack(() => resolveInitialLeftMonth(value?.start, { instantMode, timeZone: effectiveTimeZone, showSecond })));
  const rightMonth = $derived.by(() => {
    if (viewMode === 'month' || viewMode === 'quarter') {
      return new Date(leftMonth.getFullYear() + 1, 0, 1);
    }
    if (viewMode === 'year') {
      return new Date(leftMonth.getFullYear() + 12, 0, 1);
    }
    return addMonths(leftMonth, 1);
  });

  let pendingStart = $state<string | null>(null);
  let hoverIso = $state<string | null>(null);
  let hoveredPresetRange = $state<{ start: string | null; end: string | null } | null>(null);
  let draftStartDate = $state<string | null>(untrack(() => extractRangeCivilParts(value?.start, { instantMode, timeZone: effectiveTimeZone, showSecond }).date));
  let draftEndDate = $state<string | null>(untrack(() => extractRangeCivilParts(value?.end, { instantMode, timeZone: effectiveTimeZone, showSecond }).date));
  let draftStartTime = $state(untrack(() => extractRangeCivilParts(value?.start, { instantMode, timeZone: effectiveTimeZone, showSecond }).time));
  let draftEndTime = $state(untrack(() => extractRangeCivilParts(value?.end, { instantMode, timeZone: effectiveTimeZone, showSecond }).time));

  $effect(() => {
    const startParts = extractRangeCivilParts(value?.start, civilOptions);
    const endParts = extractRangeCivilParts(value?.end, civilOptions);
    draftStartDate = startParts.date;
    draftEndDate = endParts.date;
    if (!fixedTime || (!value?.start && !value?.end)) {
      draftStartTime = startParts.time;
      draftEndTime = endParts.time;
    } else {
      if (value?.start) draftStartTime = startParts.time;
      if (value?.end) draftEndTime = endParts.time;
    }
    pendingStart = null;
    hoverIso = null;
    hoveredPresetRange = null;
  });

  const selectingType = $derived<'start' | 'end'>(pendingStart !== null ? 'end' : 'start');
  const anchorSelectionCtx = $derived<RangeAnchorSelectionContext>({
    anchorDate: pendingStart,
    selectingType,
  });
  const effectiveDisabledDate = $derived.by<((iso: string, info?: DisabledDateContext) => boolean) | undefined>(() => {
    const hasRolling = maxSpanDays !== undefined || minSpanDays !== undefined;
    if (!disabledDate && !hasRolling) return undefined;
    return (iso: string, info?: DisabledDateContext) => {
      if (hasRolling && isDateOutsideAnchorRollingWindow(iso, pendingStart, { maxSpanDays, minSpanDays })) {
        return true;
      }
      return Boolean(
        disabledDate?.(iso, {
          ...info,
          from: pendingStart,
          anchorDate: pendingStart,
          selectingType,
          ...(effectiveTimeZone !== undefined ? { timeZone: effectiveTimeZone } : {}),
        }),
      );
    };
  });

  const optionalDateOptions = $derived({
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
    ...(effectiveDisabledDate !== undefined ? { disabledDate: effectiveDisabledDate } : {}),
    ...(pendingStart !== null ? { from: pendingStart } : {}),
    selectingType,
    ...(effectiveTimeZone !== undefined ? { timeZone: effectiveTimeZone } : {}),
  });

  const leftDays = $derived(
    shiftRangeCalendarMonth(leftMonth.getFullYear(), leftMonth.getMonth(), normalizedWeekStart, optionalDateOptions),
  );
  const rightDays = $derived(
    shiftRangeCalendarMonth(rightMonth.getFullYear(), rightMonth.getMonth(), normalizedWeekStart, optionalDateOptions),
  );
  const leftWeeks = $derived(
    buildCalendarWeeks(leftMonth.getFullYear(), leftMonth.getMonth(), {
      min,
      max,
      disabledDate: effectiveDisabledDate,
      from: pendingStart,
      selectingType,
      timeZone: effectiveTimeZone,
      weekStartsOn: normalizedWeekStart === 0 ? 0 : 1,
    }),
  );
  const rightWeeks = $derived(
    buildCalendarWeeks(rightMonth.getFullYear(), rightMonth.getMonth(), {
      min,
      max,
      disabledDate: effectiveDisabledDate,
      from: pendingStart,
      selectingType,
      timeZone: effectiveTimeZone,
      weekStartsOn: normalizedWeekStart === 0 ? 0 : 1,
    }),
  );

  function moveMonths(delta: number): void {
    if (viewMode === 'month' || viewMode === 'quarter') {
      leftMonth = new Date(leftMonth.getFullYear() + delta, leftMonth.getMonth(), 1);
      return;
    }
    if (viewMode === 'year') {
      leftMonth = new Date(leftMonth.getFullYear() + delta * 12, leftMonth.getMonth(), 1);
      return;
    }
    leftMonth = addMonths(leftMonth, delta);
  }

  function moveYears(delta: number): void {
    const step = viewMode === 'year' ? delta * 12 : delta;
    leftMonth = new Date(leftMonth.getFullYear() + step, leftMonth.getMonth(), 1);
  }

  function toggleHeaderView(paneKey: 'left' | 'right'): void {
    if (disabled) return;
    if (viewMode === 'day') {
      if (paneKey === 'right') {
        leftMonth = new Date(rightMonth.getFullYear(), leftMonth.getMonth(), 1);
      }
      viewMode = 'month';
    } else if (viewMode === 'month' || viewMode === 'quarter') {
      if (paneKey === 'right') {
        leftMonth = new Date(rightMonth.getFullYear(), leftMonth.getMonth(), 1);
      }
      viewMode = 'year';
    }
  }

  function buildUnitsForPane(baseYear: number): RangePanelUnit[] {
    return buildRangeUnitsForPane(baseYear, viewMode, {
      locale,
      isZhLocale,
      disabled,
      min,
      max,
      disabledDate: effectiveDisabledDate,
      from: pendingStart,
      timeZone: effectiveTimeZone,
    });
  }

  function handleUnitClick(unit: RangePanelUnit): void {
    if (disabled || unit.disabled) return;
    if (viewMode === picker) {
      handleDayClick(unit.key, unit.disabled);
      return;
    }
    if (viewMode === 'year') {
      leftMonth = new Date(unit.year, leftMonth.getMonth(), 1);
      viewMode = picker === 'quarter' ? 'quarter' : 'month';
      return;
    }
    if (viewMode === 'month') {
      leftMonth = new Date(unit.year, unit.month, 1);
      viewMode = 'day';
    }
  }

  const startDisabledTime = $derived(disabledTime?.('start', anchorSelectionCtx));
  const endDisabledTime = $derived(disabledTime?.('end', anchorSelectionCtx));
  const startTimeDisabled = $derived(
    withTime && isTimeStringDisabled(draftStartTime, startDisabledTime),
  );
  const endTimeDisabled = $derived(
    withTime && isTimeStringDisabled(draftEndTime, endDisabledTime),
  );

  function emitCanonicalUtc(startCivil: string | null, endCivil: string | null): void {
    if (!onCanonicalUtcChange || !tzLock.active) return;
    const opts = { timezone, timeZone, utcOffset };
    onCanonicalUtcChange({
      start: startCivil ? convertCivilToZonedInstant(withTime ? `${startCivil.slice(0, 10)}T${draftStartTime}` : startCivil, opts, false) : null,
      end: endCivil ? convertCivilToZonedInstant(withTime ? `${endCivil.slice(0, 10)}T${draftEndTime}` : endCivil, opts, !withTime) : null,
    });
  }

  function commitDates(startIso: string | null, endIso: string | null): void {
    if (startTimeDisabled || endTimeDisabled) return;
    if (!startIso && !allowEmptyStart) return;
    if (!endIso && !allowEmptyEnd) return;
    const composeOpts = { withTime, showSecond, instantMode, timeZone: effectiveTimeZone, disambiguation };
    const startVal = startIso ? composeRangePickerValue(startIso, draftStartTime, composeOpts) : null;
    const endVal = endIso ? composeRangePickerValue(endIso, draftEndTime, composeOpts) : null;
    if ((startIso && startVal === null) || (endIso && endVal === null)) return;
    emitCanonicalUtc(startIso, endIso);
    onapply({ start: startVal, end: endVal });
  }

  function applyPreset(preset: DateRangePreset): void {
    if (disabled || !presetAllowed(preset)) return;
    hoveredPresetRange = null;
    if (fixedTime && withTime) {
      const sDate = extractRangeCivilParts(preset.value.start, civilOptions).date;
      const eDate = extractRangeCivilParts(preset.value.end, civilOptions).date;
      commitDates(sDate, eDate);
      return;
    }
    emitCanonicalUtc(preset.value.start, preset.value.end);
    onapply({ ...preset.value });
  }

  function setPresetHover(preset: DateRangePreset | null): void {
    if (!preset || disabled || !presetAllowed(preset)) {
      hoveredPresetRange = null;
      return;
    }
    hoveredPresetRange = {
      start: extractRangeCivilParts(preset.value.start, civilOptions).date,
      end: extractRangeCivilParts(preset.value.end, civilOptions).date,
    };
  }

  function handleDayClick(iso: string, isDisabled: boolean): void {
    if (disabled || isDisabled) return;
    hoveredPresetRange = null;
    if (pendingStart === null) {
      pendingStart = iso;
      hoverIso = clearRangeOnReselect ? null : iso;
      draftStartDate = iso;
      draftEndDate = null;
      return;
    }
    const [startIso, endIso] = normalizeDateRange(pendingStart, iso);
    pendingStart = null;
    hoverIso = null;
    draftStartDate = startIso;
    draftEndDate = endIso;
    if (!requiresConfirm) {
      commitDates(startIso, endIso);
    }
  }

  function handleConfirm(): void {
    if (disabled) return;
    if ((!draftStartDate && !allowEmptyStart) || (!draftEndDate && !allowEmptyEnd)) return;
    if (draftStartDate && draftEndDate) {
      const [startIso, endIso] = normalizeDateRange(draftStartDate, draftEndDate);
      commitDates(startIso, endIso);
      return;
    }
    commitDates(draftStartDate, draftEndDate);
  }

  const isPresetHoverActive = $derived(hoveredPresetRange !== null);
  const previewStart = $derived(hoveredPresetRange ? hoveredPresetRange.start : (pendingStart ?? draftStartDate));
  const previewEnd = $derived(
    hoveredPresetRange
      ? hoveredPresetRange.end
      : pendingStart
        ? (hoverIso ?? pendingStart)
        : draftEndDate,
  );
  const isHoverPreviewActive = $derived(Boolean(pendingStart) || isPresetHoverActive);
  const canConfirm = $derived(
    !disabled &&
    (Boolean(draftStartDate) || allowEmptyStart) &&
    (Boolean(draftEndDate) || allowEmptyEnd) &&
    !startTimeDisabled &&
    !endTimeDisabled,
  );

  function handleDayKeyDown(event: KeyboardEvent, iso: string, disabledDay: boolean): void {
    const delta = resolveRangeDayKeyDelta(event.key);
    if (delta !== null) {
      event.preventDefault();
      moveRangeGridDayFocus(event.currentTarget as HTMLElement, iso, delta);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleDayClick(iso, disabledDay);
    }
  }
</script>

<div
  class="svadmin-date-range-panel flex bg-popover text-popover-foreground"
  class:flex-row-reverse={shortcutsPosition === 'right'}
  lang={locale}
>
  {#if presets.length > 0 && (shortcutsPosition === 'left' || shortcutsPosition === 'right')}
    <aside
      class="svadmin-date-range-panel__presets flex min-w-30 flex-col gap-1 border-e border-border p-2"
      aria-label={copy.presets}
    >
      {#each presets as preset, index (index)}
        {@const allowed = presetAllowed(preset)}
        <button
          type="button"
          class="svadmin-date-range-panel__preset cursor-pointer rounded-[var(--border-radius-small,2px)] border-0 bg-transparent px-2 py-1.5 text-start text-sv-body text-foreground enabled:hover:bg-muted disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4,var(--muted-foreground))]"
          data-preset-index={index}
          disabled={disabled || !allowed}
          onmouseenter={() => setPresetHover(preset)}
          onmouseleave={() => setPresetHover(null)}
          onfocus={() => setPresetHover(preset)}
          onblur={() => setPresetHover(null)}
          onclick={() => applyPreset(preset)}
        >
          {preset.label}
        </button>
      {/each}
    </aside>
  {/if}

  <div class="svadmin-date-range-panel__main flex flex-col">
    {#if tzLock.badgeLabel}
      <div
        class="flex items-center justify-end border-b border-border/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
        data-range-timezone-badge={tzLock.formattedOffset ?? tzLock.ianaZone ?? 'locked'}
      >{tzLock.badgeLabel}</div>
    {/if}
    <div class="svadmin-date-range-panel__calendars flex flex-wrap gap-3 p-2">
      {#each [
        { key: 'left', heading: formatRangePaneHeading(leftMonth, viewMode, isZhLocale), days: leftDays, weeks: leftWeeks, nav: -1 },
        { key: 'right', heading: formatRangePaneHeading(rightMonth, viewMode, isZhLocale), days: rightDays, weeks: rightWeeks, nav: 1 },
      ] as pane (pane.key)}
        <div class="svadmin-date-range-panel__pane w-62" data-pane={pane.key}>
          <div class="svadmin-date-range-panel__header mb-2 flex items-center justify-between">
            {#if pane.key === 'left'}
              <div class="flex items-center">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={componentText(i18n, locale, 'datePicker.previousYear')} onclick={() => moveYears(-1)}>
                  <ChevronsLeft size={14} class="rtl:rotate-180" />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previous} onclick={() => moveMonths(-1)}>
                  <ChevronLeft size={16} class="rtl:rotate-180" />
                </Button>
              </div>
            {:else}
              <span class="w-7"></span>
            {/if}
            <button
              type="button"
              class="rounded px-2 py-1 text-sm font-medium hover:bg-muted cursor-pointer disabled:cursor-not-allowed"
              {disabled}
              data-range-header-title={pane.key}
              title={monthLabel(locale, pane.key === 'left' ? leftMonth.getFullYear() : rightMonth.getFullYear(), (pane.key === 'left' ? leftMonth : rightMonth).getMonth())}
              onclick={() => toggleHeaderView(pane.key as 'left' | 'right')}
            >{pane.heading}</button>
            {#if pane.key === 'right'}
              <div class="flex items-center">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.next} onclick={() => moveMonths(1)}>
                  <ChevronRight size={16} class="rtl:rotate-180" />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={componentText(i18n, locale, 'datePicker.nextYear')} onclick={() => moveYears(1)}>
                  <ChevronsRight size={14} class="rtl:rotate-180" />
                </Button>
              </div>
            {:else}
              <span class="w-7"></span>
            {/if}
          </div>

          {#if viewMode === 'month' || viewMode === 'quarter' || viewMode === 'year'}
            {@const baseYear = pane.key === 'left' ? leftMonth.getFullYear() : rightMonth.getFullYear()}
            {@const units = buildUnitsForPane(baseYear)}
            <div class="grid grid-cols-3 gap-1 py-1" data-range-picker-mode={viewMode}>
              {#each units as unit (unit.key)}
                {@const rangeState = viewMode === picker ? isDateInRange(unit.key, previewStart, previewEnd) : { inRange: false, isStart: false, isEnd: false }}
                {@const unitSelected = rangeState.isStart || rangeState.isEnd}
                {@const unitHoverRange = Boolean(pendingStart && rangeState.inRange)}
                <button
                  type="button"
                  disabled={unit.disabled}
                  data-unit-key={unit.key}
                  data-in-range={rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day inline-flex h-8 cursor-pointer items-center justify-center border-0 px-1 py-2 font-[inherit] text-xs disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4,var(--muted-foreground))] {unitSelected ? 'is-selected rounded bg-primary text-primary-foreground' : unitHoverRange ? 'is-in-hover-range rounded-none bg-primary/14 text-foreground' : rangeState.inRange ? 'is-in-range rounded bg-accent text-foreground' : 'rounded bg-transparent text-foreground enabled:hover:bg-muted'}"
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={unitHoverRange}
                  class:is-selected={unitSelected}
                  onmouseenter={() => { if (viewMode === picker && pendingStart && !unit.disabled) hoverIso = unit.key; }}
                  onfocus={() => { if (viewMode === picker && pendingStart && !unit.disabled) hoverIso = unit.key; }}
                  onclick={() => handleUnitClick(unit)}
                >
                  {unit.label}
                </button>
              {/each}
            </div>
          {:else if picker === 'week'}
            <div class="svadmin-date-picker__weekdays svadmin-date-picker__weekdays--week grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] rounded-[var(--border-radius-small,2px)] [&>span]:flex [&>span]:h-8 [&>span]:items-center [&>span]:justify-center [&>span]:text-center [&>span]:text-[length:var(--svadmin-text-body)] [&>span]:leading-none [&>span]:font-medium [&>span]:text-muted-foreground">
              <span>{copy.week}</span>
              {#each weekdays as weekday, idx (idx)}
                <span>{weekday}</span>
              {/each}
            </div>
            <div class="svadmin-date-range-panel__weeks">
              {#each pane.weeks as week (week.weekKey)}
                {@const weekDisabled = disabled || week.days.every((d) => d.disabled)}
                {@const rangeState = isDateInRange(week.weekKey, previewStart, previewEnd)}
                {@const weekSelected = rangeState.isStart || rangeState.isEnd}
                <div
                  class="svadmin-date-picker__week-row group/week grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] rounded-[var(--border-radius-small,2px)] hover:bg-[var(--svadmin-fill-2,var(--muted))]"
                  class:is-in-range={rangeState.inRange}
                  class:is-selected={weekSelected}
                  data-week={week.weekKey}
                >
                  <button
                    type="button"
                    disabled={weekDisabled}
                    class="svadmin-date-picker__cell svadmin-date-picker__week-num inline-flex min-h-8 cursor-pointer items-center justify-center rounded-[var(--border-radius-small,2px)] border-0 bg-transparent font-[inherit] text-[length:var(--svadmin-text-caption,0.75rem)] font-medium text-muted-foreground disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
                    onclick={() => handleDayClick(week.weekKey, weekDisabled)}
                  >{week.weekNumber}</button>
                  {#each week.days as day (day.iso)}
                    <button
                      type="button"
                      disabled={disabled || day.disabled}
                      class="svadmin-date-range-panel__day group/rpday inline-flex h-8 cursor-pointer items-center justify-center border-0 font-[inherit] text-sv-body disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4,var(--muted-foreground))] {day.outside ? 'is-outside text-[var(--svadmin-text-4,var(--muted-foreground))]' : 'text-foreground'} {rangeState.inRange ? 'is-in-range bg-accent' : 'bg-transparent'}"
                      class:is-outside={day.outside}
                      class:is-in-range={rangeState.inRange}
                      class:is-selected={weekSelected}
                      onmouseenter={() => { if (pendingStart && !weekDisabled) hoverIso = week.weekKey; }}
                      onclick={() => handleDayClick(week.weekKey, weekDisabled)}
                    >
                      <span
                        class="inline-grid size-6 place-items-center rounded-full {weekSelected ? 'bg-primary text-primary-foreground' : 'group-hover/rpday:group-enabled/rpday:bg-muted'}"
                      >{day.day}</span>
                    </button>
                  {/each}
                </div>
              {/each}
            </div>
          {:else}
            <div class="svadmin-date-range-panel__weekdays grid grid-cols-7">
              {#each weekdays as weekday, idx (idx)}
                <span class="flex h-7 items-center justify-center text-xs font-medium text-muted-foreground">{weekday}</span>
              {/each}
            </div>

            <div class="svadmin-date-range-panel__days grid grid-cols-7">
              {#each pane.days as day (day.iso)}
                {@const rangeState = day.outside ? { inRange: false, isStart: false, isEnd: false } : isDateInRange(day.iso, previewStart, previewEnd)}
                {@const daySelected = rangeState.isStart || rangeState.isEnd}
                {@const dayToday = day.today && !day.outside}
                {@const dayHoverRange = isHoverPreviewActive && rangeState.inRange}
                <button
                  type="button"
                  disabled={disabled || day.disabled}
                  aria-pressed={daySelected}
                  data-iso={day.iso}
                  data-in-range={rangeState.inRange ? 'true' : undefined}
                  data-hover-preview={dayHoverRange ? 'true' : undefined}
                  data-preset-preview={isPresetHoverActive && rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day group/rpday inline-flex h-8 cursor-pointer items-center justify-center border-0 font-[inherit] text-sv-body disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4,var(--muted-foreground))] {day.outside ? 'is-outside text-[var(--svadmin-text-4,var(--muted-foreground))]' : 'text-foreground'} {dayHoverRange ? 'is-in-hover-range rounded-none bg-primary/14' : rangeState.inRange ? 'is-in-range bg-accent' : 'bg-transparent'}"
                  class:is-outside={day.outside}
                  class:is-today={dayToday}
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={dayHoverRange}
                  class:is-selected={daySelected}
                  data-day-iso={day.iso}
                  data-outside={day.outside ? 'true' : undefined}
                  onmouseenter={() => {
                    if (pendingStart && !day.outside) hoverIso = day.iso;
                  }}
                  onfocus={() => {
                    if (pendingStart && !day.outside) hoverIso = day.iso;
                  }}
                  onkeydown={(event) => handleDayKeyDown(event, day.iso, day.disabled)}
                  onclick={() => handleDayClick(day.iso, day.disabled)}
                >
                  {#if cellRender}
                    {@render cellRender({ date: day.iso, day: day.day, outside: day.outside })}
                  {:else}
                    <span
                      class="inline-grid size-6 place-items-center rounded-full {daySelected ? 'bg-primary text-primary-foreground' : dayToday ? 'ring-1 ring-inset ring-primary group-hover/rpday:group-enabled/rpday:bg-muted' : 'group-hover/rpday:group-enabled/rpday:bg-muted'}"
                    >{day.day}</span>
                  {/if}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    </div>

    {#if presets.length > 0 && shortcutsPosition === 'bottom'}
      <div class="flex flex-wrap gap-1 border-t border-border p-2" data-shortcuts-position="bottom">
        {#each presets as preset, index (index)}
          {@const allowed = presetAllowed(preset)}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-preset-index={index}
            disabled={disabled || !allowed}
            onmouseenter={() => setPresetHover(preset)}
            onmouseleave={() => setPresetHover(null)}
            onfocus={() => setPresetHover(preset)}
            onblur={() => setPresetHover(null)}
            onclick={() => applyPreset(preset)}
          >
            {preset.label}
          </Button>
        {/each}
      </div>
    {/if}

    {#if extra}
      <div class="border-t border-border p-2" data-date-range-extra>
        {@render extra()}
      </div>
    {/if}

    <DateRangePanelFooter
      {withTime}
      {showSecond}
      {locale}
      {disabled}
      {requiresConfirm}
      {allowClear}
      hasValue={Boolean(value?.start || value?.end)}
      {canConfirm}
      {draftStartTime}
      {draftEndTime}
      {startDisabledTime}
      {endDisabledTime}
      {startTimeDisabled}
      {endTimeDisabled}
      {copy}
      onStartTimeChange={(t) => { draftStartTime = t; }}
      onEndTimeChange={(t) => { draftEndTime = t; }}
      onclear={() => {
        if (onCanonicalUtcChange && tzLock.active) onCanonicalUtcChange({ start: null, end: null });
        onclear();
      }}
      onconfirm={handleConfirm}
    />
  </div>
</div>
