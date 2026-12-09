<script lang="ts">
  import {
    BoxPlotChart,
    BulletChart,
    ComboChart,
    DualAxesChart,
    LiquidChart,
    RingProgress,
    TinySparkline,
  } from '@svadmin/charts';
  import {
    EChart,
    createBarOption,
    createDonutOption,
    createLineOption,
  } from '@svadmin/charts/echarts';
  import {
    LayerAreaChart,
    LayerBarChart,
    LayerPieChart,
  } from '@svadmin/charts/layerchart';
  import ChartContainer from '../src/components/content/ChartContainer.svelte';

  let { kind = 'core' }: { kind?: 'core' | 'echarts' | 'layerchart' } = $props();

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May'];

  const echartsLineOption = createLineOption({
    title: 'Monthly Active Tenants',
    categories: months,
    showLegend: true,
    series: [
      { name: 'Enterprise', data: [120, 145, 168, 192, 224], smooth: true, area: true },
      { name: 'Growth', data: [85, 98, 110, 132, 150], smooth: true },
    ],
  });

  const echartsBarOption = createBarOption({
    title: 'Regional Throughput',
    categories: ['US-West', 'AP-East', 'EU-Central'],
    showLegend: true,
    series: [
      { name: 'Q1', data: [420, 380, 310] },
      { name: 'Q2', data: [510, 445, 360] },
    ],
  });

  const echartsDonutOption = createDonutOption({
    title: 'Traffic Mix',
    showLegend: true,
    data: [
      { name: 'Direct', value: 48 },
      { name: 'API', value: 34 },
      { name: 'Partner', value: 18 },
    ],
  });

  const layerData = [
    { label: 'Mon', revenue: 420, orders: 210 },
    { label: 'Tue', revenue: 580, orders: 290 },
    { label: 'Wed', revenue: 510, orders: 245 },
    { label: 'Thu', revenue: 720, orders: 360 },
    { label: 'Fri', revenue: 690, orders: 340 },
  ];

  const layerPieData = [
    { key: 'direct', label: 'Direct', value: 52 },
    { key: 'organic', label: 'Organic', value: 31 },
    { key: 'referral', label: 'Referral', value: 17 },
  ];
</script>

{#if kind === 'core'}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-core-extended">
    <ChartContainer title="Combo & Dual Axes">
      <div class="space-y-4">
        <ComboChart
          categories={months}
          series={[
            { name: 'Revenue', type: 'bar', data: [120, 148, 165, 190, 220] },
            { name: 'Margin %', type: 'line', data: [24, 28, 31, 35, 38] },
          ]}
          height={180}
        />
        <DualAxesChart
          data={months.map((label, idx) => ({
            label,
            barValue: [320, 410, 380, 460, 520][idx] ?? 0,
            lineValue: [18, 22, 20, 26, 29][idx] ?? 0,
          }))}
          barSeries={[{ name: 'Orders', data: [320, 410, 380, 460, 520] }]}
          lineSeries={[{ name: 'Conversion %', data: [18, 22, 20, 26, 29] }]}
          barLabel="Orders"
          lineLabel="Conversion %"
          height={180}
        />
      </div>
    </ChartContainer>
    <ChartContainer title="KPI Micro Charts & Distribution">
      <div class="grid gap-4 sm:grid-cols-2">
        <div class="space-y-2 rounded-md border border-border p-3">
          <div class="text-xs font-medium text-muted-foreground">TinySparkline & RingProgress</div>
          <div class="flex items-center gap-4">
            <TinySparkline data={[14, 22, 18, 29, 34, 41, 38]} width={130} height={44} />
            <RingProgress percent={0.78} size={64} />
          </div>
        </div>
        <div class="flex items-center justify-center rounded-md border border-border p-3">
          <LiquidChart percent={0.68} size={110} />
        </div>
        <div class="sm:col-span-2">
          <BulletChart
            data={[
              { label: 'SLA Target', value: 94, target: 98, max: 100, ranges: [60, 85, 100] },
              { label: 'Latency Budget', value: 76, target: 85, max: 100, ranges: [50, 80, 100] },
            ]}
          />
        </div>
        <div class="sm:col-span-2">
          <BoxPlotChart
            data={[
              { label: 'us-west', values: [12, 16, 18, 21, 24, 29, 32, 44] },
              { label: 'ap-east', values: [15, 19, 22, 25, 28, 33, 36, 48] },
            ]}
            height={140}
          />
        </div>
      </div>
    </ChartContainer>
  </div>
{:else if kind === 'echarts'}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-echarts">
    <div class="rounded-md border border-border bg-card p-4">
      <EChart option={echartsLineOption} renderer="svg" height={240} />
    </div>
    <div class="rounded-md border border-border bg-card p-4">
      <EChart option={echartsBarOption} renderer="svg" height={240} />
    </div>
    <div class="rounded-md border border-border bg-card p-4 md:col-span-2">
      <EChart option={echartsDonutOption} renderer="svg" height={240} />
    </div>
  </div>
{:else}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-layerchart">
    <div class="rounded-md border border-border bg-card p-4">
      <LayerBarChart title="Daily Revenue vs Orders (Bar)" data={layerData} seriesKeys={['revenue', 'orders']} height={220} />
    </div>
    <div class="rounded-md border border-border bg-card p-4">
      <LayerAreaChart title="Daily Revenue vs Orders (Area)" data={layerData} seriesKeys={['revenue', 'orders']} height={220} />
    </div>
    <div class="rounded-md border border-border bg-card p-4 md:col-span-2">
      <LayerPieChart title="Traffic Source Mix" data={layerPieData} height={220} />
    </div>
  </div>
{/if}
