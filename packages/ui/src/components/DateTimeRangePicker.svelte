<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import DateRangeInput from './DateRangeInput.svelte';

  export type DateTimeRangePickerProps = Omit<ComponentProps<typeof DateRangeInput>, 'mode'>;

  let {
    value = $bindable({ start: null, end: null }),
    showTime = true,
    ...props
  }: DateTimeRangePickerProps = $props();
</script>

<DateRangeInput {...props} bind:value mode="datetime" {showTime} />
