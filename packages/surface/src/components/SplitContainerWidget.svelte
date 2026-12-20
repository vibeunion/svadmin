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

<div class="svadmin-surface-split" data-surface-widget="split-container" data-widget-id={widgetId} data-ratio={ratio}>
  {#if typed.title}
    <h3 class="svadmin-surface-split__heading">{typed.title}</h3>
  {/if}
  <div class="svadmin-surface-split__panes" style:--svadmin-split-cols={gridTemplate}>
    <div class="svadmin-surface-split__pane" data-surface-split-pane="left">
      {#if typed.leftTitle}
        <h4 class="svadmin-surface-split__pane-title">{typed.leftTitle}</h4>
      {/if}
      {#if renderChildWidgets && typed.leftWidgetIds.length > 0}
        {@render renderChildWidgets(typed.leftWidgetIds)}
      {/if}
    </div>
    <div class="svadmin-surface-split__pane" data-surface-split-pane="right">
      {#if typed.rightTitle}
        <h4 class="svadmin-surface-split__pane-title">{typed.rightTitle}</h4>
      {/if}
      {#if renderChildWidgets && typed.rightWidgetIds.length > 0}
        {@render renderChildWidgets(typed.rightWidgetIds)}
      {/if}
    </div>
  </div>
</div>

<style>
  .svadmin-surface-split {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-split__heading {
    margin: 0 0 0.75rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-split__panes {
    display: grid;
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }
  .svadmin-surface-split__pane {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  .svadmin-surface-split__pane-title {
    margin: 0;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.02em;
  }
  @media (min-width: 48rem) {
    .svadmin-surface-split__panes {
      grid-template-columns: var(--svadmin-split-cols, minmax(0, 1fr) minmax(0, 1fr));
    }
  }
</style>
