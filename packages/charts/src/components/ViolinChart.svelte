<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface ViolinGroupDatum {
    label: string;
    values: number[];
    color?: string;
  }

  interface Props {
    data?: ViolinGroupDatum[];
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    empty?: boolean;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    class?: string;
  }

  let {
    data = [],
    height = 240,
    locale,
    dir,
    showTooltip = true,
    showExport = false,
    exportFilename = 'violin-chart',
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let hoveredIdx = $state<number | null>(null);
  let pointerY = $state(20);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const msg = $derived(chartMessages(locale));
  const pad = $derived({ top: 18, right: isRtl ? 40 : 16, bottom: 28, left: isRtl ? 16 : 40 });
  const iw = $derived(Math.max(40, measuredWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));

  function quantile(sorted: readonly number[], q: number): number {
    if (sorted.length === 0) return 0;
    const pos = (sorted.length - 1) * q;
    const base = Math.floor(pos);
    const rest = pos - base;
    const a = sorted[base] ?? 0;
    const b = sorted[base + 1];
    return b === undefined ? a : a + rest * (b - a);
  }

  const allValues = $derived(data.flatMap((g) => g.values));
  const globalMin = $derived(allValues.length ? Math.min(...allValues) : 0);
  const globalMax = $derived(allValues.length ? Math.max(...allValues) : 100);
  const span = $derived(Math.max(1e-6, globalMax - globalMin));
  const py = (val: number) => pad.top + ih - ((val - globalMin) / span) * ih;
  const colW = $derived(data.length ? iw / data.length : iw);

  const profiles = $derived.by(() =>
    data.map((group, idx) => {
      const sorted = [...group.values].sort((a, b) => a - b);
      const q1 = quantile(sorted, 0.25);
      const med = quantile(sorted, 0.5);
      const q3 = quantile(sorted, 0.75);
      const bw = Math.max(span / 8, 1e-3);
      const samples = Array.from({ length: 15 }, (_, sIdx) => {
        const yVal = globalMin + (span * sIdx) / 14;
        const density = sorted.reduce((acc, v) => {
          const u = (yVal - v) / bw;
          return acc + Math.exp(-0.5 * u * u);
        }, 0) / Math.max(1, sorted.length);
        return { yVal, density };
      });
      const maxD = Math.max(1e-6, ...samples.map((s) => s.density));
      const ratio = (idx + 0.5) / Math.max(1, data.length);
      const cx = mapCartesianX(ratio, pad.left, iw, isRtl);
      const halfMax = Math.max(8, colW * 0.34);
      const rightPts = samples.map((s) => `${(cx + (s.density / maxD) * halfMax).toFixed(1)},${py(s.yVal).toFixed(1)}`);
      const leftPts = [...samples].reverse().map((s) => `${(cx - (s.density / maxD) * halfMax).toFixed(1)},${py(s.yVal).toFixed(1)}`);
      return {
        label: group.label,
        color: group.color ?? CHART_PALETTE[idx % CHART_PALETTE.length],
        cx,
        q1,
        med,
        q3,
        polygon: [...rightPts, ...leftPts].join(' '),
      };
    }),
  );

  const hovered = $derived(showTooltip && hoveredIdx !== null ? (profiles[hoveredIdx] ?? null) : null);
  const exportColumns = $derived([msg.category, 'Q1', msg.median, 'Q3']);
  const exportRows = $derived(profiles.map((p) => [p.label, Number(p.q1.toFixed(2)), Number(p.med.toFixed(2)), Number(p.q3.toFixed(2))]));
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="ViolinChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || empty || data.length === 0}
    <ChartStatusState {loading} {error} empty={empty || data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="mb-1 flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg
      viewBox={`0 0 ${measuredWidth} ${height}`}
      class="h-auto w-full"
      role="img"
      aria-label="Violin density chart"
      onpointermove={(e) => {
        if (!containerEl) return;
        pointerY = e.clientY - containerEl.getBoundingClientRect().top;
      }}
    >
      {#each profiles as p, i (p.label + i)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g onmouseenter={() => { hoveredIdx = i; }} onmouseleave={() => { hoveredIdx = null; }}>
          <polygon points={p.polygon} fill={p.color} fill-opacity="0.28" stroke={p.color} stroke-width="1.5" />
          <line x1={p.cx} y1={py(p.q3)} x2={p.cx} y2={py(p.q1)} stroke="var(--foreground)" stroke-width="3" stroke-linecap="round" />
          <circle cx={p.cx} cy={py(p.med)} r="3" fill="var(--background)" stroke="var(--foreground)" stroke-width="1.5" />
          <text x={p.cx} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{p.label}</text>
        </g>
      {/each}
    </svg>
    {#if hovered}
      <ChartInteractiveOverlay
        visible
        x={hovered.cx}
        y={pointerY}
        containerWidth={measuredWidth}
        containerHeight={height}
        rtl={isRtl}
        title={hovered.label}
        items={[
          { name: 'Q3', value: formatChartNumberLocale(hovered.q3, locale), color: hovered.color },
          { name: msg.median, value: formatChartNumberLocale(hovered.med, locale), color: hovered.color },
          { name: 'Q1', value: formatChartNumberLocale(hovered.q1, locale), color: hovered.color },
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
