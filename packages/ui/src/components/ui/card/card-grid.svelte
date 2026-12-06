<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../../utils.js';

  let {
    hoverable = true,
    class: className = '',
    children,
    onclick,
  }: {
    hoverable?: boolean;
    class?: string;
    children?: Snippet;
    onclick?: ((event: MouseEvent) => void) | undefined;
  } = $props();
</script>

{#if onclick}
  <button
    type="button"
    class={cn(
      'svadmin-card-grid w-1/3 cursor-pointer border-b border-e border-border bg-transparent p-4 text-start transition-all',
      hoverable && 'hover:relative hover:z-10 hover:shadow-md',
      className,
    )}
    data-svadmin-component="CardGrid"
    data-hoverable={hoverable ? 'true' : 'false'}
    {onclick}
  >
    {@render children?.()}
  </button>
{:else}
  <div
    class={cn(
      'svadmin-card-grid w-1/3 border-b border-e border-border p-4 transition-all',
      hoverable && 'hover:relative hover:z-10 hover:shadow-md',
      className,
    )}
    data-svadmin-component="CardGrid"
    data-hoverable={hoverable ? 'true' : 'false'}
  >
    {@render children?.()}
  </div>
{/if}
