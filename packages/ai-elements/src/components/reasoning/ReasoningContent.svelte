<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type ReasoningContentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    text?: string;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import Response from '../Response.svelte';
  import { useReasoning } from './context.svelte.js';

  let { text = '', class: className = '', children, ...rest }: ReasoningContentProps = $props();
  const reasoning = useReasoning();
</script>

{#if reasoning.isOpen}
  <div {...rest} class={cn('svadmin-ai-reasoning-content border-t border-border p-3 text-muted-foreground text-sm', className)} data-slot="reasoning-content">
    {#if children}{@render children()}{:else}<Response content={text} streaming={reasoning.isStreaming} />{/if}
  </div>
{/if}
