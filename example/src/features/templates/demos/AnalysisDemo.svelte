<script lang="ts">
  import { BarChart, FunnelChart, PieChart } from '@svadmin/charts';
  import {
    AnalysisTemplate,
    Badge,
    Button,
    ChartContainer,
    Grid,
    ProCard,
    SegmentedControl,
    Statistic,
  } from '@svadmin/ui';
  import { ANALYSIS_BY_PERIOD, CONTENT_MIX_SLICES } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  let period = $state<'7d' | '30d' | '90d'>('7d');
  const periodOptions = [
    { value: '7d' as const, label: '7 Days' },
    { value: '30d' as const, label: '30 Days' },
    { value: '90d' as const, label: '90 Days' },
  ];

  const currentData = $derived(ANALYSIS_BY_PERIOD[period]);
  const barCategories = $derived(currentData.bars.map((b) => b.label));
  const barSeries = $derived([{ name: 'Signups', data: currentData.bars.map((b) => b.value) }]);
  const tableRows = $derived(currentData.funnel.map((stage, i) => ({
    stage: stage.label,
    count: stage.value,
    conversion: i === 0 ? '100%' : `${((stage.value / (currentData.funnel[0]?.value || 1)) * 100).toFixed(1)}%`,
  })));
</script>

<AnalysisTemplate
  title="Revenue & Conversion Analysis"
  description="Filter across reporting windows, inspect funnel drop-off, and export chart data."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis-multi')}>Multi-dimension</Button>
    <Button size="sm" onclick={() => onNavigate?.('search-table')}>Open records</Button>
  {/snippet}

  {#snippet filters()}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-2 text-xs text-muted-foreground">
        <span>Reporting Window</span>
        <SegmentedControl options={periodOptions} bind:value={period} ariaLabel="Reporting window" />
      </div>
      <Badge variant="outline">Period: {period.toUpperCase()}</Badge>
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Qualified Leads" value={currentData.funnel[2]?.value ?? 0} trend="up" trendLabel="+14.2%" />
      <Statistic title="Closed Deals" value={currentData.funnel[3]?.value ?? 0} trend="up" trendLabel="+8.9%" />
      <Statistic title="Net Retention" value={112.4} precision={1} suffix="%" trend="up" trendLabel="+1.8%" />
    </Grid>
  {/snippet}

  {#snippet charts()}
    <div class="grid gap-4 lg:grid-cols-2">
      <ChartContainer title="Conversion Velocity" description="Signups over selected period" data={[...currentData.bars]} showExportPng>
        <BarChart categories={barCategories} series={barSeries} height={220} showTooltip showLegend />
      </ChartContainer>
      <ProCard title="Stage Funnel & Channel Share" headerBordered>
        <div class="grid gap-4 sm:grid-cols-2 items-center">
          <FunnelChart data={[...currentData.funnel]} width={260} showTooltip />
          <div class="flex justify-center">
            <PieChart data={CONTENT_MIX_SLICES} size={180} showTooltip />
          </div>
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet records()}
    <ProCard title="Stage Summary" headerBordered>
      <div class="divide-y divide-border/60 text-xs">
        {#each tableRows as row (row.stage)}
          <div class="flex items-center justify-between py-2">
            <span class="font-medium text-foreground">{row.stage}</span>
            <div class="flex items-center gap-4 tabular-nums">
              <span class="text-muted-foreground">{row.count.toLocaleString()}</span>
              <Badge variant="secondary">{row.conversion}</Badge>
            </div>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}
</AnalysisTemplate>
