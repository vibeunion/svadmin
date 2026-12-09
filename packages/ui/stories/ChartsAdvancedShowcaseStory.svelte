<script lang="ts">
  import {
    BidirectionalBarChart,
    CandlestickChart,
    HistogramChart,
    RadialBarChart,
    SankeyChart,
    TinyArea,
    TinyColumn,
    TinyLine,
    TreemapChart,
  } from '@svadmin/charts';
  import {
    EChart,
    createFunnelOption,
    createGaugeOption,
    createPieOption,
    createRadarOption,
    createScatterOption,
  } from '@svadmin/charts/echarts';
  import {
    LayerAreaChart,
    LayerBarChart,
    LayerLineChart,
    LayerPieChart,
  } from '@svadmin/charts/layerchart';
  import ChartContainer from '../src/components/content/ChartContainer.svelte';
  import { Button } from '../src/primitives/index.js';

  type StoryKind = 'advanced-analytical' | 'echarts-presets' | 'layerchart-sparklines';

  let { kind = 'advanced-analytical' }: { kind?: StoryKind } = $props();
  let useSmoothLayer = $state(true);

  const treemapData = {
    name: 'Cloud Spend',
    children: [
      { name: 'Compute', value: 420 },
      { name: 'Storage', value: 210 },
      { name: 'Networking', value: 145 },
      { name: 'Observability', value: 95 },
    ],
  };

  const sankeyData = {
    nodes: [
      { id: 'organic', label: 'Organic' },
      { id: 'direct', label: 'Direct' },
      { id: 'trial', label: 'Trial' },
      { id: 'paid', label: 'Paid Plan' },
    ],
    links: [
      { source: 'organic', target: 'trial', value: 180 },
      { source: 'direct', target: 'trial', value: 120 },
      { source: 'trial', target: 'paid', value: 195 },
    ],
  };

  const candles = [
    { date: 'Mon', open: 102, high: 114, low: 98, close: 110 },
    { date: 'Tue', open: 110, high: 118, low: 105, close: 107 },
    { date: 'Wed', open: 107, high: 122, low: 104, close: 120 },
    { date: 'Thu', open: 120, high: 126, low: 115, close: 124 },
  ];

  const bidirectionalData = [
    { label: 'US-East', leftValue: 320, rightValue: 410 },
    { label: 'EU-West', leftValue: 260, rightValue: 295 },
    { label: 'AP-SG', leftValue: 185, rightValue: 240 },
  ];

  const radialBars = [
    { label: 'API Uptime', value: 99, max: 100 },
    { label: 'Cache Hit', value: 88, max: 100 },
    { label: 'Queue Drain', value: 76, max: 100 },
  ];

  const latencySamples = [12, 18, 22, 24, 25, 29, 31, 34, 42, 46, 51, 64, 72, 88];

  const pieOption = createPieOption({
    title: 'Channel Attribution',
    donut: true,
    showLegend: true,
    data: [
      { name: 'Organic', value: 44 },
      { name: 'Enterprise Direct', value: 36 },
      { name: 'Partner', value: 20 },
    ],
  });

  const radarOption = createRadarOption({
    title: 'Service Readiness',
    showLegend: true,
    indicators: [
      { name: 'Security', max: 100 },
      { name: 'Latency', max: 100 },
      { name: 'Reliability', max: 100 },
      { name: 'A11y', max: 100 },
    ],
    series: [{ name: 'Current Release', value: [96, 91, 99, 98] }],
  });

  const scatterOption = createScatterOption({
    title: 'Latency vs Throughput',
    xAxisName: 'RPS',
    yAxisName: 'p95 (ms)',
    series: [
      { name: 'Cluster A', data: [[120, 24], [240, 31], [380, 42], [510, 56]] },
    ],
  });

  const funnelOption = createFunnelOption({
    title: 'Activation Funnel',
    data: [
      { name: 'Visited', value: 1000 },
      { name: 'Signed Up', value: 520 },
      { name: 'Configured', value: 310 },
      { name: 'Activated', value: 185 },
    ],
  });

  const gaugeOption = createGaugeOption({
    title: 'Cluster Health',
    value: 94,
    unit: '%',
  });

  const layerSeries = [
    { label: 'W1', traffic: 310, conversions: 120 },
    { label: 'W2', traffic: 440, conversions: 195 },
    { label: 'W3', traffic: 390, conversions: 170 },
    { label: 'W4', traffic: 520, conversions: 245 },
  ];

  const layerPie = [
    { key: 'sso', label: 'SSO', value: 58 },
    { key: 'oauth', label: 'OAuth2', value: 27 },
    { key: 'apikey', label: 'API Key', value: 15 },
  ];
</script>

{#if kind === 'advanced-analytical'}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-advanced-analytical">
    <ChartContainer title="Treemap & Sankey Flow">
      <div class="space-y-4">
        <TreemapChart data={treemapData} height={170} />
        <SankeyChart data={sankeyData} height={170} />
      </div>
    </ChartContainer>
    <ChartContainer title="Candlestick, Bidirectional & Radial">
      <div class="space-y-4">
        <CandlestickChart data={candles} height={160} />
        <BidirectionalBarChart data={bidirectionalData} height={150} />
        <div class="grid gap-3 sm:grid-cols-2 items-center">
          <RadialBarChart data={radialBars} size={170} />
          <HistogramChart values={latencySamples} bins={5} height={150} />
        </div>
      </div>
    </ChartContainer>
  </div>
{:else if kind === 'echarts-presets'}
  <div class="grid gap-4 md:grid-cols-2" data-story="charts-echarts-presets">
    <div class="rounded-md border border-border bg-card p-4">
      <EChart option={pieOption} renderer="svg" height={220} />
    </div>
    <div class="rounded-md border border-border bg-card p-4">
      <EChart option={radarOption} renderer="svg" height={220} />
    </div>
    <div class="rounded-md border border-border bg-card p-4">
      <EChart option={scatterOption} renderer="svg" height={220} />
    </div>
    <div class="grid gap-4 sm:grid-cols-2 rounded-md border border-border bg-card p-4">
      <EChart option={funnelOption} renderer="svg" height={200} />
      <EChart option={gaugeOption} renderer="svg" height={200} />
    </div>
  </div>
{:else}
  <div class="space-y-4" data-story="charts-layerchart-sparklines">
    <div class="flex items-center justify-between rounded-md border border-border bg-card px-4 py-2">
      <span class="text-xs font-medium text-foreground">
        LayerChart Mode: {useSmoothLayer ? 'Smooth' : 'Linear'}
      </span>
      <Button type="button" size="sm" variant="outline" onclick={() => { useSmoothLayer = !useSmoothLayer; }}>
        Toggle Curve
      </Button>
    </div>
    <div class="grid gap-4 md:grid-cols-2">
      <div class="rounded-md border border-border bg-card p-4">
        <LayerLineChart title="Weekly Traffic Funnel (Line)" data={layerSeries} seriesKeys={['traffic', 'conversions']} smooth={useSmoothLayer} height={210} />
      </div>
      <div class="rounded-md border border-border bg-card p-4">
        <LayerAreaChart title="Weekly Traffic Funnel (Area)" data={layerSeries} seriesKeys={['traffic', 'conversions']} height={210} />
      </div>
      <div class="rounded-md border border-border bg-card p-4">
        <LayerBarChart title="Weekly Traffic Funnel (Bar)" data={layerSeries} seriesKeys={['traffic', 'conversions']} height={210} />
      </div>
      <div class="rounded-md border border-border bg-card p-4 space-y-3">
        <LayerPieChart title="Authentication Methods" data={layerPie} height={160} />
        <div class="flex flex-wrap items-center justify-around gap-3 border-t border-border pt-3">
          <TinyLine data={[12, 19, 15, 25, 31, 28]} />
          <TinyArea data={[22, 18, 27, 35, 32, 44]} />
          <TinyColumn data={[14, 24, 19, 32, 28, 39]} />
        </div>
      </div>
    </div>
  </div>
{/if}
