<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale, weekdayLabels } from './component-messages.js';
  import { addMonths, buildCalendarDays, pad2 } from './date-picker-utils.js';
  import { cn } from '../utils.js';

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange'>;

  export interface DateTimePickerProps extends NativeProps {
    value?: string | null;
    panel?: boolean;
    showSecond?: boolean;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    use12Hours?: boolean;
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
    panel = false,
    showSecond = false,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    locale: localeProp,
    allowClear = true,
    placeholder,
    open: openProp,
    defaultOpen = false,
    disabled = false,
    class: className = '',
    onchange,
    onChange,
    onOpenChange,
    onclear,
    ...restProps
  }: DateTimePickerProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));

  let internalOpen = $state(untrack(() => defaultOpen));
  const isControlledOpen = $derived(openProp !== undefined);
  const open = $derived(openProp !== undefined ? openProp : internalOpen);
  function setOpen(next: boolean): void {
    if (!isControlledOpen) internalOpen = next;
    onOpenChange?.(next);
  }
  let viewMonth = $state(new Date());
  let draftDate = $state('');
  let draftTime = $state(untrack(() => (showSecond ? '00:00:00' : '00:00')));

  $effect(() => {
    if (open) {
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

  const weekdays = $derived(weekdayLabels(activeLocale));
  const days = $derived(
    buildCalendarDays(viewMonth.getFullYear(), viewMonth.getMonth(), {
      min: restProps.min,
      max: restProps.max,
      disabledDate: restProps.disabledDate,
    }),
  );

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
    emitChange(null);
    onclear?.();
    setOpen(false);
  }
</script>

{#if !panel}
  <DateTimeInput {...restProps} bind:value mode="datetime" {disabled} class={className} onchange={emitChange} />
{:else}
  <div class={cn('relative flex w-full items-center gap-1', className)}>
  <Popover.Root {open} onOpenChange={setOpen}>
    <Popover.Trigger {disabled} class="flex-1 min-w-0">
      {#snippet child({ props })}
        <button
          type="button"
          {...props}
          {disabled}
          aria-label={restProps.ariaLabel}
          class="svadmin-date-picker__trigger"
        >
          <span class={value ? 'text-foreground font-mono text-xs' : 'text-muted-foreground'}>
            {value || placeholder || componentText(i18n, activeLocale, 'datePicker.selectDate', config.localeMessages)}
          </span>
          <CalendarDays class="h-4 w-4 opacity-50" />
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class="svadmin-date-picker-panel w-auto p-3" align="start">
      <div class="flex flex-col gap-3 sm:flex-row" lang={activeLocale}>
        <div class="w-60">
          <div class="mb-2 flex items-center justify-between gap-0.5">
            <div class="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={componentText(i18n, activeLocale, 'datePicker.previousYear', config.localeMessages)}
                onclick={() => (viewMonth = addMonths(viewMonth, -12))}
              >
                <ChevronsLeft size={14} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={componentText(i18n, activeLocale, 'datePicker.previous', config.localeMessages)}
                onclick={() => (viewMonth = addMonths(viewMonth, -1))}
              >
                <ChevronLeft size={16} />
              </Button>
            </div>
            <span class="text-sm font-medium">{viewMonth.getFullYear()}-{pad2(viewMonth.getMonth() + 1)}</span>
            <div class="flex items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={componentText(i18n, activeLocale, 'datePicker.next', config.localeMessages)}
                onclick={() => (viewMonth = addMonths(viewMonth, 1))}
              >
                <ChevronRight size={16} />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={componentText(i18n, activeLocale, 'datePicker.nextYear', config.localeMessages)}
                onclick={() => (viewMonth = addMonths(viewMonth, 12))}
              >
                <ChevronsRight size={14} />
              </Button>
            </div>
          </div>
          <div class="svadmin-date-picker__weekdays">
            {#each weekdays as weekday, idx (idx)}<span>{weekday}</span>{/each}
          </div>
          <div class="svadmin-date-picker__days">
            {#each days as day (day.iso)}
              <button
                type="button"
                disabled={day.disabled}
                aria-pressed={draftDate === day.iso}
                class="svadmin-date-picker__cell svadmin-date-picker__day"
                class:is-outside={day.outside}
                class:is-today={day.today}
                class:is-selected={draftDate === day.iso}
                onclick={() => { if (!day.disabled) draftDate = day.iso; }}
              ><span>{day.day}</span></button>
            {/each}
          </div>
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
