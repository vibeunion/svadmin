<script lang="ts">
  import { DualAxesChart } from '@svadmin/charts';
  import {
    Badge,
    BarChart,
    Button,
    ChartContainer,
    Grid,
    MultiDimensionAnalysisTemplate,
    ProCard,
    Progress,
    RadarChart,
    SegmentedControl,
    Statistic,
  } from '@svadmin/ui';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  let dimension = $state<'region' | 'product' | 'channel'>('region');
  const dimensionOptions = [
    { value: 'region' as const, label: 'Region' },
    { value: 'product' as const, label: 'Product' },
    { value: 'channel' as const, label: 'Channel' },
  ];

  const dimensionDataset = {
    region: {
      bars: [
        { name: 'Direct', data: [{ label: 'NA', value: 88 }, { label: 'EMEA', value: 72 }, { label: 'APAC', value: 64 }] },
        { name: 'Partner', data: [{ label: 'NA', value: 34 }, { label: 'EMEA', value: 45 }, { label: 'APAC', value: 52 }] },
      ],
      dual: [
        { label: 'NA', barValue: 122, lineValue: 4.8 },
        { label: 'EMEA', barValue: 117, lineValue: 4.3 },
        { label: 'APAC', barValue: 116, lineValue: 4.6 },
      ],
      breakdown: [
        { label: 'North America', score: 84 },
        { label: 'Europe & UK', score: 71 },
        { label: 'Asia Pacific', score: 66 },
      ],
    },
    product: {
      bars: [
        { name: 'Core', data: [{ label: 'Studio', value: 94 }, { label: 'Cloud', value: 82 }, { label: 'CLI', value: 58 }] },
        { name: 'Add-ons', data: [{ label: 'Studio', value: 28 }, { label: 'Cloud', value: 46 }, { label: 'CLI', value: 39 }] },
      ],
      dual: [
        { label: 'Studio', barValue: 122, lineValue: 4.9 },
        { label: 'Cloud', barValue: 128, lineValue: 4.5 },
        { label: 'CLI', barValue: 97, lineValue: 4.7 },
      ],
      breakdown: [
        { label: 'Enterprise Studio', score: 91 },
        { label: 'Managed Cloud', score: 78 },
        { label: 'Developer CLI', score: 62 },
      ],
    },
    channel: {
      bars: [
        { name: 'Inbound', data: [{ label: 'Web', value: 76 }, { label: 'Docs', value: 64 }, { label: 'CLI', value: 48 }] },
        { name: 'Outbound', data: [{ label: 'Web', value: 42 }, { label: 'Docs', value: 29 }, { label: 'CLI', value: 35 }] },
      ],
      dual: [
        { label: 'Web', barValue: 118, lineValue: 4.2 },
        { label: 'Docs', barValue: 93, lineValue: 4.8 },
        { label: 'CLI', barValue: 83, lineValue: 4.9 },
      ],
      breakdown: [
        { label: 'Organic Search', score: 79 },
        { label: 'Docs Sandbox', score: 74 },
        { label: 'CLI Generator', score: 68 },
      ],
    },
  } as const;

  const activeData = $derived(dimensionDataset[dimension]);
  const radarIndicators = [
    { name: 'Growth', max: 100 },
    { name: 'Retention', max: 100 },
    { name: 'NPS', max: 100 },
    { name: 'Speed', max: 100 },
    { name: 'Adoption', max: 100 },
  ];
  const radarSeries = [
    { name: 'Current Quarter', values: [86, 91, 84, 78, 88] },
    { name: 'Previous Quarter', values: [74, 82, 76, 71, 79] },
  ];
</script>

<MultiDimensionAnalysisTemplate
  title="Multi-Dimension Analysis"
  description="Slice stacked volume, dual-axis conversion, and capability radar across dimensions."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis')}>Standard analysis</Button>
    <Button size="sm" onclick={() => onNavigate?.('workplace')}>Workplace</Button>
  {/snippet}

  {#snippet dimensions()}
    <div class="flex flex-wrap items-center gap-3">
      <span class="text-xs font-medium text-muted-foreground">Active Dimension</span>
      <SegmentedControl options={dimensionOptions} bind:value={dimension} ariaLabel="Analysis dimension" />
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Dimension Segments" value={activeData.breakdown.length} />
      <Statistic title="Composite Score" value={88} suffix="/ 100" trend="up" trendLabel="+6 pts" />
      <Statistic title="Anomaly Flags" value={0} />
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4 lg:grid-cols-2">
      <ChartContainer title="Stacked Composition ({dimension})" data={[...activeData.dual]} showExportPng>
        <BarChart
          categories={activeData.bars[0].data.map((d) => d.label)}
          series={activeData.bars.map((s) => ({ name: s.name, data: s.data.map((d) => d.value) }))}
          height={220}
          stacked
          showLegend
          showTooltip
        />
      </ChartContainer>
      <ProCard title="Volume vs Satisfaction" headerBordered>
        <DualAxesChart data={[...activeData.dual]} barLabel="Accounts" lineLabel="CSAT" height={220} />
      </ProCard>
    </div>
  {/snippet}

  {#snippet breakdown()}
    <ProCard title="Capability Radar & Breakdown" headerBordered>
      <div class="grid gap-4 sm:grid-cols-2 items-center">
        <div class="flex justify-center">
          <RadarChart indicators={radarIndicators} series={radarSeries} size={230} showLegend showTooltip />
        </div>
        <div class="space-y-3">
          {#each activeData.breakdown as item (item.label)}
            <div class="space-y-1">
              <div class="flex justify-between text-xs">
                <span class="font-medium text-foreground">{item.label}</span>
                <span class="tabular-nums text-muted-foreground">{item.score}%</span>
              </div>
              <Progress value={item.score} max={100} />
            </div>
          {/each}
        </div>
      </div>
    </ProCard>
  {/snippet}

  {#snippet insights()}
    <ProCard title="Automated Insights" headerBordered>
      <div class="space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span>Top performing {dimension} segment outpaced target by 12%.</span>
          <Badge>Opportunity</Badge>
        </div>
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span>Docs-to-sandbox activation correlates with +18% 90-day retention.</span>
          <Badge variant="secondary">Signal</Badge>
        </div>
      </div>
    </ProCard>
  {/snippet}
</MultiDimensionAnalysisTemplate>
