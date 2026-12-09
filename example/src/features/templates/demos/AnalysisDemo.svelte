<script lang="ts">
  import { useList } from '@svadmin/core';
  import { BarChart, FunnelChart, PieChart, TinyLine } from '@svadmin/charts';
  import {
    AnalysisTemplate,
    Badge,
    Button,
    ChartContainer,
    Checkbox,
    DateRangePicker,
    DescriptionList,
    DetailDrawer,
    Grid,
    ProCard,
    SegmentedControl,
    Statistic,
    type DateRangeInputValue,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { ANALYSIS_BY_PERIOD, getContentMixSlices } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const ordersQuery = useList({ resource: demoContracts.sales_orders, pagination: { mode: 'off' } });
  const liveOrders = $derived(demoRenderers.sales_orders.records(ordersQuery.data?.data ?? []));
  const liveRevenue = $derived(liveOrders.reduce((acc, item) => acc + item.totalAmount, 0));

  let period = $state<'7d' | '30d' | '90d'>('7d');
  let channel = $state<'all' | 'organic' | 'paid'>('all');
  let rankMetric = $state<'sales' | 'visits'>('sales');
  let compareBaseline = $state(true);
  let dateRange = $state<DateRangeInputValue>({ start: '2026-12-01', end: '2026-12-07' });
  let selectedStage = $state<{ stage: string; count: number; conversion: string } | null>(null);
  let brushRange = $state<[number, number] | null>(null);

  const periodOptions = $derived([
    { value: '7d' as const, label: ti.text('7 Days', '近 7 天') },
    { value: '30d' as const, label: ti.text('30 Days', '近 30 天') },
    { value: '90d' as const, label: ti.text('90 Days', '近 90 天') },
  ]);
  const channelOptions = $derived([
    { value: 'all' as const, label: ti.text('All Channels', '全渠道') },
    { value: 'organic' as const, label: ti.text('Organic', '自然流量') },
    { value: 'paid' as const, label: ti.text('Paid', '付费投放') },
  ]);
  const rankTabOptions = $derived([
    { value: 'sales' as const, label: ti.text('Sales', '销售额') },
    { value: 'visits' as const, label: ti.text('Visits', '访问量') },
  ]);

  const channelFactor = $derived(channel === 'organic' ? 0.62 : channel === 'paid' ? 0.38 : 1);
  const currentData = $derived(ANALYSIS_BY_PERIOD[period]);
  const scaledBars = $derived(currentData.bars.map((b) => ({ ...b, value: Math.round(b.value * channelFactor) })));
  const scaledFunnel = $derived(currentData.funnel.map((f) => ({
    label: ti.isZh
      ? ({ Sessions: '访问会话', Trials: '试用开通', Qualified: '有效线索', Closed: '成交转化' }[f.label] ?? f.label)
      : f.label,
    value: Math.round(f.value * channelFactor),
  })));
  const barCategories = $derived(scaledBars.map((b) => b.label));
  const barSeries = $derived([
    { name: ti.text('Signups', '新增转化'), data: scaledBars.map((b) => b.value) },
    ...(compareBaseline
      ? [{ name: ti.text('Prior Baseline', '上期基线'), data: scaledBars.map((b) => Math.round(b.value * 0.84)) }]
      : []),
  ]);
  const barTableData = $derived(
    scaledBars.map((b) => ({
      label: b.label,
      signups: b.value,
      ...(compareBaseline ? { baseline: Math.round(b.value * 0.84) } : {}),
    })),
  );
  const barTableColumns = $derived([
    { key: 'label', label: ti.text('Period', '时段') },
    { key: 'signups', label: ti.text('Signups', '新增转化') },
    ...(compareBaseline ? [{ key: 'baseline', label: ti.text('Prior Baseline', '上期基线') }] : []),
  ]);
  const tableRows = $derived(scaledFunnel.map((stage, i) => ({
    stage: stage.label,
    count: stage.value,
    conversion: i === 0 ? '100%' : `${((stage.value / (scaledFunnel[0]?.value || 1)) * 100).toFixed(1)}%`,
  })));
  const contentSlices = $derived(getContentMixSlices(ti.isZh));

  const storeRankings = $derived(
    [
      { name: ti.text('Northwind Flagship #1', '华东旗舰店 1 号'), sales: 32400, visits: 18420 },
      { name: ti.text('Harbor Cloud Hub #2', '华南枢纽店 2 号'), sales: 28150, visits: 16210 },
      { name: ti.text('Atlas Direct #3', '华北直营店 3 号'), sales: 23900, visits: 14190 },
      { name: ti.text('Meridian Lab #4', '西部体验店 4 号'), sales: 19450, visits: 11850 },
      { name: ti.text('Cobalt Enterprise #5', '港澳中心店 5 号'), sales: 16280, visits: 9640 },
    ].map((row) => ({
      name: row.name,
      value: Math.round((rankMetric === 'sales' ? row.sales : row.visits) * channelFactor),
    })),
  );

  const echartsPromise = import('@svadmin/charts/echarts');
  const layerChartPromise = import('@svadmin/charts/layerchart');

  const hotSearchTerms = $derived([
    { rank: 1, term: ti.text('Zero-trust SSO', '零信任单点登录'), users: 2840, change: '+16%', trend: [18, 22, 21, 29, 34, 38] },
    { rank: 2, term: ti.text('Audit export', '合规审计导出'), users: 2190, change: '+12%', trend: [14, 16, 19, 18, 24, 27] },
    { rank: 3, term: ti.text('Multi-region quota', '多区域配额'), users: 1760, change: '+9%', trend: [12, 15, 14, 17, 20, 22] },
    { rank: 4, term: ti.text('Schema builder', 'Schema 表单引擎'), users: 1420, change: '-3%', trend: [21, 19, 18, 16, 17, 15] },
  ]);
</script>

<AnalysisTemplate
  title={ti.text('Revenue & Conversion Analysis', '营收与转化分析')}
  description={ti.text(
    'Slice by period, custom date range, and channel; inspect store rankings, hot searches, and conversion funnel.',
    '支持周期与自定义日期范围筛选，联动门店排行榜、热门搜索趋势与转化漏斗分析。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis-multi')}>
      {ti.text('Multi-dimension', '多维分析')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('search-table')}>
      {ti.text('Open records', '查看台账')}
    </Button>
  {/snippet}

  {#snippet filters()}
    <div class="flex flex-wrap items-center justify-between gap-3 w-full">
      <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span>{ti.text('Reporting Window', '统计周期')}</span>
        <SegmentedControl options={periodOptions} bind:value={period} ariaLabel={ti.text('Reporting window', '统计周期')} />
        <DateRangePicker bind:value={dateRange} />
        <SegmentedControl options={channelOptions} bind:value={channel} ariaLabel={ti.text('Acquisition channel', '获客渠道')} />
        <Checkbox bind:checked={compareBaseline}>{ti.text('Compare baseline', '对比上期基线')}</Checkbox>
      </div>
      <Badge variant="outline">
        {period.toUpperCase()} · {dateRange.start ?? '—'} ~ {dateRange.end ?? '—'}
      </Badge>
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title={ti.text('Qualified Leads', '有效商机线索')} value={scaledFunnel[2]?.value ?? 0} trend="up" trendLabel="+14.2%" />
      <Statistic title={ti.text('Live Orders', '实时订单量')} value={liveOrders.length} trend="up" trendLabel={ti.text('DataProvider synced', '数据源已同步')} />
      <Statistic title={ti.text('Order Volume', '订单交易总额')} value={Math.round(liveRevenue * channelFactor)} prefix="$" trend="up" trendLabel="+8.9%" />
    </Grid>
  {/snippet}

  {#snippet charts()}
    <div class="grid gap-4">
      <div class="grid gap-4 lg:grid-cols-2">
        <ChartContainer
          title={ti.text('Conversion Velocity', '转化速率趋势')}
          description={ti.text('Signups vs baseline over selected period', '所选周期内新增转化与历史基线对比')}
          data={barTableData}
          columns={barTableColumns}
          exportFilename={`conversion-velocity-${period}`}
          bind:brushRange
          showExportPng
        >
          <BarChart
            categories={barCategories}
            series={barSeries}
            height={220}
            locale={ti.locale}
            showTooltip
            showLegend
            onBrushChange={(next) => { brushRange = next; }}
            onSelect={(payload) => {
              selectedStage = {
                stage: `${payload.category} · ${payload.series}`,
                count: payload.value,
                conversion: '—',
              };
            }}
          />
        </ChartContainer>

        <ProCard title={ti.text('Sales & Visits Ranking', '门店销售 / 访问排行榜')} headerBordered>
          {#snippet extra()}
            <SegmentedControl options={rankTabOptions} bind:value={rankMetric} ariaLabel={ti.text('Ranking metric', '排行指标')} />
          {/snippet}
          <div class="divide-y divide-border/60 text-xs">
            {#each storeRankings as store, idx (store.name)}
              <div class="flex items-center justify-between py-2 first:pt-0 last:pb-0">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold {idx < 3 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}">
                    {idx + 1}
                  </span>
                  <span class="truncate font-medium text-foreground">{store.name}</span>
                </div>
                <span class="tabular-nums font-semibold text-foreground">
                  {rankMetric === 'sales' ? `$${store.value.toLocaleString()}` : store.value.toLocaleString()}
                </span>
              </div>
            {/each}
          </div>
        </ProCard>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <ProCard title={ti.text('Stage Funnel & Channel Share', '阶段漏斗与渠道构成')} headerBordered>
          <div class="grid gap-4 sm:grid-cols-2 items-center">
            <FunnelChart
              data={scaledFunnel}
              width={260}
              locale={ti.locale}
              showTooltip
              onSelect={(_stage, idx) => {
                const matched = tableRows[idx];
                if (matched) selectedStage = matched;
              }}
            />
            <div class="flex justify-center">
              <PieChart
                data={contentSlices}
                size={180}
                locale={ti.locale}
                showLegend
                showTooltip
                onSelect={(slice) => {
                  selectedStage = {
                    stage: slice.label,
                    count: slice.value,
                    conversion: `${slice.value}%`,
                  };
                }}
              />
            </div>
          </div>
        </ProCard>

        <ProCard title={ti.text('Hot Search Terms', '线上热门搜索词')} headerBordered>
          <div class="overflow-x-auto">
            <table class="w-full text-xs">
              <thead>
                <tr class="border-b border-border text-muted-foreground">
                  <th class="py-2 text-start font-medium">{ti.text('Keyword', '搜索词')}</th>
                  <th class="py-2 text-end font-medium">{ti.text('Users', '搜索人数')}</th>
                  <th class="py-2 text-center font-medium">{ti.text('Trend', '7 日趋势')}</th>
                  <th class="py-2 text-end font-medium">{ti.text('WoW', '周环比')}</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border/60">
                {#each hotSearchTerms as item (item.rank)}
                  <tr>
                    <td class="py-2 font-medium text-foreground">{item.term}</td>
                    <td class="py-2 text-end tabular-nums text-muted-foreground">{item.users.toLocaleString()}</td>
                    <td class="py-2">
                      <div class="flex justify-center">
                        <TinyLine data={item.trend} width={96} height={24} />
                      </div>
                    </td>
                    <td class="py-2 text-end tabular-nums {item.change.startsWith('-') ? 'text-destructive' : 'text-primary'}">
                      {item.change}
                    </td>
                  </tr>
                {/each}
              </tbody>
            </table>
          </div>
        </ProCard>
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <ProCard
          title={ti.text('ECharts Conversion Velocity', 'ECharts 转化趋势对比')}
          subTitle={ti.text('Lazy-loaded @svadmin/charts/echarts canvas/SVG adapter', '按需动态加载 ECharts 适配器')}
          headerBordered
        >
          {#await echartsPromise}
            <div class="h-56 animate-pulse rounded bg-muted/40"></div>
          {:then ec}
            <ec.EChart
              height={220}
              locale={ti.locale}
              dir={ti.dir}
              showExport
              exportFilename={`analysis-echarts-${period}`}
              option={ec.createLineOption({
                categories: barCategories,
                showLegend: true,
                series: barSeries.map((s) => ({ name: s.name, data: s.data, smooth: true, area: true })),
              })}
            />
          {:catch}
            <p class="py-8 text-center text-xs text-muted-foreground">{ti.text('ECharts adapter unavailable', 'ECharts 适配器加载失败')}</p>
          {/await}
        </ProCard>

        <ProCard
          title={ti.text('LayerChart Channel Breakdown', 'LayerChart 分时柱状对比')}
          subTitle={ti.text('Lazy-loaded @svadmin/charts/layerchart composable primitive', '按需动态加载 LayerChart 组合图')}
          headerBordered
        >
          {#await layerChartPromise}
            <div class="h-56 animate-pulse rounded bg-muted/40"></div>
          {:then lc}
            <lc.LayerBarChart
              data={scaledBars.map((b) => ({
                label: b.label,
                signups: b.value,
                baseline: Math.round(b.value * 0.84),
              }))}
              seriesKeys={compareBaseline ? ['signups', 'baseline'] : ['signups']}
              height={220}
              locale={ti.locale}
              dir={ti.dir}
              showExport
              exportFilename={`analysis-layerchart-${period}`}
              showLegend
              showTooltip
            />
          {:catch}
            <p class="py-8 text-center text-xs text-muted-foreground">{ti.text('LayerChart adapter unavailable', 'LayerChart 适配器加载失败')}</p>
          {/await}
        </ProCard>
      </div>
    </div>
  {/snippet}

  {#snippet records()}
    <ProCard
      title={ti.text('Stage Summary', '漏斗阶段摘要')}
      subTitle={ti.text('Click any stage to inspect matching order cohort', '点击任意阶段查看关联订单样本')}
      headerBordered
    >
      <div class="divide-y divide-border/60 text-xs">
        {#each tableRows as row (row.stage)}
          <div class="flex items-center justify-between py-2">
            <span class="font-medium text-foreground">{row.stage}</span>
            <div class="flex items-center gap-3 tabular-nums">
              <span class="text-muted-foreground">{row.count.toLocaleString()}</span>
              <Badge variant="secondary">{row.conversion}</Badge>
              <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => { selectedStage = row; }}>
                {ti.text('Inspect', '查看')}
              </Button>
            </div>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}
</AnalysisTemplate>

<DetailDrawer
  open={selectedStage !== null}
  title={selectedStage ? `${ti.text('Stage', '阶段')}: ${selectedStage.stage}` : ti.text('Stage Detail', '阶段详情')}
  description={`${ti.text('Window', '周期')} ${period.toUpperCase()} · ${ti.text('Channel', '渠道')} ${channel}`}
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
          { label: ti.text('Stage Name', '阶段名称'), value: selectedStage.stage },
          { label: ti.text('Cohort Count', '转化人数'), value: selectedStage.count.toLocaleString() },
          { label: ti.text('Cumulative Conversion', '累计转化率'), value: selectedStage.conversion },
          { label: ti.text('Live Orders in Store', '关联实时订单'), value: String(liveOrders.length) },
        ]}
      />
      <ProCard title={ti.text('Sample Orders in Cohort', '样本订单')} headerBordered>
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
