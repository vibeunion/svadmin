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
  class={cn(
    'svadmin-calendar grid min-w-0 rounded-[var(--border-radius-small,2px)] border border-border bg-card text-foreground',
    isCard ? 'svadmin-calendar--card w-[min(100%,16.5625rem)]' : 'w-full',
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
  data-card={isCard}
  aria-label={title}
>
  <header
    class={cn(
      'svadmin-calendar__header flex items-center gap-[var(--svadmin-space-1)] border-b border-border px-4 py-2',
      slotMap.classes.header,
    )}
    style={slotMap.styles.header}
  >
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
      <div class="svadmin-calendar__nav flex gap-0.5">
        <button
          type="button"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring enabled:hover:bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
          {disabled}
          aria-label={copy.previousYear}
          onclick={() => moveYear(-1)}
        ><ChevronsLeft size={12} class="rtl:rotate-180" /></button>
        <button
          type="button"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring enabled:hover:bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
          {disabled}
          aria-label={copy.previousMonth}
          onclick={() => move(-1)}
        ><ChevronLeft size={12} class="rtl:rotate-180" /></button>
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
        <strong class="min-w-0 flex-1 text-center text-[length:var(--svadmin-text-body)] leading-none font-medium text-foreground">{mode === 'year' ? String(viewYear) : title}</strong>
      {/if}
      {#if showTodayButton}
        <button
          type="button"
          class="svadmin-calendar__mode cursor-pointer rounded border border-border bg-transparent px-1.5 py-0.5 text-[length:var(--svadmin-text-caption)] text-muted-foreground hover:bg-muted focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
          data-calendar-today
          onclick={jumpToToday}
        >
          {copy.todayLabel}
        </button>
      {/if}
      {#if showModeSwitch}
        <div class="svadmin-calendar__modes inline-flex overflow-hidden rounded-[var(--border-radius-small,2px)] border border-border" role="group" aria-label={title}>
          <button
            type="button"
            class="svadmin-calendar__mode cursor-pointer border-0 bg-transparent px-1.5 py-0.5 text-[length:var(--svadmin-text-caption)] text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring data-[active=true]:bg-[var(--primary-light-1,var(--accent))] data-[active=true]:font-semibold data-[active=true]:text-primary"
            data-calendar-mode="month"
            data-active={mode === 'month'}
            aria-pressed={mode === 'month'}
            onclick={() => setMode('month')}
          >{copy.monthModeLabel}</button>
          <button
            type="button"
            class="svadmin-calendar__mode cursor-pointer border-0 bg-transparent px-1.5 py-0.5 text-[length:var(--svadmin-text-caption)] text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring data-[active=true]:bg-[var(--primary-light-1,var(--accent))] data-[active=true]:font-semibold data-[active=true]:text-primary"
            data-calendar-mode="year"
            data-active={mode === 'year'}
            aria-pressed={mode === 'year'}
            onclick={() => setMode('year')}
          >{copy.yearModeLabel}</button>
        </div>
      {/if}
      <div class="svadmin-calendar__nav flex gap-0.5">
        <button
          type="button"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring enabled:hover:bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
          {disabled}
          aria-label={copy.nextMonth}
          onclick={() => move(1)}
        ><ChevronRight size={12} class="rtl:rotate-180" /></button>
        <button
          type="button"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-full border-0 bg-card text-muted-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring enabled:hover:bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100"
          {disabled}
          aria-label={copy.nextYear}
          onclick={() => moveYear(1)}
        ><ChevronsRight size={12} class="rtl:rotate-180" /></button>
      </div>
    {/if}
  </header>
  <div class="svadmin-calendar__body grid px-4 py-3.5">
  {#if mode === 'year'}
    <div class="svadmin-calendar__months grid grid-cols-3 gap-2" role="group" aria-label={String(viewYear)}>
      {#each months as item (item.index)}
        <button
          type="button"
          class={cn(
            'svadmin-calendar__month grid cursor-pointer gap-1 rounded-[var(--border-radius-small,2px)] border text-[length:var(--svadmin-text-body)] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring',
            isCard
              ? 'min-h-[44px] content-center justify-items-center border-transparent'
              : 'min-h-24 content-start justify-items-stretch border-border p-[var(--svadmin-space-2)] text-start',
            item.active
              ? 'is-selected bg-primary text-primary-foreground'
              : 'bg-transparent text-foreground enabled:hover:bg-[var(--primary-light-1,var(--accent))] enabled:hover:text-primary',
          )}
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
                <div class="svadmin-calendar__event-list flex w-full min-w-0 flex-col gap-0.5">
                  {#each item.events.slice(0, 3) as event (event.id)}
                    <span class="svadmin-calendar__event-label inline-flex items-center gap-[var(--svadmin-space-1)] overflow-hidden rounded-[var(--border-radius-small,2px)] bg-[var(--svadmin-fill-2,var(--muted))] px-1 py-px text-[length:var(--svadmin-text-caption)] leading-[1.4] font-normal text-foreground" data-tone={event.tone ?? 'neutral'}>
                      <i
                        aria-hidden="true"
                        class={cn(
                          'size-1.5 shrink-0 rounded-full',
                          event.tone === 'info'
                            ? 'bg-info'
                            : event.tone === 'success'
                              ? 'bg-success'
                              : event.tone === 'warning'
                                ? 'bg-warning'
                                : event.tone === 'danger'
                                  ? 'bg-destructive'
                                  : 'bg-muted-foreground',
                        )}
                      ></i>
                      <span class="truncate">{event.label}</span>
                    </span>
                  {/each}
                  {#if item.events.length > 3}
                    <span class="svadmin-calendar__event-more px-1 text-[length:var(--svadmin-text-caption)] text-muted-foreground">+{item.events.length - 3}</span>
                  {/if}
                </div>
              {:else}
                <span class="svadmin-calendar__events flex gap-0.5" aria-hidden="true">
                  {#each item.events.slice(0, 3) as event (event.id)}<i
                    data-tone={event.tone ?? 'neutral'}
                    class={cn(
                      'size-1 rounded-full',
                      event.tone === 'info'
                        ? 'bg-info'
                        : event.tone === 'success'
                          ? 'bg-success'
                          : event.tone === 'warning'
                            ? 'bg-warning'
                            : event.tone === 'danger'
                              ? 'bg-destructive'
                              : 'bg-muted-foreground',
                    )}
                  ></i>{/each}
                </span>
              {/if}
            {/if}
          {/if}
        </button>
      {/each}
    </div>
  {:else}
  <div class="svadmin-calendar__weekdays grid grid-cols-7" aria-hidden="true">
    {#each weekdays as weekday (weekday)}<span class="flex h-8 items-center justify-center text-center text-[length:var(--svadmin-text-body)] leading-none font-normal text-muted-foreground">{weekday}</span>{/each}
  </div>
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    class={cn(
      'svadmin-calendar__grid grid grid-cols-7',
      !isCard && 'border-t border-s border-border',
      slotMap.classes.grid,
    )}
    style={slotMap.styles.grid}
    role="group"
    aria-label={copy.calendarDates}
    onkeydown={onGridKeydown}
  >
    {#each days as day (day.iso)}
      <button
        type="button"
        class={cn(
          'svadmin-calendar__day group/cal-day relative cursor-pointer bg-transparent text-[length:var(--svadmin-text-body)] font-medium text-foreground focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-1,var(--background))] disabled:opacity-100',
          isCard
            ? 'grid min-h-8 content-center justify-items-center gap-0.5 border-0 pt-0.5 pb-1.5'
            : 'flex min-h-24 flex-col items-stretch justify-start gap-[var(--svadmin-space-1)] border-e border-b border-border p-[var(--svadmin-space-2)] text-start enabled:hover:bg-[var(--svadmin-fill-1,var(--muted))]',
          day.outside && 'is-outside text-[var(--svadmin-text-4)]',
          day.today && 'is-today',
          day.today && isCard && 'after:absolute after:start-1/2 after:bottom-0 after:-ms-[2px] after:h-[4px] after:w-[4px] after:rounded-full after:bg-primary after:content-[""]',
          day.selected && 'is-selected',
          slotMap.classes.cell,
          slotMap.classes.day,
        )}
        style={slotMap.styles.day ?? slotMap.styles.cell}
        disabled={day.disabled}
        aria-label={day.iso}
        aria-pressed={day.selected}
        onclick={() => select(day.iso, day.disabled)}
      >
        <span
          class={cn(
            'svadmin-calendar__date inline-grid h-[24px] min-w-[24px] place-items-center rounded-full leading-none',
            !isCard && 'self-end',
            day.disabled
              ? 'bg-transparent text-[var(--svadmin-text-4)]'
              : day.selected
                ? 'bg-primary text-primary-foreground'
                : cn(
                    day.outside && 'text-[var(--svadmin-text-4)]',
                    day.today && !isCard && 'border border-primary text-primary',
                    isCard && 'group-hover/cal-day:bg-[var(--primary-light-1,var(--accent))] group-hover/cal-day:text-primary',
                  ),
          )}
        >{day.day}</span>
        {#if dateCellRender}
          {@render dateCellRender({ date: day.date, iso: day.iso, events: day.events, selected: day.selected, today: day.today, outside: day.outside })}
        {:else if day.events.length > 0}
          {#if !isCard}
            <div class="svadmin-calendar__event-list flex w-full min-w-0 flex-col gap-0.5">
              {#each day.events.slice(0, 3) as event (event.id)}
                <span class="svadmin-calendar__event-label inline-flex items-center gap-[var(--svadmin-space-1)] overflow-hidden rounded-[var(--border-radius-small,2px)] bg-[var(--svadmin-fill-2,var(--muted))] px-1 py-px text-[length:var(--svadmin-text-caption)] leading-[1.4] font-normal text-foreground" data-tone={event.tone ?? 'neutral'}>
                  <i
                    aria-hidden="true"
                    class={cn(
                      'size-1.5 shrink-0 rounded-full',
                      event.tone === 'info'
                        ? 'bg-info'
                        : event.tone === 'success'
                          ? 'bg-success'
                          : event.tone === 'warning'
                            ? 'bg-warning'
                            : event.tone === 'danger'
                              ? 'bg-destructive'
                              : 'bg-muted-foreground',
                    )}
                  ></i>
                  <span class="truncate">{event.label}</span>
                </span>
              {/each}
              {#if day.events.length > 3}
                <span class="svadmin-calendar__event-more px-1 text-[length:var(--svadmin-text-caption)] text-muted-foreground">+{day.events.length - 3}</span>
              {/if}
            </div>
          {:else}
            <span class="svadmin-calendar__events flex gap-0.5" aria-hidden="true">
              {#each day.events.slice(0, 3) as event (event.id)}<i
                data-tone={event.tone ?? 'neutral'}
                class={cn(
                  'size-1 rounded-full',
                  event.tone === 'info'
                    ? 'bg-info'
                    : event.tone === 'success'
                      ? 'bg-success'
                      : event.tone === 'warning'
                        ? 'bg-warning'
                        : event.tone === 'danger'
                          ? 'bg-destructive'
                          : 'bg-muted-foreground',
                )}
              ></i>{/each}
            </span>
          {/if}
        {/if}
      </button>
    {/each}
  </div>
  {/if}
  </div>
</section>
