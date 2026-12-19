<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { CollapseContainerWidgetProps } from '../rich-definitions.js';

  let { widgetId, props, onSelectRecord, renderChildWidgets }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as CollapseContainerWidgetProps);
  const panels = $derived(typed.panels ?? []);
  let openKeys = $state<string[]>(
    untrack(() => typed.defaultOpenKeys ?? (typed.panels?.[0] ? [typed.panels[0].key] : [])),
  );

  function togglePanel(key: string, title: string): void {
    const isOpen = openKeys.includes(key);
    if (isOpen) {
      openKeys = openKeys.filter((k) => k !== key);
    } else {
      openKeys = typed.accordion ? [key] : [...openKeys, key];
      onSelectRecord?.({ panelKey: key, title });
    }
  }
</script>

<div class="svadmin-surface-collapse" data-surface-widget="collapse-container" data-widget-id={widgetId}>
  {#if typed.title}
    <h3 class="svadmin-surface-collapse__heading">{typed.title}</h3>
  {/if}
  <div class="svadmin-surface-collapse__list">
    {#each panels as panel (panel.key)}
      {@const expanded = openKeys.includes(panel.key)}
      <div class="svadmin-surface-collapse__item" data-surface-panel={panel.key} data-open={expanded ? 'true' : undefined}>
        <button
          type="button"
          class="svadmin-surface-collapse__trigger"
          aria-expanded={expanded}
          aria-controls="{widgetId}-collapse-{panel.key}"
          onclick={() => togglePanel(panel.key, panel.title)}
        >
          <span class="svadmin-surface-collapse__title">{panel.title}</span>
          {#if panel.meta}
            <span class="svadmin-surface-collapse__meta">{panel.meta}</span>
          {/if}
        </button>
        {#if expanded}
          <div id="{widgetId}-collapse-{panel.key}" class="svadmin-surface-collapse__body">
            {#if panel.body}
              <p>{panel.body}</p>
            {/if}
            {#if renderChildWidgets && panel.widgetIds && panel.widgetIds.length > 0}
              <div class="svadmin-surface-collapse__children" data-surface-panel-children={panel.key}>
                {@render renderChildWidgets(panel.widgetIds)}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</div>

<style>
  .svadmin-surface-collapse {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-collapse__heading {
    margin: 0 0 0.625rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-collapse__list {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-surface-collapse__item {
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    overflow: hidden;
  }
  .svadmin-surface-collapse__trigger {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.625rem 0.875rem;
    border: 0;
    background: var(--muted);
    color: var(--foreground);
    font-size: 0.8125rem;
    font-weight: 500;
    text-align: start;
    cursor: pointer;
  }
  .svadmin-surface-collapse__meta {
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
  .svadmin-surface-collapse__body {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 0.75rem 0.875rem;
    background: var(--card);
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.5;
  }
  .svadmin-surface-collapse__children { min-width: 0; }
  .svadmin-surface-collapse__body p { margin: 0; }
</style>
