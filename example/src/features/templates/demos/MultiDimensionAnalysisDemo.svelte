<script lang="ts">
  import { useList } from '@svadmin/core';
  import { BarChart, DualAxesChart, RadarChart } from '@svadmin/charts';
  import {
    Badge,
    Button,
    ChartContainer,
    Checkbox,
    DetailDrawer,
    Grid,
    MultiDimensionAnalysisTemplate,
    ProCard,
    Progress,
    SegmentedControl,
    Statistic,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const dealsQuery = useList({ resource: demoContracts.crm_deals, pagination: { mode: 'off' } });
  const deals = $derived(demoRenderers.crm_deals.records(dealsQuery.data?.data ?? []));

  let dimension = $state<'region' | 'product' | 'channel'>('region');
  let stackedBars = $state(true);
  let comparePreviousQuarter = $state(true);
  let inspectedSegment = $state<{ label: string; score: number } | null>(null);
  let brushRange = $state<[number, number] | null>(null);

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
  const barCategories = $derived(activeData.bars[0].data.map((d) => d.label));
  const barTableData = $derived(
    barCategories.map((label, idx) => {
      const row: Record<string, unknown> = { category: label };
      for (const s of activeData.bars) {
        row[s.name] = s.data[idx]?.value ?? 0;
      }
      return row;
    }),
  );
  const barTableColumns = $derived([
    { key: 'category', label: 'Segment' },
    ...activeData.bars.map((s) => ({ key: s.name, label: s.name })),
  ]);
  const barSliceBounds = $derived.by(() => {
    const len = barCategories.length;
    if (!brushRange || len === 0) return { lo: 0, hi: Math.max(0, len - 1) };
    const lo = Math.max(0, Math.min(brushRange[0], brushRange[1]));
    const hi = Math.min(len - 1, Math.max(brushRange[0], brushRange[1]));
    return { lo, hi };
  });
  const visibleBarCategories = $derived(
    barCategories.slice(barSliceBounds.lo, barSliceBounds.hi + 1),
  );
  const visibleBarSeries = $derived(
    activeData.bars.map((s) => ({
      name: s.name,
      data: s.data.slice(barSliceBounds.lo, barSliceBounds.hi + 1).map((d) => d.value),
    })),
  );

  const radarIndicators = [
    { name: 'Growth', max: 100 },
    { name: 'Retention', max: 100 },
    { name: 'NPS', max: 100 },
    { name: 'Speed', max: 100 },
    { name: 'Adoption', max: 100 },
  ];
  const radarProfiles: Record<'region' | 'product' | 'channel', { current: number[]; prior: number[] }> = {
    region: { current: [86, 91, 84, 78, 88], prior: [74, 82, 76, 71, 79] },
    product: { current: [92, 87, 89, 85, 90], prior: [79, 80, 77, 74, 81] },
    channel: { current: [81, 89, 85, 88, 84], prior: [71, 78, 75, 76, 73] },
  };
  const radarSeries = $derived([
    { name: 'Current Quarter', values: radarProfiles[dimension].current },
    ...(comparePreviousQuarter ? [{ name: 'Previous Quarter', values: radarProfiles[dimension].prior }] : []),
  ]);
</script>

<MultiDimensionAnalysisTemplate
  title="Multi-Dimension Analysis"
  description="Slice stacked/grouped composition, dual-axis satisfaction, and drill-down CRM deal segments."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis')}>Standard analysis</Button>
    <Button size="sm" onclick={() => onNavigate?.('workplace')}>Workplace</Button>
  {/snippet}

  {#snippet dimensions()}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-xs font-medium text-muted-foreground">Active Dimension</span>
        <SegmentedControl options={dimensionOptions} bind:value={dimension} ariaLabel="Analysis dimension" />
      </div>
      <div class="flex flex-wrap items-center gap-4 text-xs">
        <Checkbox bind:checked={stackedBars}>Stacked bars</Checkbox>
        <Checkbox bind:checked={comparePreviousQuarter}>Compare prior quarter</Checkbox>
      </div>
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Dimension Segments" value={activeData.breakdown.length} />
      <Statistic title="CRM Deals Tracked" value={deals.length} trend="up" trendLabel="Live pipeline" />
      <Statistic title="Composite Score" value={88} suffix="/ 100" trend="up" trendLabel="+6 pts" />
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4 lg:grid-cols-2">
      <ChartContainer
        title="{stackedBars ? 'Stacked' : 'Grouped'} Composition ({dimension})"
        data={barTableData}
        columns={barTableColumns}
        exportFilename={`composition-${dimension}`}
        bind:brushRange
        showExportPng
      >
        <BarChart
          categories={visibleBarCategories}
          series={visibleBarSeries}
          height={220}
          stacked={stackedBars}
          showLegend
          showTooltip
        />
      </ChartContainer>
      <ProCard title="Volume vs Satisfaction" headerBordered>
        <DualAxesChart
          data={[...activeData.dual]}
          barLabel="Accounts"
          lineLabel="CSAT"
          leftAxisTitle="Accounts"
          rightAxisTitle="CSAT"
          rightFormat={(v) => v.toFixed(1)}
          height={220}
        />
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
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-foreground">{item.label}</span>
                <div class="flex items-center gap-2">
                  <span class="tabular-nums text-muted-foreground">{item.score}%</span>
                  <Button variant="ghost" size="sm" class="h-5 px-1.5 text-xs" onclick={() => { inspectedSegment = item; }}>Drill down</Button>
                </div>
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

<DetailDrawer
  open={inspectedSegment !== null}
  title={inspectedSegment ? `${inspectedSegment.label} Drill-down` : 'Segment Drill-down'}
  description={`Dimension: ${dimension}`}
  statusLabel={inspectedSegment ? `${inspectedSegment.score}%` : ''}
  statusTone="success"
  onClose={() => { inspectedSegment = null; }}
>
  <ProCard title="Active CRM Deals" headerBordered>
    <div class="divide-y divide-border/60 text-xs">
      {#each deals.slice(0, 5) as deal (deal.id)}
        <div class="flex items-center justify-between py-2">
          <div>
            <p class="font-medium text-foreground">{deal.dealName}</p>
            <p class="text-muted-foreground">{deal.stage}</p>
          </div>
          <Badge variant="outline">${deal.amount.toLocaleString()}</Badge>
        </div>
      {/each}
    </div>
  </ProCard>
</DetailDrawer>
