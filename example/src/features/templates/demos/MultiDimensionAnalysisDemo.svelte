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
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const dealsQuery = useList({ resource: demoContracts.crm_deals, pagination: { mode: 'off' } });
  const deals = $derived(demoRenderers.crm_deals.records(dealsQuery.data?.data ?? []));

  let dimension = $state<'region' | 'product' | 'channel'>('region');
  let period = $state<'7d' | '30d' | '90d'>('30d');
  let stackedBars = $state(true);
  let comparePreviousQuarter = $state(true);
  let inspectedSegment = $state<{ label: string; score: number } | null>(null);
  let brushRange = $state<[number, number] | null>(null);

  const periodFactor = $derived(period === '7d' ? 0.32 : period === '90d' ? 2.65 : 1);
  const compositeScore = $derived(period === '7d' ? 86 : period === '90d' ? 91 : 88);

  const dimensionOptions = $derived([
    { value: 'region' as const, label: ti.text('Region', '区域维度') },
    { value: 'product' as const, label: ti.text('Product', '产品线') },
    { value: 'channel' as const, label: ti.text('Channel', '触达渠道') },
  ]);

  const periodOptions = $derived([
    { value: '7d' as const, label: ti.text('7D', '近 7 日') },
    { value: '30d' as const, label: ti.text('30D', '近 30 日') },
    { value: '90d' as const, label: ti.text('90D', '近 90 日') },
  ]);

  const dimensionDataset = $derived({
    region: {
      bars: [
        { name: ti.text('Direct', '直销'), data: [{ label: 'NA', value: 88 }, { label: 'EMEA', value: 72 }, { label: 'APAC', value: 64 }] },
        { name: ti.text('Partner', '伙伴'), data: [{ label: 'NA', value: 34 }, { label: 'EMEA', value: 45 }, { label: 'APAC', value: 52 }] },
      ],
      dual: [
        { label: 'NA', barValue: 122, lineValue: 4.8 },
        { label: 'EMEA', barValue: 117, lineValue: 4.3 },
        { label: 'APAC', barValue: 116, lineValue: 4.6 },
      ],
      breakdown: [
        { label: ti.text('North America', '北美大区'), score: 84 },
        { label: ti.text('Europe & UK', '欧洲及英国'), score: 71 },
        { label: ti.text('Asia Pacific', '亚太地区'), score: 66 },
      ],
    },
    product: {
      bars: [
        { name: ti.text('Core', '核心版'), data: [{ label: 'Studio', value: 94 }, { label: 'Cloud', value: 82 }, { label: 'CLI', value: 58 }] },
        { name: ti.text('Add-ons', '增值包'), data: [{ label: 'Studio', value: 28 }, { label: 'Cloud', value: 46 }, { label: 'CLI', value: 39 }] },
      ],
      dual: [
        { label: 'Studio', barValue: 122, lineValue: 4.9 },
        { label: 'Cloud', barValue: 128, lineValue: 4.5 },
        { label: 'CLI', barValue: 97, lineValue: 4.7 },
      ],
      breakdown: [
        { label: ti.text('Enterprise Studio', '企业工作台版'), score: 91 },
        { label: ti.text('Managed Cloud', '托管云版本'), score: 78 },
        { label: ti.text('Developer CLI', '开发者工具链'), score: 62 },
      ],
    },
    channel: {
      bars: [
        { name: ti.text('Inbound', '自然引入'), data: [{ label: 'Web', value: 76 }, { label: 'Docs', value: 64 }, { label: 'CLI', value: 48 }] },
        { name: ti.text('Outbound', '主动触达'), data: [{ label: 'Web', value: 42 }, { label: 'Docs', value: 29 }, { label: 'CLI', value: 35 }] },
      ],
      dual: [
        { label: 'Web', barValue: 118, lineValue: 4.2 },
        { label: 'Docs', barValue: 93, lineValue: 4.8 },
        { label: 'CLI', barValue: 83, lineValue: 4.9 },
      ],
      breakdown: [
        { label: ti.text('Organic Search', '自然检索'), score: 79 },
        { label: ti.text('Docs Sandbox', '文档沙箱转化'), score: 74 },
        { label: ti.text('CLI Generator', '脚手架生成'), score: 68 },
      ],
    },
  });

  const rawData = $derived(dimensionDataset[dimension]);
  const activeData = $derived({
    bars: rawData.bars.map((series) => ({
      ...series,
      data: series.data.map((point) => ({ ...point, value: Math.round(point.value * periodFactor) })),
    })),
    dual: rawData.dual.map((point) => ({
      ...point,
      barValue: Math.round(point.barValue * periodFactor),
    })),
    breakdown: rawData.breakdown,
  });
  const barCategories = $derived(activeData.bars[0]?.data.map((d) => d.label) ?? []);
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
    { key: 'category', label: ti.text('Segment', '细分维度') },
    ...activeData.bars.map((s) => ({ key: s.name, label: s.name })),
  ]);
  const barSeries = $derived(
    activeData.bars.map((s) => ({
      name: s.name,
      data: s.data.map((d) => d.value),
    })),
  );
  const dualTableColumns = $derived([
    { key: 'label', label: ti.text('Segment', '细分维度') },
    { key: 'barValue', label: ti.text('Accounts', '客户数') },
    { key: 'lineValue', label: 'CSAT' },
  ]);

  let lastDimension = $state<'region' | 'product' | 'channel'>('region');
  $effect(() => {
    if (dimension !== lastDimension) {
      lastDimension = dimension;
      brushRange = null;
    }
  });

  const radarIndicators = $derived([
    { name: ti.text('Growth', '增长力'), max: 100 },
    { name: ti.text('Retention', '留存率'), max: 100 },
    { name: 'NPS', max: 100 },
    { name: ti.text('Speed', '响应速度'), max: 100 },
    { name: ti.text('Adoption', '采纳度'), max: 100 },
  ]);
  const radarProfiles: Record<'region' | 'product' | 'channel', { current: number[]; prior: number[] }> = {
    region: { current: [86, 91, 84, 78, 88], prior: [74, 82, 76, 71, 79] },
    product: { current: [92, 87, 89, 85, 90], prior: [79, 80, 77, 74, 81] },
    channel: { current: [81, 89, 85, 88, 84], prior: [71, 78, 75, 76, 73] },
  };
  const radarSeries = $derived([
    { name: ti.text('Current Quarter', '本季度'), values: radarProfiles[dimension].current },
    ...(comparePreviousQuarter ? [{ name: ti.text('Previous Quarter', '上季度'), values: radarProfiles[dimension].prior }] : []),
  ]);
</script>

<MultiDimensionAnalysisTemplate
  title={ti.text('Multi-Dimension Analysis', '多维交叉分析')}
  description={ti.text(
    'Slice stacked/grouped composition, dual-axis satisfaction, and drill-down CRM deal segments.',
    '支持多维堆叠/分组对比、双轴满意度趋势、能力雷达评估与商机下钻分析。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('analysis')}>
      {ti.text('Standard analysis', '常规分析')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('workplace')}>
      {ti.text('Workplace', '工作台')}
    </Button>
  {/snippet}

  {#snippet dimensions()}
    <div class="flex flex-wrap items-center justify-between gap-3 w-full">
      <div class="flex flex-wrap items-center gap-3">
        <span class="text-xs font-medium text-muted-foreground">{ti.text('Active Dimension', '分析维度')}</span>
        <SegmentedControl options={dimensionOptions} bind:value={dimension} ariaLabel={ti.text('Analysis dimension', '分析维度')} />
        <SegmentedControl options={periodOptions} bind:value={period} ariaLabel={ti.text('Time window', '统计周期')} />
      </div>
      <div class="flex flex-wrap items-center gap-4 text-xs">
        <Checkbox bind:checked={stackedBars}>{ti.text('Stacked bars', '堆叠柱状图')}</Checkbox>
        <Checkbox bind:checked={comparePreviousQuarter}>{ti.text('Compare prior quarter', '对比上季度')}</Checkbox>
      </div>
    </div>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('Dimension Segments', '当前维度分段')} value={activeData.breakdown.length} trend="up" trendLabel={period.toUpperCase()} />
      </div>
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('CRM Deals Tracked', '关联商机数')} value={deals.length} trend="up" trendLabel={ti.text('Live pipeline', '实时管线')} />
      </div>
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('Composite Score', '综合健康分')} value={compositeScore} suffix="/ 100" trend="up" trendLabel={ti.text('+6 pts', '+6 分')} />
      </div>
    </Grid>
  {/snippet}

  {#snippet chart()}
    <div class="grid gap-4 lg:grid-cols-2">
      <ChartContainer
        title={`${stackedBars ? ti.text('Stacked', '堆叠') : ti.text('Grouped', '分组')} ${ti.text('Composition', '构成分布')} (${dimension})`}
        data={barTableData}
        columns={barTableColumns}
        exportFilename={`composition-${dimension}`}
        bind:brushRange
        showExportPng
      >
        <BarChart
          categories={barCategories}
          series={barSeries}
          height={220}
          stacked={stackedBars}
          locale={ti.locale}
          showLegend
          showTooltip
          onBrushChange={(next) => { brushRange = next; }}
          onSelect={(payload) => {
            inspectedSegment = { label: `${payload.category} · ${payload.series}`, score: payload.value };
          }}
        />
      </ChartContainer>
      <ChartContainer
        title={ti.text('Volume vs Satisfaction', '体量与满意度双轴趋势')}
        data={[...activeData.dual]}
        columns={dualTableColumns}
        exportFilename={`volume-csat-${dimension}`}
        showBrush={false}
        showExportPng
      >
        <DualAxesChart
          data={[...activeData.dual]}
          barLabel={ti.text('Accounts', '客户数')}
          lineLabel="CSAT"
          leftAxisTitle={ti.text('Accounts', '客户数')}
          rightAxisTitle="CSAT"
          rightFormat={(v) => v.toFixed(1)}
          locale={ti.locale}
          height={220}
          onSelect={(payload) => {
            inspectedSegment = {
              label: `${payload.label} · ${ti.text('Accounts', '客户数')}`,
              score: payload.barValues[0]?.value ?? 0,
            };
          }}
        />
      </ChartContainer>
    </div>
  {/snippet}

  {#snippet breakdown()}
    <ProCard title={ti.text('Capability Radar & Breakdown', '多维能力雷达与拆解')} headerBordered>
      <div class="grid gap-4 sm:grid-cols-2 items-center">
        <div class="flex justify-center">
          <RadarChart
            indicators={radarIndicators}
            series={radarSeries}
            size={230}
            locale={ti.locale}
            showLegend
            showTooltip
            onSelect={(payload) => {
              inspectedSegment = {
                label: `${payload.indicator} (${payload.series})`,
                score: payload.value,
              };
            }}
          />
        </div>
        <div class="space-y-3">
          {#each activeData.breakdown as item (item.label)}
            <div class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-medium text-foreground">{item.label}</span>
                <div class="flex items-center gap-2">
                  <span class="tabular-nums text-muted-foreground">{item.score}%</span>
                  <Button variant="ghost" size="sm" class="h-5 px-1.5 text-xs" onclick={() => { inspectedSegment = item; }}>
                    {ti.text('Drill down', '下钻')}
                  </Button>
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
    <ProCard title={ti.text('Automated Insights', '智能归因洞察')} headerBordered>
      <div class="space-y-2 text-xs">
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span>
            {ti.text(
              `Top performing ${dimension} segment outpaced target by 12%.`,
              `当前 ${dimension} 维度领先分段超出预期目标 12%。`,
            )}
          </span>
          <Badge>{ti.text('Opportunity', '增长机会')}</Badge>
        </div>
        <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
          <span>
            {ti.text(
              'Docs-to-sandbox activation correlates with +18% 90-day retention.',
              '文档沙箱激活用户 90 日留存率显著高出均值 18%。',
            )}
          </span>
          <Badge variant="secondary">{ti.text('Signal', '趋势信号')}</Badge>
        </div>
      </div>
    </ProCard>
  {/snippet}
</MultiDimensionAnalysisTemplate>

<DetailDrawer
  open={inspectedSegment !== null}
  title={inspectedSegment ? `${inspectedSegment.label} · ${ti.text('Drill-down', '下钻详情')}` : ti.text('Segment Drill-down', '分段下钻')}
  description={`${ti.text('Dimension', '维度')}: ${dimension}`}
  statusLabel={inspectedSegment ? `${inspectedSegment.score}%` : ''}
  statusTone="success"
  onClose={() => { inspectedSegment = null; }}
>
  <ProCard title={ti.text('Active CRM Deals', '关联活跃商机')} headerBordered>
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
