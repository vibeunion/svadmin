<script lang="ts">
  import { untrack, type ComponentProps } from 'svelte';
  import { Clock } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import * as Popover from './ui/popover/index.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange'>;

  export interface TimePickerProps extends NativeProps {
    value?: string | null;
    panel?: boolean;
    showSecond?: boolean;
    hourStep?: number;
    minuteStep?: number;
    secondStep?: number;
    use12Hours?: boolean;
    locale?: string;
    disabledHours?: () => number[];
    disabledMinutes?: (selectedHour: number) => number[];
    disabledSeconds?: (selectedHour: number, selectedMinute: number) => number[];
    onchange?: (value: string | null) => void;
    onChange?: (value: string | null) => void;
  }

  let {
    value = $bindable(null),
    panel = false,
    showSecond = true,
    hourStep = 1,
    minuteStep = 1,
    secondStep = 1,
    use12Hours = false,
    locale: localeProp,
    disabledHours,
    disabledMinutes,
    disabledSeconds,
    disabled = false,
    class: className = '',
    onchange,
    onChange,
    ...restProps
  }: TimePickerProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: config.locale,
    i18nLocale: i18n.locale,
  }));

  const usePanelMode = $derived(
    panel || use12Hours || hourStep !== 1 || minuteStep !== 1 || secondStep !== 1 || Boolean(disabledHours || disabledMinutes || disabledSeconds),
  );
  let open = $state(false);
  let draft = $state(value ?? untrack(() => (showSecond ? '00:00:00' : '00:00')));

  function emitChange(next: string | null): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }
</script>

{#if !usePanelMode}
  <DateTimeInput {...restProps} bind:value mode="time" {disabled} class={className} onchange={emitChange} />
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
            {value || componentText(i18n, activeLocale, 'timePicker.placeholder', config.localeMessages)}
          </span>
          <Clock class="h-4 w-4 opacity-50" />
        </button>
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class="w-auto p-3" align="start">
      <TimePickerPanel
        value={value ?? draft}
        {showSecond}
        {hourStep}
        {minuteStep}
        {secondStep}
        {use12Hours}
        locale={activeLocale}
        {disabledHours}
        {disabledMinutes}
        {disabledSeconds}
        onchange={(next) => { draft = next; }}
        onconfirm={(next) => {
          emitChange(next);
          open = false;
        }}
      />
    </Popover.Content>
  </Popover.Root>
{/if}
