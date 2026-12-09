<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import DatePicker from './DatePicker.svelte';

  type Props = Omit<ComponentProps<typeof DatePicker>, 'picker'>;

  let {
    value = $bindable(null),
    values = $bindable<string[]>([]),
    ...restProps
  }: Props = $props();
</script>

<DatePicker {...restProps} bind:value bind:values picker="quarter" />
