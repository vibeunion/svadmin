<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  export type SourceProps = Omit<HTMLAnchorAttributes, 'children' | 'class' | 'href' | 'title'> & {
    href?: string;
    title?: string;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { BookOpen } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';

  let { href, title = 'Source', class: className = '', children, ...rest }: SourceProps = $props();
  const safeHref = $derived(safeResourceUrl(href));
</script>

{#if safeHref}
  <a {...rest} class={cn('svadmin-ai-source flex items-center gap-2 text-primary text-xs font-medium no-underline hover:underline hover:underline-offset-[0.2rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="source" href={safeHref} rel="external noreferrer" target="_blank">
    {#if children}{@render children()}{:else}<BookOpen size={16} aria-hidden="true" /><span>{title}</span>{/if}
  </a>
{:else}
  <span class={cn('svadmin-ai-source flex items-center gap-2 text-primary text-xs font-medium no-underline hover:underline hover:underline-offset-[0.2rem] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="source" aria-label={title}>
    {#if children}{@render children()}{:else}<BookOpen size={16} aria-hidden="true" /><span>{title}</span>{/if}
  </span>
{/if}
