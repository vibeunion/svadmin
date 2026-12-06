<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    toolbar?: Snippet;
    items: Snippet;
    footer?: Snippet;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let { title, description, actions, toolbar, items, footer, pageId = 'basic-list', width = 'wide' }: Props = $props();
</script>

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(toolbar ? { toolbar } : {})}
  primary={items}
  {...(footer ? { footer } : {})}
  {pageId}
  {width}
  primaryLabel="List"
/>
