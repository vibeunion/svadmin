<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ToolDisplayState } from './status.js';

  export type ToolHeaderProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> & {
    title?: string;
    type?: string;
    state?: ToolDisplayState;
    toolName?: string;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { ChevronDown, Wrench } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useToolContext } from './context.svelte.js';
  import ToolStatusBadge from './ToolStatusBadge.svelte';

  let { title, type, state: stateProp, toolName, class: className = '', children, ...rest }: ToolHeaderProps = $props();
  const tool = useToolContext('ToolHeader');
  const resolvedState = $derived(stateProp ?? tool.state);
  const derivedName = $derived(title ?? toolName ?? (type === 'dynamic-tool' ? toolName : type?.split('-').slice(1).join('-')) ?? tool.name);
</script>

<summary {...rest} class={cn('svadmin-ai-tool-header flex w-full cursor-pointer list-none items-center justify-between gap-4 p-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden [&>svg:last-child]:flex-none [&>svg:last-child]:text-muted-foreground [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-150 motion-reduce:[&>svg:last-child]:transition-none', className)} data-slot="tool-header">
  {#if children}
    {@render children()}
  {:else}
    <span class="svadmin-ai-tool-header__summary inline-flex min-w-0 items-center gap-2 [&>svg]:text-muted-foreground">
      <Wrench size={16} aria-hidden="true" />
      <strong class="truncate text-sm font-semibold">{derivedName}</strong>
      <ToolStatusBadge state={resolvedState} />
    </span>
    <ChevronDown class={cn(tool.open && 'svadmin-ai-tool-header__chevron--open rotate-180')} size={16} aria-hidden="true" />
  {/if}
</summary>
