<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/svelte';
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
    onchange?: (value: string | null) => void;
    onChange?: (value: string | null) => void;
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
    disabled = false,
    class: className = '',
    onchange,
    onChange,
    ...restProps
  }: DateTimePickerProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));

  let open = $state(false);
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
    open = false;
  }
</script>

{#if !panel}
  <DateTimeInput {...restProps} bind:value mode="datetime" {disabled} class={className} onchange={emitChange} />
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger {disabled} class={cn('w-full', className)}>
      {#snippet child({ props })}
        <button
          type="button"
          {...props}
          {disabled}
          aria-label={restProps.ariaLabel}
          class="svadmin-date-picker__trigger"
        >
          <span class={value ? 'text-foreground font-mono text-xs' : 'text-muted-foreground'}>
            {value || componentText(i18n, activeLocale, 'datePicker.selectDate', config.localeMessages)}
          </span>
          <CalendarDays class="h-4 w-4 opacity-50" />
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class="svadmin-date-picker-panel w-auto p-3" align="start">
      <div class="flex flex-col gap-3 sm:flex-row" lang={activeLocale}>
        <div class="w-60">
          <div class="mb-2 flex items-center justify-between">
            <Button type="button" variant="ghost" size="icon-sm" onclick={() => (viewMonth = addMonths(viewMonth, -1))}>
              <ChevronLeft size={16} />
            </Button>
            <span class="text-sm font-medium">{viewMonth.getFullYear()}-{pad2(viewMonth.getMonth() + 1)}</span>
            <Button type="button" variant="ghost" size="icon-sm" onclick={() => (viewMonth = addMonths(viewMonth, 1))}>
              <ChevronRight size={16} />
            </Button>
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
        </div>
        <div class="border-t pt-2 sm:border-l sm:border-t-0 sm:pl-3 sm:pt-0">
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
{/if}
