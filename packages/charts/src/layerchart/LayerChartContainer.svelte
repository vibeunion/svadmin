<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { cn } from '../components/chart-utils.js';
  import { LAYERCHART_THEME_VARS_CLASS } from './layer-helpers.js';
  import { chartMessages } from '../components/chart-i18n.js';
  import {
    CHART_BRUSH_CONTEXT_KEY,
    sanitizeChartCssKey,
    setChartConfigContext,
    type ChartBrushContextValue,
  } from '../components/chart-config.js';
  import { clampBrushRange, type ChartDir } from '../components/chart-core-helpers.js';
  import {
    getChartSyncGroup,
    publishSyncBrush,
    resolveSyncedBrushRange,
  } from '../components/chart-sync.svelte.js';
  import ChartStatusState from '../components/ChartStatusState.svelte';
  import ChartExportToolbar from '../components/ChartExportToolbar.svelte';
  import ChartDataTable from '../components/ChartDataTable.svelte';
  import ChartDataZoomSlider from '../components/ChartDataZoomSlider.svelte';
  import {
    buildLayerChartCssVars,
    detectDarkScheme,
    LAYERCHART_CONTEXT_KEY,
    toChartConfig,
    type LayerChartConfig,
    type LayerChartContextValue,
  } from './config.js';

  interface LayerChartColumn {
    key: string;
    label?: string | undefined;
  }

  interface Props {
    id?: string | undefined;
    config?: LayerChartConfig | undefined;
    theme?: 'light' | 'dark' | undefined;
    colorScheme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    showDataTable?: boolean | undefined;
    showBrush?: boolean | undefined;
    brush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    syncId?: string | undefined;
    data?: Record<string, unknown>[] | undefined;
    columns?: LayerChartColumn[] | undefined;
    dir?: ChartDir | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    height?: number | string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
    style?: string | undefined;
    children?: Snippet<[{
      chartId: string;
      gradientId: string;
      clipId: string;
      isDark: boolean;
      visibleData: Record<string, unknown>[];
      setBrushRange: (next: [number, number] | null) => void;
    }]>;
  }

  const uid = $props.id();

  let {
    id,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-chart',
    showDataTable = false,
    showBrush = false,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    syncId,
    data = [],
    columns,
    dir,
    bordered = false,
    onretry,
    height = 260,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    locale,
    class: className = '',
    style: inlineStyle = '',
    children,
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | null>(null);
  let tableOpen = $state(false);
  let internalBrushRange = $state<[number, number] | null>(null);
  let innerSliderCount = $state(0);
  const msg = $derived(chartMessages(locale));
  const chartId = $derived(sanitizeChartCssKey(id ?? `svadmin-lc-${uid}`));
  const gradientId = $derived(`${chartId}-gradient`);
  const clipId = $derived(`${chartId}-clip`);
  const syncGroup = $derived(getChartSyncGroup(syncId));
  let detectedDark = $state(detectDarkScheme());
  const isDark = $derived(
    theme ? theme === 'dark' : colorScheme ? colorScheme === 'dark' : detectedDark,
  );

  const syncedBrushRange = $derived(resolveSyncedBrushRange(syncGroup, chartId, data.length));
  const activeBrushRange = $derived<[number, number] | null>(
    brushRangeProp !== undefined ? brushRangeProp : (internalBrushRange ?? syncedBrushRange),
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
    publishSyncBrush(syncGroup, chartId, normalized, brushLabels);
  }

  $effect(() => {
    if (typeof document === 'undefined' || theme !== undefined || colorScheme !== undefined) return;
    const sync = () => {
      detectedDark = detectDarkScheme();
    };
    sync();

    const observer =
      typeof MutationObserver !== 'undefined' ? new MutationObserver(sync) : null;
    observer?.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-color-scheme', 'data-theme'],
    });

    const mediaQuery =
      typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mediaQuery?.addEventListener?.('change', sync);

    return () => {
      observer?.disconnect();
      mediaQuery?.removeEventListener?.('change', sync);
    };
  });

  setContext<LayerChartContextValue>(LAYERCHART_CONTEXT_KEY, {
    get config() {
      return config;
    },
    get isDark() {
      return isDark;
    },
    get locale() {
      return locale;
    },
    get chartId() {
      return chartId;
    },
  });

  // 同时向下游组件注入通用 @svadmin/charts ChartConfig 上下文，实现 ChartTooltipContent / ChartLegendContent 无缝桥接
  setChartConfigContext(() => toChartConfig(config));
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

  const numericHeight = $derived(typeof height === 'number' ? height : Number.parseInt(height, 10) || 260);
  const resolvedHeightStyle = $derived(typeof height === 'number' ? `${height}px` : height);
  const cssVarString = $derived.by(() => {
    const vars = buildLayerChartCssVars(config, isDark);
    const entries = Object.entries(vars).map(([k, v]) => `${k}:${v}`);
    if (resolvedHeightStyle) entries.push(`min-height:${resolvedHeightStyle}`);
    if (inlineStyle) entries.push(inlineStyle);
    return entries.join(';');
  });

  const resolvedColumns = $derived.by<LayerChartColumn[]>(() => {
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
</script>

<div
  bind:this={containerEl}
  class={cn(
    `svadmin-layerchart-container lc-root-container ${LAYERCHART_THEME_VARS_CLASS} relative flex w-full min-w-0 flex-col gap-2 text-card-foreground [--lc-tooltip-bg:var(--popover,Canvas)] [--lc-tooltip-fg:var(--popover-foreground,CanvasText)] [--lc-tooltip-border:var(--border,color-mix(in_oklab,CanvasText_14%,Canvas))] [--lc-tooltip-shadow:var(--svadmin-shadow-popup,0_4px_10px_color-mix(in_oklab,CanvasText_10%,transparent))] dark:[--lc-tooltip-border:var(--border,color-mix(in_oklab,CanvasText_24%,Canvas))] dark:[--lc-tooltip-shadow:var(--svadmin-shadow-popup,0_6px_16px_color-mix(in_oklab,CanvasText_36%,transparent))] [--color-surface-100:var(--card,Canvas)] [--color-surface-200:var(--muted,color-mix(in_oklab,CanvasText_6%,Canvas))] [--color-surface-300:var(--border,color-mix(in_oklab,CanvasText_14%,Canvas))] [--color-surface-content:var(--card-foreground,CanvasText)] [--lc-grid-stroke:var(--border,color-mix(in_oklab,CanvasText_12%,Canvas))] [--lc-axis-stroke:var(--svadmin-fill-4,var(--border,color-mix(in_oklab,CanvasText_22%,Canvas)))] [--lc-axis-tick-color:var(--muted-foreground,color-mix(in_oklab,CanvasText_68%,Canvas))] dark:[--color-surface-200:var(--muted,color-mix(in_oklab,CanvasText_10%,Canvas))] dark:[--color-surface-300:var(--border,color-mix(in_oklab,CanvasText_24%,Canvas))] dark:[--lc-grid-stroke:var(--border,color-mix(in_oklab,CanvasText_20%,Canvas))] dark:[--lc-axis-stroke:var(--svadmin-fill-4,var(--border,color-mix(in_oklab,CanvasText_32%,Canvas)))] dark:[--lc-axis-tick-color:var(--muted-foreground,color-mix(in_oklab,CanvasText_72%,Canvas))] [&_.lc-axis_text]:fill-[var(--lc-axis-tick-color)] [&_.lc-axis_text]:text-[0.6875rem] [&_.lc-axis_line]:stroke-[var(--lc-axis-stroke)] [&_.lc-axis_path]:stroke-[var(--lc-axis-stroke)] [&_.lc-grid_line]:stroke-[var(--lc-grid-stroke)]`,
    bordered && 'rounded-lg border border-border bg-card p-4 shadow-xs',
    className,
  )}
  data-svadmin-component="LayerChartContainer"
  data-chart={chartId}
  data-sync-id={syncId || undefined}
  data-brush={brush ? 'true' : undefined}
  data-color-scheme={isDark ? 'dark' : 'light'}
  data-theme={isDark ? 'dark' : 'light'}
  data-chart-dir={dir}
  data-bordered={bordered ? 'true' : undefined}
  {dir}
  role="region"
  aria-label={title ?? msg.dataTable}
  aria-busy={loading ? 'true' : undefined}
  style={cssVarString}
>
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
    <ChartStatusState {loading} {error} {empty} {emptyText} {onretry} {locale} height={numericHeight} />
  {:else if tableOpen && tableRows.length > 0}
    <ChartDataTable caption={title} columns={tableColumns} rows={tableRows} {locale} visible={true} />
  {:else}
    {@render children?.({ chartId, gradientId, clipId, isDark, visibleData, setBrushRange: updateBrushRange })}
    {#if (showBrush || brush) && data.length > 2 && innerSliderCount === 0}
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
