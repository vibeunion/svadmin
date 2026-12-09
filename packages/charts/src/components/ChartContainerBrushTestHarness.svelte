<script lang="ts">
  import ChartContainer from './ChartContainer.svelte';
  import LineChart from './LineChart.svelte';
  import type { ChartConfig } from './chart-config.js';

  interface Props {
    config: ChartConfig;
    data: Array<{ label: string; value: number }>;
    innerSlider?: boolean;
  }

  let { config, data, innerSlider = true }: Props = $props();
</script>

<ChartContainer {config} {data} title="Brush Dedup" showBrush brushRange={[0, data.length - 1]} bordered>
  <LineChart {data} slider={innerSlider} height={220} />
</ChartContainer>
