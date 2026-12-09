<script lang="ts">
  import { Loader2, RefreshCw } from '@lucide/svelte';
  import {
    DashboardContractError, captureAdminContext, captureAuthSession, createEnterpriseRequestContext,
    decodeDashboardQuery, decodeDashboardSnapshot,
  } from '@svadmin/core';
  import type {
    DashboardDrilldown, DashboardMetric, DashboardProvider, DashboardQuery, DashboardTimeRange,
    DashboardWidget, EnterpriseProviderRequestContext,
  } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import MetricStrip, { type MetricStripItem } from './MetricStrip.svelte';
  import ChartContainer from './content/ChartContainer.svelte';
  import { Button } from './ui/button/index.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { translateForLocale } from '@svadmin/core/i18n';

  export interface DashboardChartWidget {
    id: string;
    title: string;
    kind: 'chart';
    chartType?: string | undefined;
    chartProps?: Record<string, unknown> | undefined;
    metrics?: DashboardMetric[] | undefined;
  }

  export type DashboardViewWidget = DashboardWidget | DashboardChartWidget;

  export interface DashboardViewSnapshot {
    version: number;
    widgets: DashboardViewWidget[];
  }

  interface Props {
    provider: DashboardProvider;
    dashboardId: string;
    requestContext?: EnterpriseProviderRequestContext;
    filters?: readonly { field: string; value: string | number | boolean | null }[];
    timeRange?: DashboardTimeRange;
    onDrillDown?: ((input: DashboardDrilldown) => void | Promise<void>) | undefined;
    renderChart?: Snippet<[DashboardChartWidget]> | undefined;
    title?: string;
  }
  let { provider, dashboardId, requestContext, filters = [], timeRange, onDrillDown, renderChart, title }: Props = $props();
  const context = captureAdminContext();
  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? componentConfig.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  let snapshot = $state<DashboardViewSnapshot>();
  let loadedQuery: DashboardQuery | undefined;
  let loading = $state(false);
  let error = $state<'load' | 'invalid'>();
  let drillError = $state(false);
  let brushRanges = $state<Record<string, [number, number] | null>>({});
  let hoveredTooltip = $state<{
    widgetId: string;
    title: string;
    items: Array<{ label: string; value: number; color: string }>;
    xPct: number;
    yPct: number;
  } | null>(null);
  let epoch = 0;
  let drillSequence = 0;
  let mounted = true;
  let generatedContext: EnterpriseProviderRequestContext | undefined;
  onDestroy(() => { mounted = false; });

  const CHART_TOKENS = [
    'var(--chart-1)',
    'var(--chart-2)',
    'var(--chart-3)',
    'var(--chart-4)',
    'var(--chart-5)',
  ] as const;

  const SVG_W = 480;
  const SVG_H = 220;
  const PAD = { top: 16, right: 16, bottom: 30, left: 42 };
  const PLOT_W = SVG_W - PAD.left - PAD.right;
  const PLOT_H = SVG_H - PAD.top - PAD.bottom;

  interface BuiltinChartSeries {
    key: string;
    label: string;
    color: string;
  }

  interface BuiltinChartModel {
    labels: string[];
    series: BuiltinChartSeries[];
    matrix: number[][];
  }

  function toFiniteNumber(val: unknown): number {
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
  }

  function isNumericLike(val: unknown): boolean {
    if (typeof val === 'number') return Number.isFinite(val);
    if (typeof val === 'string' && val.trim() !== '') return Number.isFinite(Number(val));
    return false;
  }

  function formatCompactNumber(num: number): string {
    if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
    if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
    return Number.isInteger(num) ? String(num) : num.toFixed(1);
  }

  function extractChartRows(widget: DashboardChartWidget): Record<string, unknown>[] {
    const rawData = widget.chartProps?.['data'];
    if (Array.isArray(rawData)) {
      return rawData.filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)));
    }
    const rawSeries = widget.chartProps?.['series'];
    if (Array.isArray(rawSeries) && rawSeries.some((s) => s && typeof s === 'object' && Array.isArray((s as Record<string, unknown>)['data']))) {
      const cats = Array.isArray(widget.chartProps?.['categories']) ? (widget.chartProps['categories'] as unknown[]) : [];
      const maxLen = Math.max(cats.length, ...rawSeries.map((s) => (Array.isArray((s as Record<string, unknown>)['data']) ? ((s as Record<string, unknown>)['data'] as unknown[]).length : 0)));
      return Array.from({ length: maxLen }, (_, idx) => {
        const row: Record<string, unknown> = { label: cats[idx] ?? String(idx + 1) };
        rawSeries.forEach((entry, sIdx) => {
          if (!entry || typeof entry !== 'object') return;
          const rec = entry as Record<string, unknown>;
          const key = String(rec['key'] ?? rec['field'] ?? rec['name'] ?? rec['label'] ?? `series${sIdx + 1}`);
          const arr = Array.isArray(rec['data']) ? rec['data'] : [];
          row[key] = arr[idx] ?? 0;
        });
        return row;
      });
    }
    return [];
  }

  function buildBuiltinChartModel(widget: DashboardChartWidget, rows: Record<string, unknown>[]): BuiltinChartModel {
    if (rows.length === 0) return { labels: [], series: [], matrix: [] };
    const cp = widget.chartProps ?? {};
    const chartCfg = (cp['config'] && typeof cp['config'] === 'object' && !Array.isArray(cp['config']))
      ? (cp['config'] as Record<string, { label?: string; color?: string }>)
      : undefined;
    const first = rows[0] ?? {};
    const keys = Object.keys(first);
    const explicitLabelKey = [cp['xField'], cp['labelField'], cp['categoryField'], cp['nameField']].find(
      (k): k is string => typeof k === 'string' && keys.includes(k),
    );
    const labelKey = explicitLabelKey
      ?? keys.find((k) => !isNumericLike(first[k]))
      ?? keys[0]
      ?? 'label';

    const seriesList: BuiltinChartSeries[] = [];
    const rawSeries = cp['series'];
    if (Array.isArray(rawSeries) && rawSeries.length > 0) {
      rawSeries.forEach((entry, idx) => {
        const fallbackColor = CHART_TOKENS[idx % CHART_TOKENS.length] ?? 'var(--chart-1)';
        if (typeof entry === 'string') {
          seriesList.push({
            key: entry,
            label: chartCfg?.[entry]?.label ?? entry,
            color: chartCfg?.[entry]?.color ?? fallbackColor,
          });
        } else if (entry && typeof entry === 'object') {
          const rec = entry as Record<string, unknown>;
          const key = String(rec['key'] ?? rec['field'] ?? rec['dataKey'] ?? rec['name'] ?? rec['label'] ?? `series${idx + 1}`);
          const label = String(rec['label'] ?? rec['name'] ?? chartCfg?.[key]?.label ?? key);
          const color = typeof rec['color'] === 'string'
            ? rec['color']
            : (chartCfg?.[key]?.color ?? fallbackColor);
          seriesList.push({ key, label, color });
        }
      });
    } else {
      const explicitY = [cp['yField'], cp['valueField']].find(
        (k): k is string => typeof k === 'string' && keys.includes(k),
      );
      const numericKeys = explicitY
        ? [explicitY]
        : keys.filter((k) => k !== labelKey && rows.some((r) => isNumericLike(r[k])));
      numericKeys.forEach((key, idx) => {
        const fallbackColor = CHART_TOKENS[idx % CHART_TOKENS.length] ?? 'var(--chart-1)';
        seriesList.push({
          key,
          label: chartCfg?.[key]?.label ?? key,
          color: chartCfg?.[key]?.color ?? fallbackColor,
        });
      });
    }

    const labels = rows.map((row, idx) => String(row[labelKey] ?? idx + 1));
    const matrix = seriesList.map((s) => rows.map((row) => toFiniteNumber(row[s.key])));
    return { labels, series: seriesList, matrix };
  }

  function chartExtent(matrix: number[][]): { min: number; max: number } {
    const flat = matrix.flat();
    if (flat.length === 0) return { min: 0, max: 1 };
    const min = Math.min(0, ...flat);
    const max = Math.max(0, ...flat);
    return { min, max: max <= min ? min + 1 : max };
  }

  function buildLinePoints(values: number[], min: number, max: number): Array<{ x: number; y: number; value: number }> {
    const span = max - min || 1;
    const count = values.length;
    const step = count > 1 ? PLOT_W / (count - 1) : 0;
    return values.map((value, idx) => ({
      x: Math.round((PAD.left + (count === 1 ? PLOT_W / 2 : step * idx)) * 100) / 100,
      y: Math.round((PAD.top + PLOT_H - ((value - min) / span) * PLOT_H) * 100) / 100,
      value,
    }));
  }

  function buildLinePath(pts: ReadonlyArray<{ x: number; y: number }>): string {
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
  }

  function buildAreaPath(pts: ReadonlyArray<{ x: number; y: number }>, baselineY: number): string {
    const first = pts[0];
    const last = pts[pts.length - 1];
    if (!first || !last) return '';
    return `${buildLinePath(pts)} L${last.x} ${baselineY} L${first.x} ${baselineY} Z`;
  }

  function buildPieSlices(
    entries: Array<{ label: string; value: number; color: string }>,
    innerRatio: number,
  ): Array<{ label: string; value: number; color: string; path: string; midX: number; midY: number; pct: number }> {
    const positive = entries.map((e) => ({ ...e, value: Math.max(0, e.value) }));
    const total = positive.reduce((sum, e) => sum + e.value, 0);
    if (total <= 0) return [];
    const cx = SVG_W / 2;
    const cy = SVG_H / 2;
    const outer = Math.min(cx, cy) - 18;
    const inner = outer * innerRatio;
    const pt = (r: number, angle: number) => ({
      x: Math.round((cx + r * Math.cos(angle)) * 100) / 100,
      y: Math.round((cy + r * Math.sin(angle)) * 100) / 100,
    });
    let angle = -Math.PI / 2;
    return positive.map((item) => {
      const ratio = item.value / total;
      const sweep = ratio * Math.PI * 2;
      const midAngle = angle + sweep / 2;
      const midR = (outer + inner) / 2;
      const mid = pt(midR, midAngle);
      let path: string;
      if (sweep >= Math.PI * 2 - 0.0001) {
        const halfAngle = angle + Math.PI;
        const o1 = pt(outer, angle);
        const o2 = pt(outer, halfAngle);
        const i1 = pt(inner, angle);
        const i2 = pt(inner, halfAngle);
        path = inner > 0
          ? `M${o1.x} ${o1.y} A${outer} ${outer} 0 1 1 ${o2.x} ${o2.y} A${outer} ${outer} 0 1 1 ${o1.x} ${o1.y} M${i1.x} ${i1.y} A${inner} ${inner} 0 1 0 ${i2.x} ${i2.y} A${inner} ${inner} 0 1 0 ${i1.x} ${i1.y} Z`
          : `M${o1.x} ${o1.y} A${outer} ${outer} 0 1 1 ${o2.x} ${o2.y} A${outer} ${outer} 0 1 1 ${o1.x} ${o1.y} Z`;
      } else if (sweep <= 0.0001) {
        path = '';
      } else {
        const end = angle + sweep;
        const largeArc = sweep > Math.PI ? 1 : 0;
        const os = pt(outer, angle);
        const oe = pt(outer, end);
        if (inner > 0) {
          const ie = pt(inner, end);
          const is = pt(inner, angle);
          path = `M${os.x} ${os.y} A${outer} ${outer} 0 ${largeArc} 1 ${oe.x} ${oe.y} L${ie.x} ${ie.y} A${inner} ${inner} 0 ${largeArc} 0 ${is.x} ${is.y} Z`;
        } else {
          path = `M${cx} ${cy} L${os.x} ${os.y} A${outer} ${outer} 0 ${largeArc} 1 ${oe.x} ${oe.y} Z`;
        }
      }
      angle += sweep;
      return { ...item, path, midX: mid.x, midY: mid.y, pct: Math.round(ratio * 100) };
    });
  }

  function resolveNoDataText(): string {
    const override = componentConfig.localeMessages?.['common.noData'];
    if (override !== undefined) return override;
    const translated = activeLocale === i18n.locale ? i18n.t('common.noData') : translateForLocale(activeLocale, 'common.noData');
    if (translated !== 'common.noData') return translated;
    return activeLocale.toLowerCase().startsWith('zh') ? '暂无数据' : 'No data';
  }

  function resolveContext(): EnterpriseProviderRequestContext {
    if (requestContext) return requestContext;
    const tenant = context.tenantCacheKey?.__svadminTenant;
    if (typeof tenant !== 'string' && typeof tenant !== 'number') throw new Error('Missing tenant context');
    if (generatedContext?.tenantId === tenant) return generatedContext;
    generatedContext = createEnterpriseRequestContext({ tenantId: tenant });
    return generatedContext;
  }

  function isNonEmptyString(val: unknown): val is string {
    return typeof val === 'string' && val.trim().length > 0;
  }

  function decodeSnapshotWithCharts(raw: unknown): DashboardViewSnapshot {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return decodeDashboardSnapshot(raw);
    }
    const record = raw as Record<string, unknown>;
    const rawWidgets = record['widgets'];
    if (!Array.isArray(rawWidgets) || !rawWidgets.some((w) => w && typeof w === 'object' && (w as Record<string, unknown>)['kind'] === 'chart')) {
      return decodeDashboardSnapshot(raw);
    }
    const nonChartWidgets: unknown[] = [];
    const seenIds = new Set<string>();
    const orderedWidgets: DashboardViewWidget[] = [];
    for (const item of rawWidgets) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) throw new DashboardContractError();
      const entry = item as Record<string, unknown>;
      const entryId = entry['id'];
      const entryTitle = entry['title'];
      if (!isNonEmptyString(entryId) || !isNonEmptyString(entryTitle) || seenIds.has(entryId)) {
        throw new DashboardContractError();
      }
      seenIds.add(entryId);
      if (entry['kind'] === 'chart') {
        const rawChartType = entry['chartType'];
        const rawChartProps = entry['chartProps'];
        const rawMetrics = entry['metrics'];
        const chartWidget: DashboardChartWidget = {
          id: entryId,
          title: entryTitle,
          kind: 'chart',
          ...(typeof rawChartType === 'string' ? { chartType: rawChartType } : {}),
          ...(rawChartProps && typeof rawChartProps === 'object' && !Array.isArray(rawChartProps)
            ? { chartProps: rawChartProps as Record<string, unknown> }
            : {}),
          ...(Array.isArray(rawMetrics) ? { metrics: rawMetrics as DashboardMetric[] } : {}),
        };
        orderedWidgets.push(chartWidget);
      } else {
        nonChartWidgets.push(item);
        orderedWidgets.push(item as DashboardWidget);
      }
    }
    const decoded = decodeDashboardSnapshot({ version: record['version'], widgets: nonChartWidgets });
    let decodedIdx = 0;
    const finalWidgets = orderedWidgets.map((w) =>
      w.kind === 'chart' ? w : (decoded.widgets[decodedIdx++] as DashboardWidget),
    );
    return { version: decoded.version, widgets: finalWidgets };
  }

  async function load(): Promise<void> {
    const currentEpoch = ++epoch;
    loading = true;
    error = undefined;
    try {
      const request = decodeDashboardQuery({
        dashboardId: dashboardId.trim(),
        ...(filters.length ? { filters: filters.map(filter => ({ ...filter })) } : {}),
        ...(timeRange ? { timeRange: { from: timeRange.from, to: timeRange.to } } : {}),
      });
      // 独立保存已校验查询；Provider 可能原位修改传入的 request。
      const loaded = decodeDashboardQuery(request);
      const result = decodeSnapshotWithCharts(await provider.get(resolveContext(), request));
      if (!mounted || currentEpoch !== epoch) return;
      snapshot = result;
      loadedQuery = loaded;
    } catch (cause) {
      if (!mounted || currentEpoch !== epoch) return;
      snapshot = undefined;
      loadedQuery = undefined;
      error = cause instanceof DashboardContractError ? 'invalid' : 'load';
    } finally {
      if (mounted && currentEpoch === epoch) loading = false;
    }
  }

  const metricItems = $derived<MetricStripItem[]>(snapshot?.widgets.flatMap(widget =>
    widget.kind === 'metric' ? widget.metrics.map(metric => ({
      id: `${widget.id}:${metric.id}`, label: metric.label,
      value: typeof metric.value === 'boolean' ? String(metric.value) : metric.value ?? '—',
      ...(metric.tone ? { tone: metric.tone } : {}),
      ...(onDrillDown
        ? { onActivate: () => drillDown(widget, metric) }
        : metric.href ? { href: metric.href } : {}),
    })) : [],
  ) ?? []);

  function drillDown(widget: DashboardViewWidget, metric?: DashboardMetric): void {
    const query = loadedQuery;
    if (!onDrillDown || !query) return;
    const currentLoad = epoch;
    const currentDrill = ++drillSequence;
    drillError = false;
    const settle = (failed: boolean): void => {
      if (!mounted || currentLoad !== epoch || currentDrill !== drillSequence) return;
      drillError = failed;
    };
    const input: DashboardDrilldown = {
      dashboardId: query.dashboardId,
      widget: { id: widget.id, title: widget.title, kind: widget.kind as DashboardWidget['kind'] },
      ...(metric ? { metric: { ...metric } } : {}),
      filters: (query.filters ?? []).map(filter => ({ ...filter })),
      ...(query.timeRange ? { timeRange: { ...query.timeRange } } : {}),
    };
    try {
      const result = onDrillDown(input);
      void Promise.resolve(result).then(() => settle(false), () => settle(true));
    } catch { settle(true); }
  }

  function trackQueryInputs(): void {
    for (const filter of filters) {
      void filter.field;
      void filter.value;
    }
    if (timeRange) {
      void timeRange.from;
      void timeRange.to;
    }
  }

  // 显式跟踪嵌套查询值；Provider 执行留在下方 untrack 内，避免 effect 重入。
  $effect(() => {
    void provider; void dashboardId; void requestContext;
    trackQueryInputs();
    void captureAuthSession(context.authProvider).cacheKey;
    untrack(() => {
      drillSequence += 1;
      drillError = false;
      snapshot = undefined;
      loadedQuery = undefined;
      void load();
    });
  });
</script>

<section class="svadmin-dashboard-view" aria-label={title ?? i18n.t('dashboard.title')}>
  <header class="svadmin-dashboard-view__header">
    <h2>{title ?? i18n.t('dashboard.title')}</h2>
    <Button type="button" variant="outline" size="sm" aria-label={i18n.t('common.refresh')} onclick={() => void load()}>
      <RefreshCw aria-hidden="true" class={loading ? 'svadmin-dashboard-view__spin' : undefined} />
    </Button>
  </header>
  {#if loading}<div role="status"><Loader2 aria-hidden="true" /> {i18n.t('common.loading')}</div>
  {:else if error}<div role="alert">{i18n.t(`dashboard.${error}`)}
    <Button type="button" variant="outline" size="sm" onclick={() => void load()}>{i18n.t('common.retry')}</Button>
  </div>
  {:else if snapshot}
    {#if drillError}<div role="alert">{i18n.t('common.operationFailed')}</div>{/if}
    {#each snapshot.widgets.filter((widget): widget is DashboardWidget & { kind: 'text' } => widget.kind === 'text') as widget (widget.id)}
      <section aria-labelledby={`dashboard-widget-${widget.id}`}><h3 id={`dashboard-widget-${widget.id}`}>{widget.title}</h3><p>{widget.text}</p>
        {#if onDrillDown}
          <Button type="button" variant="outline" size="sm"
            aria-label={`${i18n.t('dashboard.drilldown')}: ${widget.title}`}
            onclick={() => drillDown(widget)}>{i18n.t('dashboard.drilldown')}</Button>
        {/if}
      </section>
    {/each}
    {#each snapshot.widgets.filter((widget): widget is DashboardChartWidget => widget.kind === 'chart') as widget (widget.id)}
      {@const rawDesc = widget.chartProps?.['description']}
      {@const chartData = extractChartRows(widget)}
      {@const activeBrush = brushRanges[widget.id] ?? null}
      {@const visibleRows = activeBrush ? chartData.slice(activeBrush[0], activeBrush[1] + 1) : chartData}
      {@const chartDesc = typeof rawDesc === 'string' ? rawDesc : undefined}
      {@const chartModel = buildBuiltinChartModel(widget, visibleRows)}
      {@const chartKind = (widget.chartType ?? 'bar').toLowerCase()}
      <section
        aria-labelledby={`dashboard-widget-${widget.id}`}
        data-dashboard-widget={widget.id}
        data-widget-kind="chart"
        data-chart-type={widget.chartType}
      >
        <h3 id={`dashboard-widget-${widget.id}`} class="sr-only">{widget.title}</h3>
        {#if renderChart}
          {@render renderChart(widget)}
        {:else}
          <ChartContainer
            title={widget.title}
            {...(chartDesc !== undefined ? { description: chartDesc } : {})}
            data={chartData}
            onBrushChange={(next) => { brushRanges[widget.id] = next; }}
          >
            {#snippet actions()}
              {#if onDrillDown}
                <Button type="button" variant="outline" size="sm"
                  aria-label={`${i18n.t('dashboard.drilldown')}: ${widget.title}`}
                  onclick={() => drillDown(widget)}>{i18n.t('dashboard.drilldown')}</Button>
              {/if}
            {/snippet}
            {#if chartModel.labels.length === 0 || chartModel.series.length === 0}
              <div class="flex h-44 items-center justify-center text-xs text-muted-foreground" data-dashboard-chart-empty>
                {resolveNoDataText()}
              </div>
            {:else if chartKind === 'pie' || chartKind === 'donut'}
              {@const pieEntries = chartModel.labels.length === 1 && chartModel.series.length > 1
                ? chartModel.series.map((s, sIdx) => ({ label: s.label, value: chartModel.matrix[sIdx]?.[0] ?? 0, color: s.color }))
                : chartModel.labels.map((lbl, idx) => ({
                    label: lbl,
                    value: chartModel.matrix[0]?.[idx] ?? 0,
                    color: CHART_TOKENS[idx % CHART_TOKENS.length] ?? 'var(--chart-1)',
                  }))}
              {@const slices = buildPieSlices(pieEntries, chartKind === 'donut' ? 0.56 : 0)}
              <div class="relative w-full" data-dashboard-builtin-chart={chartKind}>
                <svg
                  data-chart-svg="true"
                  viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                  role="img"
                  aria-label={widget.title}
                  class="block h-auto max-h-60 w-full select-none"
                  onmouseleave={() => { if (hoveredTooltip?.widgetId === widget.id) hoveredTooltip = null; }}
                >
                  {#each slices as slice, sIdx (sIdx)}
                    {#if slice.path}
                      <!-- svelte-ignore a11y_no_static_element_interactions -->
                      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                      <path
                        d={slice.path}
                        fill={slice.color}
                        stroke="var(--card)"
                        stroke-width="1.5"
                        data-chart-slice={slice.label}
                        tabindex="0"
                        class="cursor-pointer transition-opacity hover:opacity-85 focus-visible:outline-none"
                        onmouseenter={() => {
                          hoveredTooltip = {
                            widgetId: widget.id,
                            title: `${slice.label} (${slice.pct}%)`,
                            items: [{ label: slice.label, value: slice.value, color: slice.color }],
                            xPct: (slice.midX / SVG_W) * 100,
                            yPct: (slice.midY / SVG_H) * 100,
                          };
                        }}
                        onfocus={() => {
                          hoveredTooltip = {
                            widgetId: widget.id,
                            title: `${slice.label} (${slice.pct}%)`,
                            items: [{ label: slice.label, value: slice.value, color: slice.color }],
                            xPct: (slice.midX / SVG_W) * 100,
                            yPct: (slice.midY / SVG_H) * 100,
                          };
                        }}
                        onblur={() => { if (hoveredTooltip?.widgetId === widget.id) hoveredTooltip = null; }}
                      />
                    {/if}
                  {/each}
                </svg>
                <div class="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground" data-dashboard-chart-legend>
                  {#each pieEntries as entry, eIdx (eIdx)}
                    <span class="inline-flex items-center gap-1.5">
                      <span class="size-2 rounded-[2px]" style={`background:${entry.color}`} aria-hidden="true"></span>
                      <span class="text-foreground">{entry.label}</span>
                      <span class="tabular-nums">{formatCompactNumber(entry.value)}</span>
                    </span>
                  {/each}
                </div>
                {#if hoveredTooltip?.widgetId === widget.id}
                  <div
                    role="status"
                    data-dashboard-chart-tooltip
                    class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-sm border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md"
                    style={`left:${Math.min(88, Math.max(12, hoveredTooltip.xPct))}%;top:${Math.max(16, hoveredTooltip.yPct)}%;`}
                  >
                    <div class="font-medium">{hoveredTooltip.title}</div>
                    {#each hoveredTooltip.items as item, iIdx (iIdx)}
                      <div class="flex items-center gap-1.5 tabular-nums text-muted-foreground">
                        <span class="size-2 rounded-full" style={`background:${item.color}`} aria-hidden="true"></span>
                        <span>{item.label}:</span>
                        <span class="font-medium text-foreground">{item.value}</span>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            {:else}
              {@const { min, max } = chartExtent(chartModel.matrix)}
              {@const span = max - min || 1}
              {@const baselineY = PAD.top + PLOT_H - ((0 - min) / span) * PLOT_H}
              {@const labelStep = Math.max(1, Math.ceil(chartModel.labels.length / 6))}
              <div class="relative w-full" data-dashboard-builtin-chart={chartKind}>
                <svg
                  data-chart-svg="true"
                  viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                  role="img"
                  aria-label={widget.title}
                  class="block h-auto max-h-60 w-full select-none"
                  onmouseleave={() => { if (hoveredTooltip?.widgetId === widget.id) hoveredTooltip = null; }}
                >
                  {#each [0, 0.25, 0.5, 0.75, 1] as ratio, gIdx (gIdx)}
                    {@const tickVal = min + span * (1 - ratio)}
                    {@const gy = PAD.top + PLOT_H * ratio}
                    <line x1={PAD.left} y1={gy} x2={SVG_W - PAD.right} y2={gy} stroke="var(--border)" stroke-dasharray="3 3" stroke-width="1" />
                    <text x={PAD.left - 6} y={gy + 3} text-anchor="end" font-size="10" fill="var(--muted-foreground)">
                      {formatCompactNumber(tickVal)}
                    </text>
                  {/each}
                  <line x1={PAD.left} y1={baselineY} x2={SVG_W - PAD.right} y2={baselineY} stroke="var(--border)" stroke-width="1" />

                  {#if chartKind === 'line' || chartKind === 'area'}
                    {#each chartModel.series as s, sIdx (s.key)}
                      {@const pts = buildLinePoints(chartModel.matrix[sIdx] ?? [], min, max)}
                      {#if chartKind === 'area' && pts.length > 0}
                        <path d={buildAreaPath(pts, baselineY)} fill={s.color} fill-opacity="0.18" />
                      {/if}
                      {#if pts.length > 1}
                        <path d={buildLinePath(pts)} fill="none" stroke={s.color} stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
                      {/if}
                      {#each pts as pt, pIdx (pIdx)}
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="4"
                          fill={s.color}
                          stroke="var(--card)"
                          stroke-width="1.5"
                          data-chart-point={`${s.key}:${pIdx}`}
                          tabindex="0"
                          class="cursor-pointer focus-visible:outline-none"
                          onmouseenter={() => {
                            hoveredTooltip = {
                              widgetId: widget.id,
                              title: chartModel.labels[pIdx] ?? '',
                              items: chartModel.series.map((ser, serIdx) => ({
                                label: ser.label,
                                value: chartModel.matrix[serIdx]?.[pIdx] ?? 0,
                                color: ser.color,
                              })),
                              xPct: (pt.x / SVG_W) * 100,
                              yPct: (pt.y / SVG_H) * 100,
                            };
                          }}
                          onfocus={() => {
                            hoveredTooltip = {
                              widgetId: widget.id,
                              title: chartModel.labels[pIdx] ?? '',
                              items: chartModel.series.map((ser, serIdx) => ({
                                label: ser.label,
                                value: chartModel.matrix[serIdx]?.[pIdx] ?? 0,
                                color: ser.color,
                              })),
                              xPct: (pt.x / SVG_W) * 100,
                              yPct: (pt.y / SVG_H) * 100,
                            };
                          }}
                          onblur={() => { if (hoveredTooltip?.widgetId === widget.id) hoveredTooltip = null; }}
                        />
                      {/each}
                    {/each}
                  {:else}
                    {@const catCount = Math.max(1, chartModel.labels.length)}
                    {@const sCount = Math.max(1, chartModel.series.length)}
                    {@const slotW = PLOT_W / catCount}
                    {@const groupW = slotW * 0.72}
                    {@const barW = Math.max(4, (groupW - (sCount - 1) * 3) / sCount)}
                    {#each chartModel.labels as lbl, cIdx (cIdx)}
                      {@const groupX = PAD.left + cIdx * slotW + (slotW - groupW) / 2}
                      {#each chartModel.series as s, sIdx (s.key)}
                        {@const val = chartModel.matrix[sIdx]?.[cIdx] ?? 0}
                        {@const valY = PAD.top + PLOT_H - ((val - min) / span) * PLOT_H}
                        {@const barY = Math.min(valY, baselineY)}
                        {@const barH = Math.max(2, Math.abs(baselineY - valY))}
                        {@const bx = groupX + sIdx * (barW + 3)}
                        <!-- svelte-ignore a11y_no_static_element_interactions -->
                        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
                        <rect
                          x={bx}
                          y={barY}
                          width={barW}
                          height={barH}
                          rx="2"
                          fill={s.color}
                          data-chart-bar={`${s.key}:${cIdx}`}
                          tabindex="0"
                          class="cursor-pointer transition-opacity hover:opacity-85 focus-visible:outline-none"
                          onmouseenter={() => {
                            hoveredTooltip = {
                              widgetId: widget.id,
                              title: lbl,
                              items: chartModel.series.map((ser, serIdx) => ({
                                label: ser.label,
                                value: chartModel.matrix[serIdx]?.[cIdx] ?? 0,
                                color: ser.color,
                              })),
                              xPct: ((bx + barW / 2) / SVG_W) * 100,
                              yPct: (barY / SVG_H) * 100,
                            };
                          }}
                          onfocus={() => {
                            hoveredTooltip = {
                              widgetId: widget.id,
                              title: lbl,
                              items: chartModel.series.map((ser, serIdx) => ({
                                label: ser.label,
                                value: chartModel.matrix[serIdx]?.[cIdx] ?? 0,
                                color: ser.color,
                              })),
                              xPct: ((bx + barW / 2) / SVG_W) * 100,
                              yPct: (barY / SVG_H) * 100,
                            };
                          }}
                          onblur={() => { if (hoveredTooltip?.widgetId === widget.id) hoveredTooltip = null; }}
                        />
                      {/each}
                    {/each}
                  {/if}

                  {#each chartModel.labels as lbl, cIdx (cIdx)}
                    {#if cIdx % labelStep === 0 || cIdx === chartModel.labels.length - 1}
                      {@const lx = chartKind === 'line' || chartKind === 'area'
                        ? PAD.left + (chartModel.labels.length === 1 ? PLOT_W / 2 : (PLOT_W / (chartModel.labels.length - 1)) * cIdx)
                        : PAD.left + (PLOT_W / Math.max(1, chartModel.labels.length)) * (cIdx + 0.5)}
                      <text x={lx} y={SVG_H - 8} text-anchor="middle" font-size="10" fill="var(--muted-foreground)">
                        {lbl}
                      </text>
                    {/if}
                  {/each}
                </svg>

                {#if chartModel.series.length > 1}
                  <div class="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground" data-dashboard-chart-legend>
                    {#each chartModel.series as s (s.key)}
                      <span class="inline-flex items-center gap-1.5">
                        <span class="size-2 rounded-[2px]" style={`background:${s.color}`} aria-hidden="true"></span>
                        <span class="text-foreground">{s.label}</span>
                      </span>
                    {/each}
                  </div>
                {/if}

                {#if hoveredTooltip?.widgetId === widget.id}
                  <div
                    role="status"
                    data-dashboard-chart-tooltip
                    class="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-sm border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md"
                    style={`left:${Math.min(88, Math.max(12, hoveredTooltip.xPct))}%;top:${Math.max(16, hoveredTooltip.yPct)}%;`}
                  >
                    <div class="font-medium">{hoveredTooltip.title}</div>
                    {#each hoveredTooltip.items as item, iIdx (iIdx)}
                      <div class="flex items-center gap-1.5 tabular-nums text-muted-foreground">
                        <span class="size-2 rounded-full" style={`background:${item.color}`} aria-hidden="true"></span>
                        <span>{item.label}:</span>
                        <span class="font-medium text-foreground">{item.value}</span>
                      </div>
                    {/each}
                  </div>
                {/if}
              </div>
            {/if}
          </ChartContainer>
        {/if}
        {#if renderChart && onDrillDown}
          <div class="mt-2 flex justify-end">
            <Button type="button" variant="outline" size="sm"
              aria-label={`${i18n.t('dashboard.drilldown')}: ${widget.title}`}
              onclick={() => drillDown(widget)}>{i18n.t('dashboard.drilldown')}</Button>
          </div>
        {/if}
      </section>
    {/each}
    <MetricStrip items={metricItems} ariaLabel={title ?? i18n.t('dashboard.metrics')} />
  {:else}<div role="status">{i18n.t('dashboard.empty')}</div>{/if}
</section>

<style>
  .svadmin-dashboard-view { display: grid; gap: 1rem; min-width: 0; }
  .svadmin-dashboard-view__header { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  :global(.svadmin-dashboard-view__spin) { animation: svadmin-dashboard-spin 1s linear infinite; }
  @keyframes svadmin-dashboard-spin { to { transform: rotate(360deg); } }
</style>
