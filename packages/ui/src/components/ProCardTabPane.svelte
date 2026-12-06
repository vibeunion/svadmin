<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';

  let {
    tab,
    key,
    tabKey,
    active,
    disabled = false,
    class: className = '',
    children,
  }: {
    tab?: string;
    key?: string;
    tabKey?: string;
    active?: boolean;
    disabled?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  const getActiveTab = getContext<(() => string | undefined) | undefined>('svadmin-procard-tabs');
  const resolvedKey = $derived(key ?? tabKey ?? tab);
  const isActive = $derived(
    active !== undefined
      ? active
      : getActiveTab
        ? getActiveTab() === resolvedKey
        : true,
  );
</script>

<div
  role="tabpanel"
  data-svadmin-component="ProCardTabPane"
  data-tab-key={resolvedKey}
  data-disabled={disabled ? 'true' : undefined}
  hidden={!isActive}
  class={cn('svadmin-procard-tab-pane', className)}
>
  {#if children && isActive}
    {@render children()}
  {/if}
</div>
