<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<div {...rest} class={cn('svadmin-ai-file-tree-part__actions inline-flex items-center gap-1 ml-auto', className)} role="group" onclick={(event) => event.stopPropagation()} onkeydown={(event) => event.stopPropagation()} data-slot="file-tree-actions">{@render children?.()}</div>
