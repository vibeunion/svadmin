<script lang="ts">
  import type { ComponentProps } from 'svelte';
  import ProFormDatePicker from './ProFormDatePicker.svelte';

  export type ProFormYearPickerProps = Omit<ComponentProps<typeof ProFormDatePicker>, 'picker'>;

  let { value = $bindable<string | null | undefined>(undefined), ...restProps }: ProFormYearPickerProps = $props();
</script>

<ProFormDatePicker {...restProps} bind:value picker="year" />
