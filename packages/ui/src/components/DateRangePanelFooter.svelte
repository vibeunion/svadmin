<script lang="ts">
  import TimePickerPanel from './TimePickerPanel.svelte';
  import { Button } from './ui/button/index.js';
  import type { DisabledTimeConfig } from './time-picker-utils.js';

  interface Props {
    withTime: boolean;
    showSecond: boolean;
    locale: string;
    disabled: boolean;
    requiresConfirm: boolean;
    allowClear: boolean;
    hasValue: boolean;
    canConfirm: boolean;
    draftStartTime: string;
    draftEndTime: string;
    startDisabledTime: DisabledTimeConfig | undefined;
    endDisabledTime: DisabledTimeConfig | undefined;
    startTimeDisabled: boolean;
    endTimeDisabled: boolean;
    copy: {
      startTime: string;
      endTime: string;
      clear: string;
      confirm: string;
    };
    onStartTimeChange: (next: string) => void;
    onEndTimeChange: (next: string) => void;
    onclear: () => void;
    onconfirm: () => void;
  }

  let {
    withTime,
    showSecond,
    locale,
    disabled,
    requiresConfirm,
    allowClear,
    hasValue,
    canConfirm,
    draftStartTime,
    draftEndTime,
    startDisabledTime,
    endDisabledTime,
    startTimeDisabled,
    endTimeDisabled,
    copy,
    onStartTimeChange,
    onEndTimeChange,
    onclear,
    onconfirm,
  }: Props = $props();

  const allHoursDisabled = () => Array.from({ length: 24 }, (_, i) => i);
  const allSixtyDisabled = () => Array.from({ length: 60 }, (_, i) => i);
</script>

{#if requiresConfirm || (allowClear && hasValue && !disabled)}
  <div class="svadmin-date-range-panel__footer flex flex-wrap items-center justify-between gap-2 border-t border-border px-3 py-2">
    {#if withTime}
      <div class="svadmin-date-range-panel__times grid w-full grid-cols-2 gap-3 pt-1" data-range-time-panels>
        <div
          class="svadmin-date-range-panel__time-col {startTimeDisabled ? 'rounded-[2px] p-1 outline outline-1 outline-destructive' : ''}"
          data-range-time="start"
          data-time-disabled={startTimeDisabled ? 'true' : undefined}
          aria-invalid={startTimeDisabled || undefined}
        >
          <div class="svadmin-date-range-panel__time-label mb-1 flex items-center justify-between text-xs {startTimeDisabled ? 'text-destructive' : 'text-muted-foreground'}">
            <span>{copy.startTime}</span>
            <span class="font-mono text-foreground">{draftStartTime}</span>
          </div>
          <TimePickerPanel
            hideFooter
            {showSecond}
            {locale}
            value={draftStartTime}
            disabledHours={disabled ? allHoursDisabled : startDisabledTime?.disabledHours}
            disabledMinutes={disabled ? allSixtyDisabled : startDisabledTime?.disabledMinutes}
            disabledSeconds={disabled ? allSixtyDisabled : startDisabledTime?.disabledSeconds}
            onchange={onStartTimeChange}
          />
        </div>
        <div
          class="svadmin-date-range-panel__time-col {endTimeDisabled ? 'rounded-[2px] p-1 outline outline-1 outline-destructive' : ''}"
          data-range-time="end"
          data-time-disabled={endTimeDisabled ? 'true' : undefined}
          aria-invalid={endTimeDisabled || undefined}
        >
          <div class="svadmin-date-range-panel__time-label mb-1 flex items-center justify-between text-xs {endTimeDisabled ? 'text-destructive' : 'text-muted-foreground'}">
            <span>{copy.endTime}</span>
            <span class="font-mono text-foreground">{draftEndTime}</span>
          </div>
          <TimePickerPanel
            hideFooter
            {showSecond}
            {locale}
            value={draftEndTime}
            disabledHours={disabled ? allHoursDisabled : endDisabledTime?.disabledHours}
            disabledMinutes={disabled ? allSixtyDisabled : endDisabledTime?.disabledMinutes}
            disabledSeconds={disabled ? allSixtyDisabled : endDisabledTime?.disabledSeconds}
            onchange={onEndTimeChange}
          />
        </div>
      </div>
    {/if}
    <div class="svadmin-date-range-panel__actions ms-auto flex items-center gap-1">
      {#if allowClear && hasValue && !disabled}
        <Button type="button" variant="ghost" size="sm" onclick={onclear}>{copy.clear}</Button>
      {/if}
      {#if requiresConfirm}
        <Button
          type="button"
          size="sm"
          disabled={!canConfirm}
          onclick={onconfirm}
        >
          {copy.confirm}
        </Button>
      {/if}
    </div>
  </div>
{/if}
