<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { TabsContainerWidgetProps } from '../rich-definitions.js';

  let { widgetId, props, onSelectRecord, renderChildWidgets }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as TabsContainerWidgetProps);
  const tabs = $derived(typed.tabs ?? []);
  let selectedKey = $state<string>(untrack(() => typed.defaultTab ?? typed.tabs?.[0]?.key ?? ''));

  const activeKey = $derived(
    tabs.some((tab) => tab.key === selectedKey)
      ? selectedKey
      : typed.defaultTab && tabs.some((tab) => tab.key === typed.defaultTab)
        ? typed.defaultTab
        : (tabs[0]?.key ?? ''),
  );
  const activeTab = $derived(tabs.find((tab) => tab.key === activeKey) ?? tabs[0]);

  function selectTab(key: string, label: string): void {
    selectedKey = key;
    onSelectRecord?.({ tabKey: key, label });
  }
</script>

<div
  class="svadmin-surface-tabs rounded-[4px] border border-border bg-card p-4"
  data-surface-widget="tabs-container"
  data-widget-id={widgetId}
>
  {#if typed.title}
    <h3 class="svadmin-surface-tabs__heading mt-0 mb-2.5 text-[15px] font-semibold text-foreground">
      {typed.title}
    </h3>
  {/if}
  <div
    class="svadmin-surface-tabs__bar flex flex-wrap gap-1.5 border-b border-border pb-2.5"
    role="tablist"
    aria-label={typed.title ?? 'Surface tabs'}
  >
    {#each tabs as tab (tab.key)}
      {@const isActive = tab.key === activeKey}
      <button
        type="button"
        role="tab"
        id="{widgetId}-tab-{tab.key}"
        aria-selected={isActive}
        aria-controls="{widgetId}-panel-{tab.key}"
        data-surface-tab={tab.key}
        class="svadmin-surface-tabs__trigger inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border px-3 py-1.5 text-[13px] font-medium transition-colors {isActive
          ? 'border-border bg-[var(--svadmin-fill-2,var(--muted))] text-foreground'
          : 'border-transparent bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]/60 hover:text-foreground'}"
        data-active={isActive ? 'true' : undefined}
        onclick={() => selectTab(tab.key, tab.label)}
      >
        <span>{tab.label}</span>
        {#if tab.badge}
          <span class="svadmin-surface-tabs__badge rounded-[2px] bg-card px-1.5 py-0.5 text-[11px] tabular-nums">
            {tab.badge}
          </span>
        {/if}
      </button>
    {/each}
  </div>
  {#if activeTab}
    <div
      role="tabpanel"
      id="{widgetId}-panel-{activeTab.key}"
      aria-labelledby="{widgetId}-tab-{activeTab.key}"
      class="svadmin-surface-tabs__panel flex flex-col gap-3 pt-3"
      data-surface-tabpanel={activeTab.key}
    >
      {#if activeTab.summary}
        <p class="svadmin-surface-tabs__summary m-0 text-[13px] leading-relaxed text-foreground">
          {activeTab.summary}
        </p>
      {/if}
      {#if renderChildWidgets && activeTab.widgetIds && activeTab.widgetIds.length > 0}
        <div class="svadmin-surface-tabs__children min-w-0" data-surface-tab-children={activeTab.key}>
          {@render renderChildWidgets(activeTab.widgetIds)}
        </div>
      {/if}
    </div>
  {/if}
</div>
