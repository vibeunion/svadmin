<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import {
    civilDateTimeToInstant,
    formatCivilDateTime,
    parseDateTimeInstant,
    type DateTimeDisambiguation,
    type DateTimeValueMode,
  } from '@svadmin/core/date-time';
  import type { DateTimeInputMode } from './DateTimeInput.svelte';
  import type { DateRangeInputValue, DateRangePreset } from './DateRangeInput.svelte';
  import { Button } from './ui/button/index.js';
  import { componentText, monthLabel } from './component-messages.js';
  import {
    addMonths,
    buildCalendarDays,
    buildCalendarWeeks,
    isDateInRange,
    normalizeDateRange,
    pad2,
    weekdayLabelsFromStart,
  } from './date-picker-utils.js';
  import { isTimeStringDisabled, type DisabledTimeConfig } from './time-picker-utils.js';

  interface Props {
    value: DateRangeInputValue | null | undefined;
    mode: DateTimeInputMode;
    valueMode: DateTimeValueMode;
    timeZone?: string | undefined;
    disambiguation?: DateTimeDisambiguation | undefined;
    min?: string | undefined;
    max?: string | undefined;
    disabledDate?: ((date: string) => boolean) | undefined;
    presets?: DateRangePreset[] | undefined;
    presetAllowed: (preset: DateRangePreset) => boolean;
    showTime?: boolean | undefined;
    picker?: 'date' | 'week' | 'month' | 'quarter' | 'year' | undefined;
    allowEmpty?: boolean | [boolean, boolean] | undefined;
    needConfirm?: boolean | undefined;
    cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]> | undefined;
    disabledTime?: ((which: 'start' | 'end') => DisabledTimeConfig) | undefined;
    locale: string;
    allowClear?: boolean | undefined;
    disabled?: boolean | undefined;
    shortcutsPosition?: 'left' | 'right' | 'bottom' | undefined;
    dayStartOfWeek?: 0 | 1 | undefined;
    extra?: Snippet | undefined;
    onapply: (next: DateRangeInputValue) => void;
    onclear: () => void;
  }

  let {
    value,
    mode,
    valueMode,
    timeZone,
    disambiguation = 'reject',
    min,
    max,
    disabledDate,
    presets = [],
    presetAllowed,
    showTime = false,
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
    extra,
    onapply,
    onclear,
  }: Props = $props();

  const i18n = useTranslation();
  const withTime = $derived(showTime || mode === 'datetime');
  const requiresConfirm = $derived(withTime || needConfirm);
  const allowEmptyStart = $derived(Array.isArray(allowEmpty) ? allowEmpty[0] : allowEmpty);
  const allowEmptyEnd = $derived(Array.isArray(allowEmpty) ? allowEmpty[1] : allowEmpty);
  const instantMode = $derived(valueMode === 'instant');
  const weekdays = $derived(weekdayLabelsFromStart(locale, dayStartOfWeek));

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

  function extractCivilParts(raw: string | null | undefined): { date: string | null; time: string } {
    if (!raw) return { date: null, time: '00:00' };
    let civil = raw;
    if (instantMode && timeZone) {
      const instant = parseDateTimeInstant(raw);
      civil = instant ? (formatCivilDateTime(instant, timeZone) ?? raw) : raw;
    }
    const [datePart, timePart] = civil.split('T');
    const validUnit = datePart && (
      /^\d{4}-\d{2}-\d{2}$/.test(datePart) ||
      /^\d{4}-\d{2}$/.test(datePart) ||
      /^\d{4}-Q[1-4]$/.test(datePart) ||
      /^\d{4}-W\d{2}$/.test(datePart) ||
      /^\d{4}$/.test(datePart)
    );
    return {
      date: validUnit ? datePart : null,
      time: timePart ? timePart.slice(0, 5) : '00:00',
    };
  }

  function initialLeftMonth(): Date {
    const startDate = extractCivilParts(value?.start).date;
    if (startDate) {
      const normalized = /^\d{4}$/.test(startDate) ? `${startDate}-01-01` : /^\d{4}-\d{2}$/.test(startDate) ? `${startDate}-01` : startDate;
      const parsed = new Date(`${normalized}T12:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
      }
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  let leftMonth = $state(untrack(() => initialLeftMonth()));
  const rightMonth = $derived.by(() => {
    if (picker === 'month' || picker === 'quarter') {
      return new Date(leftMonth.getFullYear() + 1, 0, 1);
    }
    if (picker === 'year') {
      return new Date(leftMonth.getFullYear() + 12, 0, 1);
    }
    return addMonths(leftMonth, 1);
  });

  let pendingStart = $state<string | null>(null);
  let hoverIso = $state<string | null>(null);
  let draftStartDate = $state<string | null>(untrack(() => extractCivilParts(value?.start).date));
  let draftEndDate = $state<string | null>(untrack(() => extractCivilParts(value?.end).date));
  let draftStartTime = $state(untrack(() => extractCivilParts(value?.start).time));
  let draftEndTime = $state(untrack(() => extractCivilParts(value?.end).time));

  $effect(() => {
    const startParts = extractCivilParts(value?.start);
    const endParts = extractCivilParts(value?.end);
    draftStartDate = startParts.date;
    draftEndDate = endParts.date;
    draftStartTime = startParts.time;
    draftEndTime = endParts.time;
    pendingStart = null;
    hoverIso = null;
  });

  const leftDays = $derived(
    buildCalendarDays(leftMonth.getFullYear(), leftMonth.getMonth(), { min, max, disabledDate, weekStartsOn: dayStartOfWeek }),
  );
  const rightDays = $derived(
    buildCalendarDays(rightMonth.getFullYear(), rightMonth.getMonth(), { min, max, disabledDate, weekStartsOn: dayStartOfWeek }),
  );
  const leftWeeks = $derived(
    buildCalendarWeeks(leftMonth.getFullYear(), leftMonth.getMonth(), { min, max, disabledDate, weekStartsOn: dayStartOfWeek }),
  );
  const rightWeeks = $derived(
    buildCalendarWeeks(rightMonth.getFullYear(), rightMonth.getMonth(), { min, max, disabledDate, weekStartsOn: dayStartOfWeek }),
  );

  function paneHeading(date: Date): string {
    if (picker === 'month' || picker === 'quarter') return String(date.getFullYear());
    if (picker === 'year') {
      const start = Math.floor(date.getFullYear() / 12) * 12;
      return `${start} – ${start + 11}`;
    }
    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
  }

  function moveMonths(delta: number): void {
    if (picker === 'month' || picker === 'quarter') {
      leftMonth = new Date(leftMonth.getFullYear() + delta, leftMonth.getMonth(), 1);
      return;
    }
    if (picker === 'year') {
      leftMonth = new Date(leftMonth.getFullYear() + delta * 12, leftMonth.getMonth(), 1);
      return;
    }
    leftMonth = addMonths(leftMonth, delta);
  }

  function moveYears(delta: number): void {
    const step = picker === 'year' ? delta * 12 : delta;
    leftMonth = new Date(leftMonth.getFullYear() + step, leftMonth.getMonth(), 1);
  }

  function isUnitDisabled(unitKey: string): boolean {
    if (disabled) return true;
    const minPrefix = min ? min.slice(0, unitKey.length) : undefined;
    const maxPrefix = max ? max.slice(0, unitKey.length) : undefined;
    if (minPrefix && unitKey < minPrefix) return true;
    if (maxPrefix && unitKey > maxPrefix) return true;
    return Boolean(disabledDate?.(unitKey));
  }

  function composeValue(dateIso: string, timeText: string): string | null {
    if (!withTime) return dateIso;
    const civil = `${dateIso}T${timeText || '00:00'}`;
    if (instantMode) {
      if (!timeZone) return null;
      const instant = civilDateTimeToInstant(civil, timeZone, disambiguation);
      return instant === undefined ? null : new Date(instant).toISOString();
    }
    return civil;
  }

  const startTimeDisabled = $derived(
    withTime && isTimeStringDisabled(draftStartTime, disabledTime?.('start')),
  );
  const endTimeDisabled = $derived(
    withTime && isTimeStringDisabled(draftEndTime, disabledTime?.('end')),
  );

  function commitDates(startIso: string | null, endIso: string | null): void {
    if (startTimeDisabled || endTimeDisabled) return;
    if (!startIso && !allowEmptyStart) return;
    if (!endIso && !allowEmptyEnd) return;
    const startVal = startIso ? composeValue(startIso, draftStartTime) : null;
    const endVal = endIso ? composeValue(endIso, draftEndTime) : null;
    if ((startIso && startVal === null) || (endIso && endVal === null)) return;
    onapply({ start: startVal, end: endVal });
  }

  function handleDayClick(iso: string, isDisabled: boolean): void {
    if (disabled || isDisabled) return;
    if (pendingStart === null) {
      pendingStart = iso;
      hoverIso = iso;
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

  const previewStart = $derived(pendingStart ?? draftStartDate);
  const previewEnd = $derived(pendingStart ? (hoverIso ?? pendingStart) : draftEndDate);
</script>

<div class="svadmin-date-range-panel" class:flex-row-reverse={shortcutsPosition === 'right'} lang={locale}>
  {#if presets.length > 0 && (shortcutsPosition === 'left' || shortcutsPosition === 'right')}
    <aside class="svadmin-date-range-panel__presets" aria-label={copy.presets}>
      {#each presets as preset, index (index)}
        {@const allowed = presetAllowed(preset)}
        <button
          type="button"
          class="svadmin-date-range-panel__preset"
          disabled={disabled || !allowed}
          onclick={() => {
            if (!disabled && allowed) onapply({ ...preset.value });
          }}
        >
          {preset.label}
        </button>
      {/each}
    </aside>
  {/if}

  <div class="svadmin-date-range-panel__main">
    <div class="svadmin-date-range-panel__calendars">
      {#each [
        { key: 'left', heading: paneHeading(leftMonth), days: leftDays, weeks: leftWeeks, nav: -1 },
        { key: 'right', heading: paneHeading(rightMonth), days: rightDays, weeks: rightWeeks, nav: 1 },
      ] as pane (pane.key)}
        <div class="svadmin-date-range-panel__pane" data-pane={pane.key}>
          <div class="svadmin-date-range-panel__header">
            {#if pane.key === 'left'}
              <div class="flex items-center">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={componentText(i18n, locale, 'datePicker.previousYear')} onclick={() => moveYears(-1)}>
                  <ChevronsLeft size={14} />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previous} onclick={() => moveMonths(-1)}>
                  <ChevronLeft size={16} />
                </Button>
              </div>
            {:else}
              <span class="w-7"></span>
            {/if}
            <span class="text-sm font-medium" title={monthLabel(locale, pane.key === 'left' ? leftMonth.getFullYear() : rightMonth.getFullYear(), (pane.key === 'left' ? leftMonth : rightMonth).getMonth())}>{pane.heading}</span>
            {#if pane.key === 'right'}
              <div class="flex items-center">
                <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.next} onclick={() => moveMonths(1)}>
                  <ChevronRight size={16} />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label={componentText(i18n, locale, 'datePicker.nextYear')} onclick={() => moveYears(1)}>
                  <ChevronsRight size={14} />
                </Button>
              </div>
            {:else}
              <span class="w-7"></span>
            {/if}
          </div>

          {#if picker === 'month' || picker === 'quarter' || picker === 'year'}
            {@const baseYear = pane.key === 'left' ? leftMonth.getFullYear() : rightMonth.getFullYear()}
            {@const unitKeys = picker === 'year'
              ? Array.from({ length: 12 }, (_, idx) => String(Math.floor(baseYear / 12) * 12 + idx))
              : picker === 'quarter'
                ? Array.from({ length: 4 }, (_, idx) => `${baseYear}-Q${idx + 1}`)
                : Array.from({ length: 12 }, (_, idx) => `${baseYear}-${pad2(idx + 1)}`)}
            <div class="grid grid-cols-3 gap-1 py-1" data-range-picker-mode={picker}>
              {#each unitKeys as unitKey (unitKey)}
                {@const unitDisabled = isUnitDisabled(unitKey)}
                {@const rangeState = isDateInRange(unitKey, previewStart, previewEnd)}
                <button
                  type="button"
                  disabled={unitDisabled}
                  data-in-range={rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day rounded px-1 py-2 text-xs"
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={Boolean(pendingStart && rangeState.inRange)}
                  class:is-selected={rangeState.isStart || rangeState.isEnd}
                  onmouseenter={() => { if (pendingStart && !unitDisabled) hoverIso = unitKey; }}
                  onfocus={() => { if (pendingStart && !unitDisabled) hoverIso = unitKey; }}
                  onclick={() => handleDayClick(unitKey, unitDisabled)}
                >
                  {unitKey}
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
                  data-hover-preview={pendingStart && rangeState.inRange ? 'true' : undefined}
                  data-range-edge={rangeState.isStart ? 'start' : rangeState.isEnd ? 'end' : undefined}
                  class="svadmin-date-range-panel__day"
                  class:is-outside={day.outside}
                  class:is-today={day.today && !day.outside}
                  class:is-in-range={rangeState.inRange}
                  class:is-in-hover-range={Boolean(pendingStart && rangeState.inRange)}
                  class:is-selected={rangeState.isStart || rangeState.isEnd}
                  onmouseenter={() => {
                    if (pendingStart && !day.outside) hoverIso = day.iso;
                  }}
                  onfocus={() => {
                    if (pendingStart && !day.outside) hoverIso = day.iso;
                  }}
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
          <Button type="button" variant="ghost" size="sm" disabled={disabled || !allowed} onclick={() => { if (!disabled && allowed) onapply({ ...preset.value }); }}>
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

    {#if requiresConfirm || (allowClear && (value?.start || value?.end) && !disabled)}
      <div class="svadmin-date-range-panel__footer">
        {#if withTime}
          <div class="svadmin-date-range-panel__times flex flex-wrap gap-3">
            <label class="svadmin-date-range-panel__time-field">
              <span>{copy.startTime}</span>
              <input
                type="time"
                bind:value={draftStartTime}
                {disabled}
                aria-invalid={startTimeDisabled || undefined}
                data-time-disabled={startTimeDisabled ? 'true' : undefined}
                data-range-time="start"
                class="svadmin-date-range-panel__time-input"
              />
            </label>
            <label class="svadmin-date-range-panel__time-field">
              <span>{copy.endTime}</span>
              <input
                type="time"
                bind:value={draftEndTime}
                {disabled}
                aria-invalid={endTimeDisabled || undefined}
                data-time-disabled={endTimeDisabled ? 'true' : undefined}
                data-range-time="end"
                class="svadmin-date-range-panel__time-input"
              />
            </label>
            <div class="grid grid-cols-2 gap-2 pt-1" data-range-time-panels>
              <TimePickerPanel hideFooter showSecond={false} {locale} value={draftStartTime} onchange={(t) => { draftStartTime = t; }} />
              <TimePickerPanel hideFooter showSecond={false} {locale} value={draftEndTime} onchange={(t) => { draftEndTime = t; }} />
            </div>
          </div>
        {/if}
        <div class="svadmin-date-range-panel__actions">
          {#if allowClear && (value?.start || value?.end) && !disabled}
            <Button type="button" variant="ghost" size="sm" onclick={onclear}>{copy.clear}</Button>
          {/if}
          {#if requiresConfirm}
            <Button
              type="button"
              size="sm"
              disabled={disabled || (!draftStartDate && !allowEmptyStart) || (!draftEndDate && !allowEmptyEnd) || startTimeDisabled || endTimeDisabled}
              onclick={handleConfirm}
            >
              {copy.confirm}
            </Button>
          {/if}
        </div>
      </div>
    {/if}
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
    color: var(--muted-foreground);
    cursor: not-allowed;
    opacity: 0.6;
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
    color: var(--muted-foreground);
    opacity: 0.45;
  }
  .svadmin-date-range-panel__day.is-in-range {
    background: var(--accent);
  }
  .svadmin-date-range-panel__day.is-in-hover-range {
    background: color-mix(in oklch, var(--primary) 14%, transparent);
    border-radius: 0;
  }
  .svadmin-date-range-panel__time-input[aria-invalid='true'] {
    border-color: var(--destructive);
    color: var(--destructive);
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
    color: var(--muted-foreground);
    opacity: 0.45;
    cursor: not-allowed;
  }
  .svadmin-date-range-panel__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--svadmin-space-2, 0.5rem);
    padding: var(--svadmin-space-2, 0.5rem) var(--svadmin-space-3, 0.75rem);
    border-top: 1px solid var(--border);
  }
  .svadmin-date-range-panel__times {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-3, 0.75rem);
  }
  .svadmin-date-range-panel__time-field {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    font-size: var(--svadmin-text-caption, 0.75rem);
    color: var(--muted-foreground);
  }
  .svadmin-date-range-panel__time-input {
    height: var(--svadmin-control-h-sm, 1.75rem);
    padding: 0 0.375rem;
    border: 1px solid var(--border);
    border-radius: var(--border-radius-small, 2px);
    background: var(--card);
    color: var(--foreground);
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-date-range-panel__actions {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-1, 0.25rem);
    margin-inline-start: auto;
  }
</style>
