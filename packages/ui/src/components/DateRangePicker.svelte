<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import DateRangeInput, { type DateRangeInputValue } from './DateRangeInput.svelte';

  export type DateRangePickerProps = Omit<ComponentProps<typeof DateRangeInput>, 'mode'>;

  let {
    value = $bindable({ start: null, end: null }),
    onchange,
    onChange,
    ...props
  }: DateRangePickerProps = $props();

  function handleChange(next: DateRangeInputValue): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }
</script>

<DateRangeInput {...props} {value} onchange={handleChange} mode="date" />
