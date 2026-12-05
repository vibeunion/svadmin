<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import ContentPageShell from './ContentPageShell.svelte';
  import WorkspaceLayout from './WorkspaceLayout.svelte';

  let {
    title, eyebrow, description, actions, toolbar, metrics, secondary, children,
    pageId = 'dashboard',
    headingLevel = 'h1',
  }: {
    title: string;
    eyebrow?: string;
    description?: string;
    actions?: Snippet;
    toolbar?: Snippet;
    metrics?: Snippet;
    secondary?: Snippet;
    children: Snippet;
    pageId?: string;
    headingLevel?: 'h1' | 'h2';
  } = $props();
</script>

<ContentPageShell {title} {pageId} {headingLevel} width="wide" {...definedOptions({ eyebrow, description, actions, toolbar })}>
  {#if metrics}
    <div class="svadmin-dashboard-metrics" data-svadmin-dashboard-metrics>{@render metrics()}</div>
  {/if}
  <WorkspaceLayout primary={children} {...definedOptions({ secondary })} />
</ContentPageShell>

<style>
  .svadmin-dashboard-metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
    gap: 1rem;
    min-width: 0;
  }
</style>
