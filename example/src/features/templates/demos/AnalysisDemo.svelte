<script lang="ts">
  import { useList } from '@svadmin/core';
  import { BarChart, FunnelChart, PieChart } from '@svadmin/charts';
  import {
    AnalysisTemplate,
    Badge,
    Button,
    ChartContainer,
    Checkbox,
    DescriptionList,
    DetailDrawer,
    Grid,
    ProCard,
    SegmentedControl,
    Statistic,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { ANALYSIS_BY_PERIOD, CONTENT_MIX_SLICES } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ordersQuery = useList({ resource: demoContracts.sales_orders, pagination: { mode: 'off' } });
  const liveOrders = $derived(demoRenderers.sales_orders.records(ordersQuery.data?.data ?? []));
  const liveRevenue = $derived(liveOrders.reduce((acc, item) => acc + item.totalAmount, 0));

  let period = $state<'7d' | '30d' | '90d'>('7d');
  let channel = $state<'all' | 'organic' | 'paid'>('all');
  let compareBaseline = $state(true);
  let selectedStage = $state<{ stage: string; count: number; conversion: string } | null>(null);

  const periodOptions = [
    { value: '7d' as const, label: '7 Days' },
    { value: '30d' as const, label: '30 Days' },
    { value: '90d' as const, label: '90 Days' },
  ];
  const channelOptions = [
    { value: 'all' as const, label: 'All Channels' },
    { value: 'organic' as const, label: 'Organic' },
    { value: 'paid' as const, label: 'Paid' },
  ];

  const channelFactor = $derived(channel === 'organic' ? 0.62 : channel === 'paid' ? 0.38 : 1);
  const currentData = $derived(ANALYSIS_BY_PERIOD[period]);
  const scaledBars = $derived(currentData.bars.map((b) => ({ ...b, value: Math.round(b.value * channelFactor) })));
  const scaledFunnel = $derived(currentData.funnel.map((f) => ({ ...f, value: Math.round(f.value * channelFactor) })));
  const barCategories = $derived(scaledBars.map((b) => b.label));
  const barSeries = $derived([
    { name: 'Signups', data: scaledBars.map((b) => b.value) },
    ...(compareBaseline
      ? [{ name: 'Prior Baseline', data: scaledBars.map((b) => Math.round(b.value * 0.84)) }]
      : []),
  ]);
  const tableRows = $derived(scaledFunnel.map((stage, i) => ({
    stage: stage.label,
    count: stage.value,
    conversion: i === 0 ? '100%' : `${((stage.value / (scaledFunnel[0]?.value || 1)) * 100).toFixed(1)}%`,
  })));
</script>

<AnalysisTemplate
  title="Revenue & Conversion Analysis"
  description="Slice by period and channel, compare baseline velocity, and inspect stage drop-off."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis-multi')}>Multi-dimension</Button>
    <Button size="sm" onclick={() => onNavigate?.('search-table')}>Open records</Button>
  {/snippet}

  {#snippet filters()}
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>Reporting Window</span>
        <SegmentedControl options={periodOptions} bind:value={period} ariaLabel="Reporting window" />
        <SegmentedControl options={channelOptions} bind:value={channel} ariaLabel="Acquisition channel" />
        <Checkbox bind:checked={compareBaseline}>Compare baseline</Checkbox>
      </div>
      <Badge variant="outline">Period: {period.toUpperCase()} · {channel}</Badge>
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Qualified Leads" value={scaledFunnel[2]?.value ?? 0} trend="up" trendLabel="+14.2%" />
      <Statistic title="Live Orders" value={liveOrders.length} trend="up" trendLabel="DataProvider synced" />
      <Statistic title="Order Volume" value={Math.round(liveRevenue * channelFactor)} prefix="$" trend="up" trendLabel="+8.9%" />
    </Grid>
  {/snippet}

  {#snippet charts()}
    <div class="grid gap-4 lg:grid-cols-2">
      <ChartContainer title="Conversion Velocity" description="Signups vs baseline over selected period" data={scaledBars} showExportPng>
        <BarChart categories={barCategories} series={barSeries} height={220} showTooltip showLegend />
      </ChartContainer>
      <ProCard title="Stage Funnel & Channel Share" headerBordered>
        <div class="grid gap-4 sm:grid-cols-2 items-center">
          <FunnelChart data={scaledFunnel} width={260} showTooltip />
          <div class="flex justify-center">
            <PieChart data={CONTENT_MIX_SLICES} size={180} showTooltip />
          </div>
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet records()}
    <ProCard title="Stage Summary" subTitle="Click any stage to inspect matching order cohort" headerBordered>
      <div class="divide-y divide-border/60 text-xs">
        {#each tableRows as row (row.stage)}
          <div class="flex items-center justify-between py-2">
            <span class="font-medium text-foreground">{row.stage}</span>
            <div class="flex items-center gap-3 tabular-nums">
              <span class="text-muted-foreground">{row.count.toLocaleString()}</span>
              <Badge variant="secondary">{row.conversion}</Badge>
              <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => { selectedStage = row; }}>Inspect</Button>
            </div>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}
</AnalysisTemplate>

<DetailDrawer
  open={selectedStage !== null}
  title={selectedStage ? `Stage: ${selectedStage.stage}` : 'Stage Detail'}
  description={`Window ${period.toUpperCase()} · Channel ${channel}`}
  statusLabel={selectedStage?.conversion ?? ''}
  statusTone="info"
  onClose={() => { selectedStage = null; }}
>
  {#if selectedStage}
    <div class="space-y-4">
      <DescriptionList
        columns={1}
        bordered
        layout="horizontal"
        items={[
          { label: 'Stage Name', value: selectedStage.stage },
          { label: 'Cohort Count', value: selectedStage.count.toLocaleString() },
          { label: 'Cumulative Conversion', value: selectedStage.conversion },
          { label: 'Live Orders in Store', value: String(liveOrders.length) },
        ]}
      />
      <ProCard title="Sample Orders in Cohort" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each liveOrders.slice(0, 3) as order (order.id)}
            <div class="flex items-center justify-between py-1.5">
              <span class="font-medium text-foreground">{order.orderNumber}</span>
              <span class="text-muted-foreground">{order.customerName} · ${order.totalAmount.toLocaleString()}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    </div>
  {/if}
</DetailDrawer>
