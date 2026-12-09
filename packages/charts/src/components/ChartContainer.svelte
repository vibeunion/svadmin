<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { cn } from './chart-utils.js';
  import { chartMessages } from './chart-i18n.js';
  import {
    CHART_BRUSH_CONTEXT_KEY,
    buildChartInlineStyle,
    buildChartThemeCss,
    sanitizeChartCssKey,
    setChartConfigContext,
    type ChartBrushContextValue,
    type ChartConfig,
  } from './chart-config.js';
  import { clampBrushRange, type ChartDir } from './chart-core-helpers.js';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';

  interface ChartColumn {
    key: string;
    label?: string | undefined;
  }

  interface Props {
    id?: string | undefined;
    config: ChartConfig;
    theme?: 'light' | 'dark' | undefined;
    dir?: ChartDir | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    data?: Record<string, unknown>[] | undefined;
    columns?: ChartColumn[] | undefined;
    showDataTable?: boolean | undefined;
    showBrush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    height?: number | undefined;
    class?: string | undefined;
    testId?: string | undefined;
    children?: Snippet | undefined;
  }

  const uid = $props.id();

  let {
    id,
    config,
    theme,
    dir,
    title,
    description,
    actions,
    bordered = false,
    onretry,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    locale,
    showExport = false,
    exportFilename = 'chart',
    data = [],
    columns,
    showDataTable = false,
    showBrush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    height = 220,
    class: className = '',
    testId = 'chart-container',
    children,
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | null>(null);
  let tableOpen = $state(false);
  let internalBrushRange = $state<[number, number] | null>(null);
  let innerSliderCount = $state(0);
  const msg = $derived(chartMessages(locale));
  const chartId = $derived(sanitizeChartCssKey(id ?? `svadmin-chart-${uid}`));
  const themeCss = $derived(buildChartThemeCss(chartId, config));
  // 仅当未声明 theme 或显式指定 theme 时写入内联变量，避免覆盖 `.dark` 类规则
  const inlineStyle = $derived.by(() => {
    if (theme) return buildChartInlineStyle(config, theme);
    const flatOnly: ChartConfig = {};
    for (const [key, entry] of Object.entries(config)) {
      if (entry && entry.color && !entry.theme) {
        flatOnly[key] = entry;
      }
    }
    return buildChartInlineStyle(flatOnly, 'light');
  });

  const activeBrushRange = $derived<[number, number] | null>(
    brushRangeProp !== undefined ? brushRangeProp : internalBrushRange,
  );
  const visibleData = $derived.by(() => {
    if (!activeBrushRange || data.length === 0) return data;
    const [lo, hi] = clampBrushRange(activeBrushRange, data.length);
    return data.slice(lo, hi + 1);
  });

  function updateBrushRange(next: [number, number] | null): void {
    const normalized = next && data.length > 0 ? clampBrushRange(next, data.length) : next;
    internalBrushRange = normalized;
    onBrushChange?.(normalized);
  }

  const resolvedColumns = $derived.by<ChartColumn[]>(() => {
    if (columns && columns.length > 0) return columns;
    const first = data[0];
    if (!first) return [];
    return Object.keys(first).map((key) => ({ key, label: config[key]?.label ?? key }));
  });

  const tableColumns = $derived(resolvedColumns.map((col) => col.label ?? col.key));
  const tableRows = $derived(
    visibleData.map((row) =>
      resolvedColumns.map((col) => {
        const val = row[col.key];
        if (typeof val === 'number' || typeof val === 'string') return val;
        return val == null ? '' : String(val);
      }),
    ),
  );
  const brushLabels = $derived(
    data.map((row, idx) => String(row['label'] ?? row['name'] ?? row['date'] ?? idx + 1)),
  );

  setChartConfigContext(() => config);
  setContext<ChartBrushContextValue>(CHART_BRUSH_CONTEXT_KEY, {
    get range() {
      return activeBrushRange;
    },
    get visibleData() {
      return visibleData;
    },
    onBrushChange: updateBrushRange,
    registerInnerSlider() {
      untrack(() => {
        innerSliderCount += 1;
      });
      return () => {
        untrack(() => {
          innerSliderCount = Math.max(0, innerSliderCount - 1);
        });
      };
    },
  });
</script>

<div
  bind:this={containerEl}
  data-slot="chart"
  data-chart={chartId}
  data-chart-theme={theme}
  data-chart-dir={dir}
  data-bordered={bordered ? 'true' : undefined}
  data-inner-slider-count={innerSliderCount}
  data-svadmin-component="ChartContainer"
  data-testid={testId}
  {dir}
  role="region"
  aria-label={title ?? msg.dataTable}
  aria-busy={loading ? 'true' : undefined}
  style={inlineStyle || undefined}
  class={cn(
    'svadmin-chart-container relative flex w-full flex-col gap-2 text-xs',
    bordered && 'rounded-lg border border-border bg-card p-4 shadow-xs',
    className,
  )}
>
  {#if themeCss}
    <svelte:element this={'style'}>{themeCss}</svelte:element>
  {/if}
  {#if title || description || actions || ((showExport || showDataTable) && !loading && !error && !empty)}
    <div class="flex flex-wrap items-start justify-between gap-2">
      {#if title || description}
        <div class="flex flex-col gap-0.5">
          {#if title}
            <h3 class="text-sm font-semibold text-foreground">{title}</h3>
          {/if}
          {#if description}
            <p class="text-xs text-muted-foreground">{description}</p>
          {/if}
        </div>
      {:else}
        <span></span>
      {/if}
      <div class="flex flex-wrap items-center gap-1.5">
        {@render actions?.()}
        {#if (showExport || showDataTable) && !loading && !error && !empty}
          <ChartExportToolbar
            container={containerEl}
            columns={tableColumns}
            rows={tableRows}
            filename={exportFilename}
            {locale}
            showExportButtons={showExport}
            showDataTableToggle={showDataTable}
            dataTableOpen={tableOpen}
            onToggleDataTable={(next) => { tableOpen = next; }}
          />
        {/if}
      </div>
    </div>
  {/if}

  {#if loading || error || empty}
    <ChartStatusState {loading} {error} {empty} {emptyText} {onretry} {locale} {height} />
  {:else if tableOpen && tableRows.length > 0}
    <ChartDataTable caption={title} columns={tableColumns} rows={tableRows} {locale} visible={true} />
  {:else}
    {@render children?.()}
    {#if showBrush && data.length > 2 && innerSliderCount === 0}
      <ChartDataZoomSlider
        totalCount={data.length}
        range={activeBrushRange ?? [0, data.length - 1]}
        labels={brushLabels}
        {locale}
        onChange={(next) => updateBrushRange(next)}
      />
    {/if}
  {/if}
</div>
