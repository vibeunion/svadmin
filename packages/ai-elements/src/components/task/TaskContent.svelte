<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useTaskContext } from './context.svelte.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
  const task = useTaskContext('TaskContent');
</script>
{#if task.open}<div {...rest} class={cn('svadmin-ai-task-part__content grid gap-2 [border-left:2px_solid_var(--border,_currentColor)] [padding:.5rem_0_.5rem_.75rem]', className)} data-slot="task-content">{@render children?.()}</div>{/if}
