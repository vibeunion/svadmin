<script lang="ts">
  import { DualAxesChart } from '@svadmin/charts';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { DualAxesChartWidgetProps } from '../charts-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, props, data, messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as DualAxesChartWidgetProps);

  const entries = $derived.by(() => {
    if (data.status !== 'ready' || !Array.isArray(data.value)) return [];
    const out: Array<{ label: string; barValue: number; lineValue: number; record: JsonObject }> = [];
    for (const raw of data.value) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      const rec = raw as JsonObject;
      const rawX = rec[typed.xField];
      const label = rawX === null || rawX === undefined ? '—' : String(rawX);
      const rawBar = rec[typed.barField];
      const rawLine = rec[typed.lineField];
      const barValue = typeof rawBar === 'number' && Number.isFinite(rawBar) ? rawBar : 0;
      const lineValue = typeof rawLine === 'number' && Number.isFinite(rawLine) ? rawLine : 0;
      out.push({ label, barValue, lineValue, record: rec });
    }
    return out;
  });
</script>

<div class="svadmin-surface-chart-card" data-surface-widget="dual-axes-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-chart-card__title">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-chart-card__status" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-chart-card__error" role="alert">{data.error.message}</p>
  {:else if entries.length === 0}
    <p class="svadmin-surface-chart-card__status">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <DualAxesChart
      data={entries.map((item) => ({
        label: item.label,
        barValue: item.barValue,
        lineValue: item.lineValue,
      }))}
      barLabel={typed.barLabel ?? typed.barField}
      lineLabel={typed.lineLabel ?? typed.lineField}
      onSelect={(payload) => {
        const hit = entries[payload.index];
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
