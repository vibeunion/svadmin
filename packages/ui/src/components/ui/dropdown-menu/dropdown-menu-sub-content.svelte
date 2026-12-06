<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../../../utils.js';

  let {
    class: className = '',
    children,
  }: {
    class?: string;
    children?: Snippet;
  } = $props();

  const sub = getContext<{ open: boolean; setOpen: (next: boolean) => void } | undefined>('svadmin-dropdown-sub');
</script>

{#if sub?.open}
  <div
    data-slot="dropdown-menu-sub-content"
    class={cn(
      'absolute start-full top-0 z-50 ms-1 min-w-40 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md',
      className,
    )}
  >
    {@render children?.()}
  </div>
{/if}
