<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { getDefaultWeekStartsOn } from './date-picker-utils.js';

  export interface CalendarEvent {
    id: string;
    date: string;
    label: string;
    tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  }

  interface Props {
    value?: string;
    defaultValue?: string;
    events?: CalendarEvent[];
    locale?: string;
    weekStartsOn?: 0 | 1 | 6;
    min?: string;
    max?: string;
    card?: boolean;
    panel?: boolean;
    mode?: 'month' | 'year';
    showModeSwitch?: boolean;
    disabledDate?: (date: Date, iso: string) => boolean;
    showTodayButton?: boolean;
    headerType?: 'button' | 'select';
    disabled?: boolean;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Calendar'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Calendar'>> | undefined;
    style?: string;
    class?: string;
    dateCellRender?: Snippet<[{ date: Date; iso: string; events: CalendarEvent[]; selected: boolean; today: boolean; outside: boolean }]>;
    monthCellRender?: Snippet<[{ year: number; month: number; events: CalendarEvent[] }]>;
    headerRender?: Snippet<[{ value: string; viewYear: number; viewMonth: number; mode: 'month' | 'year'; onChange: (date: Date) => void; onTypeChange: (nextMode: 'month' | 'year') => void }]>;
    onPanelChange?: ((date: string, mode: 'month' | 'year') => void) | undefined;
    onchange?: (value: string) => void;
    onChange?: (value: string) => void;
  }

  let {
    value = $bindable(''),
    defaultValue,
    events = [],
    locale,
    weekStartsOn,
    min,
    max,
    card = false,
    panel,
    mode = $bindable<'month' | 'year'>('month'),
    showModeSwitch = true,
    disabledDate,
    showTodayButton = true,
    headerType = 'button',
    disabled: disabledProp,
    classNames,
    styles,
    style,
    class: className = '',
    dateCellRender,
    monthCellRender,
    headerRender,
    onPanelChange,
    onchange,
    onChange,
  }: Props = $props();

  const isCard = $derived(panel ?? card);
  const initial = untrack(() => {
    const target = value || defaultValue;
    return target ? new Date(`${target}T12:00:00`) : new Date();
  });
  let viewYear = $state(initial.getFullYear());
  let viewMonth = $state(initial.getMonth());

  let initialCalendarSync = false;
  $effect.pre(() => {
    if (!initialCalendarSync) {
      initialCalendarSync = true;
      if (defaultValue && !value) {
        value = defaultValue;
      }
    }
  });

  const config = useComponentConfig();
  const i18n = useTranslation();
  const provided = hasComponentConfig();
  const disabled = $derived(disabledProp ?? config.componentDisabled ?? false);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Calendar', props: { card: isCard, mode, headerType, disabled }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  // 显式 locale 仍优先。未传入时与 DatePicker 共用 ConfigProvider / i18n 解析。
  const activeLocale = $derived(resolveComponentLocale({
    explicit: locale,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function calendarLocalizedText(key: string, enFallback: string, zhFallback: string): string {
    const overridden = config.localeMessages?.[key];
    if (overridden !== undefined) return overridden;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : key;
    if (translated !== key) return translated;
    return normalizedTarget.startsWith('zh') ? zhFallback : enFallback;
  }

  const copy = $derived({
    previousMonth: componentText(i18n, activeLocale, 'datePicker.previousMonth'),
    nextMonth: componentText(i18n, activeLocale, 'datePicker.nextMonth'),
    previousYear: componentText(i18n, activeLocale, 'datePicker.previousYear'),
    nextYear: componentText(i18n, activeLocale, 'datePicker.nextYear'),
    yearSelectLabel: componentText(i18n, activeLocale, 'calendar.year', config.localeMessages),
    monthSelectLabel: componentText(i18n, activeLocale, 'calendar.month', config.localeMessages),
    calendarDates: componentText(i18n, activeLocale, 'datePicker.calendarDates'),
    todayLabel: calendarLocalizedText('calendar.today', 'Today', '今天'),
    monthModeLabel: calendarLocalizedText('calendar.month', 'Month', '月'),
    yearModeLabel: calendarLocalizedText('calendar.year', 'Year', '年'),
  });

  const weekdays = $derived.by(() => {
    const startDay = weekStartsOn ?? getDefaultWeekStartsOn(activeLocale);
    const format = new Intl.DateTimeFormat(activeLocale, { weekday: 'short' });
    return Array.from({ length: 7 }, (_, index) => format.format(new Date(2024, 0, 7 + ((index + startDay) % 7), 12)));
  });

  const title = $derived(new Intl.DateTimeFormat(activeLocale, { month: 'long', year: 'numeric' }).format(new Date(viewYear, viewMonth, 1, 12)));

  const days = $derived.by(() => {
    const startDay = weekStartsOn ?? getDefaultWeekStartsOn(activeLocale);
    const first = new Date(viewYear, viewMonth, 1);
    const offset = (first.getDay() - startDay + 7) % 7;
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(viewYear, viewMonth, 1 - offset + index);
      const iso = toIso(date);
      return {
        date,
        iso,
        day: date.getDate(),
        outside: date.getMonth() !== viewMonth,
        today: iso === toIso(new Date()),
        selected: iso === value,
        events: events.filter((event) => event.date === iso),
        disabled: disabled || Boolean(min && iso < min) || Boolean(max && iso > max) || Boolean(disabledDate?.(date, iso)),
      };
    });
  });

  function toIso(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  const months = $derived.by(() => {
    const format = new Intl.DateTimeFormat(activeLocale, { month: 'short' });
    return Array.from({ length: 12 }, (_, monthIndex) => {
      const monthPrefix = `${viewYear}-${String(monthIndex + 1).padStart(2, '0')}-`;
      return {
        index: monthIndex,
        label: format.format(new Date(viewYear, monthIndex, 1, 12)),
        active: monthIndex === viewMonth,
        events: events.filter((event) => event.date.startsWith(monthPrefix)),
      };
    });
  });

  function emitPanelChange(nextMode: 'month' | 'year' = mode): void {
    const panelDate = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`;
    onPanelChange?.(panelDate, nextMode);
  }

  function move(delta: number): void {
    if (disabled) return;
    if (mode === 'year') {
      moveYear(delta);
      return;
    }
    const next = new Date(viewYear, viewMonth + delta, 1);
    viewYear = next.getFullYear();
    viewMonth = next.getMonth();
    emitPanelChange();
  }

  function moveYear(delta: number): void {
    if (disabled) return;
    viewYear += delta;
    emitPanelChange();
  }

  function setMode(nextMode: 'month' | 'year'): void {
    if (mode === nextMode) return;
    mode = nextMode;
    emitPanelChange(nextMode);
  }

  function selectMonth(monthIndex: number): void {
    viewMonth = monthIndex;
    setMode('month');
  }

  function applyHeaderDate(nextDate: Date): void {
    viewYear = nextDate.getFullYear();
    viewMonth = nextDate.getMonth();
    emitPanelChange();
  }

  function onGridKeydown(event: KeyboardEvent): void {
    if (!(event.currentTarget instanceof HTMLElement) || !(event.target instanceof HTMLElement)) return;
    const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)')];
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    if (index < 0) return;
    const isRtl = isRtlDirection(event.currentTarget, config.direction);
    const delta = event.key === 'ArrowLeft'
      ? (isRtl ? 1 : -1)
      : event.key === 'ArrowRight'
        ? (isRtl ? -1 : 1)
        : event.key === 'ArrowUp'
          ? -7
          : event.key === 'ArrowDown'
            ? 7
            : 0;
    if (delta !== 0) {
      event.preventDefault();
      buttons[Math.max(0, Math.min(index + delta, buttons.length - 1))]?.focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      buttons[event.key === 'Home' ? 0 : buttons.length - 1]?.focus();
    }
  }

  function select(iso: string, isDisabled: boolean): void {
    if (isDisabled) return;
    value = iso;
    onchange?.(iso);
    onChange?.(iso);
  }

  function jumpToToday(): void {
    const now = new Date();
    viewYear = now.getFullYear();
    viewMonth = now.getMonth();
    const todayIso = toIso(now);
    const todayDisabled = disabled || Boolean(min && todayIso < min) || Boolean(max && todayIso > max) || Boolean(disabledDate?.(now, todayIso));
    if (!todayDisabled) {
      select(todayIso, false);
    }
    emitPanelChange();
  }

  const selectYears = $derived(Array.from({ length: 21 }, (_, idx) => viewYear - 10 + idx));
  const selectMonths = $derived.by(() => {
    const fmt = new Intl.DateTimeFormat(activeLocale, { month: 'short' });
    return Array.from({ length: 12 }, (_, idx) => ({
      index: idx,
      label: fmt.format(new Date(viewYear, idx, 1, 12)),
    }));
  });
</script>

<section
  class={cn('svadmin-calendar', isCard && 'svadmin-calendar--card', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-card={isCard}
  aria-label={title}
>
  <header class={cn("svadmin-calendar__header", slotMap.classes.header)} style={slotMap.styles.header}>
    {#if headerRender}
      {@render headerRender({
        value: `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-01`,
        viewYear,
        viewMonth,
        mode,
        onChange: applyHeaderDate,
        onTypeChange: setMode,
      })}
    {:else}
      <div class="svadmin-calendar__nav">
        <button type="button" {disabled} aria-label={copy.previousYear} onclick={() => moveYear(-1)}><ChevronsLeft size={12} class="rtl:rotate-180" /></button>
        <button type="button" {disabled} aria-label={copy.previousMonth} onclick={() => move(-1)}><ChevronLeft size={12} class="rtl:rotate-180" /></button>
      </div>
      {#if headerType === 'select'}
        <div class="flex flex-1 items-center justify-center gap-1" data-calendar-header-select>
          <select
            aria-label={copy.yearSelectLabel}
            {disabled}
            class="h-6 rounded-[2px] border border-border bg-card px-1 text-xs disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]"
            value={String(viewYear)}
            onchange={(e) => {
              viewYear = Number((e.currentTarget as HTMLSelectElement).value);
              emitPanelChange();
            }}
          >
            {#each selectYears as yr (yr)}
              <option value={String(yr)}>{yr}</option>
            {/each}
          </select>
          <select
            aria-label={copy.monthSelectLabel}
            {disabled}
            class="h-6 rounded-[2px] border border-border bg-card px-1 text-xs disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]"
            value={String(viewMonth)}
            onchange={(e) => {
              viewMonth = Number((e.currentTarget as HTMLSelectElement).value);
              emitPanelChange();
            }}
          >
            {#each selectMonths as m (m.index)}
              <option value={String(m.index)}>{m.label}</option>
            {/each}
          </select>
        </div>
      {:else}
        <strong>{mode === 'year' ? String(viewYear) : title}</strong>
      {/if}
      {#if showTodayButton}
        <button
          type="button"
          class="svadmin-calendar__mode rounded border border-border px-1.5 py-0.5 text-xs hover:bg-muted"
          data-calendar-today
          onclick={jumpToToday}
        >
          {copy.todayLabel}
        </button>
      {/if}
      {#if showModeSwitch}
        <div class="svadmin-calendar__modes" role="group" aria-label={title}>
          <button type="button" class="svadmin-calendar__mode" data-calendar-mode="month" data-active={mode === 'month'} aria-pressed={mode === 'month'} onclick={() => setMode('month')}>{copy.monthModeLabel}</button>
          <button type="button" class="svadmin-calendar__mode" data-calendar-mode="year" data-active={mode === 'year'} aria-pressed={mode === 'year'} onclick={() => setMode('year')}>{copy.yearModeLabel}</button>
        </div>
      {/if}
      <div class="svadmin-calendar__nav">
        <button type="button" {disabled} aria-label={copy.nextMonth} onclick={() => move(1)}><ChevronRight size={12} class="rtl:rotate-180" /></button>
        <button type="button" {disabled} aria-label={copy.nextYear} onclick={() => moveYear(1)}><ChevronsRight size={12} class="rtl:rotate-180" /></button>
      </div>
    {/if}
  </header>
  <div class="svadmin-calendar__body">
  {#if mode === 'year'}
    <div class="svadmin-calendar__months" role="group" aria-label={String(viewYear)}>
      {#each months as item (item.index)}
        <button
          type="button"
          class="svadmin-calendar__month"
          class:is-selected={item.active}
          {disabled}
          aria-pressed={item.active}
          onclick={() => selectMonth(item.index)}
        >
          {#if monthCellRender}
            {@render monthCellRender({ year: viewYear, month: item.index, events: item.events })}
          {:else}
            <span>{item.label}</span>
            {#if item.events.length > 0}
              {#if !isCard}
                <div class="svadmin-calendar__event-list">
                  {#each item.events.slice(0, 3) as event (event.id)}
                    <span class="svadmin-calendar__event-label" data-tone={event.tone ?? 'neutral'}>
                      <i aria-hidden="true"></i>
                      <span>{event.label}</span>
                    </span>
                  {/each}
                  {#if item.events.length > 3}
                    <span class="svadmin-calendar__event-more">+{item.events.length - 3}</span>
                  {/if}
                </div>
              {:else}
                <span class="svadmin-calendar__events" aria-hidden="true">
                  {#each item.events.slice(0, 3) as event (event.id)}<i data-tone={event.tone ?? 'neutral'}></i>{/each}
                </span>
              {/if}
            {/if}
          {/if}
        </button>
      {/each}
    </div>
  {:else}
  <div class="svadmin-calendar__weekdays" aria-hidden="true">
    {#each weekdays as weekday (weekday)}<span>{weekday}</span>{/each}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div class={cn("svadmin-calendar__grid", slotMap.classes.grid)} style={slotMap.styles.grid} role="group" aria-label={copy.calendarDates} onkeydown={onGridKeydown}>
    {#each days as day (day.iso)}
      <button
        type="button"
        class={cn("svadmin-calendar__day", slotMap.classes.cell, slotMap.classes.day)}
        style={slotMap.styles.day ?? slotMap.styles.cell}
        class:is-outside={day.outside}
        class:is-today={day.today}
        class:is-selected={day.selected}
        disabled={day.disabled}
        aria-label={day.iso}
        aria-pressed={day.selected}
        onclick={() => select(day.iso, day.disabled)}
      >
        <span class="svadmin-calendar__date">{day.day}</span>
        {#if dateCellRender}
          {@render dateCellRender({ date: day.date, iso: day.iso, events: day.events, selected: day.selected, today: day.today, outside: day.outside })}
        {:else if day.events.length > 0}
          {#if !isCard}
            <div class="svadmin-calendar__event-list">
              {#each day.events.slice(0, 3) as event (event.id)}
                <span class="svadmin-calendar__event-label" data-tone={event.tone ?? 'neutral'}>
                  <i aria-hidden="true"></i>
                  <span>{event.label}</span>
                </span>
              {/each}
              {#if day.events.length > 3}
                <span class="svadmin-calendar__event-more">+{day.events.length - 3}</span>
              {/if}
            </div>
          {:else}
            <span class="svadmin-calendar__events" aria-hidden="true">
              {#each day.events.slice(0, 3) as event (event.id)}<i data-tone={event.tone ?? 'neutral'}></i>{/each}
            </span>
          {/if}
        {/if}
      </button>
    {/each}
  </div>
  {/if}
  </div>
</section>

<style>
  /* Card mode follows the official panel: 265px, 8/16 header, 14/16 body, 24px circles. */
  .svadmin-calendar { display: grid; min-width: 0; color: var(--foreground); }
  .svadmin-calendar:not(.svadmin-calendar--card) {
    width: 100%;
    border: 1px solid var(--border);
    border-radius: var(--border-radius-small, 2px);
    background: var(--card);
  }
  .svadmin-calendar--card {
    width: min(100%, 16.5625rem);
    border: 1px solid var(--border);
    border-radius: var(--border-radius-small, 2px);
    background: var(--card);
  }
  .svadmin-calendar__header {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    padding: 8px 16px;
  }
  .svadmin-calendar--card .svadmin-calendar__header { border-bottom: 1px solid var(--border); }
  .svadmin-calendar__header strong {
    flex: 1;
    min-width: 0;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    line-height: 1;
    text-align: center;
  }
  .svadmin-calendar__nav { display: flex; gap: 2px; }
  .svadmin-calendar__nav button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    border: 0;
    border-radius: 999px;
    background: var(--card);
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-calendar__nav button:hover:not(:disabled) { background: var(--svadmin-fill-3, var(--border)); }
  .svadmin-calendar__nav button:disabled { cursor: not-allowed; color: var(--svadmin-text-4); opacity: 1; }
  .svadmin-calendar__modes { display: inline-flex; border: 1px solid var(--border); border-radius: var(--border-radius-small, 2px); overflow: hidden; }
  .svadmin-calendar__mode {
    border: 0;
    background: transparent;
    color: var(--muted-foreground);
    padding: 2px 6px;
    font-size: var(--svadmin-text-caption);
    cursor: pointer;
  }
  .svadmin-calendar__mode[data-active='true'] {
    background: var(--primary-light-1, var(--accent));
    color: var(--primary);
    font-weight: 600;
  }
  .svadmin-calendar__months { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .svadmin-calendar__month {
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 4px;
    min-height: 44px;
    border: 1px solid transparent;
    border-radius: var(--border-radius-small, 2px);
    background: transparent;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    cursor: pointer;
  }
  .svadmin-calendar__month:hover:not(:disabled) { background: var(--primary-light-1, var(--accent)); color: var(--primary); }
  .svadmin-calendar__month.is-selected { background: var(--primary); color: var(--primary-foreground); }
  .svadmin-calendar__nav button:focus-visible,
  .svadmin-calendar__mode:focus-visible,
  .svadmin-calendar__month:focus-visible,
  .svadmin-calendar__day:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-calendar__body { display: grid; padding: 14px 16px; }
  .svadmin-calendar__weekdays, .svadmin-calendar__grid { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .svadmin-calendar__weekdays span {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
    font-weight: 400;
    line-height: 1;
    text-align: center;
  }
  .svadmin-calendar__day {
    position: relative;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2px;
    min-height: 32px;
    padding: 2px 0 6px;
    border: 0;
    background: transparent;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-calendar__date {
    display: inline-grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    border-radius: 999px;
    line-height: 1;
  }
  .svadmin-calendar__day:hover:not(:disabled):not(.is-selected) .svadmin-calendar__date {
    background: var(--primary-light-1, var(--accent));
    color: var(--primary);
  }
  .svadmin-calendar__day.is-outside { color: var(--svadmin-text-4); }
  .svadmin-calendar__day.is-outside .svadmin-calendar__date { color: var(--svadmin-text-4); }
  .svadmin-calendar__day.is-today::after {
    content: '';
    position: absolute;
    bottom: 0;
    inset-inline-start: 50%;
    width: 4px;
    height: 4px;
    margin-inline-start: -2px;
    border-radius: 999px;
    background: var(--primary);
  }
  .svadmin-calendar__day.is-selected .svadmin-calendar__date {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .svadmin-calendar__day:disabled {
    cursor: not-allowed;
    background: var(--svadmin-fill-1, var(--background));
    opacity: 1;
  }
  .svadmin-calendar__day:disabled .svadmin-calendar__date {
    background: transparent;
    color: var(--svadmin-text-4);
  }
  .svadmin-calendar__events { display: flex; gap: 2px; }
  .svadmin-calendar__events i { width: 4px; height: 4px; border-radius: 999px; background: var(--muted-foreground); }
  .svadmin-calendar__events i[data-tone='info'],
  .svadmin-calendar__event-label[data-tone='info'] i { background: var(--info); }
  .svadmin-calendar__events i[data-tone='success'],
  .svadmin-calendar__event-label[data-tone='success'] i { background: var(--success); }
  .svadmin-calendar__events i[data-tone='warning'],
  .svadmin-calendar__event-label[data-tone='warning'] i { background: var(--warning); }
  .svadmin-calendar__events i[data-tone='danger'],
  .svadmin-calendar__event-label[data-tone='danger'] i { background: var(--destructive); }

  /* Full-page calendar mode (card=false): tall bordered month/day cells with event labels */
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__header { border-bottom: 1px solid var(--border); }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__grid {
    border-top: 1px solid var(--border);
    border-inline-start: 1px solid var(--border);
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__day {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
    gap: var(--svadmin-space-1);
    min-height: 6rem;
    padding: var(--svadmin-space-2);
    border-inline-end: 1px solid var(--border);
    border-block-end: 1px solid var(--border);
    text-align: start;
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__day:hover:not(:disabled) {
    background: var(--svadmin-fill-1, var(--muted));
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__day.is-today::after {
    display: none;
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__day.is-today .svadmin-calendar__date {
    border: 1px solid var(--primary);
    color: var(--primary);
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__date {
    align-self: flex-end;
  }
  .svadmin-calendar:not(.svadmin-calendar--card) .svadmin-calendar__month {
    align-content: start;
    justify-items: stretch;
    min-height: 6rem;
    padding: var(--svadmin-space-2);
    border-color: var(--border);
    text-align: start;
  }
  .svadmin-calendar__event-list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    min-width: 0;
  }
  .svadmin-calendar__event-label {
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    padding: 1px 4px;
    border-radius: var(--border-radius-small, 2px);
    background: var(--svadmin-fill-2, var(--muted));
    color: var(--foreground);
    font-size: var(--svadmin-text-caption);
    font-weight: 400;
    line-height: 1.4;
    overflow: hidden;
  }
  .svadmin-calendar__event-label i {
    flex: 0 0 auto;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: var(--muted-foreground);
  }
  .svadmin-calendar__event-label span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .svadmin-calendar__event-more {
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption);
    padding-inline: 4px;
  }
</style>
