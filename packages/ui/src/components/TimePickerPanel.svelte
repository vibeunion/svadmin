<script lang="ts">
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useComponentConfig } from './component-config.js';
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
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));

  let parts = $state<TimeParts>(untrack(() => parseTimeString(value)));
  let period = $state<'AM' | 'PM'>(untrack(() => (parseTimeString(value).hour >= 12 ? 'PM' : 'AM')));

  $effect(() => {
    if (value) {
      const parsed = parseTimeString(value);
      parts = parsed;
      period = parsed.hour >= 12 ? 'PM' : 'AM';
    }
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
</script>

<div class="svadmin-time-panel" data-svadmin-component="TimePickerPanel" lang={activeLocale}>
  <div class="svadmin-time-panel__columns">
    <div class="svadmin-time-panel__col" role="listbox" aria-label="Hours" data-time-col="hour">
      {#each hours as h (h)}
        {@const h24 = use12Hours ? to24HourValue(h, period) : h}
        {@const isDisabled = disabledHourSet.has(h24)}
        <button
          type="button"
          role="option"
          aria-selected={currentHourDisplay === h}
          disabled={isDisabled}
          class="svadmin-time-panel__cell"
          class:is-selected={currentHourDisplay === h}
          onclick={() => selectHour(h)}
        >
          {padTimeUnit(h)}
        </button>
      {/each}
    </div>

    <div class="svadmin-time-panel__col" role="listbox" aria-label="Minutes" data-time-col="minute">
      {#each minutes as m (m)}
        {@const isDisabled = disabledMinuteSet.has(m)}
        <button
          type="button"
          role="option"
          aria-selected={parts.minute === m}
          disabled={isDisabled}
          class="svadmin-time-panel__cell"
          class:is-selected={parts.minute === m}
          onclick={() => selectMinute(m)}
        >
          {padTimeUnit(m)}
        </button>
      {/each}
    </div>

    {#if showSecond}
      <div class="svadmin-time-panel__col" role="listbox" aria-label="Seconds" data-time-col="second">
        {#each seconds as s (s)}
          {@const isDisabled = disabledSecondSet.has(s)}
          <button
            type="button"
            role="option"
            aria-selected={parts.second === s}
            disabled={isDisabled}
            class="svadmin-time-panel__cell"
            class:is-selected={parts.second === s}
            onclick={() => selectSecond(s)}
          >
            {padTimeUnit(s)}
          </button>
        {/each}
      </div>
    {/if}

    {#if use12Hours}
      <div class="svadmin-time-panel__col" role="listbox" aria-label="Period" data-time-col="period">
        {#each ['AM', 'PM'] as const as p (p)}
          <button
            type="button"
            role="option"
            aria-selected={period === p}
            class="svadmin-time-panel__cell"
            class:is-selected={period === p}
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
