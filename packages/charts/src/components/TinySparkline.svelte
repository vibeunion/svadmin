<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';

  interface Props {
    variant?: 'line' | 'area' | 'column' | 'ring';
    data?: number[];
    percent?: number;
    width?: number;
    height?: number;
    color?: string;
    strokeWidth?: number;
    componentName?: string;
    class?: string;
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
    class: className = '',
  }: Props = $props();

  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);

  $effect(() => {
    if (!svgEl) return;
    return observeChartWidth(svgEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderWidth = $derived(
    variant === 'ring' ? width : (measuredWidth > 0 ? Math.max(60, Math.min(measuredWidth, width * 2)) : width),
  );
  const minVal = $derived(data.length ? Math.min(...data) : 0);
  const maxVal = $derived(data.length ? Math.max(...data) : 1);
  const span = $derived(Math.max(1e-6, maxVal - minVal));

  const points = $derived(
    data.map((val, i) => {
      const x = data.length <= 1 ? renderWidth / 2 : (i / (data.length - 1)) * (renderWidth - 4) + 2;
      const y = height - 3 - ((val - minVal) / span) * (height - 6);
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

  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const ringRadius = $derived(Math.max(8, Math.min(width, height) / 2 - 4));
  const circumference = $derived(2 * Math.PI * ringRadius);
</script>

{#if variant === 'ring'}
  <svg
    bind:this={svgEl}
    {width}
    {height}
    viewBox={`0 0 ${width} ${height}`}
    class="inline-block {className}"
    data-svadmin-component={componentName ?? 'RingProgress'}
    role="img"
    aria-label={`${Math.round(clipped * 100)}%`}
  >
    <circle cx={width / 2} cy={height / 2} r={ringRadius} fill="none" stroke="var(--muted)" stroke-width={Math.max(3, strokeWidth * 2)} />
    <circle
      cx={width / 2}
      cy={height / 2}
      r={ringRadius}
      fill="none"
      stroke={color}
      stroke-width={Math.max(3, strokeWidth * 2)}
      stroke-dasharray={circumference}
      stroke-dashoffset={circumference * (1 - clipped)}
      stroke-linecap="round"
      transform={`rotate(-90 ${width / 2} ${height / 2})`}
    />
  </svg>
{:else}
  <svg
    bind:this={svgEl}
    width={renderWidth}
    {height}
    viewBox={`0 0 ${renderWidth} ${height}`}
    class="inline-block max-w-full {className}"
    data-svadmin-component={componentName ?? 'TinySparkline'}
    data-variant={variant}
    role="img"
    aria-label={`Sparkline ${variant}`}
  >
    {#if variant === 'column'}
      {@const slot = (renderWidth - 4) / Math.max(1, data.length)}
      {@const barW = Math.max(2, slot * 0.7)}
      {#each data as val, i (i)}
        {@const bh = Math.max(2, ((val - minVal) / span) * (height - 4))}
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
