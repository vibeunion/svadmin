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

<div
  class="svadmin-surface-collapse rounded-[4px] border border-border bg-card p-4"
  data-surface-widget="collapse-container"
  data-widget-id={widgetId}
>
  {#if typed.title}
    <h3 class="svadmin-surface-collapse__heading mt-0 mb-2.5 text-[15px] font-semibold text-foreground">
      {typed.title}
    </h3>
  {/if}
  <div class="svadmin-surface-collapse__list flex flex-col gap-1.5">
    {#each panels as panel (panel.key)}
      {@const expanded = openKeys.includes(panel.key)}
      <div
        class="svadmin-surface-collapse__item overflow-hidden rounded-[4px] border border-border"
        data-surface-panel={panel.key}
        data-open={expanded ? 'true' : undefined}
      >
        <button
          type="button"
          class="svadmin-surface-collapse__trigger flex w-full cursor-pointer items-center justify-between gap-2 border-0 bg-[var(--svadmin-fill-1,var(--muted))] px-3.5 py-2.5 text-start text-[13px] font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          aria-expanded={expanded}
          aria-controls="{widgetId}-collapse-{panel.key}"
          onclick={() => togglePanel(panel.key, panel.title)}
        >
          <span class="svadmin-surface-collapse__title">{panel.title}</span>
          {#if panel.meta}
            <span class="svadmin-surface-collapse__meta text-xs text-muted-foreground">{panel.meta}</span>
          {/if}
        </button>
        {#if expanded}
          <div
            id="{widgetId}-collapse-{panel.key}"
            class="svadmin-surface-collapse__body flex flex-col gap-3 border-t border-border bg-card px-3.5 py-3 text-[13px] leading-normal text-muted-foreground"
          >
            {#if panel.body}
              <p class="m-0">{panel.body}</p>
            {/if}
            {#if renderChildWidgets && panel.widgetIds && panel.widgetIds.length > 0}
              <div class="svadmin-surface-collapse__children min-w-0" data-surface-panel-children={panel.key}>
                {@render renderChildWidgets(panel.widgetIds)}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/each}
  </div>
</div>
