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
  <div class="svadmin-date-range-panel__footer">
    {#if withTime}
      <div class="svadmin-date-range-panel__times grid grid-cols-2 gap-3 pt-1" data-range-time-panels>
        <div
          class="svadmin-date-range-panel__time-col"
          data-range-time="start"
          data-time-disabled={startTimeDisabled ? 'true' : undefined}
          aria-invalid={startTimeDisabled || undefined}
        >
          <div class="svadmin-date-range-panel__time-label">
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
          class="svadmin-date-range-panel__time-col"
          data-range-time="end"
          data-time-disabled={endTimeDisabled ? 'true' : undefined}
          aria-invalid={endTimeDisabled || undefined}
        >
          <div class="svadmin-date-range-panel__time-label">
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
    <div class="svadmin-date-range-panel__actions">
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

<style>
  .svadmin-date-range-panel__time-col[aria-invalid='true'] {
    outline: 1px solid var(--destructive);
    border-radius: var(--border-radius-small, 2px);
    padding: 0.25rem;
  }
  .svadmin-date-range-panel__time-col[aria-invalid='true'] .svadmin-date-range-panel__time-label {
    color: var(--destructive);
  }
  .svadmin-date-range-panel__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: var(--svadmin-space-2, 0.5rem);
    padding: var(--svadmin-space-2, 0.5rem) var(--svadmin-space-3, 0.75rem);
    border-top: 1px solid var(--border);
  }
  .svadmin-date-range-panel__times {
    width: 100%;
  }
  .svadmin-date-range-panel__time-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.25rem;
    font-size: var(--svadmin-text-caption, 0.75rem);
    color: var(--muted-foreground);
  }
  .svadmin-date-range-panel__actions {
    display: flex;
    align-items: center;
    gap: var(--svadmin-space-1, 0.25rem);
    margin-inline-start: auto;
  }
</style>
