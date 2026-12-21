<script lang="ts">
  import { focusgroup } from '../focusgroup.js';
  import { Badge } from './ui/badge/index.js';
  import type { AutoTableToolbarTab } from './auto-table-enhancements.js';

  interface Props {
    tabs: readonly AutoTableToolbarTab[];
    activeKey?: string | undefined;
    onchange: (tab: AutoTableToolbarTab) => void;
  }

  let { tabs, activeKey, onchange }: Props = $props();
</script>

<div
  use:focusgroup={{ orientation: 'horizontal', wrap: true, itemSelector: '[role="tab"]:not(:disabled)' }}
  class="flex flex-wrap items-center gap-1 border-b border-border/60 pb-2"
  role="tablist"
  data-svadmin-table-toolbar-tabs
>
  {#each tabs as tab (tab.key)}
    {@const active = activeKey === tab.key}
    <button
      type="button"
      role="tab"
      aria-selected={active}
      data-svadmin-toolbar-tab={tab.key}
      class="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors {active
        ? 'bg-primary text-primary-foreground shadow-2xs'
        : 'text-muted-foreground hover:bg-muted hover:text-foreground'}"
      onclick={() => onchange(tab)}
    >
      <span>{tab.label}</span>
      {#if tab.count !== undefined}
        <Badge
          variant={active ? 'secondary' : 'outline'}
          size="compact"
          class="h-4 min-w-4 px-1 tabular-nums"
        >
          {tab.count}
        </Badge>
      {/if}
    </button>
  {/each}
</div>
