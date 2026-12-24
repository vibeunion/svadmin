<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorListProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'onkeydown'> & { class?: string; children?: Snippet; onkeydown?: (event: KeyboardEvent) => void };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';
  let { class: className = '', children, onkeydown, ...rest }: ModelSelectorListProps = $props();
  const context = useModelSelectorContext('ModelSelectorList');

  function handleKeydown(event: KeyboardEvent): void {
    context.handleNavigationKey(event);
    onkeydown?.(event);
  }
</script>

<div {...rest} id={context.listId} class={cn('svadmin-ai-model-selector-list grid max-h-[min(24rem,_60vh)] overflow-auto p-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="model-selector-list" role="listbox" tabindex="-1" onkeydown={handleKeydown}>
  {@render children?.()}
</div>
