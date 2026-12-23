<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { SplitContainerWidgetProps } from '../rich-definitions.js';

  let { widgetId, props, renderChildWidgets }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as SplitContainerWidgetProps);
  const ratio = $derived(typed.ratio ?? '1:1');

  const gridTemplate = $derived(
    ratio === '1:2'
      ? 'minmax(0, 1fr) minmax(0, 2fr)'
      : ratio === '2:1'
        ? 'minmax(0, 2fr) minmax(0, 1fr)'
        : ratio === '1:3'
          ? 'minmax(0, 1fr) minmax(0, 3fr)'
          : ratio === '3:1'
            ? 'minmax(0, 3fr) minmax(0, 1fr)'
            : 'minmax(0, 1fr) minmax(0, 1fr)',
  );
</script>

<div
  class="svadmin-surface-split rounded-[4px] border border-border bg-card p-4"
  data-surface-widget="split-container"
  data-widget-id={widgetId}
  data-ratio={ratio}
>
  {#if typed.title}
    <h3 class="svadmin-surface-split__heading mt-0 mb-3 text-[15px] font-semibold text-foreground">
      {typed.title}
    </h3>
  {/if}
  <div
    class="svadmin-surface-split__panes grid grid-cols-1 gap-3.5 md:[grid-template-columns:var(--svadmin-split-cols,minmax(0,1fr)_minmax(0,1fr))]"
    style:--svadmin-split-cols={gridTemplate}
  >
    <div class="svadmin-surface-split__pane flex min-w-0 flex-col gap-2.5" data-surface-split-pane="left">
      {#if typed.leftTitle}
        <h4 class="svadmin-surface-split__pane-title m-0 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          {typed.leftTitle}
        </h4>
      {/if}
      {#if renderChildWidgets && typed.leftWidgetIds.length > 0}
        {@render renderChildWidgets(typed.leftWidgetIds)}
      {/if}
    </div>
    <div class="svadmin-surface-split__pane flex min-w-0 flex-col gap-2.5" data-surface-split-pane="right">
      {#if typed.rightTitle}
        <h4 class="svadmin-surface-split__pane-title m-0 text-xs font-semibold tracking-wide uppercase text-muted-foreground">
          {typed.rightTitle}
        </h4>
      {/if}
      {#if renderChildWidgets && typed.rightWidgetIds.length > 0}
        {@render renderChildWidgets(typed.rightWidgetIds)}
      {/if}
    </div>
  </div>
</div>
