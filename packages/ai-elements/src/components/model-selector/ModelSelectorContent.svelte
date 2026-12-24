<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type ModelSelectorContentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'title'> & {
    title?: string;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { X } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';

  let { title = 'Model Selector', class: className = '', children, ...rest }: ModelSelectorContentProps = $props();
  const context = useModelSelectorContext('ModelSelectorContent');
  let element = $state<HTMLDivElement | null>(null);

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      context.setOpen(false);
      return;
    }
    if (event.key !== 'Tab' || !element) return;

    const focusable = [...element.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
    if (focusable.length === 0) {
      event.preventDefault();
      element.focus();
      return;
    }
    const first = focusable[0];
    const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }

  $effect(() => {
    context.setContentElement(element);
    return () => context.setContentElement(null);
  });
</script>

{#if context.open}
  <div class="svadmin-ai-model-selector-backdrop fixed z-[70] inset-0 grid place-items-center p-4 bg-[color-mix(in_oklch,_var(--background,_transparent)_62%,_transparent)]" data-slot="model-selector-backdrop" role="presentation" onpointerdown={(event) => { if (event.target === event.currentTarget) context.setOpen(false); }}>
    <div
      bind:this={element}
      {...rest}
      id={context.contentId}
      class={cn('svadmin-ai-model-selector-content relative grid w-[min(32rem,_100%)] max-h-[min(34rem,_calc(100vh_-_2rem))] gap-2 p-3 border border-border rounded-lg bg-[var(--popover,_var(--card,_var(--background,_transparent)))] text-popover-foreground shadow-[0_1rem_3rem_color-mix(in_oklch,_var(--foreground,_currentColor)_18%,_transparent)]', className)}
      data-slot="model-selector-content"
      role="dialog"
      aria-modal="true"
      aria-labelledby={context.titleId}
      tabindex="-1"
      onkeydown={handleKeydown}
    >
      <h2 id={context.titleId} class="svadmin-ai__sr-only">{title}</h2>
      <button class="svadmin-ai-model-selector-content__close absolute z-[1] top-2 right-2 inline-flex w-8 h-8 items-center justify-center border-0 rounded-md bg-transparent text-muted-foreground cursor-pointer hover:bg-muted hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 [&_svg]:w-4 [&_svg]:h-4" type="button" aria-label="Close model selector" onclick={() => context.setOpen(false)}><X aria-hidden="true" /></button>
      {@render children?.()}
    </div>
  </div>
{/if}
