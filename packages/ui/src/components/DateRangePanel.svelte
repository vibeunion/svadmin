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

<div class="svadmin-date-range-panel" class:flex-row-reverse={shortcutsPosition === 'right'} lang={locale}>
  {#if presets.length > 0 && (shortcutsPosition === 'left' || shortcutsPosition === 'right')}
    <aside class="svadmin-date-range-panel__presets" aria-label={copy.presets}>
      {#each presets as preset, index (index)}
        {@const allowed = presetAllowed(preset)}
        <button
          type="button"
          class="svadmin-date-range-panel__preset"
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

  <div class="svadmin-date-range-panel__main">
    {#if tzLock.badgeLabel}
      <div
        class="flex items-center justify-end border-b border-border/60 px-2.5 py-1 text-[11px] font-medium text-muted-foreground"
        data-range-timezone-badge={tzLock.formattedOffset ?? tzLock.ianaZone ?? 'locked'}
      >{tzLock.badgeLabel}</div>
    {/if}
    <div class="svadmin-date-range-panel__calendars">
      {#each [
        { key: 'left', heading: formatRangePaneHeading(leftMonth, viewMode, isZhLocale), days: leftDays, weeks: leftWeeks, nav: -1 },
        { key: 'right', heading: formatRangePaneHeading(rightMonth, viewMode, isZhLocale), days: rightDays, weeks: rightWeeks, nav: 1 },
      ] as pane (pane.key)}
        <div class="svadmin-date-range-panel__pane" data-pane={pane.key}>
          <div class="svadmin-date-range-panel__header">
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
                <button
                  type="button"
                  disabled={unit.disabled}
                  data-unit-key={unit.key}
                  data-in-range={rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day rounded px-1 py-2 text-xs"
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={Boolean(pendingStart && rangeState.inRange)}
                  class:is-selected={rangeState.isStart || rangeState.isEnd}
                  onmouseenter={() => { if (viewMode === picker && pendingStart && !unit.disabled) hoverIso = unit.key; }}
                  onfocus={() => { if (viewMode === picker && pendingStart && !unit.disabled) hoverIso = unit.key; }}
                  onclick={() => handleUnitClick(unit)}
                >
                  {unit.label}
                </button>
              {/each}
            </div>
          {:else if picker === 'week'}
            <div class="svadmin-date-picker__weekdays svadmin-date-picker__weekdays--week">
              <span>{copy.week}</span>
              {#each weekdays as weekday, idx (idx)}
                <span>{weekday}</span>
              {/each}
            </div>
            <div class="svadmin-date-range-panel__weeks">
              {#each pane.weeks as week (week.weekKey)}
                {@const weekDisabled = disabled || week.days.every((d) => d.disabled)}
                {@const rangeState = isDateInRange(week.weekKey, previewStart, previewEnd)}
                <div
                  class="svadmin-date-picker__week-row"
                  class:is-in-range={rangeState.inRange}
                  class:is-selected={rangeState.isStart || rangeState.isEnd}
                  data-week={week.weekKey}
                >
                  <button
                    type="button"
                    disabled={weekDisabled}
                    class="svadmin-date-picker__cell svadmin-date-picker__week-num"
                    onclick={() => handleDayClick(week.weekKey, weekDisabled)}
                  >{week.weekNumber}</button>
                  {#each week.days as day (day.iso)}
                    <button
                      type="button"
                      disabled={disabled || day.disabled}
                      class="svadmin-date-range-panel__day"
                      class:is-outside={day.outside}
                      class:is-in-range={rangeState.inRange}
                      class:is-selected={rangeState.isStart || rangeState.isEnd}
                      onmouseenter={() => { if (pendingStart && !weekDisabled) hoverIso = week.weekKey; }}
                      onclick={() => handleDayClick(week.weekKey, weekDisabled)}
                    ><span>{day.day}</span></button>
                  {/each}
                </div>
              {/each}
            </div>
          {:else}
            <div class="svadmin-date-range-panel__weekdays">
              {#each weekdays as weekday, idx (idx)}
                <span>{weekday}</span>
              {/each}
            </div>

            <div class="svadmin-date-range-panel__days">
              {#each pane.days as day (day.iso)}
                {@const rangeState = day.outside ? { inRange: false, isStart: false, isEnd: false } : isDateInRange(day.iso, previewStart, previewEnd)}
                <button
                  type="button"
                  disabled={disabled || day.disabled}
                  aria-pressed={rangeState.isStart || rangeState.isEnd}
                  data-iso={day.iso}
                  data-in-range={rangeState.inRange ? 'true' : undefined}
                  data-hover-preview={isHoverPreviewActive && rangeState.inRange ? 'true' : undefined}
                  data-preset-preview={isPresetHoverActive && rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day"
                  class:is-outside={day.outside}
                  class:is-today={day.today && !day.outside}
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={isHoverPreviewActive && rangeState.inRange}
                  class:is-selected={rangeState.isStart || rangeState.isEnd}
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
                    <span>{day.day}</span>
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

<style>
  .svadmin-date-range-panel {
    display: flex;
    background: var(--popover);
    color: var(--popover-foreground);
  }
  .svadmin-date-range-panel__presets {
    display: flex;
    flex-direction: column;
    gap: var(--svadmin-space-1, 0.25rem);
    min-width: 7.5rem;
    padding: var(--svadmin-space-2, 0.5rem);
    border-inline-end: 1px solid var(--border);
  }
  .svadmin-date-range-panel__preset {
    padding: 0.375rem 0.5rem;
    border: 0;
    border-radius: var(--border-radius-small, 2px);
    background: transparent;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-date-range-panel__preset:hover:not(:disabled) {
    background: var(--muted);
  }
  .svadmin-date-range-panel__preset:disabled {
    color: var(--svadmin-text-4, var(--muted-foreground));
    cursor: not-allowed;
  }
  .svadmin-date-range-panel__main {
    display: flex;
    flex-direction: column;
  }
  .svadmin-date-range-panel__calendars {
    display: flex;
    flex-wrap: wrap;
    gap: var(--svadmin-space-3, 0.75rem);
    padding: var(--svadmin-space-2, 0.5rem);
  }
  .svadmin-date-range-panel__pane {
    width: 15.5rem;
  }
  .svadmin-date-range-panel__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--svadmin-space-2, 0.5rem);
  }
  .svadmin-date-range-panel__weekdays,
  .svadmin-date-range-panel__days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .svadmin-date-range-panel__weekdays span {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 1.75rem;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption, 0.75rem);
    font-weight: 500;
  }
  .svadmin-date-range-panel__day {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 2rem;
    border: 0;
    background: transparent;
    color: var(--foreground);
    font: inherit;
    font-size: var(--svadmin-text-body);
    cursor: pointer;
  }
  .svadmin-date-range-panel__day > span {
    display: inline-grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 999px;
  }
  .svadmin-date-range-panel__day.is-outside {
    color: var(--svadmin-text-4, var(--muted-foreground));
  }
  .svadmin-date-range-panel__day.is-in-range {
    background: var(--accent);
  }
  .svadmin-date-range-panel__day.is-in-hover-range {
    background: color-mix(in oklch, var(--primary) 14%, transparent);
    border-radius: 0;
  }
  .svadmin-date-range-panel__day.is-selected > span {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .svadmin-date-range-panel__day.is-today:not(.is-selected) > span {
    box-shadow: inset 0 0 0 1px var(--primary);
  }
  .svadmin-date-range-panel__day:hover:not(:disabled):not(.is-selected) > span {
    background: var(--muted);
  }
  .svadmin-date-range-panel__day:disabled {
    color: var(--svadmin-text-4, var(--muted-foreground));
    cursor: not-allowed;
  }
</style>
