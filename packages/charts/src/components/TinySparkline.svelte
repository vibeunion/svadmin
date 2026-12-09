<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import ChartStatusState from './ChartStatusState.svelte';

  interface Props {
    variant?: 'line' | 'area' | 'column' | 'ring' | undefined;
    data?: number[] | undefined;
    percent?: number | undefined;
    width?: number | undefined;
    height?: number | undefined;
    color?: string | undefined;
    strokeWidth?: number | undefined;
    componentName?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    variant = 'line',
    data = [],
    percent = 0.65,
    width = 140,
    height = 36,
    color = 'var(--primary)',
    strokeWidth = 1.75,
    componentName,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    locale,
    class: className = '',
  }: Props = $props();

  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);

  $effect(() => {
    if (!svgEl) return;
    const target = svgEl.parentElement ?? svgEl;
    return observeChartWidth(target, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const isEmpty = $derived(empty || (variant !== 'ring' && data.length === 0));
  const resolvedComponentName = $derived(componentName ?? (variant === 'ring' ? 'RingProgress' : 'TinySparkline'));
  const ringSize = $derived(
    measuredWidth > 0 ? Math.max(24, Math.min(measuredWidth, width)) : width,
  );
  const renderWidth = $derived(
    variant === 'ring' ? ringSize : (measuredWidth > 0 ? Math.max(60, Math.min(measuredWidth, width * 2)) : width),
  );
  const safeData = $derived(data.map((val) => (Number.isFinite(val) ? val : 0)));
  const minVal = $derived(safeData.length ? Math.min(...safeData) : 0);
  const maxVal = $derived(safeData.length ? Math.max(...safeData) : 1);
  const isFlat = $derived(safeData.length > 0 && maxVal === minVal);
  const span = $derived(Math.max(1e-6, maxVal - minVal));

  const colBase = $derived(minVal >= 0 ? 0 : minVal);
  const colSpan = $derived(Math.max(1e-6, maxVal - colBase));

  const points = $derived(
    safeData.map((val, i) => {
      const x = safeData.length <= 1 ? renderWidth / 2 : (i / (safeData.length - 1)) * (renderWidth - 4) + 2;
      const y = isFlat ? height / 2 : height - 3 - ((val - minVal) / span) * (height - 6);
      return { x, y };
    }),
  );

  const linePath = $derived(
    points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' '),
  );
  const areaPath = $derived(
    points.length > 1
      ? `${linePath} L ${(points[points.length - 1]?.x ?? 0).toFixed(1)} ${height - 2} L ${(points[0]?.x ?? 0).toFixed(1)} ${height - 2} Z`
      : '',
  );

  const safePercent = $derived(Number.isFinite(percent) ? percent : 0);
  const clipped = $derived(Math.max(0, Math.min(1, safePercent > 1 ? safePercent / 100 : safePercent)));
  const ringRadius = $derived(Math.max(8, Math.min(ringSize, ringSize) / 2 - 4));
  const circumference = $derived(2 * Math.PI * ringRadius);
</script>

{#if loading || error || isEmpty}
  <span
    class="inline-flex max-w-full align-middle {className}"
    style:width={`${width}px`}
    data-svadmin-component={resolvedComponentName}
    data-variant={variant}
  >
    <ChartStatusState {loading} {error} empty={isEmpty} {emptyText} {onretry} {locale} {height} />
  </span>
{:else if variant === 'ring'}
  <svg
    bind:this={svgEl}
    width={ringSize}
    height={ringSize}
    viewBox={`0 0 ${ringSize} ${ringSize}`}
    class="inline-block max-w-full {className}"
    data-svadmin-component={resolvedComponentName}
    role="img"
    aria-label={`${Math.round(clipped * 100)}%`}
  >
    <circle cx={ringSize / 2} cy={ringSize / 2} r={ringRadius} fill="none" stroke="var(--muted)" stroke-width={Math.max(3, strokeWidth * 2)} />
    <circle
      cx={ringSize / 2}
      cy={ringSize / 2}
      r={ringRadius}
      fill="none"
      stroke={color}
      stroke-width={Math.max(3, strokeWidth * 2)}
      stroke-dasharray={circumference}
      stroke-dashoffset={circumference * (1 - clipped)}
      stroke-linecap="round"
      transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
    />
  </svg>
{:else}
  <svg
    bind:this={svgEl}
    width={renderWidth}
    {height}
    viewBox={`0 0 ${renderWidth} ${height}`}
    class="inline-block max-w-full {className}"
    data-svadmin-component={resolvedComponentName}
    data-variant={variant}
    role="img"
    aria-label={`Sparkline ${variant}`}
  >
    {#if variant === 'column'}
      {@const slot = (renderWidth - 4) / Math.max(1, safeData.length)}
      {@const barW = slot < 3 ? Math.max(1, slot * 0.75) : Math.max(2, slot * 0.7)}
      {#each safeData as val, i (i)}
        {@const bh = isFlat
          ? (val === 0 ? 2 : Math.max(2, (height - 4) * 0.5))
          : Math.max(2, ((val - colBase) / colSpan) * (height - 4))}
        <rect x={2 + i * slot} y={height - 2 - bh} width={barW} height={bh} rx="1" fill={color} opacity="0.88" />
      {/each}
    {:else}
      {#if variant === 'area' && areaPath}
        <path d={areaPath} fill={color} opacity="0.18" />
      {/if}
      {#if linePath}
        <path d={linePath} fill="none" stroke={color} stroke-width={strokeWidth} stroke-linecap="round" stroke-linejoin="round" />
      {/if}
    {/if}
  </svg>
{/if}
