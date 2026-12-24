<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> { completed?: boolean; class?: string; children?: Snippet; }
  let { completed = false, class: className = '', children, ...rest }: Props = $props();
</script>
<span {...rest} class={cn('svadmin-ai-queue-part__content min-w-0 flex-1 wrap-anywhere text-muted-foreground', completed && 'svadmin-ai-queue-part__content--complete line-through opacity-55', className)} data-slot="queue-item-content">{@render children?.()}</span>
