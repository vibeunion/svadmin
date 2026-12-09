<script lang="ts">
  import PieChart from './PieChart.svelte';

  interface Slice {
    label: string;
    value: number;
    color: string;
  }

  interface Props {
    data: Slice[];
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
    locale?: string;
    onSelect?: (slice: Slice, index: number) => void;
    class?: string;
  }

  let {
    data,
    size = 200,
    donut = 0.65,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'donut-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();
</script>

<PieChart
  {data}
  {size}
  {donut}
  {showTooltip}
  {showLegend}
  {showExport}
  {exportFilename}
  {loading}
  {error}
  {emptyText}
  {locale}
  {onSelect}
  componentName="DonutChart"
  class={className}
/>
