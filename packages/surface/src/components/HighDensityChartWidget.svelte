<script lang="ts">
  import {
    HeatmapChart,
    LineChart,
    SankeyChart,
    TinySparkline,
    TreemapChart,
    WaterfallChart,
    type SankeyData,
    type TreemapNode,
  } from '@svadmin/charts';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type {
    HeatmapChartWidgetProps,
    SankeyChartWidgetProps,
    SparklineMetricWidgetProps,
    SyncedLineChartWidgetProps,
    TreemapChartWidgetProps,
    WaterfallChartWidgetProps,
  } from '../charts-definitions.js';
  import type { JsonObject } from '../types.js';

  let { widgetId, widgetType, props, data, locale, messages, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps = $props();

  const rows = $derived.by<readonly JsonObject[]>(() => {
    if (data.status !== 'ready' || !Array.isArray(data.value)) return [];
    return data.value.filter(
      (item): item is JsonObject => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
    );
  });

  const title = $derived(String((props as Record<string, unknown>)['title'] ?? widgetType));

  const heatmapCells = $derived.by(() => {
    if (widgetType !== 'heatmap-chart') return [];
    const p = props as unknown as HeatmapChartWidgetProps;
    return rows.map((rec) => {
      const rawVal = rec[p.valueField];
      const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal) || 0;
      return {
        x: String(rec[p.xField] ?? '—'),
        y: String(rec[p.yField] ?? '—'),
        value: num,
        record: rec,
      };
    });
  });

  const treemapRoot = $derived.by<TreemapNode>(() => {
    if (widgetType !== 'treemap-chart') return { name: title, children: [] };
    const p = props as unknown as TreemapChartWidgetProps;
    if (p.groupField) {
      const groups = new Map<string, TreemapNode[]>();
      for (const rec of rows) {
        const grp = String(rec[p.groupField] ?? 'Other');
        const name = String(rec[p.nameField] ?? '—');
        const rawVal = rec[p.valueField];
        const value = Math.max(0, typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal) || 0);
        const list = groups.get(grp) ?? [];
        list.push({ name, value });
        groups.set(grp, list);
      }
      return {
        name: p.title,
        children: [...groups.entries()].map(([name, children]) => ({ name, children })),
      };
    }
    return {
      name: p.title,
      children: rows.map((rec) => {
        const rawVal = rec[p.valueField];
        return {
          name: String(rec[p.nameField] ?? '—'),
          value: Math.max(0, typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal) || 0),
        };
      }),
    };
  });

  const sankeyGraph = $derived.by<SankeyData>(() => {
    if (widgetType !== 'sankey-chart') return { nodes: [], links: [] };
    const p = props as unknown as SankeyChartWidgetProps;
    const nodeIds = new Set<string>();
    const links: Array<{ source: string; target: string; value: number }> = [];
    for (const rec of rows) {
      const src = String(rec[p.sourceField] ?? '').trim();
      const tgt = String(rec[p.targetField] ?? '').trim();
      const rawVal = rec[p.valueField];
      const value = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal) || 0;
      if (!src || !tgt || src === tgt || value <= 0) continue;
      nodeIds.add(src);
      nodeIds.add(tgt);
      links.push({ source: src, target: tgt, value });
    }
    return {
      nodes: [...nodeIds].map((id) => ({ id, label: id })),
      links,
    };
  });

  const waterfallSteps = $derived.by(() => {
    if (widgetType !== 'waterfall-chart') return [];
    const p = props as unknown as WaterfallChartWidgetProps;
    return rows.map((rec) => {
      const rawVal = rec[p.valueField];
      const value = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal) || 0;
      const rawType = p.typeField ? rec[p.typeField] : undefined;
      const stepType: 'increase' | 'decrease' | 'total' | undefined =
        rawType === 'increase' || rawType === 'decrease' || rawType === 'total' ? rawType : undefined;
      return {
        label: String(rec[p.labelField] ?? '—'),
        value,
        ...(stepType ? { type: stepType } : {}),
        record: rec,
      };
    });
  });

  const sparklineValues = $derived.by<number[]>(() => {
    if (widgetType !== 'sparkline-metric') return [];
    const p = props as unknown as SparklineMetricWidgetProps;
    const out: number[] = [];
    for (const rec of rows) {
      const rawVal = rec[p.valueField];
      const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
      if (Number.isFinite(num)) out.push(num);
    }
    return out;
  });

  const syncedPoints = $derived.by<Array<{ label: string; value: number | null; record: JsonObject }>>(() => {
    if (widgetType !== 'synced-line-chart') return [];
    const p = props as unknown as SyncedLineChartWidgetProps;
    return rows.map((rec) => {
      const rawVal = rec[p.valueField];
      const value =
        rawVal === null || rawVal === undefined || rawVal === ''
          ? null
          : typeof rawVal === 'number' && Number.isFinite(rawVal)
            ? rawVal
            : Number.isFinite(Number(rawVal))
              ? Number(rawVal)
              : null;
      return {
        label: String(rec[p.labelField] ?? '—'),
        value,
        record: rec,
      };
    });
  });
</script>

<div class="svadmin-surface-hd-chart" data-surface-widget={widgetType} data-widget-id={widgetId}>
  <h3 class="svadmin-surface-hd-chart__title">{title}</h3>

  {#if data.status === 'loading'}
    <p class="svadmin-surface-hd-chart__status" role="status">{messages?.chartLoading ?? 'Loading…'}</p>
  {:else if data.status === 'error'}
    <p class="svadmin-surface-hd-chart__error" role="alert">{data.error.message}</p>
  {:else if rows.length === 0}
    <p class="svadmin-surface-hd-chart__status">{messages?.chartNoData ?? 'No chart data'}</p>
  {:else if widgetType === 'heatmap-chart'}
    {@const p = props as unknown as HeatmapChartWidgetProps}
    <HeatmapChart
      data={heatmapCells.map(({ x, y, value }) => ({ x, y, value }))}
      {...(p.max !== undefined ? { max: p.max } : {})}
      {...(locale !== undefined ? { locale } : {})}
      onSelect={(cell) => {
        const hit = heatmapCells.find((item) => item.x === cell.x && item.y === cell.y);
        if (hit) onSelectRecord?.(hit.record);
      }}
    />
  {:else if widgetType === 'treemap-chart'}
    {@const p = props as unknown as TreemapChartWidgetProps}
    <TreemapChart
      data={treemapRoot}
      drillable={p.drillable ?? true}
      {...(locale !== undefined ? { locale } : {})}
      onSelect={(node) => {
        const hit = rows.find((r) => String(r[p.nameField] ?? '') === node.name);
        if (hit) onSelectRecord?.(hit);
      }}
    />
  {:else if widgetType === 'sankey-chart'}
    {@const p = props as unknown as SankeyChartWidgetProps}
    <SankeyChart
      data={sankeyGraph}
      {...(locale !== undefined ? { locale } : {})}
      onSelect={(node) => {
        const hit = rows.find((r) => String(r[p.sourceField] ?? '') === node.id || String(r[p.targetField] ?? '') === node.id);
        if (hit) onSelectRecord?.(hit);
      }}
    />
  {:else if widgetType === 'waterfall-chart'}
    {@const p = props as unknown as WaterfallChartWidgetProps}
    <WaterfallChart
      data={waterfallSteps.map(({ label, value, type }) => ({ label, value, ...(type ? { type } : {}) }))}
      showLegend={p.showLegend ?? true}
      {...(locale !== undefined ? { locale } : {})}
      onSelect={(_step, idx) => {
        const hit = waterfallSteps[idx];
        if (hit) onSelectRecord?.(hit.record);
      }}
    />
  {:else if widgetType === 'sparkline-metric'}
    {@const p = props as unknown as SparklineMetricWidgetProps}
    {@const latest = sparklineValues.length > 0 ? sparklineValues[sparklineValues.length - 1] : null}
    <div class="svadmin-surface-hd-chart__sparkline-row">
      <strong class="svadmin-surface-hd-chart__headline" data-testid="surface-sparkline-headline">
        {p.prefix ?? ''}{latest !== null && latest !== undefined ? latest.toLocaleString(locale) : '—'}{p.unit ?? ''}
      </strong>
      <TinySparkline
        data={sparklineValues}
        variant={p.variant ?? 'area'}
        percent={latest !== null && latest !== undefined ? latest : 0}
        {locale}
      />
    </div>
  {:else if widgetType === 'synced-line-chart'}
    {@const p = props as unknown as SyncedLineChartWidgetProps}
    <LineChart
      data={syncedPoints.map(({ label, value }) => ({ label, value }))}
      syncId={p.syncId}
      connectNulls={p.connectNulls ?? false}
      brush={p.brush ?? true}
      {locale}
      onSelect={(payload) => {
        const hit = syncedPoints[payload.index];
        if (hit) onSelectRecord?.(hit.record);
      }}
      onBrushChange={(range) => {
        if (!onSubmitValues || (!p.brushStartParam && !p.brushEndParam)) return;
        const patch: Record<string, string | null> = {};
        const startKey = p.brushStartParam?.replace(/^\$/u, '');
        const endKey = p.brushEndParam?.replace(/^\$/u, '');
        if (range === null) {
          if (startKey) patch[startKey] = null;
          if (endKey) patch[endKey] = null;
        } else {
          if (startKey) patch[startKey] = syncedPoints[range[0]]?.label ?? null;
          if (endKey) patch[endKey] = syncedPoints[range[1]]?.label ?? null;
        }
        onSubmitValues(patch as JsonObject);
      }}
    />
  {/if}
</div>

<style>
  .svadmin-surface-hd-chart {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
    min-width: 0;
  }
  .svadmin-surface-hd-chart__title {
    margin: 0 0 0.75rem;
    color: var(--foreground);
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-surface-hd-chart__status {
    margin: 0;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
  }
  .svadmin-surface-hd-chart__error {
    margin: 0;
    color: var(--destructive);
    font-size: 0.8125rem;
  }
  .svadmin-surface-hd-chart__sparkline-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .svadmin-surface-hd-chart__headline {
    font-size: 1.375rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--foreground);
  }
</style>
