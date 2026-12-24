<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorNameProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', children, ...rest }: ModelSelectorNameProps = $props();
</script>

<span {...rest} class={cn('svadmin-ai-model-selector-name min-w-0 flex-1 overflow-hidden text-left text-ellipsis whitespace-nowrap', className)} data-slot="model-selector-name">
  {@render children?.()}
</span>
