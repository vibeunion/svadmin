<script lang="ts">
  import { Clock, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useComponentConfig } from './component-config.js';
  import { normalizeTimeRange } from './time-picker-utils.js';
  import { cn } from '../utils.js';

  export interface TimeRangeValue {
    start: string | null;
    end: string | null;
  }

  interface Props {
    value?: TimeRangeValue | null | undefined;
    panel?: boolean;
    disableConfirm?: boolean;
    showSecond?: boolean;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    use12Hours?: boolean;
    allowClear?: boolean;
    disabled?: boolean;
    disabledHours?: () => number[];
    disabledMinutes?: (selectedHour: number) => number[];
    disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[];
    locale?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: TimeRangeValue) => void) | undefined;
    onChange?: ((value: TimeRangeValue) => void) | undefined;
  }

  let {
    value = $bindable(null),
    panel = true,
    disableConfirm = false,
    showSecond = true,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    allowClear = true,
    disabled = false,
    disabledHours,
    disabledMinutes,
    disabledSeconds,
    locale: localeProp,
    class: className = '',
    onchange,
    onChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));

  let open = $state(false);
  let draftStart = $state(value?.start ?? '00:00:00');
  let draftEnd = $state(value?.end ?? '23:59:59');

  $effect(() => {
    if (open) {
      draftStart = value?.start ?? (showSecond ? '00:00:00' : '00:00');
      draftEnd = value?.end ?? (showSecond ? '23:59:59' : '23:59');
    }
  });

  function emit(next: TimeRangeValue): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function applyRange(): void {
    const [start, end] = normalizeTimeRange(draftStart, draftEnd);
    emit({ start, end });
    open = false;
  }

  function handleNativeInput(part: 'start' | 'end', event: Event): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) return;
    const next: TimeRangeValue = {
      start: part === 'start' ? (target.value || null) : (value?.start ?? null),
      end: part === 'end' ? (target.value || null) : (value?.end ?? null),
    };
    emit(next);
  }

  function handleClear(event: MouseEvent): void {
    event.stopPropagation();
    emit({ start: null, end: null });
    open = false;
  }

  const hasValue = $derived(Boolean(value?.start || value?.end));
  const summaryText = $derived(
    hasValue
      ? `${value?.start ?? '--:--'} ~ ${value?.end ?? '--:--'}`
      : `${componentText(i18n, activeLocale, 'timePicker.startPlaceholder', config.localeMessages)} ~ ${componentText(i18n, activeLocale, 'timePicker.endPlaceholder', config.localeMessages)}`,
  );
</script>

{#if !panel}
  <div class={cn('svadmin-time-range inline-flex items-center gap-2', className)} data-svadmin-component="TimeRangePicker">
    <input
      type="time"
      step={showSecond ? 1 : 60}
      value={value?.start ?? ''}
      {disabled}
      aria-label={componentText(i18n, activeLocale, 'timePicker.startPlaceholder', config.localeMessages)}
      class="svadmin-input"
      oninput={(e) => handleNativeInput('start', e)}
    />
    <span class="text-muted-foreground">~</span>
    <input
      type="time"
      step={showSecond ? 1 : 60}
      value={value?.end ?? ''}
      {disabled}
      aria-label={componentText(i18n, activeLocale, 'timePicker.endPlaceholder', config.localeMessages)}
      class="svadmin-input"
      oninput={(e) => handleNativeInput('end', e)}
    />
  </div>
{:else}
  <Popover.Root bind:open>
    <Popover.Trigger {disabled} class={cn('w-full', className)}>
      {#snippet child({ props })}
        <button
          type="button"
          {...props}
          {disabled}
          data-svadmin-component="TimeRangePicker"
          class="svadmin-date-picker__trigger"
        >
          <span class={hasValue ? 'text-foreground font-mono text-xs' : 'text-muted-foreground text-xs'}>
            {summaryText}
          </span>
          <span class="inline-flex items-center gap-1">
            {#if hasValue && allowClear && !disabled}
              <span
                role="button"
                tabindex="0"
                aria-label={componentText(i18n, activeLocale, 'colorPicker.clear', config.localeMessages)}
                onclick={handleClear}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleClear(e as unknown as MouseEvent); }}
                class="rounded p-0.5 hover:bg-muted"
              >
                <X class="h-3.5 w-3.5 opacity-60" />
              </span>
            {/if}
            <Clock class="h-3.5 w-3.5 opacity-60" />
          </span>
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-auto p-3" align="start">
      <div class="grid gap-3 sm:grid-cols-2" lang={activeLocale}>
        <div data-time-range-side="start">
          <div class="mb-1 text-xs font-medium text-muted-foreground">
            {componentText(i18n, activeLocale, 'timePicker.startPlaceholder', config.localeMessages)}
          </div>
          <TimePickerPanel
            value={draftStart}
            {showSecond}
            {hourStep}
            {minuteStep}
            {secondStep}
            {use12Hours}
            locale={activeLocale}
            {disabledHours}
            {disabledMinutes}
            {disabledSeconds}
            hideFooter
            onchange={(v) => {
              draftStart = v;
              if (disableConfirm) {
                const [start, end] = normalizeTimeRange(draftStart, draftEnd);
                emit({ start, end });
              }
            }}
          />
        </div>
        <div data-time-range-side="end">
          <div class="mb-1 text-xs font-medium text-muted-foreground">
            {componentText(i18n, activeLocale, 'timePicker.endPlaceholder', config.localeMessages)}
          </div>
          <TimePickerPanel
            value={draftEnd}
            {showSecond}
            {hourStep}
            {minuteStep}
            {secondStep}
            {use12Hours}
            locale={activeLocale}
            {disabledHours}
            {disabledMinutes}
            {disabledSeconds}
            hideFooter
            onchange={(v) => {
              draftEnd = v;
              if (disableConfirm) {
                const [start, end] = normalizeTimeRange(draftStart, draftEnd);
                emit({ start, end });
              }
            }}
          />
        </div>
      </div>
      {#if !disableConfirm}
        <div class="mt-2 flex justify-end gap-2 border-t border-border pt-2">
          <Button type="button" size="sm" onclick={applyRange}>
            {componentText(i18n, activeLocale, 'common.confirm', config.localeMessages)}
          </Button>
        </div>
      {/if}
    </Popover.Content>
  </Popover.Root>
{/if}
