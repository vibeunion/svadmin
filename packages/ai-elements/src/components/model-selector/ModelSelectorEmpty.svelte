<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorEmptyProps = Omit<HTMLAttributes<HTMLParagraphElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';
  let { class: className = '', children, ...rest }: ModelSelectorEmptyProps = $props();
  const context = useModelSelectorContext('ModelSelectorEmpty');
</script>

{#if context.visibleCount === 0}
  <p {...rest} class={cn('svadmin-ai-model-selector-empty m-0 py-4 px-2 text-muted-foreground text-[length:.8125rem] text-center', className)} data-slot="model-selector-empty" role="status">
    {#if children}{@render children()}{:else}No models found.{/if}
  </p>
{/if}
