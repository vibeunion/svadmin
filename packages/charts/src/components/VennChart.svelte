<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface VennSetDatum {
    sets: string[];
    label?: string;
    size: number;
    color?: string;
  }

  interface Props {
    sets?: VennSetDatum[];
    height?: number;
    showLabels?: boolean;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (item: VennSetDatum) => void;
    class?: string;
  }

  let {
    sets = [],
    height = 260,
    showLabels = true,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'venn-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(420);
  let isRtl = $state(false);
  let hiddenKeys = $state<Set<string>>(new Set());
  let hovered = $state<{ id?: string; label: string; size: number; color: string; x: number; y: number } | null>(null);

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

  function safeSize(size: number): number {
    return Number.isFinite(size) ? Math.max(0, size) : 0;
  }

  const primarySets = $derived(sets.filter((s) => s.sets.length === 1 && !hiddenKeys.has(s.sets[0] ?? '')));
  const allSingleSets = $derived(sets.filter((s) => s.sets.length === 1));
  const intersections = $derived(
    sets.filter((s) => s.sets.length > 1 && s.sets.every((id) => !hiddenKeys.has(id))),
  );

  const width = $derived(measuredWidth);
  const cx = $derived(width / 2);
  const cy = $derived(height / 2);
  const maxSetSize = $derived(Math.max(1, ...primarySets.map((s) => safeSize(s.size))));
  const maxR = $derived(Math.max(36, Math.min(width * 0.25, height * 0.38)));

  const positionedCircles = $derived.by(() => {
    const count = primarySets.length;
    if (count === 0) return [];
    const spread = maxR * (count === 2 ? 0.65 : 0.62);
    return primarySets.map((s, idx) => {
      const val = safeSize(s.size);
      const r = maxR * (0.55 + 0.45 * Math.sqrt(val / maxSetSize));
      // 2 个集合时默认从左到右排列（RTL 下镜像），3+ 个集合按极角均匀分布
      const twoSetAngle = isRtl ? (idx === 0 ? 0 : Math.PI) : (idx === 0 ? Math.PI : 0);
      const angle = count === 1 ? 0 : count === 2 ? twoSetAngle : -Math.PI / 2 + (idx * Math.PI * 2) / count;
      const x = count === 1 ? cx : cx + Math.cos(angle) * spread;
      const y = count === 1 ? cy : cy + Math.sin(angle) * spread * (count === 2 ? 0 : 0.85);
      const color = s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--chart-1)';
      return {
        datum: s,
        id: s.sets[0] ?? `S${idx}`,
        label: s.label ?? s.sets[0] ?? '',
        size: val,
        x,
        y,
        r,
        color,
      };
    });
  });

  const positionedOverlaps = $derived.by(() => {
    const map = new Map(positionedCircles.map((c) => [c.id, c]));
    return intersections
      .map((item) => {
        const members = item.sets.map((id) => map.get(id)).filter((m): m is NonNullable<typeof m> => Boolean(m));
        if (members.length < 2) return null;
        const avgX = members.reduce((s, m) => s + m.x, 0) / members.length;
        const avgY = members.reduce((s, m) => s + m.y, 0) / members.length;
        return {
          datum: item,
          label: item.label ?? item.sets.join(' ∩ '),
          size: safeSize(item.size),
          x: avgX,
          y: avgY,
          color: item.color ?? 'var(--foreground)',
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  });

  function toggleSet(id: string): void {
    const next = new Set(hiddenKeys);
    if (next.has(id)) next.delete(id);
    else if (primarySets.length > 1) next.add(id);
    hiddenKeys = next;
  }

  const legendItems = $derived(
    allSingleSets.map((item, idx) => ({
      dataKey: item.sets[0] ?? `S${idx}`,
      value: item.label ?? item.sets[0] ?? `S${idx}`,
      color: item.color ?? CHART_PALETTE[idx % CHART_PALETTE.length],
    })),
  );

  const exportColumns = $derived([msg.series, msg.value]);
  const exportRows = $derived(
    sets
      .filter((s) => s.sets.every((id) => !hiddenKeys.has(id)))
      .map((s) => [s.label ?? s.sets.join(' ∩ '), safeSize(s.size)]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="VennChart" {dir}>
  {#if loading || error || sets.length === 0}
    <ChartStatusState {loading} {error} empty={sets.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if (showLegend && allSingleSets.length > 1) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && allSingleSets.length > 1}
          <ChartLegendContent
            payload={legendItems}
            hiddenKeys={hiddenKeys}
            onToggle={toggleSet}
            {locale}
            {dir}
          />
        {:else}
          <span></span>
        {/if}
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <svg viewBox={`0 0 ${width} ${height}`} class="h-auto w-full" role="img" aria-label="Venn diagram">
      {#each positionedCircles as circle, idx (circle.id + '-' + idx)}
        <circle
          cx={circle.x}
          cy={circle.y}
          r={circle.r}
          fill={circle.color}
          fill-opacity={hovered?.id === circle.id ? '0.46' : '0.32'}
          stroke={circle.color}
          stroke-width="2"
          role="button"
          tabindex="0"
          aria-label={`${circle.label}: ${formatChartNumberLocale(circle.size, locale)}`}
          class="cursor-pointer transition-opacity"
          onmouseenter={() => { hovered = { id: circle.id, label: circle.label, size: circle.size, color: circle.color, x: circle.x, y: circle.y }; }}
          onmouseleave={() => { hovered = null; }}
          onclick={() => onSelect?.(circle.datum)}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(circle.datum); } }}
        >
          <title>{circle.label}: {formatChartNumberLocale(circle.size, locale)}</title>
        </circle>
        {#if showLabels}
          <text
            x={circle.x}
            y={circle.y - (positionedCircles.length === 3 ? circle.r * 0.25 : 6)}
            text-anchor="middle"
            fill="var(--foreground)"
            font-size="11"
            font-weight="600"
            pointer-events="none"
          >
            {circle.label}
          </text>
          <text
            x={circle.x}
            y={circle.y - (positionedCircles.length === 3 ? circle.r * 0.25 : 6) + 14}
            text-anchor="middle"
            fill="var(--muted-foreground)"
            font-size="10"
            pointer-events="none"
          >
            {formatChartNumberLocale(circle.size, locale)}
          </text>
        {/if}
      {/each}

      {#each positionedOverlaps as overlap, idx (overlap.label + '-' + idx)}
        <g
          role="button"
          tabindex="0"
          aria-label={`${overlap.label}: ${formatChartNumberLocale(overlap.size, locale)}`}
          class="cursor-pointer"
          onmouseenter={() => { hovered = { label: overlap.label, size: overlap.size, color: overlap.color, x: overlap.x, y: overlap.y }; }}
          onmouseleave={() => { hovered = null; }}
          onclick={() => onSelect?.(overlap.datum)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(overlap.datum);
            }
          }}
        >
          <circle cx={overlap.x} cy={overlap.y} r="14" fill="var(--card)" fill-opacity="0.85" stroke="var(--border)" />
          <text x={overlap.x} y={overlap.y + 3} text-anchor="middle" fill="var(--foreground)" font-size="10" font-weight="600">
            {formatChartNumberLocale(overlap.size, locale, 'compact')}
          </text>
          <title>{overlap.label}: {formatChartNumberLocale(overlap.size, locale)}</title>
        </g>
      {/each}
    </svg>

    {#if showTooltip && hovered}
      <ChartInteractiveOverlay
        visible
        x={hovered.x}
        y={hovered.y}
        containerWidth={width}
        rtl={isRtl}
        title={hovered.label}
        items={[{ name: msg.count, value: hovered.size, color: hovered.color }]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
