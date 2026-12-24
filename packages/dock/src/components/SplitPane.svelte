<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Pane, PaneGroup, PaneResizer, type PaneGroupAPI } from 'paneforge';
  import { cn } from '../utils.js';
  import type { SplitPaneConfig } from './split-pane.js';

  interface Props {
    panes: SplitPaneConfig[];
    direction?: 'horizontal' | 'vertical';
    autoSaveId?: string;
    keyboardResizeBy?: number;
    resizerLabel?: string;
    class?: string;
    children: Snippet<[SplitPaneConfig, number]>;
    onlayout?: (layout: number[]) => void;
    onready?: (api: PaneGroupAPI) => void;
  }

  let {
    panes,
    direction = 'horizontal',
    autoSaveId,
    keyboardResizeBy = 10,
    resizerLabel = 'Resize panes',
    class: className,
    children,
    onlayout,
    onready,
  }: Props = $props();

  let group = $state<PaneGroupAPI | null>(null);

  $effect(() => {
    if (group) onready?.(group);
  });
</script>

<div
  class={cn(
    'svadmin-split-pane flex h-full min-h-0 w-full min-w-0 [&_[data-pane-group]]:h-full [&_[data-pane-group]]:w-full',
    className,
  )}
  data-direction={direction}
>
  <PaneGroup
    bind:this={group}
    {direction}
    {...(autoSaveId === undefined ? {} : { autoSaveId })}
    {keyboardResizeBy}
    {...(onlayout === undefined ? {} : { onLayoutChange: onlayout })}
  >
    {#each panes as pane, index (pane.id)}
      {#if index > 0}
        <PaneResizer
          class={cn(
            'svadmin-split-pane__resizer relative shrink-0 bg-border transition-colors hover:bg-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring data-[active]:bg-primary',
            direction === 'horizontal' ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize',
          )}
          aria-label={resizerLabel}
        />
      {/if}
      <Pane
        {...(pane.defaultSize === undefined ? {} : { defaultSize: pane.defaultSize })}
        {...(pane.minSize === undefined ? {} : { minSize: pane.minSize })}
        {...(pane.maxSize === undefined ? {} : { maxSize: pane.maxSize })}
        {...(pane.collapsible === undefined ? {} : { collapsible: pane.collapsible })}
        {...(pane.collapsedSize === undefined ? {} : { collapsedSize: pane.collapsedSize })}
      >
        {@render children(pane, index)}
      </Pane>
    {/each}
  </PaneGroup>
</div>
