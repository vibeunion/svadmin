<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { completed?: boolean; class?: string; children?: Snippet; }
  let { completed = false, class: className = '', children, ...rest }: Props = $props();
</script>
<div {...rest} class={cn('svadmin-ai-task-part__item text-muted-foreground text-[length:.82rem] leading-[1.45]', completed && 'svadmin-ai-task-part__item--complete line-through opacity-65', className)} data-slot="task-item">{@render children?.()}</div>
