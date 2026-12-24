<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { completed?: boolean; class?: string; children?: Snippet; }
  let { completed = false, class: className = '', children, ...rest }: Props = $props();
</script>
<div {...rest} class={cn('svadmin-ai-queue-part__description pl-[1.35rem] text-muted-foreground text-xs leading-[1.45]', completed && 'svadmin-ai-queue-part__description--complete line-through opacity-50', className)} data-slot="queue-item-description">{@render children?.()}</div>
