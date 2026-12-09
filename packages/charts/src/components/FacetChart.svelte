<script lang="ts">
  import BarChart from './BarChart.svelte';
  import LineChart from './LineChart.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages } from './chart-i18n.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { computeLinearDomain } from './chart-scales.js';

  export interface FacetPanelDatum {
    facet: string;
    points: Array<{ label: string; value: number }>;
  }

  interface Props {
    data?: FacetPanelDatum[];
    type?: 'line' | 'bar';
    columns?: 1 | 2 | 3 | 4;
    height?: number;
    shareY?: boolean;
    locale?: string;
    dir?: ChartDir;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    class?: string;
  }

  let {
    data = [],
    type = 'bar',
    columns = 2,
    height = 170,
    shareY = true,
    locale,
    dir,
    showExport = false,
    exportFilename = 'facet-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);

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

  const sharedYDomain = $derived.by<[number, number] | undefined>(() => {
    if (!shareY || data.length === 0) return undefined;
    const allValues = data.flatMap((panel) => panel.points.map((pt) => pt.value));
    return computeLinearDomain(allValues, { includeZero: true, niceCount: 5 });
  });

  const responsiveCols = $derived.by(() => {
    if (measuredWidth > 0 && measuredWidth < 460) return 1;
    if (measuredWidth > 0 && measuredWidth < 760) return Math.min(2, columns);
    return columns;
  });

  const gridColsClass = $derived(
    responsiveCols === 1
      ? 'grid-cols-1'
      : responsiveCols === 3
        ? 'grid-cols-1 md:grid-cols-3'
        : responsiveCols === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : 'grid-cols-1 md:grid-cols-2',
  );

  const exportColumns = $derived([msg.series, msg.category, msg.value]);
  const exportRows = $derived(
    data.flatMap((panel) => panel.points.map((pt) => [panel.facet, pt.label, pt.value])),
  );
</script>

<div
  bind:this={containerEl}
  class="w-full space-y-2 {className}"
  data-svadmin-component="FacetChart"
  data-share-y={shareY ? 'true' : 'false'}
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <div class="grid gap-3 {gridColsClass}">
      {#each data as panel (panel.facet)}
        <div class="space-y-2 rounded-md border border-border bg-card p-3" data-facet-panel={panel.facet}>
          <h4 class="text-xs font-semibold text-foreground">{panel.facet}</h4>
          {#if type === 'line'}
            <LineChart data={panel.points} {height} yDomain={sharedYDomain} {locale} {dir} showLegend={false} slider={false} />
          {:else}
            <BarChart data={panel.points} {height} yDomain={sharedYDomain} {locale} {dir} showLegend={false} slider={false} />
          {/if}
        </div>
      {/each}
    </div>
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
