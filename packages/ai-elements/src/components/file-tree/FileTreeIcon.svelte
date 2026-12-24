<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<span {...rest} class={cn('svadmin-ai-file-tree-part__icon inline-flex w-[1.1rem] flex-none items-center justify-center text-muted-foreground', className)} aria-hidden="true" data-slot="file-tree-icon">{@render children?.()}</span>
