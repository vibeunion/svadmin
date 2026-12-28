<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { Clock, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import * as Popover from './ui/popover/index.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import {
    formatTimeString,
    isTimeStringDisabled,
    padTimeUnit,
    parseTimeString,
    to12HourDisplay,
    to24HourValue,
  } from './time-picker-utils.js';
  import { datePickerRecipe } from '../recipes.js';
  import { cn } from '../utils.js';

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange'>;

  export interface TimePickerProps extends NativeProps {
    value?: string | null | undefined;
    defaultValue?: string | null | undefined;
    panel?: boolean | undefined;
    disableConfirm?: boolean | undefined;
    allowClear?: boolean | undefined;
    showSecond?: boolean | undefined;
    format?: string | undefined;
    placeholder?: string | undefined;
    hourStep?: number | undefined;
    minuteStep?: number | undefined;
    secondStep?: number | undefined;
    use12Hours?: boolean | undefined;
    locale?: string | undefined;
    disabledHours?: (() => number[]) | undefined;
    disabledMinutes?: ((selectedHour: number) => number[]) | undefined;
    disabledSeconds?: ((selectedHour: number, selectedMinute: number) => number[]) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'TimePicker'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'TimePicker'>> | undefined;
    style?: string | undefined;
    onchange?: ((value: string | null) => void) | undefined;
    onChange?: ((value: string | null) => void) | undefined;
  }

  let {
    value = $bindable(null),
    defaultValue,
    panel = true,
    disableConfirm = false,
    allowClear = true,
    showSecond,
    format,
    placeholder,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    locale: localeProp,
    disabledHours,
    disabledMinutes,
    disabledSeconds,
    disabled: disabledProp,
    classNames,
    styles,
    style,
    class: className = '',
    onchange,
    onChange,
    ...restProps
  }: TimePickerProps = $props();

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

  const effectiveShowSecond = $derived(
    showSecond !== undefined ? showSecond : format !== undefined ? format.includes('s') : true,
  );
  const resolvedSize = $derived.by(() => {
    const explicit = restProps.size ?? formCtx?.size();
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const resolvedVariant = $derived(restProps.variant ?? config.variant);
  const resolvedStatus = $derived(
    restProps.status && restProps.status !== 'normal'
      ? restProps.status
      : restProps.invalid
        ? 'error'
        : 'normal',
  );
  const resolvedPlaceholder = $derived(
    placeholder ?? componentText(i18n, activeLocale, 'timePicker.placeholder', config.localeMessages),
  );

  const usePanelMode = $derived(
    panel || disableConfirm || use12Hours || hourStep !== 1 || minuteStep !== 1 || secondStep !== 1 || Boolean(disabledHours || disabledMinutes || disabledSeconds),
  );
  let open = $state(false);
  let draft = $state(untrack(() => value ?? defaultValue ?? (effectiveShowSecond ? '00:00:00' : '00:00')));

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
  });

  function formatDisplayTime(input: string | null | undefined, fmt: string | undefined, showSec: boolean): string {
    if (!input) return '';
    const parts = parseTimeString(input);
    if (!fmt) return formatTimeString(parts, showSec);
    const { hour12, period } = to12HourDisplay(parts);
    return fmt
      .replace(/HH/g, padTimeUnit(parts.hour))
      .replace(/H/g, String(parts.hour))
      .replace(/hh/g, padTimeUnit(hour12))
      .replace(/h/g, String(hour12))
      .replace(/mm/g, padTimeUnit(parts.minute))
      .replace(/m/g, String(parts.minute))
      .replace(/ss/g, padTimeUnit(parts.second))
      .replace(/s/g, String(parts.second))
      .replace(/A/g, period)
      .replace(/a/g, period.toLowerCase());
  }

  function parseEditableTime(raw: string, fmt: string | undefined, showSec: boolean): string | null {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const ampmMatch = /\b(am|pm)\b/i.exec(trimmed);
    const period = ampmMatch?.[1]?.toUpperCase() as 'AM' | 'PM' | undefined;
    const clean = trimmed.replace(/\b(am|pm)\b/i, '').trim();
    const colonMatch = /^(\d{1,2})\s*[:：]\s*(\d{1,2})(?:\s*[:：]\s*(\d{1,2}))?$/.exec(clean);
    let hour: number;
    let minute: number;
    let second: number;
    if (colonMatch) {
      hour = Number(colonMatch[1]);
      minute = Number(colonMatch[2]);
      second = colonMatch[3] !== undefined ? Number(colonMatch[3]) : 0;
    } else if (fmt) {
      const nums = clean.match(/\d+/g);
      if (!nums || nums.length < 2) return null;
      hour = Number(nums[0]);
      minute = Number(nums[1]);
      second = nums[2] !== undefined ? Number(nums[2]) : 0;
    } else {
      return null;
    }
    if (!Number.isInteger(hour) || !Number.isInteger(minute) || !Number.isInteger(second)) return null;
    if (minute < 0 || minute > 59 || second < 0 || second > 59) return null;
    if (period) {
      if (hour < 1 || hour > 12) return null;
      hour = to24HourValue(hour, period);
    } else if (hour < 0 || hour > 23) {
      return null;
    }
    return formatTimeString({ hour, minute, second }, showSec);
  }

  const displayValue = $derived(formatDisplayTime(value, format, effectiveShowSecond));
  let editableText = $derived(displayValue);

  function emitChange(next: string | null): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function commitEditableText(): void {
    if (disabled) return;
    const trimmed = editableText.trim();
    if (trimmed === displayValue.trim()) return;
    if (!trimmed) {
      if (allowClear) {
        emitChange(null);
      } else {
        editableText = displayValue;
      }
      return;
    }
    const parsed = parseEditableTime(trimmed, format, effectiveShowSecond);
    if (
      parsed &&
      !isTimeStringDisabled(parsed, { disabledHours, disabledMinutes, disabledSeconds })
    ) {
      draft = parsed;
      emitChange(parsed);
    } else {
      editableText = displayValue;
    }
  }
</script>

{#snippet timePickerBody()}
  {@const slotMap = resolveSemanticAnatomy({
    component: 'TimePicker',
    props: { open, disabled, size: resolvedSize, variant: resolvedVariant, status: resolvedStatus, use12Hours },
    baseStyles: { root: style },
    configClassNames: config.semanticClassNames,
    configStyles: config.semanticStyles,
    classNames,
    styles,
  })}
  {#if !usePanelMode}
    <DateTimeInput {...restProps} bind:value {defaultValue} mode="time" {disabled} size={resolvedSize} variant={resolvedVariant} status={resolvedStatus} class={cn(slotMap.classes.root, className)} onchange={emitChange} />
  {:else}
    {#if restProps.name}
      <input type="hidden" name={restProps.name} value={value ?? ''} {disabled} />
    {/if}
    <Popover.Root bind:open>
      <Popover.Trigger {disabled} class={cn('w-full', slotMap.classes.root, className)} style={slotMap.styles.root}>
        {#snippet child({ props })}
          <div
            {...props}
            data-state={open ? 'open' : 'closed'}
            data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
            data-variant={resolvedVariant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={restProps.invalid || resolvedStatus === 'error' ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
            class={cn(dpRecipe.trigger, open && resolvedVariant !== 'borderless' && resolvedVariant !== 'underlined' && "border-[var(--ring)] bg-card", slotMap.classes.trigger)}
            style={slotMap.styles.trigger}
          >
            <input
              id={restProps.id}
              type="text"
              class="min-w-0 flex-1 bg-transparent font-mono text-inherit outline-none placeholder:text-muted-foreground"
              {disabled}
              required={restProps.required}
              placeholder={resolvedPlaceholder}
              aria-label={restProps.ariaLabel ?? resolvedPlaceholder}
              aria-invalid={restProps.invalid || resolvedStatus === 'error' || undefined}
              aria-describedby={restProps.describedby}
              bind:value={editableText}
              onclick={(event) => {
                event.stopPropagation();
                if (!disabled) open = true;
              }}
              onfocus={() => { if (!disabled) open = true; }}
              onblur={commitEditableText}
              onkeydown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  commitEditableText();
                  open = false;
                }
              }}
            />
            <span class="inline-flex shrink-0 items-center gap-1">
              {#if allowClear && value && !disabled}
                <button
                  type="button"
                  aria-label={componentText(i18n, activeLocale, 'colorPicker.clear', config.localeMessages)}
                  data-timepicker-clear
                  class="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                  onpointerdown={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                  }}
                  onclick={(event) => {
                    event.stopPropagation();
                    emitChange(null);
                    open = false;
                  }}
                >
                  <X class="h-3.5 w-3.5" />
                </button>
              {/if}
              <Clock class="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </span>
          </div>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class={cn("w-auto p-3", slotMap.classes.panel)} style={slotMap.styles.panel} align="start">
        <TimePickerPanel
          value={value ?? draft}
          showSecond={effectiveShowSecond}
          {hourStep}
          {minuteStep}
          {secondStep}
          {use12Hours}
          locale={activeLocale}
          {disabledHours}
          {disabledMinutes}
          {disabledSeconds}
          hideFooter={disableConfirm}
          onchange={(next) => {
            draft = next;
            if (disableConfirm) emitChange(next);
          }}
          onconfirm={(next) => {
            emitChange(next);
            open = false;
          }}
        />
      </Popover.Content>
    </Popover.Root>
  {/if}
{/snippet}
{@render timePickerBody()}
