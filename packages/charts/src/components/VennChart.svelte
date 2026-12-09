<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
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
    locale?: string;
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
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(420);
  let hiddenKeys = $state<Set<string>>(new Set());
  let hovered = $state<{ label: string; size: number; color: string; x: number; y: number } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
  });

  const primarySets = $derived(sets.filter((s) => s.sets.length === 1 && !hiddenKeys.has(s.sets[0] ?? '')));
  const allSingleSets = $derived(sets.filter((s) => s.sets.length === 1));
  const intersections = $derived(
    sets.filter((s) => s.sets.length > 1 && s.sets.every((id) => !hiddenKeys.has(id))),
  );

  const width = $derived(measuredWidth);
  const cx = $derived(width / 2);
  const cy = $derived(height / 2);
  const maxSetSize = $derived(Math.max(1, ...primarySets.map((s) => s.size)));
  const maxR = $derived(Math.max(36, Math.min(width * 0.25, height * 0.38)));

  const positionedCircles = $derived.by(() => {
    const count = primarySets.length;
    if (count === 0) return [];
    const spread = maxR * (count === 2 ? 0.65 : 0.62);
    return primarySets.map((s, idx) => {
      const r = maxR * (0.55 + 0.45 * Math.sqrt(Math.max(0, s.size) / maxSetSize));
      const angle = count === 1 ? 0 : count === 2 ? idx * Math.PI : -Math.PI / 2 + (idx * Math.PI * 2) / count;
      const x = count === 1 ? cx : cx + Math.cos(angle) * spread;
      const y = count === 1 ? cy : cy + Math.sin(angle) * spread * (count === 2 ? 0 : 0.85);
      const color = s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--chart-1)';
      return {
        datum: s,
        id: s.sets[0] ?? `S${idx}`,
        label: s.label ?? s.sets[0] ?? '',
        size: s.size,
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
          size: item.size,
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

  const exportColumns = $derived([msg.series, msg.value]);
  const exportRows = $derived(
    sets
      .filter((s) => s.sets.every((id) => !hiddenKeys.has(id)))
      .map((s) => [s.label ?? s.sets.join(' ∩ '), s.size]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="VennChart">
  {#if loading || error || sets.length === 0}
    <ChartStatusState {loading} {error} empty={sets.length === 0} {emptyText} {locale} {height} />
  {:else}
    {#if (showLegend && allSingleSets.length > 1) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && allSingleSets.length > 1}
          <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
            {#each allSingleSets as item, idx (item.sets[0] ?? idx)}
              {@const id = item.sets[0] ?? ''}
              {@const hidden = hiddenKeys.has(id)}
              <button
                type="button"
                aria-pressed={!hidden}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSet(id)}
              >
                <span class="h-2.5 w-2.5 rounded-full" style:background-color={item.color ?? CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
                <span>{item.label ?? id}</span>
              </button>
            {/each}
          </div>
        {:else}
          <span></span>
        {/if}
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <svg viewBox={`0 0 ${width} ${height}`} class="h-auto w-full" role="img" aria-label="Venn diagram">
      {#each positionedCircles as circle (circle.id)}
        <circle
          cx={circle.x}
          cy={circle.y}
          r={circle.r}
          fill={circle.color}
          fill-opacity="0.32"
          stroke={circle.color}
          stroke-width="2"
          role="button"
          tabindex="0"
          aria-label={`${circle.label}: ${formatChartNumberLocale(circle.size, locale)}`}
          class="cursor-pointer transition-opacity hover:fill-opacity-45"
          onmouseenter={() => { hovered = { label: circle.label, size: circle.size, color: circle.color, x: circle.x, y: circle.y }; }}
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

      {#each positionedOverlaps as overlap (overlap.label)}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g
          class="cursor-pointer"
          onmouseenter={() => { hovered = { label: overlap.label, size: overlap.size, color: overlap.color, x: overlap.x, y: overlap.y }; }}
          onmouseleave={() => { hovered = null; }}
          onclick={() => onSelect?.(overlap.datum)}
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
        title={hovered.label}
        items={[{ name: msg.count, value: hovered.size, color: hovered.color }]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
