<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { ChevronDown, Search } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useTaskContext } from './context.svelte.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> { title?: string; class?: string; children?: Snippet; onclick?: (event: MouseEvent) => void; }
  let { title = 'Task details', class: className = '', children, type = 'button', onclick, ...rest }: Props = $props();
  const task = useTaskContext('TaskTrigger');
  function toggle(event: MouseEvent): void {
    onclick?.(event);
    if (!event.defaultPrevented) task.setOpen(!task.open);
  }
</script>

<button {...rest} {type} class={cn('svadmin-ai-task-part__trigger flex w-full cursor-pointer items-center gap-1.5 border-0 bg-transparent text-[0.8rem] text-muted-foreground [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg:last-child]:ml-auto [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-150 motion-reduce:[&>svg:last-child]:transition-none', className)} data-slot="task-trigger" aria-expanded={task.open} onclick={toggle}>{#if children}{@render children()}{:else}<Search size={15} aria-hidden="true" /><span>{title}</span><ChevronDown class={cn(task.open && 'svadmin-ai-task-part__trigger-icon--open rotate-180')} size={15} aria-hidden="true" />{/if}</button>
