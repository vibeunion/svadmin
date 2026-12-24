<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorSeparatorProps = Omit<HTMLAttributes<HTMLDivElement>, 'class'> & { class?: string };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', ...rest }: ModelSelectorSeparatorProps = $props();
</script>

<div {...rest} class={cn('svadmin-ai-model-selector-separator h-px [margin:.25rem_-.125rem] bg-border', className)} data-slot="model-selector-separator" role="separator"></div>
