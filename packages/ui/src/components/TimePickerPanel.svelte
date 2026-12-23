<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig } from './component-config.js';
  import { isRtlDirection, useComponentConfig } from './component-config.js';
  import {
    buildTimeRange,
    formatTimeString,
    padTimeUnit,
    parseTimeString,
    to12HourDisplay,
    to24HourValue,
    type TimeParts,
  } from './time-picker-utils.js';

  interface Props {
    value?: string | null | undefined;
    showSecond?: boolean;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    use12Hours?: boolean;
    locale?: string | undefined;
    disabledHours?: (() => number[]) | undefined;
    disabledMinutes?: ((selectedHour: number) => number[]) | undefined;
    disabledSeconds?: ((selectedHour: number, selectedMinute: number) => number[]) | undefined;
    hideFooter?: boolean;
    onchange?: ((value: string) => void) | undefined;
    onconfirm?: ((value: string) => void) | undefined;
  }

  let {
    value,
    showSecond = true,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    locale: localeProp,
    disabledHours,
    disabledMinutes,
    disabledSeconds,
    hideFooter = false,
    onchange,
    onconfirm,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const hoursLabel = $derived(componentText(i18n, activeLocale, 'timePicker.hours', config.localeMessages));
  const minutesLabel = $derived(componentText(i18n, activeLocale, 'timePicker.minutes', config.localeMessages));
  const secondsLabel = $derived(componentText(i18n, activeLocale, 'timePicker.seconds', config.localeMessages));
  const periodLabel = $derived(componentText(i18n, activeLocale, 'timePicker.period', config.localeMessages));

  let parts = $state<TimeParts>(untrack(() => parseTimeString(value)));
  let period = $state<'AM' | 'PM'>(untrack(() => (parseTimeString(value).hour >= 12 ? 'PM' : 'AM')));
  let panelEl = $state<HTMLDivElement | null>(null);

  $effect(() => {
    if (value) {
      const parsed = parseTimeString(value);
      parts = parsed;
      period = parsed.hour >= 12 ? 'PM' : 'AM';
    }
  });

  function scrollSelectedColumnsIntoView(): void {
    if (!panelEl) return;
    const cols = panelEl.querySelectorAll<HTMLElement>('[data-time-col]');
    for (const col of cols) {
      const selected = col.querySelector<HTMLElement>('.is-selected');
      if (!selected) continue;
      if (typeof selected.scrollIntoView === 'function') {
        selected.scrollIntoView({ block: 'nearest' });
      }
      if (col.clientHeight > 0) {
        col.scrollTop = Math.max(0, selected.offsetTop - col.clientHeight / 2 + selected.offsetHeight / 2);
      }
    }
  }

  $effect(() => {
    void [parts.hour, parts.minute, parts.second, period, showSecond, use12Hours];
    void tick().then(() => scrollSelectedColumnsIntoView());
  });

  const hours = $derived(use12Hours ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : buildTimeRange(24, hourStep));
  const minutes = $derived(buildTimeRange(60, minuteStep));
  const seconds = $derived(buildTimeRange(60, secondStep));
  const disabledHourSet = $derived(new Set(disabledHours?.() ?? []));
  const disabledMinuteSet = $derived(new Set(disabledMinutes?.(parts.hour) ?? []));
  const disabledSecondSet = $derived(new Set(disabledSeconds?.(parts.hour, parts.minute) ?? []));
  const currentHourDisplay = $derived(use12Hours ? to12HourDisplay(parts).hour12 : parts.hour);

  function commitParts(next: TimeParts): void {
    parts = next;
    onchange?.(formatTimeString(next, showSecond));
  }

  function selectHour(h: number): void {
    const resolvedHour = use12Hours ? to24HourValue(h, period) : h;
    if (disabledHourSet.has(resolvedHour)) return;
    commitParts({ ...parts, hour: resolvedHour });
  }

  function selectMinute(m: number): void {
    if (disabledMinuteSet.has(m)) return;
    commitParts({ ...parts, minute: m });
  }

  function selectSecond(s: number): void {
    if (disabledSecondSet.has(s)) return;
    commitParts({ ...parts, second: s });
  }

  function selectPeriod(nextPeriod: 'AM' | 'PM'): void {
    period = nextPeriod;
    const { hour12 } = to12HourDisplay(parts);
    commitParts({ ...parts, hour: to24HourValue(hour12, nextPeriod) });
  }

  function pickNow(): void {
    const now = new Date();
    const next: TimeParts = { hour: now.getHours(), minute: now.getMinutes(), second: now.getSeconds() };
    period = next.hour >= 12 ? 'PM' : 'AM';
    commitParts(next);
    onconfirm?.(formatTimeString(next, showSecond));
  }

  function handleColumnKeydown(event: KeyboardEvent): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLButtonElement)) return;
    const col = target.closest<HTMLElement>('[data-time-col]');
    if (!col || !panelEl) return;
    const options = Array.from(col.querySelectorAll<HTMLButtonElement>('[role="option"]:not(:disabled)'));
    const idx = options.indexOf(target);
    if (idx < 0 || options.length === 0) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'PageDown' || event.key === 'PageUp' || event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      let nextIdx = idx;
      if (event.key === 'ArrowDown') nextIdx = (idx + 1) % options.length;
      else if (event.key === 'ArrowUp') nextIdx = (idx - 1 + options.length) % options.length;
      else if (event.key === 'PageDown') nextIdx = Math.min(options.length - 1, idx + 5);
      else if (event.key === 'PageUp') nextIdx = Math.max(0, idx - 5);
      else if (event.key === 'Home') nextIdx = 0;
      else if (event.key === 'End') nextIdx = options.length - 1;
      const nextBtn = options[nextIdx];
      nextBtn?.focus();
      nextBtn?.scrollIntoView?.({ block: 'nearest' });
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      const cols = Array.from(panelEl.querySelectorAll<HTMLElement>('[data-time-col]'));
      const colIdx = cols.indexOf(col);
      if (colIdx < 0) return;
      const isRtl = isRtlDirection(panelEl, config.direction);
      const delta = event.key === 'ArrowRight' ? (isRtl ? -1 : 1) : (isRtl ? 1 : -1);
      const nextCol = cols[(colIdx + delta + cols.length) % cols.length];
      if (!nextCol) return;
      const nextTarget =
        nextCol.querySelector<HTMLButtonElement>('[role="option"].is-selected:not(:disabled)') ??
        nextCol.querySelector<HTMLButtonElement>('[role="option"]:not(:disabled)');
      nextTarget?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      target.click();
    }
  }
</script>

<div bind:this={panelEl} class="svadmin-time-panel" data-svadmin-component="TimePickerPanel" lang={activeLocale}>
  <div class="svadmin-time-panel__columns flex gap-0">
    <div class="svadmin-time-panel__col w-16 max-h-56 overflow-y-auto border-e border-border pb-[196px] last:border-e-0" role="listbox" aria-label={hoursLabel} data-time-col="hour">
      {#each hours as h, idx (h)}
        {@const h24 = use12Hours ? to24HourValue(h, period) : h}
        {@const isDisabled = disabledHourSet.has(h24)}
        {@const isSelected = currentHourDisplay === h}
        <button
          type="button"
          role="option"
          aria-selected={isSelected}
          tabindex={isDisabled ? -1 : isSelected || (idx === 0 && !hours.some((item) => item === currentHourDisplay)) ? 0 : -1}
          disabled={isDisabled}
          class={cn(
            'svadmin-time-panel__cell flex h-7 w-full items-center justify-center rounded-none px-1.5 text-sm tabular-nums transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
            isSelected && 'is-selected bg-[var(--svadmin-fill-2)] font-medium text-foreground',
          )}
          onkeydown={handleColumnKeydown}
          onclick={() => selectHour(h)}
        >
          {padTimeUnit(h)}
        </button>
      {/each}
    </div>

    <div class="svadmin-time-panel__col w-16 max-h-56 overflow-y-auto border-e border-border pb-[196px] last:border-e-0" role="listbox" aria-label={minutesLabel} data-time-col="minute">
      {#each minutes as m, idx (m)}
        {@const isDisabled = disabledMinuteSet.has(m)}
        {@const isSelected = parts.minute === m}
        <button
          type="button"
          role="option"
          aria-selected={isSelected}
          tabindex={isDisabled ? -1 : isSelected || (idx === 0 && !minutes.includes(parts.minute)) ? 0 : -1}
          disabled={isDisabled}
          class={cn(
            'svadmin-time-panel__cell flex h-7 w-full items-center justify-center rounded-none px-1.5 text-sm tabular-nums transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
            isSelected && 'is-selected bg-[var(--svadmin-fill-2)] font-medium text-foreground',
          )}
          onkeydown={handleColumnKeydown}
          onclick={() => selectMinute(m)}
        >
          {padTimeUnit(m)}
        </button>
      {/each}
    </div>

    {#if showSecond}
      <div class="svadmin-time-panel__col w-16 max-h-56 overflow-y-auto border-e border-border pb-[196px] last:border-e-0" role="listbox" aria-label={secondsLabel} data-time-col="second">
        {#each seconds as s, idx (s)}
          {@const isDisabled = disabledSecondSet.has(s)}
          {@const isSelected = parts.second === s}
          <button
            type="button"
            role="option"
            aria-selected={isSelected}
            tabindex={isDisabled ? -1 : isSelected || (idx === 0 && !seconds.includes(parts.second)) ? 0 : -1}
            disabled={isDisabled}
            class={cn(
              'svadmin-time-panel__cell flex h-7 w-full items-center justify-center rounded-none px-1.5 text-sm tabular-nums transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)] disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
              isSelected && 'is-selected bg-[var(--svadmin-fill-2)] font-medium text-foreground',
            )}
            onkeydown={handleColumnKeydown}
            onclick={() => selectSecond(s)}
          >
            {padTimeUnit(s)}
          </button>
        {/each}
      </div>
    {/if}

    {#if use12Hours}
      <div class="svadmin-time-panel__col w-16 max-h-56 overflow-y-auto border-e border-border pb-[196px] last:border-e-0" role="listbox" aria-label={periodLabel} data-time-col="period">
        {#each ['AM', 'PM'] as const as p (p)}
          {@const isSelected = period === p}
          <button
            type="button"
            role="option"
            aria-selected={isSelected}
            tabindex={isSelected ? 0 : -1}
            class={cn(
              'svadmin-time-panel__cell flex h-7 w-full items-center justify-center rounded-none px-1.5 text-sm tabular-nums transition-colors cursor-pointer hover:bg-[var(--svadmin-fill-2)]',
              isSelected && 'is-selected bg-[var(--svadmin-fill-2)] font-medium text-foreground',
            )}
            onkeydown={handleColumnKeydown}
            onclick={() => selectPeriod(p)}
          >
            {p}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#if !hideFooter}
    <div class="svadmin-time-panel__footer flex items-center justify-between border-t border-border pt-2 mt-2">
      <Button type="button" variant="ghost" size="sm" onclick={pickNow}>
        {componentText(i18n, activeLocale, 'timePicker.now', config.localeMessages)}
      </Button>
      <Button type="button" size="sm" onclick={() => onconfirm?.(formatTimeString(parts, showSecond))}>
        {componentText(i18n, activeLocale, 'common.confirm', config.localeMessages)}
      </Button>
    </div>
  {/if}
</div>
