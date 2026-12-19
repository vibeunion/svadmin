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
      : (typed.defaultTab && tabs.some((tab) => tab.key === typed.defaultTab)
          ? typed.defaultTab
          : (tabs[0]?.key ?? '')),
  );
  const activeTab = $derived(tabs.find((tab) => tab.key === activeKey) ?? tabs[0]);

  function selectTab(key: string, label: string): void {
    selectedKey = key;
    onSelectRecord?.({ tabKey: key, label });
  }
</script>

<div class="svadmin-surface-tabs" data-surface-widget="tabs-container" data-widget-id={widgetId}>
  {#if typed.title}
    <h3 class="svadmin-surface-tabs__heading">{typed.title}</h3>
  {/if}
  <div class="svadmin-surface-tabs__bar" role="tablist" aria-label={typed.title ?? 'Surface tabs'}>
    {#each tabs as tab (tab.key)}
      {@const isActive = tab.key === activeKey}
      <button
        type="button"
        role="tab"
        id="{widgetId}-tab-{tab.key}"
        aria-selected={isActive}
        aria-controls="{widgetId}-panel-{tab.key}"
        data-surface-tab={tab.key}
        class="svadmin-surface-tabs__trigger"
        data-active={isActive ? 'true' : undefined}
        onclick={() => selectTab(tab.key, tab.label)}
      >
        <span>{tab.label}</span>
        {#if tab.badge}
          <span class="svadmin-surface-tabs__badge">{tab.badge}</span>
        {/if}
      </button>
    {/each}
  </div>
  {#if activeTab}
    <div
      role="tabpanel"
      id="{widgetId}-panel-{activeTab.key}"
      aria-labelledby="{widgetId}-tab-{activeTab.key}"
      class="svadmin-surface-tabs__panel"
      data-surface-tabpanel={activeTab.key}
    >
      {#if activeTab.summary}
        <p class="svadmin-surface-tabs__summary">{activeTab.summary}</p>
      {/if}
      {#if renderChildWidgets && activeTab.widgetIds && activeTab.widgetIds.length > 0}
        <div class="svadmin-surface-tabs__children" data-surface-tab-children={activeTab.key}>
          {@render renderChildWidgets(activeTab.widgetIds)}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .svadmin-surface-tabs {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-tabs__heading {
    margin: 0 0 0.625rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-tabs__bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    padding-bottom: 0.625rem;
    border-bottom: 1px solid var(--border);
  }
  .svadmin-surface-tabs__trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    padding: 0.375rem 0.75rem;
    border: 1px solid transparent;
    border-radius: 0.375rem;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-surface-tabs__trigger[data-active='true'] {
    border-color: var(--border);
    background: var(--muted);
    color: var(--foreground);
  }
  .svadmin-surface-tabs__badge {
    padding: 0.0625rem 0.375rem;
    border-radius: 9999px;
    background: var(--background);
    font-size: 0.6875rem;
  }
  .svadmin-surface-tabs__panel {
    padding-top: 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }
  .svadmin-surface-tabs__children { min-width: 0; }
  .svadmin-surface-tabs__summary {
    margin: 0;
    color: var(--foreground);
    font-size: 0.8125rem;
    line-height: 1.55;
  }
</style>
