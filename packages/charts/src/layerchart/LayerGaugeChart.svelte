<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Arc, Canvas, Chart, Group, Svg, Text } from 'layerchart';
  import { resolveCanvasColor } from '../components/chart-decimation.js';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerRenderer } from './layer-helpers.js';

  export interface LayerGaugeThreshold {
    value: number;
    color?: string | undefined;
    label?: string | undefined;
  }

  interface Props {
    id?: string | undefined;
    value: number;
    min?: number | undefined;
    max?: number | undefined;
    unit?: string | undefined;
    label?: string | undefined;
    subtext?: string | undefined;
    type?: 'half' | 'arc' | 'circle' | undefined;
    thresholds?: LayerGaugeThreshold[] | undefined;
    config?: LayerChartConfig | undefined;
    theme?: 'light' | 'dark' | undefined;
    colorScheme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    showDataTable?: boolean | undefined;
    dir?: ChartDir | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    color?: string | undefined;
    cornerRadius?: number | undefined;
    thickness?: number | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    id,
    value,
    min = 0,
    max = 100,
    unit = '',
    label,
    subtext,
    type = 'arc',
    thresholds,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-gauge-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    color,
    cornerRadius = 6,
    thickness = 14,
    width,
    height = 220,
    ssr = false,
    renderer = 'svg',
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  let wrapperEl = $state<HTMLDivElement | null>(null);
  const safeMin = $derived(Number.isFinite(min) ? min : 0);
  const safeMax = $derived(Number.isFinite(max) && max > safeMin ? max : safeMin + 100);
  const safeValue = $derived(Number.isFinite(value) ? Math.min(safeMax, Math.max(safeMin, value)) : safeMin);
  const angleRange = $derived<[number, number]>(
    type === 'half' ? [-90, 90] : type === 'circle' ? [-135, 135] : [-120, 120],
  );
  const activeThreshold = $derived.by(() => {
    if (!thresholds || thresholds.length === 0) return null;
    const sorted = [...thresholds].sort((a, b) => a.value - b.value);
    for (const item of sorted) {
      if (safeValue <= item.value) return item;
    }
    return sorted[sorted.length - 1] ?? null;
  });
  const tableRows = $derived([{ label: label ?? title ?? 'Metric', value: safeValue, min: safeMin, max: safeMax }]);
</script>

<LayerChartContainer
  {id}
  {config}
  {theme}
  {colorScheme}
  {title}
  {description}
  {actions}
  {showExport}
  {exportFilename}
  {showDataTable}
  data={tableRows}
  {dir}
  {bordered}
  {onretry}
  {height}
  {loading}
  {error}
  empty={false}
  {emptyText}
  {locale}
  class={className}
>
  {#snippet children({ isDark })}
    {@const rawColor = color ?? activeThreshold?.color ?? resolveLayerChartColor(config, 'value', 0, isDark)}
    {@const useCanvas = renderer === 'canvas'}
    {@const activeColor = useCanvas ? resolveCanvasColor(rawColor, wrapperEl) : rawColor}
    {@const trackColor = useCanvas ? resolveCanvasColor('var(--muted)', wrapperEl) : 'var(--muted)'}
    {@const textColor = useCanvas ? resolveCanvasColor('var(--foreground)', wrapperEl) : 'var(--foreground)'}
    {@const mutedColor = useCanvas ? resolveCanvasColor('var(--muted-foreground)', wrapperEl) : 'var(--muted-foreground)'}
    {@const formattedVal = `${formatChartNumberLocale(safeValue, locale)}${unit}`}
    {#snippet gaugeBody()}
      <Group center>
        <Arc
          value={safeValue}
          domain={[safeMin, safeMax]}
          range={angleRange}
          innerRadius={-Math.max(8, thickness)}
          {cornerRadius}
          fill={activeColor}
          track={{ fill: trackColor }}
        />
        <Text
          value={formattedVal}
          textAnchor="middle"
          verticalAnchor="middle"
          y={type === 'half' ? -10 : 0}
          fill={textColor}
          class="font-mono text-xl font-bold tabular-nums"
        />
        {#if label || activeThreshold?.label || subtext}
          <Text
            value={subtext ?? activeThreshold?.label ?? label ?? ''}
            textAnchor="middle"
            verticalAnchor="middle"
            y={type === 'half' ? 12 : 22}
            fill={mutedColor}
            class="text-xs"
          />
        {/if}
      </Group>
    {/snippet}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerGaugeChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
      data-gauge-type={type}
      role="meter"
      aria-valuenow={safeValue}
      aria-valuemin={safeMin}
      aria-valuemax={safeMax}
      aria-label={label ?? title ?? formattedVal}
    >
      <Chart
        data={tableRows}
        padding={{ top: 12, right: 12, bottom: 12, left: 12 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#if useCanvas}
          <Canvas>
            {@render gaugeBody()}
          </Canvas>
        {:else}
          <Svg>
            {@render gaugeBody()}
          </Svg>
        {/if}
      </Chart>
    </div>
  {/snippet}
</LayerChartContainer>
