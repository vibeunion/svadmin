<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useToolContext } from './context.svelte.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
  const tool = useToolContext('ToolContent');
</script>

{#if tool.open}
  <div {...rest} class={cn('svadmin-ai-tool-content grid gap-4 border-t border-border p-4 text-foreground', className)} data-slot="tool-content">
    {@render children?.()}
  </div>
{/if}
