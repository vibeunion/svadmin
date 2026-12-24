<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type ModelSelectorTriggerProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & {
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';

  let { class: className = '', children, onclick, type = 'button', ...rest }: ModelSelectorTriggerProps = $props();
  const context = useModelSelectorContext('ModelSelectorTrigger');
  let element = $state<HTMLButtonElement | null>(null);

  function handleClick(event: MouseEvent): void {
    context.setOpen(!context.open);
    onclick?.(event);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      context.setOpen(true);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      context.setOpen(false);
    }
  }

  $effect(() => {
    context.setTriggerElement(element);
    return () => context.setTriggerElement(null);
  });
</script>

<button
  bind:this={element}
  {...rest}
  {type}
  class={cn('svadmin-ai-model-selector-trigger inline-flex min-h-9 items-center justify-center gap-2 py-2 px-3 border border-border rounded-md bg-[var(--background,_transparent)] text-foreground [font:inherit] cursor-pointer enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)}
  data-slot="model-selector-trigger"
  aria-haspopup="dialog"
  aria-expanded={context.open}
  aria-controls={context.contentId}
  onclick={handleClick}
  onkeydown={handleKeydown}
>
  {@render children?.()}
</button>
