<script lang="ts">
  import { GaugeChart } from '@svadmin/charts';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { GaugeChartWidgetProps } from '../charts-definitions.js';

  let { widgetId, props, data, messages }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as GaugeChartWidgetProps);

  const numericValue = $derived.by<number | null>(() => {
    if (data.status !== 'ready') return null;
    if (typeof data.value === 'number' && Number.isFinite(data.value)) return data.value;
    if (typeof data.value === 'string' && data.value.trim().length > 0) {
      const parsed = Number(data.value);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  });
</script>

<div class="svadmin-surface-chart-card" data-surface-widget="gauge-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-chart-card__title">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-chart-card__status" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-chart-card__error" role="alert">{data.error.message}</p>
  {:else if numericValue === null}
    <p class="svadmin-surface-chart-card__status">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <GaugeChart
      value={numericValue}
      min={typed.min ?? 0}
      max={typed.max ?? 100}
      {...(typed.unit !== undefined ? { unit: typed.unit } : {})}
      {...(typed.target !== undefined ? { target: typed.target } : {})}
      type={typed.shape ?? 'half'}
      label={typed.title}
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
