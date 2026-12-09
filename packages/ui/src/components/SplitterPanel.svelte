<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from '@lucide/svelte';
  import { useSplitterContext } from './splitter-context.js';
  import { cn } from '../utils.js';

  interface Props {
    defaultSize?: number;
    min?: number;
    max?: number;
    collapsible?: boolean;
    children?: Snippet;
    class?: string;
  }

  let {
    defaultSize,
    min = 10,
    max = 90,
    collapsible = false,
    children,
    class: className = '',
  }: Props = $props();

  const panelId = $props.id();
  const ctx = useSplitterContext();
  const panelIndex = ctx
    ? untrack(() =>
        ctx.registerPanel({
          id: panelId,
          min,
          max,
          collapsible,
          ...(defaultSize !== undefined ? { defaultSize } : {}),
        }),
      )
    : 0;

  onDestroy(() => {
    ctx?.unregisterPanel(panelId);
  });

  const percent = $derived(ctx ? ctx.getPanelSizePercent(panelIndex) : (defaultSize ?? 50));
  const hasNext = $derived(ctx ? panelIndex < ctx.panelCount() - 1 : false);
  const isHorizontal = $derived(!ctx || ctx.layout === 'horizontal');
  const collapsed = $derived(ctx ? ctx.isPanelCollapsed(panelIndex) : false);
  const nextCollapsible = $derived(ctx && hasNext ? ctx.isPanelCollapsible(panelIndex + 1) : false);
  const nextCollapsed = $derived(ctx && hasNext ? ctx.isPanelCollapsed(panelIndex + 1) : false);

  function handleGutterKey(e: KeyboardEvent): void {
    if (!ctx) return;
    if ((isHorizontal && e.key === 'ArrowLeft') || (!isHorizontal && e.key === 'ArrowUp')) {
      e.preventDefault();
      ctx.stepResize(panelIndex, -5);
    } else if ((isHorizontal && e.key === 'ArrowRight') || (!isHorizontal && e.key === 'ArrowDown')) {
      e.preventDefault();
      ctx.stepResize(panelIndex, 5);
    }
  }
</script>

<div
  class={cn('svadmin-splitter-panel overflow-auto min-w-0 min-h-0', className)}
  data-svadmin-splitter-panel={panelIndex}
  data-collapsed={collapsed ? 'true' : undefined}
  style={`flex: 0 0 ${percent}%;`}
>
  {#if children}
    {@render children()}
  {/if}
</div>

{#if ctx && hasNext}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    role="separator"
    tabindex="0"
    aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={Math.round(percent)}
    class={cn(
      'svadmin-splitter-bar relative flex shrink-0 items-center justify-center bg-border/70 hover:bg-primary/40 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
      isHorizontal ? 'w-1.5 cursor-col-resize' : 'h-1.5 cursor-row-resize',
    )}
    data-svadmin-splitter-bar={panelIndex}
    onpointerdown={(e) => ctx.startDrag(panelIndex, e)}
    onkeydown={handleGutterKey}
  >
    {#if collapsible}
      <button
        type="button"
        class="z-10 flex h-5 w-4 items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground shadow-xs"
        data-svadmin-splitter-collapse={panelIndex}
        aria-label={collapsed ? 'Expand panel' : 'Collapse panel'}
        onpointerdown={(e) => e.stopPropagation()}
        onclick={() => ctx.toggleCollapse(panelIndex, panelIndex + 1)}
      >
        {#if isHorizontal}
          {#if collapsed}<ChevronRight class="h-3 w-3" />{:else}<ChevronLeft class="h-3 w-3" />{/if}
        {:else}
          {#if collapsed}<ChevronDown class="h-3 w-3" />{:else}<ChevronUp class="h-3 w-3" />{/if}
        {/if}
      </button>
    {/if}
    {#if nextCollapsible}
      <button
        type="button"
        class="z-10 flex h-5 w-4 items-center justify-center rounded-sm border border-border bg-card text-muted-foreground hover:text-foreground shadow-xs"
        data-svadmin-splitter-collapse={panelIndex + 1}
        aria-label={nextCollapsed ? 'Expand panel' : 'Collapse panel'}
        onpointerdown={(e) => e.stopPropagation()}
        onclick={() => ctx.toggleCollapse(panelIndex + 1, panelIndex)}
      >
        {#if isHorizontal}
          {#if nextCollapsed}<ChevronLeft class="h-3 w-3" />{:else}<ChevronRight class="h-3 w-3" />{/if}
        {:else}
          {#if nextCollapsed}<ChevronUp class="h-3 w-3" />{:else}<ChevronDown class="h-3 w-3" />{/if}
        {/if}
      </button>
    {/if}
  </div>
{/if}
