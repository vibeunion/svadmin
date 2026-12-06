<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    filters: Snippet;
    tabs?: Snippet;
    items: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let { title, description, actions, filters, tabs, items, footer, pageId = 'search-list', width = 'wide' }: Props = $props();
</script>

{#snippet toolbar()}
  <div class="svadmin-search-list-template__toolbar flex flex-1 flex-wrap items-center justify-between gap-3">
    {#if tabs}{@render tabs()}{/if}
    {@render filters()}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {toolbar}
  primary={items}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="Search results"
/>
