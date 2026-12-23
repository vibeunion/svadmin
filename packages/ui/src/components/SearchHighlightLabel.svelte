<script lang="ts">
  import { splitHighlightSegments } from '../search-highlight.js';
  import { cn } from '../utils.js';

  let {
    text,
    query = '',
    class: className = '',
  }: {
    text: string;
    query?: string;
    class?: string;
  } = $props();

  const segments = $derived(splitHighlightSegments(text, query));
</script>

{#each segments as segment, index (index)}
  {#if segment.match}
    <mark
      class={cn(
        'svadmin-search-highlight bg-transparent font-semibold text-[var(--primary)] svadmin-highlight-mark',
        className,
      )}
      data-slot="search-highlight"
    >{segment.text}</mark>
  {:else}
    {segment.text}
  {/if}
{/each}
