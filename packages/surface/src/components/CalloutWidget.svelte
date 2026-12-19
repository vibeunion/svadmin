<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { CalloutWidgetProps } from '../rich-definitions.js';

  let { widgetId, props }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as CalloutWidgetProps);
  const tone = $derived(typed.tone ?? 'neutral');
</script>

<aside
  class="svadmin-surface-callout svadmin-surface-callout--{tone}"
  data-surface-widget="callout"
  data-widget-id={widgetId}
  data-tone={tone}
>
  <div class="svadmin-surface-callout__head">
    <strong class="svadmin-surface-callout__title">{typed.title}</strong>
    {#if typed.badge}
      <span class="svadmin-surface-callout__badge">{typed.badge}</span>
    {/if}
  </div>
  <p class="svadmin-surface-callout__body">{typed.body}</p>
</aside>

<style>
  .svadmin-surface-callout {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 0.875rem 1rem;
    border: 1px solid var(--border);
    border-inline-start-width: 4px;
    border-radius: 0.625rem;
    background: var(--card);
    color: var(--foreground);
  }
  .svadmin-surface-callout--info { border-inline-start-color: var(--primary); }
  .svadmin-surface-callout--success { border-inline-start-color: var(--success, #16a34a); }
  .svadmin-surface-callout--warning { border-inline-start-color: var(--warning, #d97706); }
  .svadmin-surface-callout--danger { border-inline-start-color: var(--destructive, #dc2626); }
  .svadmin-surface-callout__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .svadmin-surface-callout__title { font-size: 0.875rem; font-weight: 600; }
  .svadmin-surface-callout__badge {
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    background: var(--muted);
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    font-weight: 500;
  }
  .svadmin-surface-callout__body {
    margin: 0;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.5;
  }
</style>
