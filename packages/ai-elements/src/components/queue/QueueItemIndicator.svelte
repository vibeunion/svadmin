<script lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'class'> { completed?: boolean; class?: string; }
  let { completed = false, class: className = '', ...rest }: Props = $props();
</script>
<span {...rest} class={cn('svadmin-ai-queue-part__indicator inline-block w-[.65rem] h-[.65rem] flex-none border border-muted-foreground rounded-full', completed && 'svadmin-ai-queue-part__indicator--complete border-[color-mix(in_oklch,_var(--muted-foreground,_currentColor)_20%,_transparent)] bg-[color-mix(in_oklch,_var(--muted-foreground,_currentColor)_12%,_transparent)]', className)} aria-hidden="true" data-slot="queue-item-indicator"></span>
