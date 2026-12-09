<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, resolveChartSeriesLabel, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale, formatChartPercentLocale } from './chart-i18n.js';

  interface Stage {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Stage[];
    config?: ChartConfig;
    width?: number;
    stageHeight?: number;
    gap?: number;
    showValue?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (stage: Stage, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    config: configProp,
    width = 320,
    stageHeight = 52,
    gap = 6,
    showValue = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'funnel-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 160, y: 20 });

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

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(220, Math.min(measuredWidth, width)) : width);
  const max = $derived(Math.max(...data.map((item) => item.value), 1));
  const height = $derived(data.length * stageHeight + Math.max(0, data.length - 1) * gap);
  const total = $derived(data[0]?.value ?? 0);

  function halfWidth(value: number) {
    return Math.max(12, (value / max) * (renderWidth / 2 - 12));
  }

  const exportColumns = $derived([msg.category, msg.value, msg.share]);
  const exportRows = $derived(
    data.map((stage) => [
      stage.label,
      stage.value,
      formatChartPercentLocale(total > 0 ? stage.value / total : 0, locale),
    ]),
  );
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center {className}" data-svadmin-component="FunnelChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} height={stageHeight * 3} />
  {:else}
    {#if showExport || showDataTable}
      <div class="mb-2 flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg
      viewBox="0 0 {renderWidth} {height}"
      width={renderWidth}
      {height}
      class="h-auto max-w-full"
      role="img"
      aria-label="Funnel chart"
      onpointermove={(e) => {
        if (!containerEl) return;
        const rect = containerEl.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#each data as stage, index (stage.label)}
        {@const top = index * (stageHeight + gap)}
        {@const topHalf = halfWidth(stage.value)}
        {@const next = data[index + 1]}
        {@const nextHalf = halfWidth(next?.value ?? stage.value * 0.7)}
        {@const color = stage.color ?? resolveChartSeriesColor(config, stage.label, index)}
        {@const active = hoveredIndex === index}
        <polygon
          points="{renderWidth / 2 - topHalf},{top} {renderWidth / 2 + topHalf},{top} {renderWidth / 2 + nextHalf},{top + stageHeight} {renderWidth / 2 - nextHalf},{top + stageHeight}"
          fill={color}
          fill-opacity={active ? '0.32' : '0.18'}
          stroke={color}
          stroke-width={active ? '2' : '1.5'}
          role="button"
          tabindex="0"
          aria-label="{stage.label}: {stage.value}"
          class="cursor-pointer"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(stage, index)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(stage, index);
            }
          }}
        >
          <title>{stage.label}: {stage.value}</title>
        </polygon>
        <text x={renderWidth / 2} y={top + 20} text-anchor="middle" fill="var(--foreground)" font-size="12" font-weight="500" pointer-events="none">
          {resolveChartSeriesLabel(config, stage.label, stage.label)}
        </text>
        {#if showValue}
          <text x={renderWidth / 2} y={top + 37} text-anchor="middle" fill="var(--muted-foreground)" font-size="11" class="tabular-nums" pointer-events="none">
            {formatChartNumberLocale(stage.value, locale)} · {formatChartPercentLocale(total > 0 ? stage.value / total : 0, locale)}
          </text>
        {/if}
      {/each}
    </svg>
    {@const hoveredStage = showTooltip && hoveredIndex !== null ? data[hoveredIndex] : undefined}
    {#if hoveredStage && hoveredIndex !== null}
      {@const stageColor = hoveredStage.color ?? resolveChartSeriesColor(config, hoveredStage.label, hoveredIndex)}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={renderWidth}
        containerHeight={height}
        {config}
        title={resolveChartSeriesLabel(config, hoveredStage.label, hoveredStage.label)}
        items={[
          {
            name: msg.value,
            dataKey: hoveredStage.label,
            value: `${formatChartNumberLocale(hoveredStage.value, locale)} (${formatChartPercentLocale(total > 0 ? hoveredStage.value / total : 0, locale)})`,
            color: stageColor,
          },
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>
