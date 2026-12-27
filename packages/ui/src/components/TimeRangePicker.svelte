<script lang="ts">
  import { Clock, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { normalizeTimeRange, parseTimeString } from './time-picker-utils.js';
  import { datePickerRecipe } from '../recipes.js';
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
    format?: string | undefined;
    placeholder?: [string, string] | undefined;
    order?: boolean | undefined;
    allowClear?: boolean;
    disabled?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal' | undefined;
    invalid?: boolean | undefined;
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
    format,
    placeholder,
    order = true,
    allowClear = true,
    disabled: disabledProp,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    invalid = false,
    disabledHours,
    disabledMinutes,
    disabledSeconds,
    locale: localeProp,
    class: className = '',
    onchange,
    onChange,
  }: Props = $props();

  const dpRecipe = datePickerRecipe();
  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const resolvedVariant = $derived<ControlVariant | undefined>(variantProp ?? config.variant);
  const resolvedStatus = $derived(status !== 'normal' ? status : invalid ? 'error' : 'normal');
  const isInvalid = $derived(invalid || resolvedStatus === 'error');
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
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

  const startParts = $derived(parseTimeString(draftStart));

  function endDisabledHours(): number[] {
    const base = new Set(disabledHours?.() ?? []);
    if (order) {
      for (let h = 0; h < startParts.hour; h += 1) base.add(h);
    }
    return [...base];
  }

  function endDisabledMinutes(selectedHour: number): number[] {
    const base = new Set(disabledMinutes?.(selectedHour) ?? []);
    if (order && selectedHour === startParts.hour) {
      for (let m = 0; m < startParts.minute; m += 1) base.add(m);
    }
    return [...base];
  }

  function endDisabledSeconds(selectedHour: number, selectedMinute: number): number[] {
    const base = new Set(disabledSeconds?.(selectedHour, selectedMinute) ?? []);
    if (order && selectedHour === startParts.hour && selectedMinute === startParts.minute) {
      for (let s = 0; s < startParts.second; s += 1) base.add(s);
    }
    return [...base];
  }

  function emit(next: TimeRangeValue): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function formatClockDisplay(raw: string | null | undefined): string {
    if (!raw) return '--:--';
    const [hhRaw = '00', mmRaw = '00', ssRaw = '00'] = raw.split(':');
    const hh24 = Number(hhRaw) || 0;
    const period = hh24 >= 12 ? 'PM' : 'AM';
    const hh12 = hh24 % 12 || 12;
    const activeFmt = format ?? (use12Hours ? (showSecond ? 'hh:mm:ss a' : 'hh:mm a') : (showSecond ? 'HH:mm:ss' : 'HH:mm'));
    return activeFmt
      .replaceAll('HH', hhRaw.padStart(2, '0'))
      .replaceAll('hh', String(hh12).padStart(2, '0'))
      .replaceAll('mm', mmRaw.padStart(2, '0'))
      .replaceAll('ss', ssRaw.padStart(2, '0'))
      .replaceAll('a', period.toLowerCase())
      .replaceAll('A', period);
  }

  function applyRange(): void {
    const [start, end] = order ? normalizeTimeRange(draftStart, draftEnd) : [draftStart, draftEnd];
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

  const startPlaceholderText = $derived(
    placeholder?.[0] ?? componentText(i18n, activeLocale, 'timePicker.startPlaceholder', config.localeMessages),
  );
  const endPlaceholderText = $derived(
    placeholder?.[1] ?? componentText(i18n, activeLocale, 'timePicker.endPlaceholder', config.localeMessages),
  );
  const hasValue = $derived(Boolean(value?.start || value?.end));
  const summaryText = $derived(
    hasValue
      ? `${formatClockDisplay(value?.start)} ~ ${formatClockDisplay(value?.end)}`
      : `${startPlaceholderText} ~ ${endPlaceholderText}`,
  );
</script>

{#if !panel}
  <div
    class={cn('svadmin-time-range inline-flex items-center gap-2', className)}
    data-svadmin-component="TimeRangePicker"
    data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
    data-variant={resolvedVariant}
    data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
    data-invalid={isInvalid ? 'true' : undefined}
  >
    <input
      type="time"
      step={showSecond ? 1 : 60}
      value={value?.start ?? ''}
      {disabled}
      data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
      data-variant={resolvedVariant}
      data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
      aria-invalid={isInvalid || undefined}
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
      data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
      data-variant={resolvedVariant}
      data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
      aria-invalid={isInvalid || undefined}
      aria-label={componentText(i18n, activeLocale, 'timePicker.endPlaceholder', config.localeMessages)}
      class="svadmin-input"
      oninput={(e) => handleNativeInput('end', e)}
    />
  </div>
{:else}
  <Popover.Root bind:open>
    <div class={cn('svadmin-time-range-wrap group/trigger relative inline-flex w-full items-center', className)}>
      <Popover.Trigger {disabled} class="w-full">
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            {disabled}
            data-state={open ? 'open' : 'closed'}
            data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
            data-variant={resolvedVariant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={isInvalid ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
            data-svadmin-component="TimeRangePicker"
            class={cn(
              dpRecipe.trigger,
              open && resolvedVariant !== 'borderless' && resolvedVariant !== 'underlined' && 'border-[var(--ring)] bg-card',
            )}
          >
            <span class={hasValue ? 'font-mono text-sm text-foreground' : 'text-sm text-muted-foreground'}>
              {summaryText}
            </span>
            <span class={cn('inline-flex size-4 items-center justify-center', hasValue && allowClear && !disabled && 'group-hover/trigger:opacity-0')}>
              <Clock class="h-3.5 w-3.5 opacity-60" />
            </span>
          </button>
        {/snippet}
      </Popover.Trigger>
      {#if hasValue && allowClear && !disabled}
        <button
          type="button"
          data-time-range-clear
          aria-label={componentText(i18n, activeLocale, 'colorPicker.clear', config.localeMessages)}
          onclick={handleClear}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleClear(e as unknown as MouseEvent);
            }
          }}
          class="absolute inset-e-3 z-10 inline-flex size-4 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/trigger:opacity-100 focus-visible:opacity-100 cursor-pointer"
        >
          <X class="h-3.5 w-3.5" />
        </button>
      {/if}
    </div>
    <Popover.Content class="w-auto rounded-[4px] p-3" align="start">
      <div class="grid gap-3 sm:grid-cols-2" lang={activeLocale}>
        <div data-time-range-side="start">
          <div class="mb-1 text-xs font-medium text-muted-foreground">
            {startPlaceholderText}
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
                const [start, end] = order ? normalizeTimeRange(draftStart, draftEnd) : [draftStart, draftEnd];
                emit({ start, end });
              }
            }}
          />
        </div>
        <div data-time-range-side="end">
          <div class="mb-1 text-xs font-medium text-muted-foreground">
            {endPlaceholderText}
          </div>
          <TimePickerPanel
            value={draftEnd}
            {showSecond}
            {hourStep}
            {minuteStep}
            {secondStep}
            {use12Hours}
            locale={activeLocale}
            disabledHours={endDisabledHours}
            disabledMinutes={endDisabledMinutes}
            disabledSeconds={endDisabledSeconds}
            hideFooter
            onchange={(v) => {
              draftEnd = v;
              if (disableConfirm) {
                const [start, end] = order ? normalizeTimeRange(draftStart, draftEnd) : [draftStart, draftEnd];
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
