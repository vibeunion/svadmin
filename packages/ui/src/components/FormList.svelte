<script lang="ts" generics="T = Record<string, unknown>">
  import type { ComponentProps } from 'svelte';
  import ProFormList from './pro-form/ProFormList.svelte';

  type Props = ComponentProps<typeof ProFormList<T>>;

  let {
    items = $bindable<T[] | undefined>(undefined),
    value = $bindable<T[] | undefined>(undefined),
    ...restProps
  }: Props = $props();
</script>

<ProFormList {...restProps} bind:items bind:value />
