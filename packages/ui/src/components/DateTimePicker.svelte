<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { hasComponentConfig, useComponentConfig, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText, monthLabel, resolveComponentLocale } from './component-messages.js';
  import {
    addMonths,
    buildCalendarDays,
    buildPickerMonths,
    buildPickerYears,
    getDefaultWeekStartsOn,
    isIsoDateDisabled,
    pad2,
    resolveDisabledTimeForDate,
    weekdayLabelsFromStart,
    type DatePickerDisabledTimeResult,
  } from './date-picker-utils.js';
  import type { DatePreset } from './DatePicker.svelte';
  import { datePickerRecipe } from '../recipes.js';
  import { cn } from '../utils.js';

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange'>;

  export interface DateTimePickerProps extends NativeProps {
    value?: string | null;
    defaultValue?: string | null;
    panel?: boolean;
    showSecond?: boolean;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    use12Hours?: boolean;
    disabledTime?: ((date: Date) => DatePickerDisabledTimeResult) | undefined;
    shortcuts?: DatePreset[] | undefined;
    presets?: DatePreset[] | undefined;
    dayStartOfWeek?: 0 | 1 | 6 | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    locale?: string;
    allowClear?: boolean;
    placeholder?: string;
    open?: boolean;
    defaultOpen?: boolean;
    onchange?: (value: string | null) => void;
    onChange?: (value: string | null) => void;
    onOpenChange?: (open: boolean) => void;
    onclear?: () => void;
  }

  let {
    value = $bindable(null),
    defaultValue,
    panel = true,
    showSecond = false,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    disabledTime,
    shortcuts,
    presets = [],
    dayStartOfWeek,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    locale: localeProp,
    allowClear = true,
    placeholder,
    open: openProp,
    defaultOpen = false,
    disabled: disabledProp,
    class: className = '',
    onchange,
    onChange,
    onOpenChange,
    onclear,
    ...restProps
  }: DateTimePickerProps = $props();

  const dpRecipe = datePickerRecipe();
  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const resolvedSize = $derived.by(() => {
    const explicit = sizeProp ?? formCtx?.size();
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const resolvedVariant = $derived<ControlVariant | undefined>(variantProp ?? config.variant);
  const resolvedStatus = $derived(status !== 'normal' ? status : restProps.invalid ? 'error' : 'normal');
  const effectiveShortcuts = $derived(shortcuts ?? presets);
  const useRichPanel = $derived(panel && restProps.valueMode !== 'instant');

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
  });

  let internalOpen = $state(untrack(() => defaultOpen));
  const isControlledOpen = $derived(openProp !== undefined);
  const open = $derived(openProp !== undefined ? openProp : internalOpen);
  function setOpen(next: boolean): void {
    if (!isControlledOpen) internalOpen = next;
    onOpenChange?.(next);
  }
  let viewMode = $state<'day' | 'month' | 'year'>('day');
  let viewMonth = $state(new Date());
  let draftDate = $state('');
  let draftTime = $state(untrack(() => (showSecond ? '00:00:00' : '00:00')));
  let editableText = $derived(value ?? '');

  $effect(() => {
    if (open) {
      viewMode = 'day';
      const [dPart, tPart] = (value ?? '').split(/[T ]/);
      if (dPart && /^\d{4}-\d{2}-\d{2}$/.test(dPart)) {
        draftDate = dPart;
        const parsed = new Date(`${dPart}T12:00:00`);
        if (!Number.isNaN(parsed.getTime())) viewMonth = parsed;
      } else {
        const now = new Date();
        draftDate = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;
      }
      draftTime = tPart ? tPart.slice(0, showSecond ? 8 : 5) : (showSecond ? '00:00:00' : '00:00');
    }
  });

  const resolvedDayStart = $derived<0 | 1 | 6>(dayStartOfWeek ?? getDefaultWeekStartsOn(activeLocale));
  const weekdays = $derived(weekdayLabelsFromStart(activeLocale, resolvedDayStart));
  const unitBounds = $derived({ min: restProps.min, max: restProps.max, disabledDate: restProps.disabledDate });
  const days = $derived(
    buildCalendarDays(viewMonth.getFullYear(), viewMonth.getMonth(), {
      ...unitBounds,
      weekStartsOn: resolvedDayStart,
    }),
  );
  const months = $derived(buildPickerMonths(viewMonth.getFullYear(), draftDate || null, (y, m) => monthLabel(activeLocale, y, m), unitBounds));
  const years = $derived(buildPickerYears(viewMonth.getFullYear(), draftDate || null, unitBounds));
  const resolvedTimeSpec = $derived(resolveDisabledTimeForDate(disabledTime, draftDate || null, viewMonth));

  function emitChange(next: string | null): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function confirmSelection(nextTime?: string): void {
    const t = nextTime ?? draftTime;
    const d = draftDate || `${viewMonth.getFullYear()}-${pad2(viewMonth.getMonth() + 1)}-01`;
    emitChange(`${d}T${t}`);
    setOpen(false);
  }

  function clear(): void {
    if (disabled) return;
    draftDate = '';
    draftTime = showSecond ? '00:00:00' : '00:00';
    editableText = '';
    emitChange(null);
    onclear?.();
    setOpen(false);
  }

  function handleEditableInput(raw: string): void {
    if (disabled) return;
    editableText = raw;
    const trimmed = raw.trim();
    if (!trimmed) {
      if (value !== null) emitChange(null);
      return;
    }
    const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)$/.exec(trimmed);
    const isoDate = match?.[1];
    const isoTime = match?.[2];
    if (isoDate && isoTime) {
      if (!isIsoDateDisabled(isoDate, unitBounds)) {
        draftDate = isoDate;
        draftTime = isoTime;
        const nextVal = `${isoDate}T${isoTime}`;
        if (nextVal !== value) emitChange(nextVal);
      }
    }
  }

  function commitEditableText(): void {
    if (disabled) return;
    const trimmed = editableText.trim();
    if (!trimmed) {
      if (value !== null) emitChange(null);
      return;
    }
    const match = /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2})?)$/.exec(trimmed);
    const isoDate = match?.[1];
    const isoTime = match?.[2];
    if (isoDate && isoTime && !isIsoDateDisabled(isoDate, unitBounds)) {
      const nextVal = `${isoDate}T${isoTime}`;
      if (nextVal !== value) emitChange(nextVal);
    } else {
      editableText = value ?? '';
    }
  }

  const headerTitle = $derived(
    viewMode === 'year'
      ? `${Math.floor(viewMonth.getFullYear() / 12) * 12} – ${Math.floor(viewMonth.getFullYear() / 12) * 12 + 11}`
      : viewMode === 'month'
        ? String(viewMonth.getFullYear())
        : `${viewMonth.getFullYear()}-${pad2(viewMonth.getMonth() + 1)}`,
  );

  function moveStep(delta: number): void {
    if (viewMode === 'year') {
      viewMonth = new Date(viewMonth.getFullYear() + delta * 12, viewMonth.getMonth(), 1);
    } else if (viewMode === 'month') {
      viewMonth = new Date(viewMonth.getFullYear() + delta, viewMonth.getMonth(), 1);
    } else {
      viewMonth = addMonths(viewMonth, delta);
    }
  }
</script>

{#if !useRichPanel}
  <DateTimeInput {...restProps} bind:value {defaultValue} mode="datetime" {disabled} size={resolvedSize} variant={resolvedVariant} status={resolvedStatus} class={className} onchange={emitChange} />
{:else}
  <div class={cn('relative flex w-full items-center gap-1', className)}>
    {#if restProps.name}
      <input type="hidden" name={restProps.name} value={value ?? ''} {disabled} />
    {/if}
    <Popover.Root {open} onOpenChange={setOpen}>
      <Popover.Trigger {disabled} class="flex-1 min-w-0">
        {#snippet child({ props })}
          <div
            {...props}
            class={dpRecipe.trigger}
            data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
            data-variant={resolvedVariant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={restProps.invalid || resolvedStatus === 'error' ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
          >
            <input
              id={restProps.id}
              type="text"
              class="min-w-0 flex-1 bg-transparent font-mono text-inherit outline-none placeholder:text-muted-foreground"
              {disabled}
              required={restProps.required}
              placeholder={placeholder || componentText(i18n, activeLocale, 'datePicker.selectDate', config.localeMessages)}
              aria-label={restProps.ariaLabel ?? placeholder ?? componentText(i18n, activeLocale, 'datePicker.selectDate', config.localeMessages)}
              aria-invalid={restProps.invalid || resolvedStatus === 'error' || undefined}
              aria-describedby={restProps.describedby}
              value={editableText}
              onclick={(e) => { e.stopPropagation(); if (!disabled) setOpen(true); }}
              onfocus={() => { if (!disabled) setOpen(true); }}
              oninput={(e) => handleEditableInput((e.currentTarget as HTMLInputElement).value)}
              onblur={commitEditableText}
              onkeydown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitEditableText();
                  setOpen(false);
                }
              }}
            />
            <CalendarDays class="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </div>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="svadmin-date-picker-panel z-80 w-auto p-3" align="start">
        <div class="flex flex-col gap-3 sm:flex-row" lang={activeLocale}>
          {#if effectiveShortcuts.length > 0}
            <aside class="flex flex-col gap-1 border-e border-border pe-2 min-w-24">
              {#each effectiveShortcuts as preset, idx (`${preset.label}-${idx}`)}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  class="justify-start text-xs"
                  onclick={() => { emitChange(typeof preset.value === 'function' ? preset.value() : preset.value); setOpen(false); }}
                >{preset.label}</Button>
              {/each}
            </aside>
          {/if}
          <div class="w-60">
            <div class="mb-2 flex items-center justify-between gap-0.5">
              <div class="flex items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={componentText(i18n, activeLocale, 'datePicker.previousYear', config.localeMessages)}
                  onclick={() => (viewMonth = addMonths(viewMonth, viewMode === 'year' ? -144 : -12))}
                >
                  <ChevronsLeft size={14} class="rtl:rotate-180" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={componentText(i18n, activeLocale, 'datePicker.previous', config.localeMessages)}
                  onclick={() => moveStep(-1)}
                >
                  <ChevronLeft size={16} class="rtl:rotate-180" />
                </Button>
              </div>
              <button
                type="button"
                class="rounded px-2 py-1 text-sm font-medium hover:bg-muted"
                onclick={() => { viewMode = viewMode === 'day' ? 'month' : viewMode === 'month' ? 'year' : 'day'; }}
              >{headerTitle}</button>
              <div class="flex items-center">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={componentText(i18n, activeLocale, 'datePicker.next', config.localeMessages)}
                  onclick={() => moveStep(1)}
                >
                  <ChevronRight size={16} class="rtl:rotate-180" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={componentText(i18n, activeLocale, 'datePicker.nextYear', config.localeMessages)}
                  onclick={() => (viewMonth = addMonths(viewMonth, viewMode === 'year' ? 144 : 12))}
                >
                  <ChevronsRight size={14} class="rtl:rotate-180" />
                </Button>
              </div>
            </div>
            {#if viewMode === 'day'}
              <div class="svadmin-date-picker__weekdays grid grid-cols-7 [&>span]:flex [&>span]:h-8 [&>span]:items-center [&>span]:justify-center [&>span]:text-center [&>span]:text-[length:var(--svadmin-text-body)] [&>span]:leading-none [&>span]:font-medium [&>span]:text-muted-foreground">
                {#each weekdays as weekday, idx (idx)}<span>{weekday}</span>{/each}
              </div>
              <div class="svadmin-date-picker__days grid grid-cols-7">
                {#each days as day (day.iso)}
                  <button
                    type="button"
                    disabled={day.disabled}
                    aria-pressed={draftDate === day.iso}
                    class="svadmin-date-picker__cell svadmin-date-picker__day relative inline-flex min-h-8 cursor-pointer items-center justify-center rounded-none border-0 bg-transparent pt-0.5 pb-1.5 font-[inherit] text-[length:var(--svadmin-text-body)] font-medium text-foreground focus-visible:[outline:var(--svadmin-focus-width)_solid_var(--ring)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-1,var(--background))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 [&>span]:inline-grid [&>span]:h-[24px] [&>span]:min-w-[24px] [&>span]:place-items-center [&>span]:rounded-full [&>span]:leading-none disabled:[&>span]:bg-transparent disabled:[&>span]:text-[var(--svadmin-text-4)] hover:not(:disabled):not(.is-selected):[&>span]:bg-[var(--svadmin-fill-3,var(--border))] hover:not(:disabled):not(.is-selected):[&>span]:text-foreground [&.is-outside>span]:text-[var(--svadmin-text-4)] [&.is-selected>span]:bg-[var(--svadmin-date-picker-cell-active-bg,var(--primary))] [&.is-selected>span]:text-primary-foreground [&.is-today]:after:absolute [&.is-today]:after:start-1/2 [&.is-today]:after:-bottom-0.5 [&.is-today]:after:-ms-0.5 [&.is-today]:after:h-[4px] [&.is-today]:after:w-[4px] [&.is-today]:after:rounded-full [&.is-today]:after:bg-primary [&.is-today]:after:content-['']"
                    class:is-outside={day.outside}
                    class:is-today={day.today}
                    class:is-selected={draftDate === day.iso}
                    onclick={() => { if (!day.disabled) draftDate = day.iso; }}
                  ><span>{day.day}</span></button>
                {/each}
              </div>
            {:else if viewMode === 'month'}
              <div class="grid grid-cols-3 gap-1">
                {#each months as m (m.key)}
                  <button
                    type="button"
                    disabled={m.disabled}
                    class="svadmin-date-picker__cell inline-flex h-12 min-h-8 cursor-pointer items-center justify-center rounded-[var(--border-radius-small,2px)] border-0 bg-transparent font-[inherit] text-[length:var(--svadmin-text-body)] font-medium text-foreground hover:not(:disabled):bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 [&.is-selected]:bg-primary [&.is-selected]:text-primary-foreground"
                    class:is-selected={m.selected}
                    onclick={() => { viewMonth = new Date(viewMonth.getFullYear(), m.month, 1); viewMode = 'day'; }}
                  >{m.label}</button>
                {/each}
              </div>
            {:else}
              <div class="grid grid-cols-3 gap-1">
                {#each years as y (y.key)}
                  <button
                    type="button"
                    disabled={y.disabled}
                    class="svadmin-date-picker__cell inline-flex h-11 min-h-8 cursor-pointer items-center justify-center rounded-[var(--border-radius-small,2px)] border-0 bg-transparent font-[inherit] text-[length:var(--svadmin-text-body)] font-medium text-foreground hover:not(:disabled):bg-[var(--svadmin-fill-3,var(--border))] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 [&.is-selected]:bg-primary [&.is-selected]:text-primary-foreground"
                    class:is-selected={y.selected}
                    onclick={() => { viewMonth = new Date(y.year, viewMonth.getMonth(), 1); viewMode = 'month'; }}
                  >{y.year}</button>
                {/each}
              </div>
            {/if}
            {#if value && allowClear && !disabled}
              <div class="mt-2 flex justify-end border-t border-border pt-1">
                <Button type="button" variant="ghost" size="sm" data-datetime-picker-clear onclick={clear}>
                  {componentText(i18n, activeLocale, 'datePicker.clear', config.localeMessages)}
                </Button>
              </div>
            {/if}
          </div>
          <div class="border-t pt-2 sm:border-s sm:border-t-0 sm:ps-3 sm:pt-0">
            <TimePickerPanel
              value={draftTime}
              {showSecond}
              {hourStep}
              {minuteStep}
              {secondStep}
              {use12Hours}
              disabledHours={resolvedTimeSpec.disabledHours}
              disabledMinutes={resolvedTimeSpec.disabledMinutes}
              disabledSeconds={resolvedTimeSpec.disabledSeconds}
              locale={activeLocale}
              onchange={(t) => { draftTime = t; }}
              onconfirm={(t) => confirmSelection(t)}
            />
          </div>
        </div>
      </Popover.Content>
    </Popover.Root>
    {#if value && allowClear && !disabled}
      <button
        type="button"
        data-date-picker-clear
        aria-label={componentText(i18n, activeLocale, 'datePicker.clear', config.localeMessages)}
        class="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        onclick={(e) => { e.stopPropagation(); clear(); }}
      ><X size={12} /></button>
    {/if}
  </div>
{/if}
