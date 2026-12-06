<script lang="ts">
  import { untrack, type ComponentProps, type Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig, type ControlVariant } from './ConfigProvider.svelte';
  import { componentText, monthLabel, resolveComponentLocale } from './component-messages.js';
  import {
    buildCalendarWeeks,
    formatDisplayDate,
    parseFormattedDate,
    parseIsoWeek,
    weekdayLabelsFromStart,
  } from './date-picker-utils.js';

  export type DatePickerMode = 'date' | 'week' | 'month' | 'year' | 'quarter';
  export interface DatePreset { label: string; value: string; }

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange'>;

  interface Props extends NativeProps {
    value?: string | null;
    values?: string[];
    multiple?: boolean;
    /** `panel` renders the calendar panel; without it the native date input is kept unless rich props are passed. */
    panel?: boolean;
    picker?: DatePickerMode;
    presets?: DatePreset[];
    shortcuts?: DatePreset[];
    shortcutsPosition?: 'left' | 'right' | 'bottom';
    format?: string;
    inputReadOnly?: boolean;
    showNowBtn?: boolean;
    dayStartOfWeek?: 0 | 1;
    extra?: Snippet;
    /** 未传入时跟随已解析 locale，英文为 Select date，中文为选择日期。 */
    placeholder?: string;
    /** 覆盖 ConfigProvider 与 i18n 的面板语言。不传则保持原有默认路径。 */
    locale?: string;
    /** Whether clear button is enabled (defaults to true) */
    allowClear?: boolean;
    /** Size tier */
    size?: 'mini' | 'small' | 'default' | 'large';
    /** Control style variant */
    variant?: ControlVariant;
    /** Status validation styling */
    status?: 'error' | 'warning' | 'normal';
    defaultValue?: string | null;
    showTime?: boolean;
    needConfirm?: boolean;
    cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]>;
    onChange?: (value: string | null) => void;
    onchange?: (value: string | null) => void;
    onclear?: () => void;
    onChangeMultiple?: (dates: string[]) => void;
  }

  export type DatePickerProps = Props;

  let {
    value = $bindable(null),
    values = $bindable<string[]>([]),
    multiple = false,
    defaultValue,
    showTime = false,
    needConfirm = false,
    cellRender,
    panel = false,
    picker = 'date',
    presets = [],
    shortcuts,
    shortcutsPosition = 'bottom',
    format,
    inputReadOnly = true,
    showNowBtn = false,
    dayStartOfWeek,
    extra,
    placeholder,
    locale: localeProp,
    allowClear: allowClearProp,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    disabled = false,
    class: className,
    onChange,
    onchange,
    onclear,
    onChangeMultiple,
    ...nativeProps
  }: Props = $props();

  const config = useComponentConfig();
  const datePickerDefaults = $derived(config.componentDefaults['DatePicker'] ?? {});
  const allowClear = $derived(allowClearProp ?? datePickerDefaults.allowClear ?? true);
  const showInlineClear = $derived(allowClearProp === true || !inputReadOnly || format !== undefined);
  const size = $derived(sizeProp ?? datePickerDefaults.size ?? 'default');
  const variant = $derived(variantProp ?? datePickerDefaults.variant ?? config.variant ?? 'outlined');
  const i18n = useTranslation();
  const provided = hasComponentConfig();
  // 组件属性 > ConfigProvider（仅存在时）> i18n > en。无 Provider 时不拿默认 en 盖住 i18n。
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const copy = $derived({
    previous: componentText(i18n, activeLocale, 'datePicker.previous'),
    next: componentText(i18n, activeLocale, 'datePicker.next'),
    clear: componentText(i18n, activeLocale, 'datePicker.clear'),
    selectDate: componentText(i18n, activeLocale, 'datePicker.selectDate'),
    previousYear: componentText(i18n, activeLocale, 'datePicker.previousYear'),
    nextYear: componentText(i18n, activeLocale, 'datePicker.nextYear'),
    week: componentText(i18n, activeLocale, 'datePicker.week'),
  });
  const resolvedPlaceholder = $derived(placeholder ?? copy.selectDate);
  const resolvedDayStart = $derived<0 | 1>(dayStartOfWeek ?? 1);
  const effectiveShortcuts = $derived(shortcuts ?? presets);
  const useRichPanel = $derived(
    panel ||
      picker !== 'date' ||
      showTime ||
      effectiveShortcuts.length > 0 ||
      nativeProps.disabledDate !== undefined ||
      format !== undefined ||
      extra !== undefined ||
      showNowBtn ||
      dayStartOfWeek !== undefined ||
      !inputReadOnly ||
      multiple,
  );
  const weekdays = $derived(weekdayLabelsFromStart(activeLocale, resolvedDayStart));
  const emitChange = (val: string | null): void => {
    onchange?.(val);
    onChange?.(val);
  };
  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
  });
  let open = $state(false);
  let viewMode = $state<'day' | 'month' | 'year' | 'quarter'>(untrack(() => picker === 'year' ? 'year' : picker === 'month' ? 'month' : picker === 'quarter' ? 'quarter' : 'day'));
  let viewDate = $state(initialView(value));
  let draftDate = $state<string | null>(untrack(() => value ? String(value).split('T')[0] ?? null : null));
  let draftTime = $state<string>(untrack(() => (value && String(value).includes('T')) ? String(value).split('T')[1]?.slice(0, 5) ?? '00:00' : '00:00'));

  const requiresConfirm = $derived(showTime || needConfirm);

  const pad = (input: number): string => String(input).padStart(2, '0');
  const toIso = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const toMonth = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

  function initialView(input: string | null | undefined): Date {
    if (!input) return new Date();
    const weekMonday = parseIsoWeek(input);
    if (weekMonday) return weekMonday;
    const qMatch = /^(\d{4})-Q([1-4])$/i.exec(input.trim());
    if (qMatch) {
      return new Date(Number(qMatch[1]), (Number(qMatch[2]) - 1) * 3, 1);
    }
    const parsed = new Date(input.length === 4 ? `${input}-01-01` : input.length === 7 ? `${input}-01` : input);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }

  function formatValue(input: string | null): string {
    return formatDisplayDate(input, format);
  }

  let editableInputText = $derived(formatValue(value));

  function commitEditableText(): void {
    if (inputReadOnly || disabled) return;
    if (!editableInputText.trim()) {
      clear();
      return;
    }
    const parsed = parseFormattedDate(editableInputText, format);
    if (parsed) {
      value = parsed;
      emitChange(parsed);
      syncView();
    } else {
      editableInputText = formatValue(value);
    }
  }

  function syncView(): void {
    viewDate = initialView(value);
    viewMode = picker === 'year' ? 'year' : picker === 'month' ? 'month' : picker === 'quarter' ? 'quarter' : 'day';
  }

  $effect(() => {
    if (open) syncView();
  });

  const title = $derived(viewMode === 'year'
    ? `${Math.floor(viewDate.getFullYear() / 12) * 12} – ${Math.floor(viewDate.getFullYear() / 12) * 12 + 11}`
    : viewMode === 'month' || viewMode === 'quarter'
      ? String(viewDate.getFullYear())
      : `${viewDate.getFullYear()}-${pad(viewDate.getMonth() + 1)}`);

  const days = $derived.by(() => {
    const first = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
    const offset = (first.getDay() - resolvedDayStart + 7) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - offset);
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(start);
      date.setDate(start.getDate() + index);
      const iso = toIso(date);
      return {
        date,
        iso,
        day: date.getDate(),
        outside: date.getMonth() !== viewDate.getMonth(),
        selected: multiple ? values.includes(iso) : value === iso,
        today: iso === toIso(new Date()),
        disabled: Boolean((nativeProps.min && iso < nativeProps.min) || (nativeProps.max && iso > nativeProps.max) || nativeProps.disabledDate?.(iso)),
      };
    });
  });

  function isRangeBoundsDisabled(startIso: string, endIso: string, unitKey: string): boolean {
    const minDay = nativeProps.min ? nativeProps.min.slice(0, 10) : undefined;
    const maxDay = nativeProps.max ? nativeProps.max.slice(0, 10) : undefined;
    if (minDay && endIso < minDay) return true;
    if (maxDay && startIso > maxDay) return true;
    if (nativeProps.disabledDate) {
      return Boolean(nativeProps.disabledDate(unitKey) || (nativeProps.disabledDate(startIso) && nativeProps.disabledDate(endIso)));
    }
    return false;
  }

  const months = $derived(Array.from({ length: 12 }, (_, month) => {
    const year = viewDate.getFullYear();
    const key = `${year}-${pad(month + 1)}`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    return {
      month,
      key,
      label: monthLabel(activeLocale, year, month),
      selected: value === key,
      disabled: isRangeBoundsDisabled(`${key}-01`, `${key}-${pad(lastDay)}`, key),
    };
  }));

  const years = $derived.by(() => {
    const start = Math.floor(viewDate.getFullYear() / 12) * 12;
    return Array.from({ length: 12 }, (_, index) => {
      const year = start + index;
      const key = String(year);
      return {
        year,
        key,
        selected: value === key,
        disabled: isRangeBoundsDisabled(`${key}-01-01`, `${key}-12-31`, key),
      };
    });
  });

  const weeks = $derived.by(() =>
    buildCalendarWeeks(viewDate.getFullYear(), viewDate.getMonth(), {
      min: nativeProps.min,
      max: nativeProps.max,
      disabledDate: nativeProps.disabledDate,
      weekStartsOn: resolvedDayStart,
    }),
  );

  const quarters = $derived(Array.from({ length: 4 }, (_, index) => {
    const year = viewDate.getFullYear();
    const key = `${year}-Q${index + 1}`;
    const startMonth = index * 3 + 1;
    const endMonth = startMonth + 2;
    const lastDay = new Date(year, endMonth, 0).getDate();
    return {
      index,
      key,
      label: `Q${index + 1}`,
      selected: value === key,
      disabled: isRangeBoundsDisabled(`${year}-${pad(startMonth)}-01`, `${year}-${pad(endMonth)}-${pad(lastDay)}`, key),
    };
  }));

  function move(delta: number): void {
    const next = new Date(viewDate);
    if (viewMode === 'year') next.setFullYear(next.getFullYear() + delta * 12);
    else if (viewMode === 'month' || viewMode === 'quarter') next.setFullYear(next.getFullYear() + delta);
    else next.setMonth(next.getMonth() + delta);
    viewDate = next;
  }

  function moveYear(delta: number): void {
    const next = new Date(viewDate);
    next.setFullYear(next.getFullYear() + delta * (viewMode === 'year' ? 12 : 1));
    viewDate = next;
  }

  function chooseNow(): void {
    if (disabled) return;
    const now = new Date();
    const iso = toIso(now);
    const hh = pad(now.getHours());
    const min = pad(now.getMinutes());
    const next = showTime ? `${iso}T${hh}:${min}` : iso;
    draftDate = iso;
    draftTime = `${hh}:${min}`;
    value = next;
    emitChange(next);
    open = false;
  }

  function chooseDay(iso: string, isDisabled: boolean): void {
    if (isDisabled) return;
    if (multiple) {
      const next = values.includes(iso) ? values.filter((d) => d !== iso) : [...values, iso].sort();
      values = next;
      onChangeMultiple?.(next);
      return;
    }
    if (requiresConfirm) {
      draftDate = iso;
      return;
    }
    value = iso;
    emitChange(iso);
    open = false;
  }

  function confirmDateTime(): void {
    const base = draftDate ?? toIso(viewDate);
    const next = showTime ? `${base}T${draftTime || '00:00'}` : base;
    value = next;
    emitChange(next);
    open = false;
  }

  function chooseWeek(weekKey: string, allDisabled: boolean): void {
    if (allDisabled) return;
    value = weekKey;
    emitChange(weekKey);
    open = false;
  }

  function chooseMonth(month: number): void {
    const next = new Date(viewDate.getFullYear(), month, 1);
    if (picker === 'month') {
      value = toMonth(next);
      emitChange(value);
      open = false;
      return;
    }
    viewDate = next;
    viewMode = 'day';
  }

  function chooseYear(year: number): void {
    const next = new Date(viewDate);
    next.setFullYear(year);
    if (picker === 'year') {
      value = String(year);
      emitChange(value);
      open = false;
      return;
    }
    viewDate = next;
    viewMode = picker === 'quarter' ? 'quarter' : 'month';
  }

  function chooseQuarter(index: number): void {
    const key = `${viewDate.getFullYear()}-Q${index + 1}`;
    value = key;
    emitChange(key);
    open = false;
  }

  function clear(): void {
    if (multiple) {
      values = [];
      onChangeMultiple?.([]);
    }
    value = null;
    editableInputText = '';
    emitChange(null);
    onclear?.();
    open = false;
  }

  function toggleTitle(): void {
    if (viewMode === 'day') viewMode = 'month';
    else if (viewMode === 'month' || viewMode === 'quarter') viewMode = 'year';
  }
</script>

{#if !useRichPanel}
  <DateTimeInput {...nativeProps} mode="date" bind:value {defaultValue} {disabled} {size} {status} {variant} class={className} onchange={emitChange} />
{:else}
  <div class={cn('relative flex w-full items-center gap-1', className)}>
  <Popover.Root bind:open>
    <Popover.Trigger {disabled} class="flex-1 min-w-0">
      {#snippet child({ props })}
        {#if !inputReadOnly && !multiple}
          <div
            class="svadmin-date-picker__trigger"
            data-size={size !== 'default' ? size : undefined}
            data-variant={variant}
            data-status={status !== 'normal' ? status : undefined}
          >
            <input
              type="text"
              class="min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-muted-foreground"
              {disabled}
              placeholder={resolvedPlaceholder}
              aria-label={nativeProps.ariaLabel ?? resolvedPlaceholder}
              bind:value={editableInputText}
              onfocus={() => { if (!disabled) open = true; }}
              onblur={commitEditableText}
              onkeydown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitEditableText();
                  open = false;
                }
              }}
            />
            {#if value && allowClear && !disabled}
              <button
                type="button"
                data-date-picker-clear
                aria-label={copy.clear}
                class="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                onclick={(e) => { e.stopPropagation(); clear(); }}
              ><X size={12} /></button>
            {/if}
            <button type="button" {...props} {disabled} aria-label={copy.selectDate} class="inline-flex items-center text-muted-foreground">
              <ChevronRight class="h-4 w-4 rotate-90 opacity-50" />
            </button>
          </div>
        {:else}
          <button
            type="button"
            {...props}
            disabled={disabled}
            aria-label={nativeProps.ariaLabel}
            class="svadmin-date-picker__trigger"
            data-size={size !== 'default' ? size : undefined}
            data-variant={variant}
            data-status={status !== 'normal' ? status : undefined}
          >
            <span class={multiple ? (values.length ? 'flex flex-wrap gap-1' : 'text-muted-foreground') : (value ? 'text-foreground' : 'text-muted-foreground')}>
              {#if multiple}
                {#if values.length}
                  {#each values as item (item)}
                    <span data-date-chip={item} class="inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">{item}</span>
                  {/each}
                {:else}
                  {resolvedPlaceholder}
                {/if}
              {:else}
                {formatValue(value) || resolvedPlaceholder}
              {/if}
            </span>
            <ChevronRight class="h-4 w-4 rotate-90 opacity-50" />
          </button>
        {/if}
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class="svadmin-date-picker-panel w-auto p-0" align="start">
      <div class="flex" class:flex-row-reverse={shortcutsPosition === 'right'} lang={activeLocale}>
        {#if effectiveShortcuts.length > 0 && (shortcutsPosition === 'left' || shortcutsPosition === 'right')}
          <aside class="flex flex-col gap-1 border-e border-border p-2 min-w-28" data-shortcuts-position={shortcutsPosition}>
            {#each effectiveShortcuts as preset (preset.value)}
              <Button type="button" variant="ghost" size="sm" class="justify-start text-xs" onclick={() => { value = preset.value; emitChange(preset.value); open = false; }}>{preset.label}</Button>
            {/each}
          </aside>
        {/if}
        <div class="w-64 p-2">
          <div class="mb-2 flex items-center justify-between gap-0.5">
            <div class="flex items-center">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previousYear} onclick={() => moveYear(-1)}><ChevronsLeft size={14} /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previous} onclick={() => move(-1)}><ChevronLeft size={16} /></Button>
            </div>
            <button type="button" class="rounded px-2 py-1 text-sm font-medium hover:bg-muted" onclick={toggleTitle}>{title}</button>
            <div class="flex items-center">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.next} onclick={() => move(1)}><ChevronRight size={16} /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.nextYear} onclick={() => moveYear(1)}><ChevronsRight size={14} /></Button>
            </div>
          </div>

        {#if viewMode === 'day' && picker === 'week'}
          <div class="svadmin-date-picker__weekdays svadmin-date-picker__weekdays--week">
            <span>{copy.week}</span>
            {#each weekdays as weekday, index (index)}<span>{weekday}</span>{/each}
          </div>
          <div class="svadmin-date-picker__weeks" role="grid" aria-label={copy.week}>
            {#each weeks as week (week.weekKey)}
              {@const weekSelected = value === week.weekKey}
              {@const weekDisabled = week.days.every((d) => d.disabled)}
              <div
                class="svadmin-date-picker__week-row"
                class:is-week-selected={weekSelected}
                data-week={week.weekKey}
              >
                <button
                  type="button"
                  disabled={weekDisabled}
                  aria-pressed={weekSelected}
                  class="svadmin-date-picker__cell svadmin-date-picker__week-num"
                  onclick={() => chooseWeek(week.weekKey, weekDisabled)}
                >
                  {week.weekNumber}
                </button>
                {#each week.days as day (day.iso)}
                  <button
                    type="button"
                    disabled={day.disabled}
                    aria-pressed={weekSelected}
                    class="svadmin-date-picker__cell svadmin-date-picker__day"
                    class:is-outside={day.outside}
                    class:is-today={day.today}
                    class:is-selected={weekSelected}
                    onclick={() => chooseWeek(week.weekKey, day.disabled)}
                  ><span>{day.day}</span></button>
                {/each}
              </div>
            {/each}
          </div>
        {:else if viewMode === 'day'}
          <div class="svadmin-date-picker__weekdays">
            {#each weekdays as weekday, index (index)}<span>{weekday}</span>{/each}
          </div>
          <div class="svadmin-date-picker__days">
            {#each days as day (day.iso)}
              <button
                type="button"
                disabled={day.disabled}
                aria-pressed={day.selected}
                class="svadmin-date-picker__cell svadmin-date-picker__day"
                class:is-outside={day.outside}
                class:is-today={day.today}
                class:is-selected={requiresConfirm ? (draftDate === day.iso || day.selected) : day.selected}
                onclick={() => chooseDay(day.iso, day.disabled)}
              >
                {#if cellRender}
                  {@render cellRender({ date: day.iso, day: day.day, outside: day.outside })}
                {:else}
                  <span>{day.day}</span>
                {/if}
              </button>
            {/each}
          </div>
        {:else if viewMode === 'quarter'}
          <div class="grid grid-cols-4 gap-1 py-1">
            {#each quarters as quarter (quarter.key)}
              <button
                type="button"
                disabled={quarter.disabled}
                class="svadmin-date-picker__cell h-9"
                class:is-selected={quarter.selected}
                onclick={() => { if (!quarter.disabled) chooseQuarter(quarter.index); }}
              >{quarter.label}</button>
            {/each}
          </div>
        {:else if viewMode === 'month'}
          <div class="grid grid-cols-3 gap-1">
            {#each months as month (month.key)}
              <button
                type="button"
                disabled={month.disabled}
                class="svadmin-date-picker__cell h-14"
                class:is-selected={month.selected}
                onclick={() => { if (!month.disabled) chooseMonth(month.month); }}
              >{month.label}</button>
            {/each}
          </div>
        {:else}
          <div class="grid grid-cols-3 gap-1">
            {#each years as year (year.key)}
              <button
                type="button"
                disabled={year.disabled}
                class="svadmin-date-picker__cell h-11"
                class:is-selected={year.selected}
                onclick={() => { if (!year.disabled) chooseYear(year.year); }}
              >{year.year}</button>
            {/each}
          </div>
        {/if}

        {#if effectiveShortcuts.length > 0 && shortcutsPosition === 'bottom'}
          <div class="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
            {#each effectiveShortcuts as preset (preset.value)}
              <Button type="button" variant="ghost" size="sm" onclick={() => { value = preset.value; emitChange(preset.value); open = false; }}>{preset.label}</Button>
            {/each}
          </div>
        {/if}
        {#if extra}
          <div class="mt-2 border-t border-border pt-2" data-date-picker-extra>
            {@render extra()}
          </div>
        {/if}
        {#if requiresConfirm || showNowBtn}
          <div class="mt-2 flex items-center justify-between gap-2 border-t border-border pt-2">
            {#if showNowBtn}
              <Button type="button" variant="ghost" size="sm" data-date-picker-now onclick={chooseNow}>
                {componentText(i18n, activeLocale, 'timePicker.now')}
              </Button>
            {:else if showTime}
              <input
                type="time"
                bind:value={draftTime}
                aria-label="Time"
                class="h-7 rounded border border-border bg-background px-2 text-xs text-foreground"
              />
            {:else}
              <span></span>
            {/if}
            {#if requiresConfirm}
              <Button type="button" size="sm" onclick={confirmDateTime}>
                {componentText(i18n, activeLocale, 'datePicker.confirm')}
              </Button>
            {/if}
          </div>
        {/if}
        {#if (value || (multiple && values.length > 0)) && allowClear && !disabled}
          <div class="mt-1 flex justify-end border-t border-border pt-1">
            <Button type="button" variant="ghost" size="sm" onclick={clear}>{copy.clear}</Button>
          </div>
        {/if}
        </div>
        {#if showTime}
          <div class="border-s border-border p-2" data-date-picker-time-panel>
            <TimePickerPanel
              hideFooter
              showSecond={false}
              locale={activeLocale}
              value={draftTime}
              onchange={(t) => { draftTime = t; }}
            />
          </div>
        {/if}
      </div>
    </Popover.Content>
  </Popover.Root>
  {#if showInlineClear && (value || (multiple && values.length > 0)) && allowClear && !disabled && !(!inputReadOnly && !multiple)}
    <button
      type="button"
      data-date-picker-clear
      aria-label={copy.clear}
      class="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      onclick={(e) => { e.stopPropagation(); clear(); }}
    ><X size={12} /></button>
  {/if}
  </div>
{/if}

<style>
  .svadmin-date-picker__trigger {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    min-height: var(--svadmin-control-h);
    border: 1px solid var(--border);
    border-radius: var(--border-radius-small, 2px);
    background: var(--card);
    padding: 0 12px;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    line-height: 1.5715;
    text-align: start;
    cursor: pointer;
  }
  .svadmin-date-picker__trigger:focus-visible {
    border-color: var(--ring);
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-date-picker__trigger:disabled {
    cursor: not-allowed;
    opacity: 1;
    border-color: transparent;
    background: var(--svadmin-fill-2, var(--muted));
    color: var(--svadmin-text-4);
  }
  .svadmin-date-picker__weekdays,
  .svadmin-date-picker__days {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
  }
  .svadmin-date-picker__weekdays--week,
  .svadmin-date-picker__week-row {
    display: grid;
    grid-template-columns: 2rem repeat(7, minmax(0, 1fr));
    border-radius: var(--border-radius-small, 2px);
  }
  .svadmin-date-picker__week-row:hover {
    background: var(--svadmin-fill-2, var(--muted));
  }
  .svadmin-date-picker__week-row.is-week-selected {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .svadmin-date-picker__week-row.is-week-selected .svadmin-date-picker__week-num {
    color: var(--primary-foreground);
  }
  .svadmin-date-picker__week-num {
    font-size: var(--svadmin-text-caption, 0.75rem);
    color: var(--muted-foreground);
    min-height: 32px;
  }
  .svadmin-date-picker__weekdays span {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 32px;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    line-height: 1;
    text-align: center;
  }
  .svadmin-date-picker__cell {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-height: 2rem;
    border: 0;
    border-radius: var(--border-radius-small, 2px);
    background: transparent;
    color: var(--foreground);
    font: inherit;
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-date-picker__cell:hover:not(:disabled):not(.svadmin-date-picker__day) { background: var(--svadmin-fill-3, var(--border)); }
  .svadmin-date-picker__cell.is-outside:not(.svadmin-date-picker__day) { color: var(--svadmin-text-4); opacity: 1; }
  .svadmin-date-picker__cell.is-today:not(.svadmin-date-picker__day) { box-shadow: inset 0 0 0 1px var(--primary); }
  .svadmin-date-picker__cell.is-selected:not(.svadmin-date-picker__day) { background: var(--primary); color: var(--primary-foreground); }
  .svadmin-date-picker__cell:disabled { opacity: 1; color: var(--svadmin-text-4); cursor: not-allowed; }
  .svadmin-date-picker__day {
    position: relative;
    min-height: 32px;
    padding: 2px 0 6px;
    border-radius: 0;
    background: transparent;
  }
  .svadmin-date-picker__day > span {
    display: inline-grid;
    place-items: center;
    min-width: 24px;
    height: 24px;
    border-radius: 24px;
    line-height: 1;
  }
  .svadmin-date-picker__day:hover:not(:disabled):not(.is-selected) > span {
    background: var(--svadmin-fill-3, var(--border));
    color: var(--foreground);
  }
  .svadmin-date-picker__day.is-outside > span { color: var(--svadmin-text-4); }
  .svadmin-date-picker__day.is-selected > span { background: var(--primary); color: var(--primary-foreground); }
  .svadmin-date-picker__day.is-today::after {
    content: '';
    position: absolute;
    bottom: -2px;
    left: 50%;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 999px;
    background: var(--primary);
  }
  .svadmin-date-picker__day:disabled { background: var(--svadmin-fill-1, var(--background)); }
  .svadmin-date-picker__day:disabled > span { background: transparent; color: var(--svadmin-text-4); }
  .svadmin-date-picker__day:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
  :global(.svadmin-date-picker-panel) { z-index: 80; }
</style>
