<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import ProFormDatePicker from './ProFormDatePicker.svelte';

  export type ProFormWeekPickerProps = Omit<ComponentProps<typeof ProFormDatePicker>, 'picker'>;

  let { value = $bindable<string | null | undefined>(undefined), ...restProps }: ProFormWeekPickerProps = $props();
</script>

<ProFormDatePicker {...restProps} bind:value picker="week" />
