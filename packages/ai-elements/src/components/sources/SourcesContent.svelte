<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useSourcesContext } from './context.svelte.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
  const sources = useSourcesContext('SourcesContent');
</script>

{#if sources.open}
  <div {...rest} class={cn('svadmin-ai-sources-content flex w-fit flex-col gap-2 border-t border-border p-3', className)} data-slot="sources-content">
    {@render children?.()}
  </div>
{/if}
