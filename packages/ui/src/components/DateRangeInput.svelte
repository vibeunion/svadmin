<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import { CalendarDays, X } from '@lucide/svelte';
  import DateTimeInput, { type DateTimeInputMode } from './DateTimeInput.svelte';
  import DateRangePanel from './DateRangePanel.svelte';
  import * as Popover from './ui/popover/index.js';
  import { hasComponentConfig, useComponentConfig, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { dateInputAllowed, dateInputNumber } from '../date-input-policy.js';
  import { isIsoDateDisabled, parseFormattedDate, type DisabledDateContext } from './date-picker-utils.js';
  import { Select } from './ui/select/index.js';
  import type { DateInputOptions } from '@svadmin/core';
  import { formatCivilDateTime, parseDateTimeInstant, type DateTimeValueMode, type DateTimeDisambiguation } from '@svadmin/core/date-time';
  import type { DisabledTimeConfig } from './time-picker-utils.js';
  import {
    resolveRangeTimezoneLock,
    type CanonicalZonedInstant,
    type RangeAnchorSelectionContext,
  } from './date-range-timezone.js';

  export interface DateRangeInputValue {
    start: string | null;
    end: string | null;
  }
  export type DateRangePreset = NonNullable<DateInputOptions['presets']>[number];

  export type DateRangePickerMode = 'date' | 'week' | 'month' | 'quarter' | 'year';

  interface Props {
    /** 开启双月弹出范围选择面板；默认 true，传 panel={false} 可回退原生输入。 */
    panel?: boolean | undefined;
    /** 在双月范围面板底部展示起止时间选择。 */
    showTime?: boolean | undefined;
    /** 时间选择是否展示秒列；默认 false。 */
    showSecond?: boolean | undefined;
    picker?: DateRangePickerMode | undefined;
    format?: string | undefined;
    allowEmpty?: boolean | [boolean, boolean] | undefined;
    needConfirm?: boolean | undefined;
    cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]> | undefined;
    locale?: string | undefined;
    value?: DateRangeInputValue | null | undefined;
    mode?: DateTimeInputMode | undefined;
    valueMode?: DateTimeValueMode | undefined;
    timeZone?: string | undefined;
    timezone?: string | undefined;
    utcOffset?: number | undefined;
    maxSpanDays?: number | undefined;
    minSpanDays?: number | undefined;
    onCanonicalUtcChange?: ((range: { start: CanonicalZonedInstant | null; end: CanonicalZonedInstant | null }) => void) | undefined;
    disambiguation?: DateTimeDisambiguation | undefined;
    min?: string | undefined;
    max?: string | undefined;
    step?: number | undefined;
    disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
    disabledTime?: ((which: 'start' | 'end', info?: RangeAnchorSelectionContext) => DisabledTimeConfig) | undefined;
    presets?: DateRangePreset[] | undefined;
    shortcutsPosition?: 'left' | 'right' | 'bottom' | undefined;
    dayStartOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6 | undefined;
    fixedTime?: boolean | undefined;
    clearRangeOnReselect?: boolean | undefined;
    inputReadOnly?: boolean | undefined;
    extra?: Snippet | undefined;
    startId?: string | undefined;
    endId?: string | undefined;
    startName?: string | undefined;
    endName?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    startAriaLabel?: string | undefined;
    endAriaLabel?: string | undefined;
    separator?: string | undefined;
    placeholder?: [string, string] | string | undefined;
    allowClear?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    class?: string | undefined;
    defaultValue?: DateRangeInputValue | null | undefined;
    onChange?: ((value: DateRangeInputValue) => void) | undefined;
    onchange?: ((value: DateRangeInputValue) => void) | undefined;
  }

  let {
    value = $bindable({ start: null, end: null }),
    defaultValue,
    panel = true,
    showTime = false,
    showSecond = false,
    picker = 'date',
    format,
    allowEmpty = false,
    needConfirm = false,
    cellRender,
    locale: localeProp,
    mode = 'date',
    valueMode = 'civil',
    timeZone,
    timezone,
    utcOffset,
    maxSpanDays,
    minSpanDays,
    onCanonicalUtcChange,
    disambiguation = 'reject',
    min,
    max,
    step,
    disabledDate,
    disabledTime,
    presets = [],
    shortcutsPosition = 'left',
    dayStartOfWeek = 1,
    fixedTime = false,
    clearRangeOnReselect = false,
    inputReadOnly = true,
    extra,
    startId,
    endId,
    startName,
    endName,
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    startAriaLabel,
    endAriaLabel,
    separator,
    placeholder,
    allowClear = true,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    class: className = '',
    onChange,
    onchange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const size = $derived.by(() => {
    const explicit = sizeProp ?? formCtx?.size();
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const variant = $derived<ControlVariant | undefined>(variantProp ?? config.variant);
  const resolvedStatus = $derived(status !== 'normal' ? status : invalid ? 'error' : 'normal');
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  let panelOpen = $state(false);
  const resolvedSeparator = $derived(separator ?? i18n.t('dateInput.to'));
  function formatRangeValueDisplay(raw: string | null | undefined): string {
    if (!raw) return '';
    if (!format) return raw;
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(raw);
    if (!m) return raw;
    return format
      .replaceAll('YYYY', m[1] ?? '')
      .replaceAll('MM', m[2] ?? '')
      .replaceAll('DD', m[3] ?? '')
      .replaceAll('HH', m[4] ?? '00')
      .replaceAll('mm', m[5] ?? '00')
      .replaceAll('ss', m[6] ?? '00');
  }
  const clearRangeLabel = $derived.by(() => {
    const override = config.localeMessages?.['datePicker.clearRange'];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('datePicker.clearRange') : translateForLocale(activeLocale, 'datePicker.clearRange');
    if (translated && translated !== 'datePicker.clearRange') return translated;
    return normalizedTarget.startsWith('zh') ? '清除日期范围' : 'Clear date range';
  });
  const hasClearableRange = $derived(Boolean(allowClear && (value?.start || value?.end) && !disabled));
  const startPlaceholder = $derived(
    Array.isArray(placeholder) ? placeholder[0] : typeof placeholder === 'string' ? placeholder : undefined
  );
  const endPlaceholder = $derived(
    Array.isArray(placeholder) ? placeholder[1] : typeof placeholder === 'string' ? placeholder : undefined
  );
  const instantMode = $derived(valueMode === 'instant');
  const startMax = $derived(!instantMode && value?.end && (!max || value.end < max) ? value.end : max);
  const endMin = $derived(!instantMode && value?.start && (!min || value.start > min) ? value.start : min);
  function validInstant(value: string | null | undefined): string | undefined {
    return value && parseDateTimeInstant(value) !== undefined ? value : undefined;
  }

  function presetAllowed(preset: DateRangePreset): boolean {
    const { start, end } = preset.value;
    if (instantMode) {
      if (mode !== 'datetime' || !timeZone) return false;
      const first = parseDateTimeInstant(start);
      const last = parseDateTimeInstant(end);
      if (first === undefined || last === undefined || first > last) return false;
      const firstDraft = formatCivilDateTime(first, timeZone);
      const lastDraft = formatCivilDateTime(last, timeZone);
      return firstDraft !== undefined && lastDraft !== undefined
        && dateInputAllowed(firstDraft, mode, min, max, disabledDate)
        && dateInputAllowed(lastDraft, mode, min, max, disabledDate);
    }
    const first = dateInputNumber(start, mode);
    const last = dateInputNumber(end, mode);
    return first !== undefined && last !== undefined && first <= last
      && dateInputAllowed(start, mode, min, max, disabledDate)
      && dateInputAllowed(end, mode, min, max, disabledDate);
  }

  const emitChange = (result: DateRangeInputValue): void => {
    onchange?.(result);
    onChange?.(result);
  };

  let initialized = false;
  $effect.pre(() => {
    if (initialized) return;
    initialized = true;
    // 宿主显式传 null 时保持 null（清空语义），只有默认值才补齐。
    if (value === null || value === undefined) {
      if (defaultValue !== undefined && defaultValue !== null) value = { ...defaultValue };
      return;
    }
    if (value.start === null && value.end === null && defaultValue !== undefined && defaultValue !== null) {
      value = { ...defaultValue };
    }
  });

  function choosePreset(event: Event): void {
    const select = event.currentTarget;
    if (!(select instanceof HTMLSelectElement)) return;
    const preset = select.value === '' ? undefined : presets[Number(select.value)];
    select.value = '';
    if (disabled || !preset || !presetAllowed(preset)) return;
    const result = { ...preset.value };
    value = result;
    emitChange(result);
  }

  function update(part: 'start' | 'end', next: string | null): void {
    const result: DateRangeInputValue = { start: value?.start ?? null, end: value?.end ?? null, [part]: next };
    value = result;
    emitChange(result);
  }

  function clearRange(): void {
    const result: DateRangeInputValue = { start: null, end: null };
    value = result;
    emitChange(result);
  }
  let startEditText = $derived(value?.start ?? '');
  let endEditText = $derived(value?.end ?? '');

  const allowEmptyStart = $derived(Array.isArray(allowEmpty) ? allowEmpty[0] : allowEmpty);
  const allowEmptyEnd = $derived(Array.isArray(allowEmpty) ? allowEmpty[1] : allowEmpty);

  function commitRangeText(part: 'start' | 'end', raw: string): void {
    if (inputReadOnly || disabled) return;
    const trimmed = raw.trim();
    if (!trimmed) {
      const other = part === 'start' ? value?.end : value?.start;
      const allowed = part === 'start' ? allowEmptyStart : allowEmptyEnd;
      if (other && !allowed) {
        if (part === 'start') startEditText = value?.start ?? '';
        else endEditText = value?.end ?? '';
        return;
      }
      update(part, null);
      return;
    }
    const parsed = parseFormattedDate(trimmed);
    if (!parsed || isIsoDateDisabled(parsed.slice(0, 10), { min, max, disabledDate })) {
      if (part === 'start') startEditText = value?.start ?? '';
      else endEditText = value?.end ?? '';
      return;
    }
    const nextStart = part === 'start' ? parsed : (value?.start ?? null);
    const nextEnd = part === 'end' ? parsed : (value?.end ?? null);
    const result: DateRangeInputValue = nextStart && nextEnd && nextStart > nextEnd
      ? { start: nextEnd, end: nextStart }
      : { start: nextStart, end: nextEnd };
    value = result;
    emitChange(result);
  }

  const isErrorState = $derived(invalid || resolvedStatus === 'error');
  const dateRangeTriggerClass = $derived(
    cn(
      'svadmin-date-range-trigger group/dr-trigger flex w-full cursor-pointer items-center gap-1 rounded-[var(--border-radius-small,2px)] border text-[length:var(--svadmin-text-body)] text-foreground shadow-none transition-colors duration-100 outline-none focus-within:outline-none focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring',
      hasClearableRange && 'svadmin-date-range-trigger--with-clear',
      size === 'mini'
        ? 'min-h-[24px] px-2 text-xs'
        : size === 'small'
          ? 'min-h-[28px] px-2.5 text-[0.8125rem]'
          : size === 'large'
            ? 'min-h-[36px] px-3.5 text-[0.9375rem]'
            : 'min-h-[var(--svadmin-control-h)] px-3',
      disabled
        ? 'cursor-not-allowed border-transparent bg-[var(--svadmin-fill-2,var(--muted))] text-[var(--svadmin-text-4)] opacity-100'
        : variant === 'borderless'
          ? 'border-transparent bg-transparent'
          : variant === 'underlined'
            ? 'rounded-none border-x-0 border-t-0 border-b border-b-border bg-transparent px-0'
            : isErrorState
              ? variant === 'outlined'
                ? 'border-destructive bg-card'
                : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card data-[state=open]:border-destructive data-[state=open]:bg-card'
              : resolvedStatus === 'warning'
                ? 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card data-[state=open]:border-warning data-[state=open]:bg-card'
                : variant === 'outlined'
                  ? 'border-border bg-card focus-within:border-[var(--svadmin-input-focus-border-color,var(--ring))] data-[state=open]:border-[var(--svadmin-input-focus-border-color,var(--ring))]'
                  : 'border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] hover:bg-[var(--svadmin-input-hover-bg,var(--svadmin-fill-3,var(--border)))] focus-visible:border-[var(--svadmin-input-focus-border-color,var(--ring))] focus-visible:bg-[var(--svadmin-input-focus-bg,var(--card))] focus-within:border-[var(--svadmin-input-focus-border-color,var(--ring))] focus-within:bg-[var(--svadmin-input-focus-bg,var(--card))] data-[state=open]:border-[var(--svadmin-input-focus-border-color,var(--ring))] data-[state=open]:bg-[var(--svadmin-input-focus-bg,var(--card))] aria-expanded:border-[var(--svadmin-input-focus-border-color,var(--ring))] aria-expanded:bg-[var(--svadmin-input-focus-bg,var(--card))]',
      'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[disabled=true]:cursor-not-allowed data-[disabled=true]:border-transparent data-[disabled=true]:bg-[var(--svadmin-fill-2,var(--muted))] data-[disabled=true]:text-[var(--svadmin-text-4)]',
    ),
  );
  const trailingSlotClass = 'svadmin-date-range-trigger__trailing relative ms-auto inline-flex size-[18px] shrink-0 items-center justify-center';
  const calendarIconClass = $derived(
    cn(
      'svadmin-date-range-trigger__calendar h-4 w-4 opacity-50 transition-opacity duration-100',
      hasClearableRange && 'group-hover/dr-trigger:opacity-0 group-focus-within/dr-trigger:opacity-0',
    ),
  );
  const clearBtnClass = 'svadmin-date-range-clear pointer-events-none absolute inset-0 m-auto inline-grid size-[14px] cursor-pointer place-items-center rounded-full border-0 bg-[var(--svadmin-fill-3,var(--border))] p-0 text-muted-foreground opacity-0 transition-opacity duration-100 group-hover/dr-trigger:pointer-events-auto group-hover/dr-trigger:text-foreground group-hover/dr-trigger:opacity-100 group-focus-within/dr-trigger:pointer-events-auto group-focus-within/dr-trigger:text-foreground group-focus-within/dr-trigger:opacity-100 group-data-[state=open]/dr-trigger:pointer-events-auto group-data-[state=open]/dr-trigger:text-foreground group-data-[state=open]/dr-trigger:opacity-100';
</script>

{#if panel}
  <div
    class={cn('flex items-center rounded-[2px]', className)}
    data-date-range-input
    data-panel="true"
    data-size={size !== 'default' ? size : undefined}
    data-variant={variant}
    data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
    data-disabled={disabled ? 'true' : undefined}
  >
    {#if startName}
      <input type="hidden" name={startName} value={value?.start ?? ''} {disabled} />
    {/if}
    {#if endName}
      <input type="hidden" name={endName} value={value?.end ?? ''} {disabled} />
    {/if}
    <Popover.Root bind:open={panelOpen}>
      <Popover.Trigger {disabled} class="w-full">
        {#snippet child({ props })}
          {#if !inputReadOnly}
            <div
              {...props}
              role="combobox"
              aria-label={startAriaLabel ?? componentText(i18n, activeLocale, 'datePicker.selectDateRange')}
              aria-expanded={panelOpen}
              data-invalid={invalid || resolvedStatus === 'error' ? 'true' : undefined}
              class={dateRangeTriggerClass}
              data-state={panelOpen ? 'open' : 'closed'}
              data-size={size !== 'default' ? size : undefined}
              data-variant={variant}
              data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
              data-disabled={disabled ? 'true' : undefined}
            >
              <input
                id={startId}
                type="text"
                {disabled}
                aria-label={startAriaLabel ?? componentText(i18n, activeLocale, 'datePicker.startDate')}
                placeholder={startPlaceholder || componentText(i18n, activeLocale, 'datePicker.startDate')}
                class="min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-muted-foreground"
                bind:value={startEditText}
                onclick={(e) => { e.stopPropagation(); if (!disabled) panelOpen = true; }}
                onblur={() => commitRangeText('start', startEditText)}
                onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitRangeText('start', startEditText); panelOpen = false; } }}
              />
              <span aria-hidden="true" class="mx-1.5 text-xs text-muted-foreground">{resolvedSeparator}</span>
              <input
                id={endId}
                type="text"
                {disabled}
                aria-label={endAriaLabel ?? componentText(i18n, activeLocale, 'datePicker.endDate')}
                placeholder={endPlaceholder || componentText(i18n, activeLocale, 'datePicker.endDate')}
                class="min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-muted-foreground"
                bind:value={endEditText}
                onclick={(e) => { e.stopPropagation(); if (!disabled) panelOpen = true; }}
                onblur={() => commitRangeText('end', endEditText)}
                onkeydown={(e) => { if (e.key === 'Enter') { e.preventDefault(); commitRangeText('end', endEditText); panelOpen = false; } }}
              />
              <span class={trailingSlotClass}>
                <CalendarDays class={calendarIconClass} aria-hidden="true" />
                {#if hasClearableRange}
                  <button
                    type="button"
                    class={clearBtnClass}
                    data-date-range-clear
                    aria-label={clearRangeLabel}
                    onpointerdown={(e) => e.stopPropagation()}
                    onclick={(e) => { e.stopPropagation(); clearRange(); }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                {/if}
              </span>
            </div>
          {:else if hasClearableRange}
            <div
              {...props}
              role="combobox"
              id={startId}
              tabindex={disabled ? -1 : 0}
              aria-label={startAriaLabel ?? componentText(i18n, activeLocale, 'datePicker.selectDateRange')}
              aria-describedby={describedby}
              aria-expanded={panelOpen}
              data-invalid={invalid || resolvedStatus === 'error' ? 'true' : undefined}
              class={dateRangeTriggerClass}
              data-state={panelOpen ? 'open' : 'closed'}
              data-size={size !== 'default' ? size : undefined}
              data-variant={variant}
              data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
              data-disabled={disabled ? 'true' : undefined}
            >
              <span class={value?.start ? 'text-foreground' : 'text-muted-foreground'}>
                {formatRangeValueDisplay(value?.start) || startPlaceholder || componentText(i18n, activeLocale, 'datePicker.startDate')}
              </span>
              <span aria-hidden="true" class="mx-1.5 text-xs text-muted-foreground">{resolvedSeparator}</span>
              <span class={value?.end ? 'text-foreground' : 'text-muted-foreground'}>
                {formatRangeValueDisplay(value?.end) || endPlaceholder || componentText(i18n, activeLocale, 'datePicker.endDate')}
              </span>
              {#if resolveRangeTimezoneLock({ timezone, timeZone, utcOffset }).badgeLabel}
                <span class="ms-1 rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground" data-trigger-timezone-badge>
                  {resolveRangeTimezoneLock({ timezone, timeZone, utcOffset }).badgeLabel}
                </span>
              {/if}
              <span class={trailingSlotClass}>
                <CalendarDays class={calendarIconClass} aria-hidden="true" />
                <button
                  type="button"
                  class={clearBtnClass}
                  data-date-range-clear
                  aria-label={clearRangeLabel}
                  onpointerdown={(e) => e.stopPropagation()}
                  onclick={(e) => { e.stopPropagation(); clearRange(); }}
                >
                  <X size={14} aria-hidden="true" />
                </button>
              </span>
            </div>
          {:else}
            <button
              type="button"
              {...props}
              id={startId}
              {disabled}
              aria-label={startAriaLabel ?? componentText(i18n, activeLocale, 'datePicker.selectDateRange')}
              aria-describedby={describedby}
              aria-expanded={panelOpen}
              data-invalid={invalid || resolvedStatus === 'error' ? 'true' : undefined}
              class={dateRangeTriggerClass}
              data-state={panelOpen ? 'open' : 'closed'}
              data-size={size !== 'default' ? size : undefined}
              data-variant={variant}
              data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
              data-disabled={disabled ? 'true' : undefined}
            >
              <span class={value?.start ? 'text-foreground' : 'text-muted-foreground'}>
                {formatRangeValueDisplay(value?.start) || startPlaceholder || componentText(i18n, activeLocale, 'datePicker.startDate')}
              </span>
              <span aria-hidden="true" class="mx-1.5 text-xs text-muted-foreground">{resolvedSeparator}</span>
              <span class={value?.end ? 'text-foreground' : 'text-muted-foreground'}>
                {formatRangeValueDisplay(value?.end) || endPlaceholder || componentText(i18n, activeLocale, 'datePicker.endDate')}
              </span>
              {#if resolveRangeTimezoneLock({ timezone, timeZone, utcOffset }).badgeLabel}
                <span class="ms-1 rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground" data-trigger-timezone-badge>
                  {resolveRangeTimezoneLock({ timezone, timeZone, utcOffset }).badgeLabel}
                </span>
              {/if}
              <span class={trailingSlotClass}>
                <CalendarDays class={calendarIconClass} aria-hidden="true" />
              </span>
            </button>
          {/if}
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="svadmin-date-picker-panel z-80 w-auto p-0" align="start">
        <DateRangePanel
          {value}
          {mode}
          {valueMode}
          {timeZone}
          {timezone}
          {utcOffset}
          {maxSpanDays}
          {minSpanDays}
          {onCanonicalUtcChange}
          {disambiguation}
          {min}
          {max}
          {disabledDate}
          {presets}
          {presetAllowed}
          {showTime}
          {showSecond}
          {picker}
          {allowEmpty}
          {needConfirm}
          {cellRender}
          {disabledTime}
          locale={activeLocale}
          {allowClear}
          {disabled}
          {shortcutsPosition}
          {dayStartOfWeek}
          {fixedTime}
          {clearRangeOnReselect}
          {extra}
          onapply={(next) => {
            value = next;
            emitChange(next);
            panelOpen = false;
          }}
          onclear={() => {
            clearRange();
            panelOpen = false;
          }}
        />
      </Popover.Content>
    </Popover.Root>
  </div>
{:else}
<div
  class={cn('flex items-center rounded-[2px]', className)}
  data-date-range-input
  data-size={size !== 'default' ? size : undefined}
  data-status={status !== 'normal' ? status : undefined}
  data-disabled={disabled ? 'true' : undefined}
>
  {#if presets.length > 0}
    <Select
      value=""
      {disabled}
      aria-label={i18n.t('dateInput.presets')}
      aria-describedby={describedby}
      aria-invalid={invalid || undefined}
      onchange={choosePreset}
    >
      <option value="">{i18n.t('dateInput.presets')}</option>
      {#each presets as preset, index (index)}
        <option value={String(index)} disabled={!presetAllowed(preset)}>{preset.label}</option>
      {/each}
    </Select>
  {/if}
  <DateTimeInput
    value={value?.start ?? null}
    {mode}
    {valueMode}
    {disambiguation}
    {...definedOptions({
      timeZone, min, max: startMax, step, disabledDate,
      id: startId, name: startName, describedby,
      maxInstant: instantMode ? validInstant(value?.end) : undefined,
      placeholder: startPlaceholder,
    })}
    {disabled}
    {required}
    {invalid}
    ariaLabel={startAriaLabel ?? i18n.t('common.startDate')}
    onchange={(next) => update('start', next)}
  />
  <span aria-hidden="true" class="mx-1.5 text-xs text-muted-foreground">{resolvedSeparator}</span>
  <DateTimeInput
    value={value?.end ?? null}
    {mode}
    {valueMode}
    {disambiguation}
    {...definedOptions({
      timeZone, min: endMin, max, step, disabledDate,
      id: endId, name: endName, describedby,
      minInstant: instantMode ? validInstant(value?.start) : undefined,
      placeholder: endPlaceholder,
    })}
    {disabled}
    {required}
    {invalid}
    ariaLabel={endAriaLabel ?? i18n.t('common.endDate')}
    onchange={(next) => update('end', next)}
  />
  {#if allowClear && (value?.start || value?.end) && !disabled}
    <button
      type="button"
      aria-label={clearRangeLabel}
      class="ms-1 text-muted-foreground hover:text-foreground text-xs p-1 rounded transition-colors"
      onclick={clearRange}
    >
      ✕
    </button>
  {/if}
</div>
{/if}
