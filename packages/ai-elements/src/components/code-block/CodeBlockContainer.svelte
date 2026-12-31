<script lang="ts">
  import type { Snippet } from 'svelte'; import { cn } from '../../utils.js';
  let { language, class: className = '', children, ...rest }: { language: string; class?: string; children?: Snippet; [key: string]: unknown } = $props();
</script>
<div class={cn('svadmin-ai min-w-0 group relative w-full overflow-hidden rounded-md border border-border bg-background text-foreground [content-visibility:auto] [contain-intrinsic-size:auto_200px]', className)} data-language={language} {...rest}>{@render children?.()}</div>
