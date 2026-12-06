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

<header
  data-svadmin-component="LayoutHeader"
  class={cn('flex h-14 items-center border-b border-border bg-card px-6 text-card-foreground', className)}
>
  {@render children?.()}
</header>
