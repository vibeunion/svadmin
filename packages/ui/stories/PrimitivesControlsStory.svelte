<script lang="ts">
  import SpaceCompact from '../src/components/SpaceCompact.svelte';
  import Select from '../src/components/ui/select/select.svelte';
  import Input from '../src/components/ui/input/input.svelte';
  import Button from '../src/components/ui/button/button.svelte';
  import TimePicker from '../src/components/TimePicker.svelte';
  import TimeRangePicker from '../src/components/TimeRangePicker.svelte';
  import DateTimePicker from '../src/components/DateTimePicker.svelte';
  import ColorPicker from '../src/components/ColorPicker.svelte';
  import DigitRangeInput from '../src/components/DigitRangeInput.svelte';

  type StoryKind =
    | 'space-compact'
    | 'time-picker'
    | 'time-range-picker'
    | 'datetime-picker'
    | 'color-picker'
    | 'digit-range';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  let compactQuery = $state('orders');
  let timeValue = $state('09:30:00');
  let timeRange = $state<[string, string] | null>(['09:00', '18:00']);
  let dateTimeValue = $state('2026-06-15T10:30');
  let colorValue = $state('');
  let digitRange = $state<[number | null, number | null]>([100, 500]);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'space-compact'}
    <SpaceCompact class="max-w-md">
      <Select aria-label="Search scope" class="w-32">
        <option value="all">All</option>
        <option value="orders">Orders</option>
        <option value="users">Users</option>
      </Select>
      <Input aria-label="Search query" bind:value={compactQuery} placeholder="Keyword" />
      <Button type="button">Search</Button>
    </SpaceCompact>
  {:else if kind === 'time-picker'}
    <div class="max-w-xs">
      <TimePicker bind:value={timeValue} use12Hours />
    </div>
  {:else if kind === 'time-range-picker'}
    <div class="max-w-sm">
      <TimeRangePicker bind:value={timeRange} />
    </div>
  {:else if kind === 'datetime-picker'}
    <div class="max-w-sm">
      <DateTimePicker bind:value={dateTimeValue} />
    </div>
  {:else if kind === 'color-picker'}
    <div class="max-w-xs">
      <ColorPicker bind:value={colorValue} allowClear />
    </div>
  {:else}
    <div class="max-w-sm">
      <DigitRangeInput bind:value={digitRange} min={0} max={10000} />
    </div>
  {/if}
</div>
