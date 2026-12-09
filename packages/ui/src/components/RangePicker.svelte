<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import DateRangePicker from './DateRangePicker.svelte';

  type Props = ComponentProps<typeof DateRangePicker>;

  let {
    value = $bindable({ start: null, end: null }),
    ...restProps
  }: Props = $props();
</script>

<DateRangePicker {...restProps} bind:value />
