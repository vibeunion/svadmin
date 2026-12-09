<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { timeDay, timeMonth, timeSunday } from './chart-scales.js';

  export interface CalendarHeatmapDatum {
    date: string;
    value: number;
  }

  let {
    data = [],
    config: configProp,
    weeks = 12,
    startDate,
    endDate,
    showEmptyDays = false,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'calendar-heatmap',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    data?: CalendarHeatmapDatum[];
    config?: ChartConfig;
    weeks?: number;
    startDate?: string | Date;
    endDate?: string | Date;
    showEmptyDays?: boolean;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (datum: CalendarHeatmapDatum) => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const primaryColor = $derived(resolveChartSeriesColor(config, 'value', 0));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredDatum = $state<CalendarHeatmapDatum | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 100, y: 20 });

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

  function parseCalendarDate(input: string | Date): Date | null {
    if (input instanceof Date) {
      return Number.isFinite(input.getTime())
        ? new Date(input.getFullYear(), input.getMonth(), input.getDate())
        : null;
    }
    const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(input.trim());
    if (isoMatch) {
      const y = Number(isoMatch[1]);
      const m = Number(isoMatch[2]) - 1;
      const d = Number(isoMatch[3]);
      return new Date(y, m, d);
    }
    const parsed = new Date(input);
    return Number.isFinite(parsed.getTime())
      ? new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate())
      : null;
  }

  function formatIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  const parsedData = $derived.by(() => {
    const entries: Array<{ datum: CalendarHeatmapDatum; parsed: Date; iso: string }> = [];
    for (const d of data) {
      const parsed = parseCalendarDate(d.date);
      if (parsed) entries.push({ datum: d, parsed, iso: formatIsoDate(parsed) });
    }
    entries.sort((a, b) => a.parsed.getTime() - b.parsed.getTime());
    return entries;
  });

  const calendarBounds = $derived.by(() => {
    const explicitStart = startDate ? parseCalendarDate(startDate) : null;
    const explicitEnd = endDate ? parseCalendarDate(endDate) : null;
    const first = parsedData[0]?.parsed ?? new Date();
    const last = parsedData[parsedData.length - 1]?.parsed ?? first;
    const rangeStart = explicitStart ?? first;
    const rangeEnd = explicitEnd ?? last;
    const lo = rangeStart.getTime() <= rangeEnd.getTime() ? rangeStart : rangeEnd;
    const hi = rangeStart.getTime() <= rangeEnd.getTime() ? rangeEnd : rangeStart;
    const weekStart = timeSunday.floor(lo);
    const totalWeeks = Math.max(1, timeSunday.count(weekStart, hi) + 1);
    return { lo, hi, weekStart, totalWeeks };
  });

  const gap = 3;
  const topPad = 16;
  const leftPad = 6;
  const cols = $derived(Math.max(weeks, calendarBounds.totalWeeks));
  const cell = $derived(
    measuredWidth > 0 ? Math.max(10, Math.min(18, Math.floor((measuredWidth - leftPad - 8) / Math.max(1, cols)) - gap)) : 14,
  );
  const maxVal = $derived(Math.max(1, ...data.map((d) => d.value)));

  const grid = $derived.by(() => {
    const { lo, hi, weekStart } = calendarBounds;
    if (!showEmptyDays) {
      return parsedData.map((entry) => ({
        ...entry.datum,
        col: Math.max(0, timeSunday.count(weekStart, entry.parsed)),
        row: entry.parsed.getDay(),
        opacity: entry.datum.value <= 0 ? 0.08 : 0.15 + (entry.datum.value / maxVal) * 0.85,
        empty: false,
      }));
    }
    const byIso = new Map(parsedData.map((entry) => [entry.iso, entry.datum]));
    return timeDay.range(lo, timeDay.offset(hi, 1)).map((day) => {
      const iso = formatIsoDate(day);
      const found = byIso.get(iso);
      const value = found?.value ?? 0;
      return {
        date: found?.date ?? iso,
        value,
        col: Math.max(0, timeSunday.count(weekStart, day)),
        row: day.getDay(),
        opacity: found && value > 0 ? 0.15 + (value / maxVal) * 0.85 : 0.08,
        empty: !found,
      };
    });
  });

  const monthLabels = $derived.by(() => {
    if (parsedData.length === 0) return [] as Array<{ label: string; col: number }>;
    const { lo, hi, weekStart } = calendarBounds;
    const fmt = new Intl.DateTimeFormat(locale ?? 'en-US', { month: 'short' });
    const months = timeMonth.range(timeMonth.floor(lo), timeDay.offset(hi, 1));
    const seenCols = new Set<number>();
    const items: Array<{ label: string; col: number }> = [];
    for (const mDate of months) {
      const col = Math.max(0, timeSunday.count(weekStart, mDate.getTime() < lo.getTime() ? lo : mDate));
      if (seenCols.has(col)) continue;
      seenCols.add(col);
      items.push({ label: fmt.format(mDate), col });
    }
    return items;
  });

  const svgW = $derived(Math.max(120, leftPad + cols * (cell + gap) + 8));
  const svgH = $derived(topPad + 7 * (cell + gap) + 8);
  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(grid.filter((d) => !d.empty).map((d) => [d.date, d.value]));
</script>

<div bind:this={containerEl} class="relative w-full overflow-x-auto {className}" data-svadmin-component="CalendarHeatmapChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} height={svgH} />
  {:else}
    {#if showExport && data.length > 0}
      <div class="mb-2 flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg
      width={svgW}
      height={svgH}
      viewBox={`0 0 ${svgW} ${svgH}`}
      class="max-w-full"
      role="img"
      aria-label="Calendar heatmap chart"
      onpointermove={(e) => {
        if (!containerEl) return;
        const rect = containerEl.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#each monthLabels as m (m.label + m.col)}
        {@const visualCol = isRtl ? Math.max(0, cols - 1 - m.col) : m.col}
        <text
          x={leftPad + visualCol * (cell + gap)}
          y={11}
          fill="var(--muted-foreground)"
          font-size="9"
          data-calendar-month={m.label}
        >
          {m.label}
        </text>
      {/each}
      {#each grid as d (`${d.date}-${d.col}-${d.row}`)}
        {@const visualCol = isRtl ? Math.max(0, cols - 1 - d.col) : d.col}
        <rect
          x={leftPad + visualCol * (cell + gap)}
          y={topPad + d.row * (cell + gap)}
          width={cell}
          height={cell}
          rx="2"
          fill={primaryColor}
          fill-opacity={d.opacity}
          stroke={hoveredDatum?.date === d.date ? 'var(--foreground)' : 'none'}
          stroke-width="1"
          data-date={d.date}
          data-col={d.col}
          data-row={d.row}
          role="button"
          tabindex="0"
          aria-label={`${d.date}: ${d.value}`}
          class="cursor-pointer"
          onmouseenter={() => (hoveredDatum = d)}
          onmouseleave={() => (hoveredDatum = null)}
          onclick={() => onSelect?.(d)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(d);
            }
          }}
        >
          <title>{d.date}: {d.value}</title>
        </rect>
      {/each}
    </svg>
    {#if showTooltip && hoveredDatum}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={svgW}
        containerHeight={svgH}
        rtl={isRtl}
        {config}
        title={hoveredDatum.date}
        items={[
          { name: msg.value, dataKey: 'value', value: formatChartNumberLocale(hoveredDatum.value, locale), color: primaryColor },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend && data.length > 0}
      <div class="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground" data-chart-legend>
        <span>{msg.less}</span>
        {#each [0.15, 0.35, 0.55, 0.8, 1] as level (level)}
          <span class="h-2.5 w-2.5 rounded-sm" style:background-color={primaryColor} style:opacity={level}></span>
        {/each}
        <span>{msg.more}</span>
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
