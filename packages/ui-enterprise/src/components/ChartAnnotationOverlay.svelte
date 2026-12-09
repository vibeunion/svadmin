<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Flag,
    AlertTriangle,
    Rocket,
    CheckCircle2,
    Tag,
    X,
  } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';

  const i18n = useTranslation();

  export interface ChartAnnotationItem {
    id: string;
    label: string;
    type?: 'event' | 'threshold' | 'incident' | 'release' | undefined;
    positionPct: number; // 0..100 horizontal percentage
    valueLabel?: string | undefined;
    timestamp?: string | undefined;
    colorTone?: 'primary' | 'success' | 'warning' | 'destructive' | 'info' | undefined;
    description?: string | undefined;
  }

  export interface AnnotationSeriesPoint {
    label: string;
    value: number;
  }

  export interface ChartAnnotationOverlayProps {
    annotations?: ChartAnnotationItem[] | undefined;
    series?: Array<number | AnnotationSeriesPoint> | undefined;
    unit?: string | undefined;
    activeId?: string | null | undefined;
    showLines?: boolean | undefined;
    title?: string | undefined;
    class?: string | undefined;
    onAnnotationClick?: ((item: ChartAnnotationItem) => void) | undefined;
  }

  const DEFAULT_SERIES: AnnotationSeriesPoint[] = [
    { label: 'T-7D', value: 42 },
    { label: 'T-6D', value: 48 },
    { label: 'T-5D', value: 57 },
    { label: 'T-4D', value: 64 },
    { label: 'T-3D', value: 51 },
    { label: 'T-2D', value: 69 },
    { label: 'T-1D', value: 84 },
    { label: 'NOW', value: 96 },
  ];

  const uid = $props.id();

  function createDefaultAnnotations(zh: boolean): ChartAnnotationItem[] {
    if (zh) {
      return [
        {
          id: 'ann-1',
          label: 'v2.4.0 核心版本全量发布',
          type: 'release',
          positionPct: 20,
          valueLabel: 'QPS +35%',
          timestamp: '2026-11-10 14:00',
          colorTone: 'primary',
          description: '发布全新微前端状态总线与游标分页引擎，集群负载平稳。',
        },
        {
          id: 'ann-2',
          label: '华东大区机房瞬态抖动',
          type: 'incident',
          positionPct: 48,
          valueLabel: '延迟 120ms',
          timestamp: '2026-11-11 03:15',
          colorTone: 'destructive',
          description: '运营商骨干网络切换导致 45 秒少量丢包，已触发自动熔断并恢复。',
        },
        {
          id: 'ann-3',
          label: '双十一运营大促高峰开幕',
          type: 'event',
          positionPct: 75,
          valueLabel: '成交 ¥18M',
          timestamp: '2026-11-11 20:00',
          colorTone: 'warning',
          description: '晚间秒杀流量峰值到达预期最高水位，核心交易链条 100% 畅通。',
        },
        {
          id: 'ann-4',
          label: '季度 GMV 目标达成线',
          type: 'threshold',
          positionPct: 92,
          valueLabel: '达成率 102%',
          timestamp: '2026-11-12 09:00',
          colorTone: 'success',
          description: '提前 18 天突破第四季度经营收入预期目标。',
        },
      ];
    }
    return [
      {
        id: 'ann-1',
        label: 'v2.4.0 Core Release',
        type: 'release',
        positionPct: 20,
        valueLabel: 'QPS +35%',
        timestamp: '2026-11-10 14:00',
        colorTone: 'primary',
        description: 'Rolled out state bus and cursor pagination engine with stable cluster load.',
      },
      {
        id: 'ann-2',
        label: 'East Region Network Jitter',
        type: 'incident',
        positionPct: 48,
        valueLabel: '120ms',
        timestamp: '2026-11-11 03:15',
        colorTone: 'destructive',
        description: 'Brief carrier route flap mitigated by automatic circuit breaker.',
      },
      {
        id: 'ann-3',
        label: 'Peak Campaign Traffic',
        type: 'event',
        positionPct: 75,
        valueLabel: '$2.6M GMV',
        timestamp: '2026-11-11 20:00',
        colorTone: 'warning',
        description: 'Evening flash sale reached expected peak with 100% checkout availability.',
      },
      {
        id: 'ann-4',
        label: 'Quarterly GMV Target Reached',
        type: 'threshold',
        positionPct: 92,
        valueLabel: '102% Goal',
        timestamp: '2026-11-12 09:00',
        colorTone: 'success',
        description: 'Crossed quarterly revenue target 18 days ahead of schedule.',
      },
    ];
  }

  let {
    annotations: annotationsProp,
    series = DEFAULT_SERIES,
    unit = '',
    activeId = $bindable<string | null>('ann-3'),
    showLines = true,
    title,
    class: className = '',
    onAnnotationClick,
  }: ChartAnnotationOverlayProps = $props();

  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);
  const annotations = $derived(annotationsProp ?? createDefaultAnnotations(isZh));
  const resolvedTitle = $derived(
    title ?? (isZh ? '业务大事件与异常指标标记层 (Annotation Overlay)' : 'Business Events & Anomaly Annotation Overlay')
  );

  let hoveredPointIdx = $state<number | null>(null);
  let hoveredAnnId = $state<string | null>(null);
  let chartBoxEl = $state<HTMLDivElement | null>(null);
  let measuredWidth = $state(560);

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

  const gradientId = $derived(`ann-area-${uid}`);
  const activeItem = $derived(annotations.find((a) => a.id === activeId) ?? null);

  const normalizedSeries = $derived<AnnotationSeriesPoint[]>(
    series.map((item, idx) =>
      typeof item === 'number'
        ? { label: `T-${Math.max(0, series.length - 1 - idx)}`, value: item }
        : item,
    ),
  );

  const SVG_W = $derived(Math.max(320, measuredWidth));
  const SVG_H = 156;
  const PAD_L = 34;
  const PAD_R = 14;
  const PAD_T = 34;
  const PAD_B = 22;
  const PLOT_W = $derived(SVG_W - PAD_L - PAD_R);
  const PLOT_H = SVG_H - PAD_T - PAD_B;

  const yDomain = $derived.by(() => {
    if (normalizedSeries.length === 0) return { min: 0, max: 100 };
    const vals = normalizedSeries.map((p) => p.value);
    const min = Math.max(0, Math.floor(Math.min(...vals) * 0.8));
    const max = Math.max(...vals, min + 1);
    return { min, max };
  });

  function mapPointX(idx: number, count: number): number {
    if (count <= 1) return PAD_L + PLOT_W / 2;
    return PAD_L + (idx / (count - 1)) * PLOT_W;
  }

  function mapPctX(pct: number): number {
    const clamped = Math.min(100, Math.max(0, pct));
    return PAD_L + (clamped / 100) * PLOT_W;
  }

  function mapPctCssLeft(pct: number): number {
    const clamped = Math.min(100, Math.max(0, pct));
    return ((PAD_L + (clamped / 100) * PLOT_W) / SVG_W) * 100;
  }

  function mapValueY(val: number): number {
    const ratio = (val - yDomain.min) / Math.max(yDomain.max - yDomain.min, 1);
    return PAD_T + PLOT_H * (1 - Math.min(1, Math.max(0, ratio)));
  }

  function interpolateYAtPct(pct: number): number {
    const firstVal = normalizedSeries[0]?.value ?? 0;
    if (normalizedSeries.length === 0) return PAD_T + PLOT_H / 2;
    if (normalizedSeries.length === 1) return mapValueY(firstVal);
    const clamped = Math.min(100, Math.max(0, pct)) / 100;
    const pos = clamped * (normalizedSeries.length - 1);
    const lo = Math.floor(pos);
    const hi = Math.min(normalizedSeries.length - 1, Math.ceil(pos));
    const t = pos - lo;
    const vLo = normalizedSeries[lo]?.value ?? 0;
    const vHi = normalizedSeries[hi]?.value ?? vLo;
    return mapValueY(vLo + (vHi - vLo) * t);
  }

  const plottedSeries = $derived(
    normalizedSeries.map((pt, idx) => ({
      ...pt,
      idx,
      x: mapPointX(idx, normalizedSeries.length),
      y: mapValueY(pt.value),
    })),
  );

  const linePoints = $derived(plottedSeries.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '));
  const areaPath = $derived.by(() => {
    const first = plottedSeries[0];
    const last = plottedSeries[plottedSeries.length - 1];
    if (!first || !last) return '';
    const base = PAD_T + PLOT_H;
    const segs = plottedSeries.map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
    return `M ${first.x.toFixed(1)} ${base} ${segs} L ${last.x.toFixed(1)} ${base} Z`;
  });

  const hoveredPoint = $derived(hoveredPointIdx !== null ? plottedSeries[hoveredPointIdx] ?? null : null);
  const hoveredAnn = $derived(hoveredAnnId ? annotations.find((a) => a.id === hoveredAnnId) ?? null : null);

  function handlePinClick(item: ChartAnnotationItem) {
    activeId = activeId === item.id ? null : item.id;
    onAnnotationClick?.(item);
  }

  function getToneClass(tone?: string) {
    switch (tone) {
      case 'destructive':
        return {
          pin: 'border-destructive bg-destructive/10 text-destructive',
          line: 'var(--destructive)',
          badge: 'bg-destructive/10 text-destructive border-destructive/20',
          icon: AlertTriangle,
        };
      case 'warning':
        return {
          pin: 'border-warning bg-warning/10 text-warning',
          line: 'var(--warning)',
          badge: 'bg-warning/10 text-warning border-warning/20',
          icon: Flag,
        };
      case 'success':
        return {
          pin: 'border-success bg-success/10 text-success',
          line: 'var(--success)',
          badge: 'bg-success/10 text-success border-success/20',
          icon: CheckCircle2,
        };
      default:
        return {
          pin: 'border-primary bg-primary/10 text-primary',
          line: 'var(--primary)',
          badge: 'bg-primary/10 text-primary border-primary/20',
          icon: Rocket,
        };
    }
  }
</script>

<div
  class={cn('w-full rounded-md border border-border bg-card text-foreground shadow-sm flex flex-col p-4 gap-3', className)}
  data-svadmin-component="chart-annotation-overlay"
>
  <div class="flex items-center justify-between gap-2">
    <div class="flex items-center gap-2">
      <Tag class="w-4 h-4 text-primary" />
      <span class="text-xs font-semibold text-foreground tracking-tight">{resolvedTitle}</span>
    </div>
    <span class="text-[10px] text-muted-foreground tabular-nums">
      {isZh ? `已标记 ${annotations.length} 个事件节点` : `${annotations.length} annotations`}
    </span>
  </div>

  <!-- 数据驱动时序图表与事件标注定位覆盖层 -->
  <div class="relative w-full rounded-md border border-border bg-muted/20 overflow-hidden p-2">
    {#if normalizedSeries.length === 0 && annotations.length === 0}
      <div class="flex h-36 items-center justify-center text-xs text-muted-foreground" data-annotation-empty>
        {isZh ? '暂无时序指标与事件标注数据' : 'No time-series metrics or annotations available'}
      </div>
    {:else}
      {#if hoveredPoint}
        <div
          class="absolute right-3 top-2 z-30 rounded border border-border bg-popover px-2 py-1 text-[11px] text-popover-foreground shadow-sm"
          role="status"
          data-annotation-series-tooltip
        >
          <span class="font-medium">{hoveredPoint.label}</span>
          <span class="mx-1 text-muted-foreground">·</span>
          <span class="font-mono tabular-nums font-semibold text-primary">
            {hoveredPoint.value.toLocaleString()}{unit ? ` ${unit}` : ''}
          </span>
        </div>
      {:else if hoveredAnn}
        <div
          class="absolute right-3 top-2 z-30 rounded border border-border bg-popover px-2 py-1 text-[11px] text-popover-foreground shadow-sm"
          role="status"
          data-annotation-hover-tooltip
        >
          <span class="font-medium">{hoveredAnn.label}</span>
          {#if hoveredAnn.valueLabel}
            <span class="ms-1.5 font-mono tabular-nums text-primary">{hoveredAnn.valueLabel}</span>
          {/if}
        </div>
      {/if}

      <div class="relative w-full" bind:this={chartBoxEl}>
        <svg
          class="w-full h-40 overflow-visible"
          viewBox="0 0 {SVG_W} {SVG_H}"
          role="group"
          aria-label={resolvedTitle}
          data-annotation-svg
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="var(--primary)" stop-opacity="0.22" />
              <stop offset="100%" stop-color="var(--primary)" stop-opacity="0.02" />
            </linearGradient>
          </defs>

          <!-- Y Gridlines -->
          {#each [0, 0.5, 1] as ratio (ratio)}
            {@const gy = PAD_T + PLOT_H * ratio}
            {@const gv = Math.round(yDomain.max - (yDomain.max - yDomain.min) * ratio)}
            <line
              x1={PAD_L}
              y1={gy}
              x2={SVG_W - PAD_R}
              y2={gy}
              stroke="var(--border)"
              stroke-dasharray="3,3"
              stroke-width="0.8"
            />
            <text x={PAD_L - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="9">
              {gv}
            </text>
          {/each}

          <!-- Area & Line Series -->
          {#if areaPath}
            <path d={areaPath} fill={`url(#${gradientId})`} />
          {/if}
          {#if linePoints}
            <polyline
              fill="none"
              stroke="var(--primary)"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              points={linePoints}
              data-annotation-series-line
            />
          {/if}

          <!-- Annotation Vertical Marker Lines & Curve-Snapped Nodes -->
          {#each annotations as ann (ann.id)}
            {@const tone = getToneClass(ann.colorTone)}
            {@const ax = mapPctX(ann.positionPct)}
            {@const ay = interpolateYAtPct(ann.positionPct)}
            {@const isSelected = ann.id === activeId}
            {#if showLines}
              <line
                x1={ax}
                y1={PAD_T - 4}
                x2={ax}
                y2={PAD_T + PLOT_H}
                stroke={tone.line}
                stroke-opacity={isSelected ? 0.9 : 0.45}
                stroke-dasharray="3,2"
                stroke-width={isSelected ? 1.5 : 1}
              />
            {/if}
            <circle
              cx={ax}
              cy={ay}
              r={isSelected ? 5 : 3.5}
              fill={tone.line}
              stroke="var(--card)"
              stroke-width="1.5"
            />
          {/each}

          <!-- Series Interactive Points & X-Axis Labels -->
          {#each plottedSeries as pt (pt.label + '-' + pt.idx)}
            <g
              role="button"
              tabindex="0"
              aria-label={`${pt.label}: ${pt.value}`}
              class="cursor-pointer outline-none"
              onmouseenter={() => { hoveredPointIdx = pt.idx; }}
              onmouseleave={() => { hoveredPointIdx = null; }}
              onfocus={() => { hoveredPointIdx = pt.idx; }}
              onblur={() => { hoveredPointIdx = null; }}
            >
              <circle cx={pt.x} cy={pt.y} r="8" fill="transparent" />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredPointIdx === pt.idx ? 3.8 : 2.2}
                fill="var(--primary)"
                stroke="var(--card)"
                stroke-width="1"
              />
            </g>
            {#if pt.idx === 0 || pt.idx === plottedSeries.length - 1 || pt.idx % 2 === 0}
              <text
                x={pt.x}
                y={SVG_H - 4}
                text-anchor={pt.idx === 0 ? 'start' : pt.idx === plottedSeries.length - 1 ? 'end' : 'middle'}
                fill="var(--muted-foreground)"
                font-size="9"
              >
                {pt.label}
              </text>
            {/if}
          {/each}
        </svg>

        <!-- 浮动定位图钉按钮 -->
        {#each annotations as ann (ann.id)}
          {@const tone = getToneClass(ann.colorTone)}
          {@const ToneIcon = tone.icon}
          {@const isSelected = ann.id === activeId}
          <button
            type="button"
            class={cn(
              'absolute top-1 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-lg border shadow-xs transition-all duration-150 z-10 text-[10px] font-medium bg-card/95 backdrop-blur-xs cursor-pointer',
              tone.pin,
              isSelected ? 'ring-2 ring-primary scale-105 z-20' : 'hover:scale-105',
            )}
            style="left: {mapPctCssLeft(ann.positionPct).toFixed(2)}%;"
            onclick={() => handlePinClick(ann)}
            onmouseenter={() => { hoveredAnnId = ann.id; }}
            onmouseleave={() => { hoveredAnnId = null; }}
          >
            <ToneIcon class="w-3 h-3 shrink-0" />
            <span class="truncate max-w-[84px]">{ann.label}</span>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <!-- 选中事件卡片详情 -->
  {#if activeItem}
    {@const activeTone = getToneClass(activeItem.colorTone)}
    {@const ActiveIcon = activeTone.icon}
    <div class="p-3 rounded-md border border-border bg-muted/10 flex items-start justify-between gap-3">
      <div class="flex items-start gap-2.5">
        <div class={cn('flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 mt-0.5', activeTone.pin)}>
          <ActiveIcon class="w-3.5 h-3.5" />
        </div>
        <div class="flex flex-col">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-xs font-semibold text-foreground">{activeItem.label}</span>
            {#if activeItem.valueLabel}
              <span class={cn('text-[10px] px-1.5 py-0.5 rounded border font-medium font-mono tabular-nums', activeTone.badge)}>
                {activeItem.valueLabel}
              </span>
            {/if}
            {#if activeItem.timestamp}
              <span class="text-[10px] text-muted-foreground font-mono tabular-nums">
                {activeItem.timestamp}
              </span>
            {/if}
          </div>
          {#if activeItem.description}
            <p class="text-[11px] text-muted-foreground mt-1 leading-relaxed">
              {activeItem.description}
            </p>
          {/if}
        </div>
      </div>

      <button
        type="button"
        aria-label={isZh ? '关闭标注详情' : 'Close annotation details'}
        class="text-muted-foreground hover:text-foreground p-1 rounded-md cursor-pointer"
        onclick={() => (activeId = null)}
      >
        <X class="w-3.5 h-3.5" />
      </button>
    </div>
  {/if}
</div>
