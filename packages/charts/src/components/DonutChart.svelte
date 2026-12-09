<script lang="ts">
  import PieChart from './PieChart.svelte';
  import type { ChartConfig } from './chart-config.js';
  import type { ChartDir } from './chart-core-helpers.js';

  interface Slice {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Slice[];
    config?: ChartConfig | undefined;
    size?: number;
    /** Hole ratio; 0 renders a full pie. */
    donut?: number;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir | undefined;
    onSelect?: (slice: Slice, index: number) => void;
    class?: string;
  }

  let {
    data,
    config,
    size = 200,
    donut = 0.65,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'donut-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();
</script>

<PieChart
  {data}
  {config}
  {size}
  {donut}
  {showTooltip}
  {showLegend}
  {showExport}
  {exportFilename}
  {loading}
  {error}
  {emptyText}
  {onretry}
  {locale}
  {dir}
  {onSelect}
  componentName="DonutChart"
  class={className}
/>
