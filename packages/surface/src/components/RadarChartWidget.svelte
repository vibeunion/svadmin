<script lang="ts">
  import { RadarChart } from '@svadmin/charts';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type { RadarChartWidgetProps } from '../charts-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, props, data, messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const typed = $derived(props as unknown as RadarChartWidgetProps);

  const rows = $derived.by<readonly JsonObject[]>(() => {
    if (data.status !== 'ready' || !Array.isArray(data.value)) return [];
    return data.value.filter(
      (raw): raw is JsonObject => Boolean(raw && typeof raw === 'object' && !Array.isArray(raw)),
    );
  });

  const indicators = $derived(
    rows.map((rec) => {
      const rawName = rec[typed.indicatorField];
      const name = rawName === null || rawName === undefined ? '—' : String(rawName);
      return typed.maxValue !== undefined ? { name, max: typed.maxValue } : { name };
    }),
  );

  const series = $derived(
    typed.valueFields.map((field) => ({
      name: field,
      values: rows.map((rec) => {
        const raw = rec[field];
        return typeof raw === 'number' && Number.isFinite(raw) ? raw : 0;
      }),
    })),
  );
</script>

<div class="svadmin-surface-chart-card rounded-[4px] border border-border bg-card p-4" data-surface-widget="radar-chart" data-widget-id={widgetId}>
  <h3 class="svadmin-surface-chart-card__title m-0 mb-3 text-[15px] font-semibold text-foreground">{typed.title}</h3>
  {#if data.status === 'loading'}
    <p class="svadmin-surface-chart-card__status m-0 text-[13px] text-muted-foreground" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-chart-card__error m-0 text-[13px] text-destructive" role="alert">{data.error.message}</p>
  {:else if indicators.length === 0}
    <p class="svadmin-surface-chart-card__status m-0 text-[13px] text-muted-foreground">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else}
    <RadarChart
      {indicators}
      {series}
      showLegend={typed.showLegend ?? typed.valueFields.length > 1}
      onSelect={(payload) => {
        const hit = rows[payload.index];
        if (hit) onSelectRecord?.(hit);
      }}
    />
  {/if}
</div>
