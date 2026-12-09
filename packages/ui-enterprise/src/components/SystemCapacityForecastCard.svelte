<script lang="ts">
  import { onMount } from 'svelte';
  import { TrendingUp, AlertTriangle, ArrowUpRight } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);

  export interface CapacityMetricPoint {
    date: string;
    value: number;
    predicted?: boolean | undefined;
  }

  export interface SystemCapacityForecastCardProps {
    resourceName?: string | undefined;
    currentUsage?: number | undefined;
    hardLimit?: number | undefined;
    unit?: string | undefined;
    historicalPoints?: CapacityMetricPoint[] | undefined;
    estimatedDaysRemaining?: number | undefined;
    growthRateDaily?: number | undefined;
    class?: string | undefined;
    onrequestupgrade?: (() => void) | undefined;
  }

  const defaultStarterPoints: CapacityMetricPoint[] = [
    { date: '11-05', value: 68 },
    { date: '11-06', value: 72 },
    { date: '11-07', value: 75 },
    { date: '11-08', value: 78 },
    { date: '11-09', value: 83 },
    { date: '11-10', value: 88 },
    { date: '11-11', value: 92 },
    { date: '11-12', value: 96, predicted: true },
    { date: '11-13', value: 100, predicted: true },
  ];

  const uid = $props.id();

  let {
    resourceName: resourceNameProp,
    currentUsage = 920,
    hardLimit = 1000,
    unit = 'GB',
    historicalPoints = defaultStarterPoints,
    estimatedDaysRemaining = 14,
    growthRateDaily = 1.8,
    class: className = '',
    onrequestupgrade = undefined,
  }: SystemCapacityForecastCardProps = $props();

  const resourceName = $derived(
    resourceNameProp ?? (isZh ? 'PostgreSQL 云数据库存储空间' : 'PostgreSQL Cloud Storage'),
  );

  let hoveredIndex = $state<number | null>(null);
  let chartBoxEl = $state<HTMLDivElement | null>(null);
  let measuredWidth = $state(280);

  onMount(() => {
    if (!chartBoxEl || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) {
        measuredWidth = Math.round(entry.contentRect.width);
      }
    });
    observer.observe(chartBoxEl);
    return () => observer.disconnect();
  });

  const usagePercent = $derived(
    hardLimit > 0 ? Math.min(100, Math.round((currentUsage / hardLimit) * 100)) : 0,
  );
  const isUrgent = $derived(estimatedDaysRemaining <= 14 || usagePercent >= 90);
  const gradientId = $derived(`capacity-area-${uid}`);

  const SVG_W = $derived(Math.max(220, measuredWidth));
  const SVG_H = 88;
  const PAD_L = 28;
  const PAD_R = 10;
  const PAD_T = 10;
  const PAD_B = 18;
  const PLOT_W = $derived(SVG_W - PAD_L - PAD_R);
  const PLOT_H = SVG_H - PAD_T - PAD_B;

  const scaleInfo = $derived.by(() => {
    if (historicalPoints.length === 0) {
      return { yMin: 0, yMax: 100, limitValue: 100, isPercentScale: true };
    }
    const vals = historicalPoints.map((p) => p.value);
    const maxVal = Math.max(...vals);
    const minVal = Math.min(...vals);
    const isPercentScale = maxVal <= 100 && hardLimit > 100;
    const limitValue = isPercentScale ? 100 : (hardLimit > 0 ? hardLimit : maxVal);
    const rawTop = Math.max(limitValue, maxVal, 1);
    const span = Math.max(rawTop - Math.min(0, minVal), 1);
    const yMin = isPercentScale
      ? Math.max(0, Math.floor((minVal - span * 0.12) / 10) * 10)
      : Math.max(0, Math.floor(Math.min(minVal * 0.85, rawTop * 0.5)));
    const yMax = Math.max(rawTop, yMin + 1);
    return { yMin, yMax, limitValue, isPercentScale };
  });

  function mapX(idx: number, count: number): number {
    if (count <= 1) return PAD_L + PLOT_W / 2;
    return PAD_L + (idx / (count - 1)) * PLOT_W;
  }

  function mapY(val: number): number {
    const ratio = (val - scaleInfo.yMin) / Math.max(scaleInfo.yMax - scaleInfo.yMin, 1);
    const clamped = Math.min(1.05, Math.max(-0.05, ratio));
    return PAD_T + PLOT_H * (1 - clamped);
  }

  const plottedPoints = $derived.by(() =>
    historicalPoints.map((p, idx) => ({
      ...p,
      idx,
      x: mapX(idx, historicalPoints.length),
      y: mapY(p.value),
    })),
  );

  const actualPoints = $derived(plottedPoints.filter((p) => !p.predicted));
  const forecastPoints = $derived.by(() => {
    const predicted = plottedPoints.filter((p) => p.predicted);
    if (predicted.length === 0) return [];
    const lastActual = actualPoints[actualPoints.length - 1];
    return lastActual ? [lastActual, ...predicted] : predicted;
  });

  const actualPolyline = $derived(actualPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  const forecastPolyline = $derived(forecastPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));

  const actualAreaPath = $derived.by(() => {
    if (actualPoints.length === 0) return '';
    const base = PAD_T + PLOT_H;
    const first = actualPoints[0];
    const last = actualPoints[actualPoints.length - 1];
    if (!first || !last) return '';
    const lineSegs = actualPoints.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    return `M ${first.x.toFixed(1)} ${base} ${lineSegs} L ${last.x.toFixed(1)} ${base} Z`;
  });

  const limitY = $derived(mapY(scaleInfo.limitValue));
  const midValue = $derived(Math.round((scaleInfo.yMin + scaleInfo.yMax) / 2));
  const hoveredPoint = $derived(hoveredIndex !== null ? plottedPoints[hoveredIndex] ?? null : null);
</script>

<div
  class="flex flex-col gap-3 rounded-md border border-border bg-card p-4 text-card-foreground shadow-sm {className}"
  data-svadmin-component="SystemCapacityForecastCard"
>
  <header class="flex items-start justify-between gap-2">
    <div>
      <div class="flex items-center gap-1.5 text-xs text-muted-foreground">
        <TrendingUp class="h-3.5 w-3.5 text-primary" />
        <span>{isZh ? '容量趋势预测' : 'Capacity Trend Forecast'}</span>
      </div>
      <h4 class="text-sm font-semibold text-foreground mt-0.5">{resourceName}</h4>
    </div>

    <!-- Countdown Badge -->
    <span
      class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums {isUrgent ? 'border-destructive/30 bg-destructive/10 text-destructive' : 'border-warning/30 bg-warning/10 text-warning'}"
    >
      <AlertTriangle class="h-3 w-3" />
      <span>
        {isZh ? `预计 ${estimatedDaysRemaining} 天后达到上限` : `~${estimatedDaysRemaining}d until limit`}
      </span>
    </span>
  </header>

  <!-- Usage Metrics -->
  <div class="flex items-baseline justify-between mt-1 text-xs tabular-nums">
    <div class="flex items-baseline gap-1.5">
      <span class="text-2xl font-bold font-mono tabular-nums text-foreground">{currentUsage}</span>
      <span class="text-xs text-muted-foreground tabular-nums">/ {hardLimit} {unit} ({usagePercent}%)</span>
    </div>
    <span class="text-xs font-mono tabular-nums text-muted-foreground">
      {isZh ? `日均增长 +${growthRateDaily}%` : `Daily growth +${growthRateDaily}%`}
    </span>
  </div>

  <!-- Progress Bar -->
  <div class="h-2 w-full rounded-full bg-muted overflow-hidden">
    <div
      class="h-full rounded-full transition-all duration-300 {usagePercent >= 90 ? 'bg-destructive' : usagePercent >= 75 ? 'bg-warning' : 'bg-primary'}"
      style="width: {usagePercent}%;"
    ></div>
  </div>

  <!-- Data-Driven Capacity Trend Chart (SVG) -->
  <div class="relative w-full rounded-lg bg-muted/20 border border-border p-2" bind:this={chartBoxEl}>
    {#if historicalPoints.length === 0}
      <div class="flex h-20 items-center justify-center text-xs text-muted-foreground" data-capacity-empty>
        {isZh ? '暂无历史容量观测数据' : 'No historical capacity data'}
      </div>
    {:else}
      {#if hoveredPoint}
        <div
          class="absolute end-2 top-2 z-10 rounded border border-border bg-popover px-2 py-1 text-[11px] text-popover-foreground shadow-sm"
          role="status"
          data-capacity-tooltip
        >
          <span class="font-medium">{hoveredPoint.date}</span>
          <span class="mx-1 text-muted-foreground">·</span>
          <span class="font-mono font-semibold">
            {hoveredPoint.value}{scaleInfo.isPercentScale ? '%' : ` ${unit}`}
          </span>
          <span class="ms-1 text-[10px] {hoveredPoint.predicted ? 'text-destructive' : 'text-primary'}">
            {hoveredPoint.predicted ? (isZh ? '预测' : 'Forecast') : isZh ? '实际' : 'Actual'}
          </span>
        </div>
      {/if}
      <svg
        class="h-24 w-full overflow-visible"
        viewBox="0 0 {SVG_W} {SVG_H}"
        role="group"
        aria-label={isZh ? `${resourceName} 容量趋势预测图` : `${resourceName} capacity trend forecast`}
        data-capacity-svg
      >
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.24" />
            <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.02" />
          </linearGradient>
        </defs>

        <!-- Y-Axis Gridlines & Scale Labels -->
        <line x1={PAD_L} y1={mapY(midValue)} x2={SVG_W - PAD_R} y2={mapY(midValue)} stroke="var(--border)" stroke-dasharray="2,2" stroke-width="0.75" />
        <line x1={PAD_L} y1={PAD_T + PLOT_H} x2={SVG_W - PAD_R} y2={PAD_T + PLOT_H} stroke="var(--border)" stroke-width="0.75" />
        <text x={PAD_L - 4} y={limitY + 3} text-anchor="end" fill="var(--destructive)" font-size="8">
          {scaleInfo.limitValue}{scaleInfo.isPercentScale ? '%' : ''}
        </text>
        <text x={PAD_L - 4} y={mapY(midValue) + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="8">
          {midValue}{scaleInfo.isPercentScale ? '%' : ''}
        </text>
        <text x={PAD_L - 4} y={PAD_T + PLOT_H + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="8">
          {scaleInfo.yMin}{scaleInfo.isPercentScale ? '%' : ''}
        </text>

        <!-- Limit Threshold Line -->
        <line
          x1={PAD_L}
          y1={limitY}
          x2={SVG_W - PAD_R}
          y2={limitY}
          stroke="var(--destructive)"
          stroke-opacity="0.5"
          stroke-dasharray="3,2"
          stroke-width="1"
        />

        <!-- Actual Area & Line -->
        {#if actualAreaPath}
          <path d={actualAreaPath} fill={`url(#${gradientId})`} />
        {/if}
        {#if actualPolyline}
          <polyline
            fill="none"
            stroke="var(--primary)"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            points={actualPolyline}
            data-capacity-actual-line
          />
        {/if}

        <!-- Predicted Trajectory Dashed -->
        {#if forecastPoints.length > 1}
          <polyline
            fill="none"
            stroke="var(--destructive)"
            stroke-width="2"
            stroke-dasharray="3,2"
            stroke-linecap="round"
            stroke-linejoin="round"
            points={forecastPolyline}
            data-capacity-forecast-line
          />
        {/if}

        <!-- Interactive Points & X-Axis Labels -->
        {#each plottedPoints as pt (pt.date + '-' + pt.idx)}
          <g
            role="button"
            tabindex="0"
            aria-label={`${pt.date}: ${pt.value}${scaleInfo.isPercentScale ? '%' : unit}`}
            class="cursor-pointer outline-none"
            onmouseenter={() => { hoveredIndex = pt.idx; }}
            onmouseleave={() => { hoveredIndex = null; }}
            onfocus={() => { hoveredIndex = pt.idx; }}
            onblur={() => { hoveredIndex = null; }}
          >
            <circle cx={pt.x} cy={pt.y} r="7" fill="transparent" />
            <circle
              cx={pt.x}
              cy={pt.y}
              r={hoveredIndex === pt.idx ? 3.5 : 2.2}
              fill={pt.predicted ? 'var(--destructive)' : 'var(--primary)'}
              stroke="var(--card)"
              stroke-width="1"
            />
          </g>
          {#if pt.idx === 0 || pt.idx === plottedPoints.length - 1 || pt.idx === Math.floor(plottedPoints.length / 2)}
            <text
              x={pt.x}
              y={SVG_H - 3}
              text-anchor={pt.idx === 0 ? 'start' : pt.idx === plottedPoints.length - 1 ? 'end' : 'middle'}
              fill="var(--muted-foreground)"
              font-size="8"
            >
              {pt.date}
            </text>
          {/if}
        {/each}
      </svg>
    {/if}
  </div>

  <!-- Footer Action -->
  <footer class="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
    <span class="text-muted-foreground text-[11px]">
      {isZh
        ? `基于近期 ${historicalPoints.length} 个观测周期加权移动平均拟合推算`
        : `Estimated from ${historicalPoints.length} recent weighted periods`}
    </span>
    {#if onrequestupgrade}
      <button
        type="button"
        class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
        onclick={() => onrequestupgrade?.()}
      >
        <span>{isZh ? '申请临时扩容' : 'Request Upgrade'}</span>
        <ArrowUpRight class="h-3.5 w-3.5" />
      </button>
    {/if}
  </footer>
</div>
