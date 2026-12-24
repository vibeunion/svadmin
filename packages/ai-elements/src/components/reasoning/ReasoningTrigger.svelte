<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type ReasoningTriggerProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & {
    class?: string;
    children?: Snippet;
    getThinkingMessage?: (isStreaming: boolean, duration?: number) => string;
    onclick?: (event: MouseEvent) => void;
  };
</script>

<script lang="ts">
  import { Brain, ChevronDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useReasoning } from './context.svelte.js';

  let { class: className = '', children, getThinkingMessage, onclick, type = 'button', ...rest }: ReasoningTriggerProps = $props();
  const reasoning = useReasoning();

  const message = $derived(getThinkingMessage?.(reasoning.isStreaming, reasoning.duration)
    ?? (reasoning.isStreaming || reasoning.duration === 0
      ? 'Thinking…'
      : reasoning.duration === undefined
        ? 'Thought for a few seconds'
        : `Thought for ${reasoning.duration} seconds`));

  function toggle(event: MouseEvent): void {
    onclick?.(event);
    if (!event.defaultPrevented) reasoning.setIsOpen(!reasoning.isOpen);
  }
</script>

<button {...rest} {type} class={cn('svadmin-ai-reasoning-trigger flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 py-2.5 text-left text-sm text-muted-foreground [font:inherit] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&>svg:last-child]:ml-auto [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-150 motion-reduce:[&>svg:last-child]:transition-none', className)} data-slot="reasoning-trigger" aria-expanded={reasoning.isOpen} onclick={toggle}>
  {#if children}
    {@render children()}
  {:else}
    <Brain size={16} aria-hidden="true" />
    <span>{message}</span>
    <ChevronDown class={cn(reasoning.isOpen && 'svadmin-ai-reasoning-trigger__icon--open rotate-180')} size={16} aria-hidden="true" />
  {/if}
</button>
