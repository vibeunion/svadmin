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
              class="svadmin-date-range-trigger"
              class:svadmin-date-range-trigger--with-clear={hasClearableRange}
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
              <span class="svadmin-date-range-trigger__trailing">
                <CalendarDays class="svadmin-date-range-trigger__calendar h-4 w-4" aria-hidden="true" />
                {#if hasClearableRange}
                  <button
                    type="button"
                    class="svadmin-date-range-clear"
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
              class="svadmin-date-range-trigger"
              class:svadmin-date-range-trigger--with-clear={hasClearableRange}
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
              <span class="svadmin-date-range-trigger__trailing">
                <CalendarDays class="svadmin-date-range-trigger__calendar h-4 w-4" aria-hidden="true" />
                <button
                  type="button"
                  class="svadmin-date-range-clear"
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
              class="svadmin-date-range-trigger"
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
              <span class="svadmin-date-range-trigger__trailing">
                <CalendarDays class="svadmin-date-range-trigger__calendar h-4 w-4" aria-hidden="true" />
              </span>
            </button>
          {/if}
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="svadmin-date-picker-panel w-auto p-0" align="start">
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

<style>
  .svadmin-date-range-trigger {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    width: 100%;
    min-height: var(--svadmin-control-h);
    padding: 0 0.75rem;
    border: 1px solid var(--svadmin-input-border-color, transparent);
    border-radius: var(--border-radius-small, 2px);
    background-color: var(--svadmin-input-bg, var(--svadmin-fill-2, var(--muted)));
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    cursor: pointer;
    box-shadow: none;
    transition:
      background-color var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-standard, ease),
      border-color var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-standard, ease);
  }
  .svadmin-date-range-trigger[data-size='mini'] {
    min-height: 24px;
    padding: 0 0.5rem;
    font-size: 0.75rem;
  }
  .svadmin-date-range-trigger[data-size='small'] {
    min-height: 28px;
    padding: 0 0.625rem;
    font-size: 0.8125rem;
  }
  .svadmin-date-range-trigger[data-size='large'] {
    min-height: 36px;
    padding: 0 0.875rem;
    font-size: 0.9375rem;
  }
  .svadmin-date-range-trigger:hover:not(:disabled, [data-disabled='true']) {
    background-color: var(--svadmin-input-hover-bg, var(--svadmin-fill-3, var(--border)));
  }
  .svadmin-date-range-trigger:is(:focus-visible, :focus-within, [data-state='open'], [aria-expanded='true']):not([data-variant='borderless'], [data-variant='underlined'], :disabled, [data-disabled='true']) {
    background-color: var(--svadmin-input-focus-bg, var(--card));
    border-color: var(--svadmin-input-focus-border-color, var(--ring));
    box-shadow: none;
  }
  .svadmin-date-range-trigger[data-variant='filled'] {
    background-color: var(--svadmin-input-bg, var(--svadmin-fill-2, var(--muted)));
    border-color: transparent;
  }
  .svadmin-date-range-trigger[data-variant='outlined']:not(:disabled, [data-disabled='true'], [data-status='error'], [data-status='warning'], [data-invalid='true']) {
    border-color: var(--border);
    background-color: var(--card);
  }
  .svadmin-date-range-trigger[data-variant='borderless'] {
    background-color: transparent;
    border-color: transparent;
  }
  .svadmin-date-range-trigger[data-variant='underlined'] {
    background-color: transparent;
    border-width: 0 0 1px 0;
    border-color: transparent;
    border-block-end-color: var(--border);
    border-radius: 0;
    padding-inline: 0;
  }
  .svadmin-date-range-trigger:is([data-status='error'], [data-invalid='true']):not(:disabled, [data-disabled='true']) {
    border-color: transparent;
    background-color: var(--danger-light-1);
  }
  .svadmin-date-range-trigger:is([data-status='error'], [data-invalid='true']):not(:disabled, [data-disabled='true']):hover {
    border-color: transparent;
    background-color: var(--danger-light-2);
  }
  .svadmin-date-range-trigger:is([data-status='error'], [data-invalid='true']):is(:focus-visible, :focus-within, [data-state='open'], [aria-expanded='true']):not(:disabled, [data-disabled='true']) {
    background-color: var(--card);
    border-color: var(--destructive);
  }
  .svadmin-date-range-trigger:is([data-status='error'], [data-invalid='true'])[data-variant='outlined'] {
    border-color: var(--destructive);
    background-color: var(--card);
  }
  .svadmin-date-range-trigger[data-status='warning']:not(:disabled, [data-disabled='true']) {
    border-color: transparent;
    background-color: var(--warning-light-1);
  }
  .svadmin-date-range-trigger[data-status='warning']:not(:disabled, [data-disabled='true']):hover {
    border-color: transparent;
    background-color: var(--warning-light-2);
  }
  .svadmin-date-range-trigger[data-status='warning']:is(:focus-visible, :focus-within, [data-state='open'], [aria-expanded='true']):not(:disabled, [data-disabled='true']) {
    background-color: var(--card);
    border-color: var(--warning);
  }
  .svadmin-date-range-trigger:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-date-range-trigger__trailing {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    margin-inline-start: auto;
    flex: 0 0 auto;
  }
  .svadmin-date-range-trigger__calendar {
    opacity: 0.5;
    transition: opacity var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-standard, ease);
  }
  .svadmin-date-range-clear {
    position: absolute;
    inset: 0;
    display: inline-grid;
    place-items: center;
    width: 14px;
    height: 14px;
    margin: auto;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: var(--svadmin-fill-3, var(--border));
    color: var(--muted-foreground);
    cursor: pointer;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-standard, ease),
      color var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-standard, ease);
  }
  .svadmin-date-range-trigger:hover .svadmin-date-range-clear,
  .svadmin-date-range-trigger:focus-within .svadmin-date-range-clear,
  .svadmin-date-range-trigger[data-state='open'] .svadmin-date-range-clear {
    opacity: 1;
    pointer-events: auto;
    color: var(--foreground);
  }
  .svadmin-date-range-trigger--with-clear:hover .svadmin-date-range-trigger__calendar,
  .svadmin-date-range-trigger--with-clear:focus-within .svadmin-date-range-trigger__calendar {
    opacity: 0;
  }
  .svadmin-date-range-trigger:disabled,
  .svadmin-date-range-trigger[data-disabled='true'] {
    cursor: not-allowed;
    opacity: 1;
    border-color: transparent;
    background-color: var(--svadmin-fill-2, var(--muted));
    color: var(--svadmin-text-4);
  }
</style>
