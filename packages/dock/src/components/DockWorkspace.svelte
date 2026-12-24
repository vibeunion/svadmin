<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { DockviewApi, SerializedDockview } from 'dockview';
  import DockLayout from './DockLayout.svelte';
  import type { DockPanel } from './dock-layout.js';
  import { resolveDockLabels } from '../dock-i18n.js';
  import { cn } from '../utils.js';

  interface Props {
    panels: DockPanel[];
    locale?: string | undefined;
    title?: string | undefined;
    description?: string;
    storageKey?: string;
    layout?: SerializedDockview;
    class?: string;
    actions?: Snippet;
    onlayout?: (layout: SerializedDockview) => void;
    onready?: (api: DockviewApi) => void;
  }

  let {
    panels,
    locale,
    title,
    description,
    storageKey = 'svadmin:workspace-dock',
    layout,
    class: className,
    actions,
    onlayout,
    onready,
  }: Props = $props();

  const defaultLabels = $derived(resolveDockLabels(locale));
  const resolvedTitle = $derived(title ?? defaultLabels.workspaceTitle);
  const resolvedDescription = $derived(description ?? defaultLabels.workspaceDescription);
</script>

<section
  class={cn(
    'svadmin-dock-workspace grid h-full min-h-96 w-full grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-lg border border-border bg-card',
    className,
  )}
  aria-label={resolvedTitle}
>
  <header class="svadmin-dock-workspace__header flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border px-4 py-3.5">
    <div class="svadmin-dock-workspace__heading">
      <h2 class="m-0 text-[0.9375rem] font-semibold text-foreground">{resolvedTitle}</h2>
      {#if resolvedDescription}
        <p class="m-0 mt-0.5 text-xs text-muted-foreground">{resolvedDescription}</p>
      {/if}
    </div>
    {#if actions}
      <div class="svadmin-dock-workspace__actions inline-flex items-center gap-2">
        {@render actions()}
      </div>
    {/if}
  </header>
  <div class="svadmin-dock-workspace__body min-h-0 [&_.svadmin-dock]:rounded-none [&_.svadmin-dock]:border-0">
    <DockLayout
      {panels}
      {locale}
      {storageKey}
      {...(layout === undefined ? {} : { layout })}
      {...(onlayout === undefined ? {} : { onlayout })}
      {...(onready === undefined ? {} : { onready })}
      ariaLabel={resolvedTitle}
    />
  </div>
</section>
