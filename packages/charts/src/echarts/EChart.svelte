<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import {
    connect as defaultConnect,
    init as defaultInit,
    registerTheme as defaultRegisterTheme,
    type ECElementEvent,
    type EChartsCoreOption,
    type EChartsInitOpts,
    type EChartsType,
  } from 'echarts/core';
  import { cn } from '../components/chart-utils.js';
  import { chartMessages } from '../components/chart-i18n.js';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import ChartStatusState from '../components/ChartStatusState.svelte';
  import ChartDataTable from '../components/ChartDataTable.svelte';
  import ChartExportToolbar from '../components/ChartExportToolbar.svelte';
  import {
    ensureEChartsModulesRegistered,
    ensureExtendedEChartsRegistered,
    optionNeedsExtendedRegistration,
    renderEChartToSVGString,
    type EChartsModulesInput,
    type EChartsNamespaceLike,
  } from './echarts-register.js';
  import {
    createSvadminEChartsTheme,
    registerSvadminEChartsTheme,
    resolveSvadminEChartsTokens,
  } from './svadmin-echarts-theme.js';

  export interface EChartTableFallback {
    caption?: string | undefined;
    columns: readonly string[];
    rows: readonly (readonly (string | number)[])[];
  }

  type EChartEventHandler = (params: unknown) => void;

  interface Props {
    option: EChartsCoreOption;
    theme?: string | Record<string, unknown> | undefined;
    renderer?: 'canvas' | 'svg' | undefined;
    echartsModules?: EChartsModulesInput | undefined;
    echartsInstance?: EChartsNamespaceLike | undefined;
    initOptions?: Omit<EChartsInitOpts, 'renderer'> | undefined;
    notMerge?: boolean | undefined;
    lazyUpdate?: boolean | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    bordered?: boolean | undefined;
    showDataTable?: boolean | undefined;
    dir?: ChartDir | undefined;
    loading?: boolean | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    error?: string | boolean | Error | null | undefined;
    onretry?: (() => void) | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    locale?: string | undefined;
    ariaLabel?: string | undefined;
    tableFallback?: EChartTableFallback | undefined;
    group?: string | undefined;
    height?: number | string | undefined;
    class?: string | undefined;
    onChartReady?: ((instance: EChartsType) => void) | undefined;
    onClick?: ((params: ECElementEvent) => void) | undefined;
    onLegendSelectChanged?: EChartEventHandler | undefined;
    onDataZoom?: EChartEventHandler | undefined;
    onBrushSelected?: EChartEventHandler | undefined;
    events?: Record<string, EChartEventHandler> | undefined;
  }

  let {
    option,
    theme = 'svadmin',
    renderer = 'canvas',
    echartsModules,
    echartsInstance,
    initOptions,
    notMerge = false,
    lazyUpdate = false,
    title,
    description,
    actions,
    bordered = false,
    showDataTable = false,
    dir,
    loading = false,
    empty = false,
    emptyText,
    error = null,
    onretry,
    showExport = false,
    exportFilename = 'echart',
    locale,
    ariaLabel,
    tableFallback,
    group,
    height = 280,
    class: className = '',
    onChartReady,
    onClick,
    onLegendSelectChanged,
    onDataZoom,
    onBrushSelected,
    events,
  }: Props = $props();

  let wrapperEl = $state<HTMLDivElement | null>(null);
  let containerEl = $state<HTMLDivElement | null>(null);
  let chartInstance = $state.raw<EChartsType | null>(null);
  let reinitVersion = $state(0);
  let tableOpen = $state(false);

  interface ReinitPreservedState {
    legendSelected?: Record<string, boolean> | undefined;
    dataZoom?: Array<Record<string, unknown>> | undefined;
  }

  // 非响应式标记，用于精准跳过初始化同一轮的重复同步，同时在 mock 复用同一实例引用时也不失配
  let initializedOptionSnapshot: { chart: EChartsType; option: EChartsCoreOption } | null = null;
  let initializedLoadingSnapshot: { chart: EChartsType; loading: boolean } | null = null;
  let initializedThemeSnapshot: { chart: EChartsType; theme: string | Record<string, unknown> | undefined } | null = null;
  let trackedLegendSelected: Record<string, boolean> | null = null;
  let trackedDataZoom: Array<Record<string, unknown>> | null = null;
  let pendingReinitState: ReinitPreservedState | null = null;

  const msg = $derived(chartMessages(locale));
  const resolvedHeight = $derived(typeof height === 'number' ? `${height}px` : height);
  const numericHeight = $derived(
    typeof height === 'number' ? height : Number.parseInt(height, 10) || 280,
  );
  const isBlockedState = $derived(Boolean(error) || empty);
  const activeRenderer = $derived(renderer);
  const activeEChartsInstance = $derived(echartsInstance);
  const activeOption = $derived(option);
  const activeTheme = $derived(theme);
  const activeLoading = $derived(loading);
  const activeNotMerge = $derived(notMerge);
  const activeLazyUpdate = $derived(lazyUpdate);
  const activeGroup = $derived(group);
  const activeEvents = $derived(events);
  const resolvedAriaLabel = $derived.by(() => {
    if (ariaLabel) return ariaLabel;
    if (title && title.trim()) return title.trim();
    const optTitle = (option as { title?: { text?: unknown } } | undefined)?.title?.text;
    if (typeof optTitle === 'string' && optTitle.trim()) return optTitle.trim();
    return msg.dataTable;
  });

  const hasHeaderChrome = $derived(Boolean(title || description || actions || showDataTable || bordered));

  const resolvedTableFallback = $derived.by<EChartTableFallback | undefined>(() => {
    if (tableFallback) return tableFallback;
    if (!showDataTable) return undefined;
    const rec = option as Record<string, unknown> | undefined;
    if (!rec) return undefined;
    const rawSeries = Array.isArray(rec['series']) ? rec['series'] : rec['series'] ? [rec['series']] : [];
    const rawXAxis = Array.isArray(rec['xAxis']) ? rec['xAxis'][0] : rec['xAxis'];
    const rawYAxis = Array.isArray(rec['yAxis']) ? rec['yAxis'][0] : rec['yAxis'];
    const categories =
      (rawXAxis && typeof rawXAxis === 'object' && Array.isArray((rawXAxis as { data?: unknown[] }).data)
        ? (rawXAxis as { data: unknown[] }).data
        : rawYAxis && typeof rawYAxis === 'object' && Array.isArray((rawYAxis as { data?: unknown[] }).data)
          ? (rawYAxis as { data: unknown[] }).data
          : null);
    if (categories && categories.length > 0 && rawSeries.length > 0) {
      const seriesList = rawSeries.filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object'));
      const columns = [msg.category, ...seriesList.map((s, idx) => String(s['name'] ?? `${msg.series} ${idx + 1}`))];
      const rows = categories.map((cat, rIdx) => [
        String(cat ?? ''),
        ...seriesList.map((s) => {
          const dataArr = Array.isArray(s['data']) ? s['data'] : [];
          const val = dataArr[rIdx];
          if (typeof val === 'number' || typeof val === 'string') return val;
          if (val && typeof val === 'object' && 'value' in val) {
            const inner = (val as { value?: unknown }).value;
            if (typeof inner === 'number' || typeof inner === 'string') return inner;
          }
          return '';
        }),
      ]);
      return { caption: resolvedAriaLabel, columns, rows };
    }
    const firstSeries = rawSeries[0] as Record<string, unknown> | undefined;
    if (firstSeries && Array.isArray(firstSeries['data'])) {
      const items = firstSeries['data'] as unknown[];
      const rows = items.map((item, idx) => {
        if (item && typeof item === 'object' && 'name' in item) {
          const obj = item as { name?: unknown; value?: unknown };
          const val = Array.isArray(obj.value) ? obj.value.join(', ') : obj.value;
          return [String(obj.name ?? idx + 1), typeof val === 'number' || typeof val === 'string' ? val : String(val ?? '')];
        }
        return [String(idx + 1), typeof item === 'number' || typeof item === 'string' ? item : JSON.stringify(item)];
      });
      if (rows.length > 0) {
        return { caption: resolvedAriaLabel, columns: [msg.category, msg.value], rows };
      }
    }
    return undefined;
  });

  function handleExportSvg(): string {
    const rect = containerEl?.getBoundingClientRect() ?? wrapperEl?.getBoundingClientRect();
    const w = rect && rect.width > 0 ? Math.round(rect.width) : 600;
    const h = rect && rect.height > 0 ? Math.round(rect.height) : numericHeight;
    return renderEChartToSVGString({
      option: activeOption,
      width: w,
      height: h,
      theme: activeTheme,
      echartsModules,
      echartsInstance: activeEChartsInstance,
    });
  }

  export function getInstance(): EChartsType | null {
    return chartInstance;
  }

  export function exportDataURL(
    opts?: Parameters<EChartsType['getDataURL']>[0],
  ): string | undefined {
    return chartInstance?.getDataURL(opts);
  }

  function applyLoadingState(chart: EChartsType, isLoading: boolean): void {
    if (isLoading) {
      const tokens = resolveSvadminEChartsTokens('auto');
      chart.showLoading('default', {
        text: '',
        color: tokens.primary,
        textColor: tokens.textPrimary,
        maskColor: tokens.loadingMask,
      });
    } else {
      chart.hideLoading();
    }
  }

  function applyThemeCompat(
    chart: EChartsType,
    nextTheme: string | Record<string, unknown>,
  ): boolean {
    const maybeChart = chart as unknown as { setTheme?: (t: string | Record<string, unknown>) => void };
    if (typeof maybeChart.setTheme === 'function') {
      maybeChart.setTheme(nextTheme);
      return true;
    }
    return false;
  }

  function captureStateBeforeReinit(chart: EChartsType): void {
    const maybeGetOption = (chart as unknown as { getOption?: () => Record<string, unknown> }).getOption;
    let legendSelected = trackedLegendSelected ?? undefined;
    let dataZoom = trackedDataZoom ?? undefined;
    if (typeof maybeGetOption === 'function') {
      const current = maybeGetOption.call(chart);
      const rawLegend = Array.isArray(current?.['legend']) ? current['legend'][0] : current?.['legend'];
      if (rawLegend && typeof rawLegend === 'object' && 'selected' in rawLegend) {
        const sel = (rawLegend as { selected?: Record<string, boolean> }).selected;
        if (sel && typeof sel === 'object') legendSelected = { ...sel };
      }
      const rawZoom = current?.['dataZoom'];
      if (Array.isArray(rawZoom) && rawZoom.length > 0) {
        dataZoom = rawZoom.map((item) => {
          const rec = (item ?? {}) as Record<string, unknown>;
          return {
            ...(rec['start'] !== undefined ? { start: rec['start'] } : {}),
            ...(rec['end'] !== undefined ? { end: rec['end'] } : {}),
            ...(rec['startValue'] !== undefined ? { startValue: rec['startValue'] } : {}),
            ...(rec['endValue'] !== undefined ? { endValue: rec['endValue'] } : {}),
          };
        });
      }
    }
    if (legendSelected || dataZoom) {
      pendingReinitState = { legendSelected, dataZoom };
    }
  }

  function mergePreservedState(
    baseOption: EChartsCoreOption,
    preserved: ReinitPreservedState | null,
  ): EChartsCoreOption {
    if (!preserved) return baseOption;
    const next: Record<string, unknown> = { ...(baseOption as Record<string, unknown>) };
    if (preserved.legendSelected) {
      const baseLegend = next['legend'];
      if (Array.isArray(baseLegend)) {
        next['legend'] = baseLegend.map((item, idx) =>
          idx === 0 && item && typeof item === 'object'
            ? { ...(item as Record<string, unknown>), selected: preserved.legendSelected }
            : item,
        );
      } else if (baseLegend && typeof baseLegend === 'object') {
        next['legend'] = { ...(baseLegend as Record<string, unknown>), selected: preserved.legendSelected };
      } else {
        next['legend'] = { selected: preserved.legendSelected };
      }
    }
    if (preserved.dataZoom && preserved.dataZoom.length > 0) {
      const baseZoom = next['dataZoom'];
      if (Array.isArray(baseZoom)) {
        next['dataZoom'] = baseZoom.map((item, idx) => ({
          ...(item as Record<string, unknown>),
          ...(preserved.dataZoom?.[idx] ?? {}),
        }));
      } else if (baseZoom && typeof baseZoom === 'object') {
        next['dataZoom'] = {
          ...(baseZoom as Record<string, unknown>),
          ...(preserved.dataZoom[0] ?? {}),
        };
      }
    }
    return next as EChartsCoreOption;
  }

  function applyGroupConnect(chart: EChartsType, groupId: string | undefined, customNs?: EChartsNamespaceLike): void {
    if (!groupId) return;
    chart.group = groupId;
    if (customNs?.connect) {
      customNs.connect(groupId);
    } else {
      defaultConnect(groupId);
    }
  }

  // 初始化并托管 ECharts 实例生命周期（仅浏览器端且非 error/empty 状态运行，SSR 安全跳过）
  $effect(() => {
    void reinitVersion;
    if (typeof window === 'undefined' || isBlockedState || !containerEl) return;

    const currentEl = containerEl;
    const currentRenderer = activeRenderer;
    const customNs = activeEChartsInstance;
    const modules = untrack(() => echartsModules);
    const initOpts = untrack(() => initOptions);
    const initialTheme = untrack(() => theme);

    const registerFn = customNs
      ? (name: string, obj: Record<string, unknown>) => customNs.registerTheme(name, obj)
      : (name: string, obj: Record<string, unknown>) => defaultRegisterTheme(name, obj);

    ensureEChartsModulesRegistered(
      customNs?.use,
      modules,
      Boolean(customNs && !customNs.use),
    );

    const initialOption = untrack(() => option);
    if (!modules && optionNeedsExtendedRegistration(initialOption) && (!customNs || customNs.use)) {
      ensureExtendedEChartsRegistered(customNs?.use);
    }

    if (initialTheme === 'svadmin') {
      registerSvadminEChartsTheme({ registerTheme: registerFn }, 'svadmin', 'auto');
    }

    const chart = (customNs?.init ?? defaultInit)(currentEl, initialTheme, {
      ...initOpts,
      renderer: currentRenderer,
    });

    const restoredOption = mergePreservedState(initialOption, pendingReinitState);
    pendingReinitState = null;
    const initialNotMerge = untrack(() => notMerge);
    const initialLazyUpdate = untrack(() => lazyUpdate);
    const initialLoading = untrack(() => loading);

    initializedOptionSnapshot = { chart, option: initialOption };
    initializedLoadingSnapshot = { chart, loading: initialLoading };
    initializedThemeSnapshot = { chart, theme: initialTheme };
    chartInstance = chart;

    const handleClick = (params: ECElementEvent) => {
      onClick?.(params);
    };
    const handleLegend = (params: unknown) => {
      const sel = (params as { selected?: Record<string, boolean> } | undefined)?.selected;
      if (sel && typeof sel === 'object') {
        trackedLegendSelected = { ...sel };
      }
      onLegendSelectChanged?.(params);
    };
    const handleDataZoom = (params: unknown) => {
      const dz = params as {
        batch?: Array<Record<string, unknown>>;
        start?: number;
        end?: number;
        startValue?: unknown;
        endValue?: unknown;
      } | undefined;
      if (Array.isArray(dz?.batch) && dz.batch.length > 0) {
        trackedDataZoom = dz.batch.map((b) => ({
          ...(b['start'] !== undefined ? { start: b['start'] } : {}),
          ...(b['end'] !== undefined ? { end: b['end'] } : {}),
          ...(b['startValue'] !== undefined ? { startValue: b['startValue'] } : {}),
          ...(b['endValue'] !== undefined ? { endValue: b['endValue'] } : {}),
        }));
      } else if (dz && (dz.start !== undefined || dz.end !== undefined || dz.startValue !== undefined)) {
        trackedDataZoom = [
          {
            ...(dz.start !== undefined ? { start: dz.start } : {}),
            ...(dz.end !== undefined ? { end: dz.end } : {}),
            ...(dz.startValue !== undefined ? { startValue: dz.startValue } : {}),
            ...(dz.endValue !== undefined ? { endValue: dz.endValue } : {}),
          },
        ];
      }
      onDataZoom?.(params);
    };
    const handleBrush = (params: unknown) => {
      onBrushSelected?.(params);
    };

    chart.on('click', handleClick);
    chart.on('legendselectchanged', handleLegend);
    chart.on('datazoom', handleDataZoom);
    chart.on('brushselected', handleBrush);

    applyGroupConnect(chart, untrack(() => group), customNs);

    chart.setOption(restoredOption, {
      notMerge: initialNotMerge,
      lazyUpdate: initialLazyUpdate,
    });
    applyLoadingState(chart, initialLoading);
    untrack(() => onChartReady?.(chart));

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            chart.resize();
          })
        : null;
    resizeObserver?.observe(currentEl);

    const syncAutoTheme = () => {
      if (theme !== 'svadmin') return;
      const nextTheme = createSvadminEChartsTheme('auto');
      registerFn('svadmin', nextTheme as unknown as Record<string, unknown>);
      if (!applyThemeCompat(chart, nextTheme as unknown as Record<string, unknown>)) {
        captureStateBeforeReinit(chart);
        reinitVersion += 1;
      }
    };

    const themeObserver =
      typeof document !== 'undefined' && typeof MutationObserver !== 'undefined'
        ? new MutationObserver(syncAutoTheme)
        : null;
    if (typeof document !== 'undefined') {
      themeObserver?.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-color-scheme', 'data-theme'],
      });
    }

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;
    mediaQuery?.addEventListener?.('change', syncAutoTheme);

    return () => {
      resizeObserver?.disconnect();
      themeObserver?.disconnect();
      mediaQuery?.removeEventListener?.('change', syncAutoTheme);
      chart.off('click', handleClick);
      chart.off('legendselectchanged', handleLegend);
      chart.off('datazoom', handleDataZoom);
      chart.off('brushselected', handleBrush);
      chart.dispose();
      if (chartInstance === chart) {
        chartInstance = null;
      }
    };
  });

  // 响应式同步自定义 events 事件映射
  $effect(() => {
    const chart = chartInstance;
    const eventMap = activeEvents;
    if (!chart || !eventMap) return;
    const entries = Object.entries(eventMap);
    for (const [eventName, handler] of entries) {
      chart.on(eventName, handler as (params: unknown) => void);
    }
    return () => {
      for (const [eventName, handler] of entries) {
        chart.off(eventName, handler as (params: unknown) => void);
      }
    };
  });

  // 响应式同步 group 联动分组
  $effect(() => {
    const chart = chartInstance;
    const currentGroup = activeGroup;
    const customNs = activeEChartsInstance;
    if (!chart) return;
    if (currentGroup) {
      applyGroupConnect(chart, currentGroup, customNs);
    } else {
      chart.group = '';
    }
  });

  // 响应式同步 option 更新（跳过初始化首轮，防止 double setOption）
  $effect(() => {
    const chart = chartInstance;
    const currentOption = activeOption;
    const currentNotMerge = activeNotMerge;
    const currentLazyUpdate = activeLazyUpdate;
    const customNs = activeEChartsInstance;
    const modules = untrack(() => echartsModules);
    if (!chart) return;
    if (
      initializedOptionSnapshot &&
      initializedOptionSnapshot.chart === chart &&
      initializedOptionSnapshot.option === currentOption
    ) {
      initializedOptionSnapshot = null;
      return;
    }
    initializedOptionSnapshot = null;
    if (!modules && optionNeedsExtendedRegistration(currentOption) && (!customNs || customNs.use)) {
      ensureExtendedEChartsRegistered(customNs?.use);
    }
    chart.setOption(currentOption, { notMerge: currentNotMerge, lazyUpdate: currentLazyUpdate });
  });

  // 响应式同步 loading 状态（跳过初始化首轮）
  $effect(() => {
    const chart = chartInstance;
    const currentLoading = activeLoading;
    if (!chart) return;
    if (
      initializedLoadingSnapshot &&
      initializedLoadingSnapshot.chart === chart &&
      initializedLoadingSnapshot.loading === currentLoading
    ) {
      initializedLoadingSnapshot = null;
      return;
    }
    initializedLoadingSnapshot = null;
    applyLoadingState(chart, currentLoading);
  });

  // 响应式同步显式 theme 变更（兼容 ECharts 5 无 setTheme 时安全重建实例）
  $effect(() => {
    const chart = chartInstance;
    const currentTheme = activeTheme;
    const customNs = activeEChartsInstance;
    if (!chart) return;
    if (
      initializedThemeSnapshot &&
      initializedThemeSnapshot.chart === chart &&
      initializedThemeSnapshot.theme === currentTheme
    ) {
      initializedThemeSnapshot = null;
      return;
    }
    initializedThemeSnapshot = null;
    if (currentTheme === 'svadmin') {
      const nextTheme = createSvadminEChartsTheme('auto');
      if (customNs) {
        customNs.registerTheme('svadmin', nextTheme as unknown as Record<string, unknown>);
      } else {
        defaultRegisterTheme('svadmin', nextTheme as unknown as Record<string, unknown>);
      }
      if (!applyThemeCompat(chart, nextTheme as unknown as Record<string, unknown>)) {
        captureStateBeforeReinit(chart);
        reinitVersion += 1;
      }
    } else if (currentTheme) {
      if (!applyThemeCompat(chart, currentTheme)) {
        captureStateBeforeReinit(chart);
        reinitVersion += 1;
      }
    }
  });
</script>

<div
  bind:this={wrapperEl}
  class={cn(
    'svadmin-echart-wrapper relative flex w-full min-w-0 flex-col gap-2',
    bordered && 'rounded-lg border border-border bg-card p-4 shadow-xs',
    className,
  )}
  style:height={!hasHeaderChrome ? resolvedHeight : undefined}
  style:min-height={hasHeaderChrome ? resolvedHeight : undefined}
  data-svadmin-component="EChart"
  data-renderer={renderer}
  data-group={group}
  data-chart-dir={dir}
  data-bordered={bordered ? 'true' : undefined}
  {dir}
  aria-label={resolvedAriaLabel}
  aria-busy={loading ? 'true' : undefined}
  role="region"
>
  {#if hasHeaderChrome}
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
        {#if (showExport || showDataTable) && !isBlockedState && !loading}
          <ChartExportToolbar
            container={wrapperEl}
            filename={exportFilename}
            columns={resolvedTableFallback?.columns ?? []}
            rows={resolvedTableFallback?.rows ?? []}
            {locale}
            showDataTableToggle={showDataTable}
            dataTableOpen={tableOpen}
            onToggleDataTable={(next) => { tableOpen = next; }}
            onExportSvg={handleExportSvg}
          />
        {/if}
      </div>
    </div>
  {/if}

  {#if isBlockedState}
    <ChartStatusState {error} {empty} {emptyText} {onretry} {locale} height={numericHeight} />
  {:else}
    {#if showExport && !hasHeaderChrome && !loading}
      <div class="absolute end-2 top-2 z-20">
        <ChartExportToolbar
          container={wrapperEl}
          filename={exportFilename}
          columns={resolvedTableFallback?.columns ?? []}
          rows={resolvedTableFallback?.rows ?? []}
          {locale}
          onExportSvg={handleExportSvg}
        />
      </div>
    {/if}
    {#if tableOpen && resolvedTableFallback}
      <ChartDataTable
        caption={resolvedTableFallback.caption ?? resolvedAriaLabel}
        columns={resolvedTableFallback.columns}
        rows={resolvedTableFallback.rows}
        {locale}
        visible={true}
      />
    {/if}
    <div
      bind:this={containerEl}
      class={cn('svadmin-echart w-full min-w-0', hasHeaderChrome ? 'flex-1' : 'h-full', tableOpen && resolvedTableFallback && 'hidden')}
      style:height={hasHeaderChrome ? resolvedHeight : undefined}
      role="img"
      aria-label={resolvedAriaLabel}
    ></div>
    {#if loading}
      {#if !chartInstance}
        <div class="relative z-10 w-full">
          <ChartStatusState loading={true} {locale} height={numericHeight} />
        </div>
      {:else}
        <div
          class="pointer-events-none absolute inset-0 z-10"
          role="status"
          aria-busy="true"
          data-chart-loading
        >
          <span class="sr-only">{msg.loading}</span>
        </div>
      {/if}
    {/if}
    {#if resolvedTableFallback && !tableOpen}
      <ChartDataTable
        caption={resolvedTableFallback.caption ?? resolvedAriaLabel}
        columns={resolvedTableFallback.columns}
        rows={resolvedTableFallback.rows}
        {locale}
      />
    {/if}
  {/if}
</div>
