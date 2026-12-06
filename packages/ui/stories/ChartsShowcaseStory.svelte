<script lang="ts">
  import AreaChart from '../src/components/charts/AreaChart.svelte';
  import BarChart from '../src/components/charts/BarChart.svelte';
  import ChartContainer from '../src/components/content/ChartContainer.svelte';
  import DonutChart from '../src/components/charts/DonutChart.svelte';
  import FunnelChart from '../src/components/charts/FunnelChart.svelte';
  import GaugeChart from '../src/components/charts/GaugeChart.svelte';
  import HeatmapChart from '../src/components/charts/HeatmapChart.svelte';
  import LineChart from '../src/components/charts/LineChart.svelte';
  import PieChart from '../src/components/charts/PieChart.svelte';
  import RadarChart from '../src/components/charts/RadarChart.svelte';
  import RoseChart from '../src/components/charts/RoseChart.svelte';
  import ScatterChart from '../src/components/charts/ScatterChart.svelte';
  import WaterfallChart from '../src/components/charts/WaterfallChart.svelte';

  let { kind = 'cartesian' }: { kind?: 'cartesian' | 'radial' | 'analytical' } = $props();

  const barSeries = [
    { name: 'Orders', data: [42, 68, 84] },
    { name: 'Renewals', data: [24, 36, 52] },
  ];
  const lineSeries = [
    { name: 'RPS', data: [120, 165, 148] },
  ];
  const slices = [
    { label: 'Direct', value: 54, color: '#165DFF' },
    { label: 'Organic', value: 32, color: '#14C9C9' },
    { label: 'Partner', value: 14, color: '#FF7D00' },
  ];
  const funnelData = [
    { label: 'Visit', value: 1000 },
    { label: 'Trial', value: 420 },
    { label: 'Paid', value: 160 },
  ];
</script>

{#if kind === 'cartesian'}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-cartesian">
    <ChartContainer title="Quarterly Bar Chart" data={[{ label: 'Q1', value: 42 }, { label: 'Q2', value: 68 }, { label: 'Q3', value: 84 }]} showExportPng>
      <BarChart series={barSeries} categories={['Q1', 'Q2', 'Q3']} height={200} stacked showLegend showTooltip />
    </ChartContainer>
    <ChartContainer title="Throughput Area & Line" data={[{ label: '09:00', value: 120 }, { label: '10:00', value: 165 }, { label: '11:00', value: 148 }]}>
      <div class="space-y-3">
        <LineChart series={lineSeries} categories={['09:00', '10:00', '11:00']} height={140} smooth showTooltip />
        <AreaChart series={lineSeries} categories={['09:00', '10:00', '11:00']} height={140} smooth showTooltip />
      </div>
    </ChartContainer>
  </div>
{:else if kind === 'radial'}
  <div class="flex flex-wrap items-center gap-6" data-story="charts-radial">
    <PieChart data={slices} size={180} showTooltip />
    <DonutChart data={slices} size={180} showTooltip />
    <GaugeChart value={78} max={100} unit="%" label="SLA" size="sm" />
    <RoseChart data={slices} size={180} showLegend showTooltip />
  </div>
{:else}
  <div class="flex flex-wrap items-start gap-6" data-story="charts-analytical">
    <FunnelChart data={funnelData} width={280} showTooltip />
    <RadarChart
      indicators={[{ name: 'Speed', max: 100 }, { name: 'Scale', max: 100 }, { name: 'Uptime', max: 100 }]}
      series={[{ name: 'Core', values: [88, 76, 95] }]}
      size={220}
      showTooltip
    />
    <HeatmapChart
      data={[{ x: 'Mon', y: 'AM', value: 12 }, { x: 'Tue', y: 'AM', value: 28 }, { x: 'Mon', y: 'PM', value: 19 }, { x: 'Tue', y: 'PM', value: 35 }]}
      showTooltip
    />
    <ScatterChart data={[{ x: 10, y: 24, label: 'Node A' }, { x: 25, y: 48, label: 'Node B' }]} height={160} showTooltip />
    <WaterfallChart
      data={[{ label: 'Gross', value: 120 }, { label: 'Refunds', value: -25 }, { label: 'Net', value: 95, type: 'total' }]}
      showTooltip
    />
  </div>
{/if}
