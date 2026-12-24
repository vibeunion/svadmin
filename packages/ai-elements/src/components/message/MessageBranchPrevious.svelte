<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { ChevronLeft } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useMessageBranch } from './context.svelte.js';

  type Props = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & { class?: string; children?: Snippet; onclick?: (event: MouseEvent) => void };
  let { class: className = '', children, onclick, type = 'button', disabled, ...rest }: Props = $props();
  const branch = useMessageBranch('MessageBranchPrevious');

  function previous(event: MouseEvent): void {
    onclick?.(event);
    if (!event.defaultPrevented) branch.goToPrevious();
  }
</script>

<button {...rest} {type} class={cn('svadmin-ai-message-branch-button inline-flex w-8 h-8 items-center justify-center border-0 rounded-md bg-transparent text-muted-foreground cursor-pointer enabled:hover:bg-muted enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[1px]', className)} data-slot="message-branch-previous" aria-label="Previous branch" disabled={disabled || branch.totalBranches <= 1} onclick={previous}>
  {#if children}{@render children()}{:else}<ChevronLeft size={14} aria-hidden="true" />{/if}
</button>
