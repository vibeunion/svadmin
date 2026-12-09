<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import ItemList, { type ListItem } from '../ItemList.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    toolbar?: Snippet;
    items?: Snippet;
    footer?: Snippet;
    listItems?: ListItem[];
    rows?: ListItem[];
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    toolbar,
    items,
    footer,
    listItems,
    rows,
    pageId = 'basic-list',
    width = 'wide',
  }: Props = $props();

  const resolvedListItems = $derived(listItems ?? rows ?? []);
</script>

{#snippet dataItems()}
  <ItemList items={resolvedListItems} />
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(toolbar ? { toolbar } : {})}
  primary={items ?? dataItems}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="List"
/>
