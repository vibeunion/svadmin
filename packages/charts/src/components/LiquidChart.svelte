<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartPercentLocale } from './chart-i18n.js';

  let {
    percent = 0.5,
    size = 160,
    label,
    config: configProp,
    locale,
    dir,
    animate = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'liquid-chart',
    loading = false,
    error = null,
    onretry,
    class: className = '',
  }: {
    percent?: number;
    size?: number;
    label?: string;
    config?: ChartConfig;
    locale?: string;
    dir?: ChartDir;
    animate?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    onretry?: () => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const fillColor = $derived(resolveChartSeriesColor(config, 'ratio', 0));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let hovered = $state(false);
  let pointerPos = $state<{ x: number; y: number }>({ x: 80, y: 20 });

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(100, Math.min(measuredWidth, size)) : size);
  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const uid = $props.id();
  const r = $derived(renderSize / 2 - 8);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const fillY = $derived(cy + r - clipped * (r * 2));
  const displayPercent = $derived(`${Math.round(clipped * 100)}%`);
  const wavePath = $derived.by(() => {
    const startX = cx - r * 2;
    const width = r * 4;
    const step = width / 4;
    const amp = Math.max(3, r * 0.08);
    return `M ${startX} ${fillY} Q ${startX + step * 0.5} ${fillY - amp}, ${startX + step} ${fillY} T ${startX + step * 2} ${fillY} T ${startX + step * 3} ${fillY} T ${startX + step * 4} ${fillY} V ${cy + r + 8} H ${startX} Z`;
  });
  const exportColumns = $derived([msg.category, msg.ratio]);
  const exportRows = $derived([[label ?? msg.fill, formatChartPercentLocale(clipped, locale)]]);
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-1 {className}" data-svadmin-component="LiquidChart" data-animated={animate ? 'true' : 'false'} data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error}
    <ChartStatusState {loading} {error} {onretry} {locale} height={renderSize} />
  {:else}
    {#if showExport || showDataTable}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg
      width={renderSize}
      height={renderSize}
      viewBox={`0 0 ${renderSize} ${renderSize}`}
      class="h-auto max-w-full"
      role="img"
      aria-label={label ?? displayPercent}
      onpointermove={(e) => {
        if (!containerEl) return;
        const rect = containerEl.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
      onmouseenter={() => (hovered = true)}
      onmouseleave={() => (hovered = false)}
    >
      <defs>
        <clipPath id={`liquid-clip-${uid}`}>
          <circle {cx} {cy} {r} />
        </clipPath>
      </defs>
      <circle {cx} {cy} {r} fill="var(--muted)" stroke={fillColor} stroke-width="3" />
      <g clip-path={`url(#liquid-clip-${uid})`}>
        <path d={wavePath} fill={fillColor} fill-opacity="0.4" class={animate ? 'svadmin-liquid-wave-back' : ''} />
        <path d={wavePath} fill={fillColor} fill-opacity="0.78" class={animate ? 'svadmin-liquid-wave-front' : ''} />
      </g>
      <rect
        x={cx - Math.min(r * 0.9, 46)}
        y={cy - 14}
        width={Math.min(r * 1.8, 92)}
        height={28}
        rx="6"
        fill="var(--card)"
        fill-opacity="0.88"
      />
      <text x={cx} y={cy} text-anchor="middle" dominant-baseline="middle" fill="var(--foreground)" font-size="16" font-weight="600" class="tabular-nums">
        {label ?? displayPercent}
      </text>
    </svg>
    {#if showTooltip && hovered}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={renderSize}
        containerHeight={renderSize}
        {config}
        title={label ?? msg.fill}
        items={[{ name: msg.ratio, dataKey: 'ratio', value: formatChartPercentLocale(clipped, locale), color: fillColor }]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>

<style>
  @keyframes svadmin-liquid-shift {
    0% { transform: translateX(0); }
    50% { transform: translateX(12%); }
    100% { transform: translateX(0); }
  }
  .svadmin-liquid-wave-front {
    animation: svadmin-liquid-shift 4s ease-in-out infinite;
  }
  .svadmin-liquid-wave-back {
    animation: svadmin-liquid-shift 6s ease-in-out infinite reverse;
  }
</style>
