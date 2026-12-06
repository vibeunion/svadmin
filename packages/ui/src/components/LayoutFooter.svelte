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

<footer
  data-svadmin-component="LayoutFooter"
  class={cn('border-t border-border bg-card px-6 py-4 text-xs text-muted-foreground', className)}
>
  {@render children?.()}
</footer>
