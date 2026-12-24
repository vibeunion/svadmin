<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type ModelSelectorGroupProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { heading?: string; class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { heading, class: className = '', children, ...rest }: ModelSelectorGroupProps = $props();
  const id = $props.id();
</script>

<div {...rest} class={cn('svadmin-ai-model-selector-group grid gap-0.5 py-1 [&:not(:has([role=option]:not([hidden])))]:hidden', className)} data-slot="model-selector-group" role="group" aria-labelledby={heading ? `${id}-heading` : undefined}>
  {#if heading}<div id={`${id}-heading`} class="svadmin-ai-model-selector-group__heading px-2 pt-1.5 pb-1 text-xs font-semibold text-muted-foreground">{heading}</div>{/if}
  {@render children?.()}
</div>
