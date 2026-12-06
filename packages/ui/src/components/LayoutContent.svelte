<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  let {
    class: className = '',
    children,
  }: {
    class?: string;
    children?: Snippet;
  } = $props();
</script>

<main data-svadmin-component="LayoutContent" class={cn('min-w-0 flex-1 bg-background text-foreground', className)}>
  {@render children?.()}
</main>
