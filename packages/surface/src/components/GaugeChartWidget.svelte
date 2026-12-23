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

<div class="svadmin-surface-chart-card rounded-[4px] border border-border bg-card p-4" data-surface-widget="gauge-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-chart-card__title m-0 mb-3 text-[15px] font-semibold text-foreground">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-chart-card__status m-0 text-[13px] text-muted-foreground" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-chart-card__error m-0 text-[13px] text-destructive" role="alert">{data.error.message}</p>
  {:else if numericValue === null}
    <p class="svadmin-surface-chart-card__status m-0 text-[13px] text-muted-foreground">{messages?.chartNoData ?? 'No chart data'}</p>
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
