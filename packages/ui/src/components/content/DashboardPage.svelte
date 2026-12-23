<script lang="ts">
  import type { Snippet } from 'svelte';
  import { definedOptions } from '@svadmin/core/options';
  import ContentPageShell from './ContentPageShell.svelte';
  import WorkspaceLayout from './WorkspaceLayout.svelte';

  let {
    title, description, eyebrow, actions, toolbar, metrics, secondary, children,
    pageId = 'dashboard',
    headingLevel = 'h1',
    secondaryWidth,
    secondaryCollapsed,
  }: {
    title: string;
    description?: string;
    eyebrow?: string;
    actions?: Snippet;
    toolbar?: Snippet;
    metrics?: Snippet;
    secondary?: Snippet;
    children: Snippet;
    pageId?: string;
    headingLevel?: 'h1' | 'h2';
    secondaryWidth?: string;
    secondaryCollapsed?: boolean;
  } = $props();
</script>

<ContentPageShell {title} {pageId} {headingLevel} width="wide" {...definedOptions({ eyebrow, description, actions })}>
  {#if metrics}
    <div class="svadmin-dashboard-metrics grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-4" data-svadmin-dashboard-metrics>{@render metrics()}</div>
  {/if}
  {#if toolbar}
    <div class="svadmin-dashboard-toolbar min-w-0" data-svadmin-dashboard-toolbar>{@render toolbar()}</div>
  {/if}
  <WorkspaceLayout primary={children} {...definedOptions({ secondary, secondaryWidth, secondaryCollapsed })} />
</ContentPageShell>
