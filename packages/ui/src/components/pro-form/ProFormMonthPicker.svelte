<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import ProFormDatePicker from './ProFormDatePicker.svelte';

  export type ProFormMonthPickerProps = Omit<ComponentProps<typeof ProFormDatePicker>, 'picker'>;

  let { value = $bindable<string | null | undefined>(undefined), ...restProps }: ProFormMonthPickerProps = $props();
</script>

<ProFormDatePicker {...restProps} bind:value picker="month" />
