<script lang="ts">
  import { FunnelChart } from '@svadmin/charts';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { FunnelChartWidgetProps } from '../charts-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, props, data, messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as FunnelChartWidgetProps);

  const stages = $derived.by(() => {
    if (data.status !== 'ready' || !Array.isArray(data.value)) return [];
    const out: Array<{ label: string; value: number; record: JsonObject }> = [];
    for (const raw of data.value) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const rec = raw as JsonObject;
      const rawVal = rec[typed.valueField];
      const numeric = typeof rawVal === 'number' && Number.isFinite(rawVal) ? Math.max(0, rawVal) : 0;
      const rawStage = rec[typed.stageField];
      const label = rawStage === null || rawStage === undefined ? '—' : String(rawStage);
      out.push({ label, value: numeric, record: rec });
    }
    return out;
  });
</script>

<div class="svadmin-surface-chart-card" data-surface-widget="funnel-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-chart-card__title">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-chart-card__status" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-chart-card__error" role="alert">{data.error.message}</p>
  {:else if stages.length === 0}
    <p class="svadmin-surface-chart-card__status">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <FunnelChart
      data={stages.map((item) => ({ label: item.label, value: item.value }))}
      showValue={typed.showValue ?? true}
      onSelect={(_stage, index) => {
        const hit = stages[index];
        if (hit) onSelectRecord?.(hit.record);
      }}
    />
  {/if}
</div>

<style>
  .svadmin-surface-chart-card {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
  }
  .svadmin-surface-chart-card__title {
    margin: 0 0 0.75rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-chart-card__status { margin: 0; color: var(--muted-foreground); font-size: 0.8125rem; }
  .svadmin-surface-chart-card__error { margin: 0; color: var(--destructive); font-size: 0.8125rem; }
</style>
