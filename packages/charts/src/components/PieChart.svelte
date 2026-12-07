<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';

  interface Slice {
    label: string;
    value: number;
    color: string;
  }

  interface Props {
    data: Slice[];
    size?: number;
    /** Donut hole ratio (0 = pie, 0.6 = donut) */
    donut?: number;
    showTooltip?: boolean;
    class?: string;
  }

  let { data, size = 200, donut = 0.6, showTooltip = true, class: className = '' }: Props = $props();

  let hovered = $state<{ label: string; value: number; percentage: string; color: string } | null>(null);
  const total = $derived(data.reduce((sum, d) => sum + d.value, 0) || 1);
  const center = $derived(size / 2);
  const radius = $derived(size / 2 - 8);
  const innerRadius = $derived(radius * donut);

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function getArcPath(startAngle: number, endAngle: number, outer: number, inner: number): string {
    const sweep = endAngle - startAngle;
    if (sweep >= 359.99) {
      // 单分片占满 100% 时拆成两段 180° 圆弧，防止 SVG 同点起止弧被吞掉。
      const half = startAngle + 180;
      return `${getArcPath(startAngle, half, outer, inner)} ${getArcPath(half, endAngle - 0.01, outer, inner)}`;
    }
    const startOuter = polarToCartesian(center, center, outer, endAngle);
    const endOuter = polarToCartesian(center, center, outer, startAngle);
    const startInner = polarToCartesian(center, center, inner, startAngle);
    const endInner = polarToCartesian(center, center, inner, endAngle);
    const largeArc = sweep > 180 ? 1 : 0;

    return [
      `M ${startOuter.x} ${startOuter.y}`,
      `A ${outer} ${outer} 0 ${largeArc} 0 ${endOuter.x} ${endOuter.y}`,
      inner > 0 ? `L ${startInner.x} ${startInner.y}` : `L ${center} ${center}`,
      inner > 0 ? `A ${inner} ${inner} 0 ${largeArc} 1 ${endInner.x} ${endInner.y}` : '',
      'Z',
    ].join(' ');
  }

  const slices = $derived.by(() => {
    let currentAngle = 0;
    return data.map((d) => {
      const angle = (d.value / total) * 360;
      const slice = {
        ...d,
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
        percentage: ((d.value / total) * 100).toFixed(1),
      };
      currentAngle += angle;
      return slice;
    });
  });
</script>

<div class="inline-flex flex-col items-center gap-3 {className}" data-svadmin-component="PieChart">
  {#if showTooltip && hovered}
    <ChartTooltip title={hovered.label} value={`${hovered.value} (${hovered.percentage}%)`} color={hovered.color} />
  {/if}
  <svg viewBox="0 0 {size} {size}" width={size} height={size} role="img" aria-label="Pie chart">
    {#each slices as slice, i (i)}
      <path
        role="presentation"
        d={getArcPath(slice.startAngle, slice.endAngle, radius, innerRadius)}
        fill={slice.color}
        class="transition-all duration-200 hover:opacity-80"
        stroke="var(--background)"
        stroke-width="2"
        onmouseenter={() => { hovered = { label: slice.label, value: slice.value, percentage: slice.percentage, color: slice.color }; }}
        onmouseleave={() => { hovered = null; }}
      >
        <title>{slice.label}: {slice.value} ({slice.percentage}%)</title>
        <animate attributeName="opacity" from="0" to="1" dur="0.4s" begin="{i * 0.1}s" fill="freeze" />
      </path>
    {/each}

    {#if donut > 0}
      <text x={center} y={center - 6} text-anchor="middle" fill="var(--foreground)" font-size="20" font-weight="600">
        {total.toLocaleString()}
      </text>
      <text x={center} y={center + 12} text-anchor="middle" fill="var(--muted-foreground)" font-size="11">
        Total
      </text>
    {/if}
  </svg>

  <div class="flex flex-wrap justify-center gap-x-4 gap-y-1">
    {#each slices as slice, _i (_i)}
      <div class="flex items-center gap-1.5 text-xs">
        <span class="h-2.5 w-2.5 rounded-full" style="background-color: {slice.color};"></span>
        <span class="text-muted-foreground">{slice.label}</span>
        <span class="font-medium text-foreground">{slice.percentage}%</span>
      </div>
    {/each}
  </div>
</div>
