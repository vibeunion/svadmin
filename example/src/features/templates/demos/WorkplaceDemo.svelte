<script lang="ts">
  import { useList } from '@svadmin/core';
  import { AreaChart, DonutChart } from '@svadmin/charts';
  import {
    ArrowDown,
    ArrowUp,
    Bell,
    CheckCircle2,
    FileText,
    FolderKanban,
    Gauge,
    Layers,
    Rocket,
    ShieldCheck,
    Users,
  } from '@lucide/svelte';
  import {
    Badge,
    Button,
    Carousel,
    ChartContainer,
    DescriptionList,
    DetailDrawer,
    Grid,
    Input,
    Modal,
    ProCard,
    Progress,
    SegmentedControl,
    Statistic,
    Timeline,
    WorkplaceTemplate,
    toast,
  } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import {
    INITIAL_LEDGER_RECORDS,
    getContentMixSlices,
    getLedgerStatusEnum,
    getWorkplaceTrafficSeries,
    getWorkspaceActivities,
    type TemplateLedgerRecord,
  } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const projectsQuery = useList({ resource: demoContracts.project_planning, pagination: { mode: 'off' } });
  const liveProjects = $derived(demoRenderers.project_planning.records(projectsQuery.data?.data ?? []));

  let trackFilter = $state<'all' | 'On Track' | 'In Review' | 'At Risk'>('all');
  let contentType = $state<'text' | 'image' | 'video'>('text');
  let sortDesc = $state(true);
  let projectTracks = $state([
    { id: 't1', nameEn: 'Zero-Trust SSO Migration', nameZh: '零信任 SSO 架构迁移', ownerEn: 'Platform Team', ownerZh: '平台架构组', progress: 86, status: 'On Track' as const },
    { id: 't2', nameEn: 'Billing Quota Metering v2', nameZh: '计费配额计量 v2', ownerEn: 'FinOps Squad', ownerZh: '业财协同组', progress: 64, status: 'In Review' as const },
    { id: 't3', nameEn: 'EU Audit Export Pipeline', nameZh: '欧洲合规审计导出管道', ownerEn: 'Compliance Core', ownerZh: '安全合规组', progress: 45, status: 'At Risk' as const },
  ]);
  let approvals = $state<TemplateLedgerRecord[]>(INITIAL_LEDGER_RECORDS.slice(0, 4).map((r) => ({ ...r })));
  let extraActivities = $state<Array<{ id: string; title: string; time: string; tone: 'success' | 'warning' | 'info' }>>([]);
  let inspectedApproval = $state<TemplateLedgerRecord | null>(null);
  let selectedChartSlice = $state<{ title: string; detail: string } | null>(null);
  let trafficBrushRange = $state<[number, number] | null>(null);
  let announcementModalOpen = $state(false);
  let newAnnouncementText = $state('');
  let customAnnouncements = $state<Array<{ title: string; tagEn: string; tagZh: string }>>([]);
  let recentVisited = $state<Array<{ id: string; labelEn: string; labelZh: string }>>([
    { id: 'monitor', labelEn: 'Live Monitor', labelZh: '实时监控' },
    { id: 'search-table', labelEn: 'Search Table', labelZh: '查询表格' },
    { id: 'analysis-multi', labelEn: 'Multi-Dimension', labelZh: '多维分析' },
  ]);

  function visitShortcut(id: string, labelEn: string, labelZh: string): void {
    recentVisited = [{ id, labelEn, labelZh }, ...recentVisited.filter((r) => r.id !== id)].slice(0, 4);
    onNavigate?.(id);
  }

  const baseAnnouncements = $derived([
    { title: ti.text('Q1 compliance cutoff Friday 18:00 UTC', 'Q1 合规审计窗口本周五 18:00 截止'), tag: ti.text('Pinned', '置顶') },
    { title: ti.text('Dual-reviewer guard enabled for high-tier quotas', '高配额变更已启用双人复核守卫'), tag: ti.text('Policy', '制度') },
  ]);
  const announcementsList = $derived([
    ...customAnnouncements.map((a) => ({ title: a.title, tag: ti.text(a.tagEn, a.tagZh) })),
    ...baseAnnouncements,
  ]);
  const activities = $derived([...extraActivities, ...getWorkspaceActivities(ti.isZh)]);
  const statusEnum = $derived(getLedgerStatusEnum(ti.isZh));
  const trafficSeries = $derived(getWorkplaceTrafficSeries(ti.isZh));
  const trafficRows = $derived(trafficSeries[0]?.data ?? []);
  const trafficColumns = $derived([
    { key: 'label', label: ti.text('Day', '星期') },
    { key: 'value', label: ti.text('Processed', '处理量') },
  ]);
  const contentSlices = $derived(getContentMixSlices(ti.isZh));

  const contentRankItems = $derived.by(() => {
    const raw = [
      { id: 'c1', type: 'text' as const, title: ti.text('Multi-region SLA Playbook', '多区 SLA 保障手册'), clicks: 4820, growth: '+18.4%' },
      { id: 'c2', type: 'text' as const, title: ti.text('Schema Governance Checklist', 'Schema 治理检查清单'), clicks: 3690, growth: '+12.1%' },
      { id: 'c3', type: 'text' as const, title: ti.text('Token Budget Optimization', '设计令牌与对比度指南'), clicks: 2940, growth: '+7.6%' },
      { id: 'c4', type: 'image' as const, title: ti.text('Edge Topology Architecture', '边缘拓扑架构图谱'), clicks: 5410, growth: '+22.3%' },
      { id: 'c5', type: 'image' as const, title: ti.text('Order Fulfillment Funnel', '订单履约转化漏斗图'), clicks: 3180, growth: '+9.5%' },
      { id: 'c6', type: 'video' as const, title: ti.text('Live Incident Drill Recording', '线上故障演练实录'), clicks: 6150, growth: '+26.8%' },
      { id: 'c7', type: 'video' as const, title: ti.text('Workspace Onboarding Walkthrough', '工作台快速上手视频'), clicks: 4230, growth: '+15.0%' },
    ];
    return raw
      .filter((item) => item.type === contentType)
      .sort((a, b) => (sortDesc ? b.clicks - a.clicks : a.clicks - b.clicks));
  });

  const promoSlides = $derived([
    {
      title: ti.text('Wave R5 Automation Suite', 'R5 自动化审批引擎上线'),
      desc: ti.text('Zero-latency workflow triggers across 14 regions.', '覆盖 14 个区域节点的毫秒级工作流编排。'),
    },
    {
      title: ti.text('Unified Audit Ledger v2', '统一审计台账 v2'),
      desc: ti.text('Export verifiable compliance packets in one click.', '一键导出可验证的合规审计档案。'),
    },
    {
      title: ti.text('Edge Telemetry Alerts', '边缘遥测实时告警'),
      desc: ti.text('Sub-second anomaly detection on P95 latency spikes.', '秒级捕捉 P95 延迟毛刺与配额波动。'),
    },
  ]);

  const trackFilterOptions = $derived([
    { value: 'all' as const, label: ti.text('All', '全部') },
    { value: 'On Track' as const, label: ti.text('On Track', '正常') },
    { value: 'In Review' as const, label: ti.text('In Review', '评审中') },
    { value: 'At Risk' as const, label: ti.text('At Risk', '高风险') },
  ]);

  const contentTabOptions = $derived([
    { value: 'text' as const, label: ti.text('Text', '文本') },
    { value: 'image' as const, label: ti.text('Image', '图文') },
    { value: 'video' as const, label: ti.text('Video', '视频') },
  ]);

  const visibleTracks = $derived(
    trackFilter === 'all' ? projectTracks : projectTracks.filter((t) => t.status === trackFilter),
  );
  const pendingCount = $derived(approvals.filter((r) => r.status === 'review').length);

  function statusLabelText(status: TemplateLedgerRecord['status']): string {
    const entry = statusEnum[status];
    return (typeof entry === 'string' ? entry : entry?.text) ?? status;
  }

  function advanceTrack(id: string): void {
    projectTracks = projectTracks.map((t) => {
      if (t.id !== id) return t;
      const nextProgress = Math.min(100, t.progress + 10);
      return { ...t, progress: nextProgress, status: nextProgress >= 80 ? 'On Track' : t.status };
    });
    toast.success(ti.text('Milestone progress updated', '里程碑进度已更新'));
  }

  function decideApproval(id: string, decision: 'approved' | 'rejected'): void {
    const target = approvals.find((a) => a.id === id);
    approvals = approvals.map((a) => (a.id === id ? { ...a, status: decision } : a));
    if (target) {
      extraActivities = [
        {
          id: `act-${extraActivities.length + 1}`,
          title: ti.text(
            `${decision === 'approved' ? 'Approved' : 'Rejected'} ${target.name}`,
            `${decision === 'approved' ? '已批准' : '已退回'} ${target.name}`,
          ),
          time: ti.text('Just now', '刚刚'),
          tone: decision === 'approved' ? ('success' as const) : ('warning' as const),
        },
        ...extraActivities.slice(0, 4),
      ];
      toast.success(ti.text(`${target.name} marked as ${decision}`, `${target.name} 状态已更新`));
    }
    if (inspectedApproval?.id === id) {
      inspectedApproval = { ...inspectedApproval, status: decision };
    }
  }

  function addAnnouncement(): void {
    const text = newAnnouncementText.trim();
    if (!text) return;
    customAnnouncements = [{ title: text, tagEn: 'New', tagZh: '最新' }, ...customAnnouncements];
    newAnnouncementText = '';
    announcementModalOpen = false;
    toast.success(ti.text('Announcement published', '公告已发布'));
  }
</script>

<WorkplaceTemplate
  title={ti.text('Executive Workplace', '运营工作台')}
  eyebrow={ti.text('Welcome back, Avery Chen · Operations Lead', '早安，陈星宇 · 平台运营负责人')}
  description={ti.text(
    'Interactive approvals, popular content ranking, workflow telemetry, and team announcements.',
    '集成欢迎横幅、热门内容排行、流量占比分析、审批待办与公告发布的协同工作台。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('search-table')}>
      {ti.text('Browse ledger', '查看台账')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('group-form')}>
      {ti.text('Create workspace', '新建工作空间')}
    </Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={4} gap="sm">
      <div class="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <FolderKanban class="h-5 w-5" aria-hidden="true" />
        </div>
        <Statistic
          title={ti.text('Active workstreams', '线上活跃项目')}
          value={liveProjects.length || projectTracks.length}
          trend="up"
          trendLabel={ti.text('+6 this week', '本周 +6')}
        />
      </div>
      <div class="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
          <Bell class="h-5 w-5" aria-hidden="true" />
        </div>
        <Statistic
          title={ti.text('Pending approvals', '待审批事项')}
          value={pendingCount}
          trend={pendingCount === 0 ? 'down' : 'up'}
          trendLabel={pendingCount === 0 ? ti.text('Queue clear', '已清空') : ti.text('Needs sign-off', '待复核')}
        />
      </div>
      <div class="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
          <CheckCircle2 class="h-5 w-5" aria-hidden="true" />
        </div>
        <Statistic
          title={ti.text('SLA satisfaction', 'SLA 达标率')}
          value={96.4}
          precision={1}
          suffix="%"
          trend="up"
          trendLabel="+2.1%"
        />
      </div>
      <div class="flex items-start gap-3 rounded-lg border border-border bg-card p-4">
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Users class="h-5 w-5" aria-hidden="true" />
        </div>
        <Statistic
          title={ti.text('Online reviewers', '在线审核成员')}
          value={18}
          trend="up"
          trendLabel={ti.text('3 queues active', '3 个队列运行中')}
        />
      </div>
    </Grid>
  {/snippet}

  {#snippet primary()}
    <div class="grid gap-4">
      <ProCard
        title={ti.text('Popular Content Ranking', '线上热门内容排行')}
        subTitle={ti.text('Engagement breakdown by format', '按内容形态切换并按阅读点击排序')}
        headerBordered
      >
        {#snippet extra()}
          <div class="flex flex-wrap items-center gap-2">
            <SegmentedControl options={contentTabOptions} bind:value={contentType} ariaLabel={ti.text('Content format', '内容类型')} />
            <Button variant="ghost" size="sm" onclick={() => { sortDesc = !sortDesc; }}>
              {#if sortDesc}<ArrowDown class="me-1 h-3.5 w-3.5" aria-hidden="true" />{:else}<ArrowUp class="me-1 h-3.5 w-3.5" aria-hidden="true" />{/if}
              {ti.text('Clicks', '点击量')}
            </Button>
          </div>
        {/snippet}
        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr class="h-10 border-b border-border bg-muted/60 text-foreground">
                <th class="px-3 py-2 text-start font-medium">{ti.text('Rank', '排名')}</th>
                <th class="px-3 py-2 text-start font-medium">{ti.text('Title', '内容标题')}</th>
                <th class="px-3 py-2 text-end font-medium">{ti.text('Clicks', '点击数')}</th>
                <th class="px-3 py-2 text-end font-medium">{ti.text('Daily Trend', '日涨幅')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/70">
              {#each contentRankItems as item, idx (item.id)}
                <tr class="h-10 transition-colors hover:bg-muted/40">
                  <td class="px-3 py-2">
                    <span class="inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-semibold {idx === 0 ? 'bg-primary text-primary-foreground' : idx < 3 ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}">
                      {idx + 1}
                    </span>
                  </td>
                  <td class="px-3 py-2 font-medium text-foreground">{item.title}</td>
                  <td class="px-3 py-2 text-end tabular-nums text-foreground">{item.clicks.toLocaleString()}</td>
                  <td class="px-3 py-2 text-end tabular-nums font-medium text-success">{item.growth}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </ProCard>

      <ProCard
        title={ti.text('Active Delivery Tracks', '进行中的交付轨道')}
        subTitle={ti.text('Filter or bump milestone completion', '按状态筛选或直接推进里程碑进度')}
        headerBordered
      >
        {#snippet extra()}
          <div class="flex flex-wrap items-center gap-2">
            <SegmentedControl options={trackFilterOptions} bind:value={trackFilter} ariaLabel={ti.text('Filter delivery tracks', '筛选交付轨道')} />
            <Button variant="ghost" size="sm" onclick={() => onNavigate?.('card-list')}>
              {ti.text('Catalog', '能力目录')}
            </Button>
          </div>
        {/snippet}
        <div class="grid gap-3 md:grid-cols-3">
          {#each visibleTracks as track (track.id)}
            <div class="rounded-md border border-border bg-background p-3 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium text-foreground truncate">{ti.text(track.nameEn, track.nameZh)}</span>
                <Badge variant={track.status === 'At Risk' ? 'destructive' : 'secondary'}>
                  {track.status === 'On Track' ? ti.text('On Track', '正常') : track.status === 'In Review' ? ti.text('In Review', '评审中') : ti.text('At Risk', '高风险')}
                </Badge>
              </div>
              <p class="text-xs text-muted-foreground">{ti.text(track.ownerEn, track.ownerZh)}</p>
              <Progress value={track.progress} max={100} />
              <div class="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
                <span>{ti.text(`${track.progress}% complete`, `已完成 ${track.progress}%`)}</span>
                <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => advanceTrack(track.id)}>+10%</Button>
              </div>
            </div>
          {/each}
        </div>
      </ProCard>

      <ProCard
        title={ti.text('Priority Approvals', '优先审批队列')}
        subTitle={ti.text('Inline sign-off & inspection drawer', '支持行内审批与右侧详情抽屉核验')}
        headerBordered
      >
        <div class="divide-y divide-border/60">
          {#each approvals as record (record.id)}
            <div class="flex flex-wrap items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0">
              <div class="min-w-0">
                <p class="text-sm font-medium text-foreground truncate">{record.name}</p>
                <p class="text-xs text-muted-foreground">{record.owner} · {record.amount} · {record.updatedAt}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <Badge variant={record.status === 'approved' ? 'default' : record.status === 'rejected' ? 'destructive' : 'secondary'}>
                  {statusLabelText(record.status)}
                </Badge>
                {#if record.status !== 'approved'}
                  <Button variant="outline" size="sm" onclick={() => decideApproval(record.id, 'approved')}>
                    {ti.text('Approve', '批准')}
                  </Button>
                {/if}
                <Button variant="ghost" size="sm" onclick={() => { inspectedApproval = record; }}>
                  {ti.text('Inspect', '查看')}
                </Button>
              </div>
            </div>
          {/each}
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet contentPercentage()}
    <div class="grid gap-4">
      {#if selectedChartSlice}
        <div class="flex items-center justify-between gap-2 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-xs" role="status">
          <div>
            <span class="font-semibold text-foreground">{selectedChartSlice.title}</span>
            <span class="ms-2 text-muted-foreground">{selectedChartSlice.detail}</span>
          </div>
          <Button variant="ghost" size="sm" class="h-6 px-2 text-xs" onclick={() => { selectedChartSlice = null; }}>
            {ti.text('Clear', '清除')}
          </Button>
        </div>
      {/if}
      <ChartContainer
        title={ti.text('Weekly Workflow Volume', '本周工作流处理趋势')}
        description={ti.text('Daily processed items across clusters', '各集群每日处理请求量统计')}
        data={trafficRows}
        columns={trafficColumns}
        exportFilename="workplace-workflow-volume"
        bind:brushRange={trafficBrushRange}
        showExportPng
      >
        <AreaChart
          categories={trafficRows.map((d) => d.label)}
          series={trafficSeries.map((s) => ({ name: s.name, data: s.data.map((d) => d.value) }))}
          height={190}
          smooth
          locale={ti.locale}
          showLegend
          showTooltip
          onBrushChange={(next) => { trafficBrushRange = next; }}
          onSelect={(payload) => {
            selectedChartSlice = {
              title: payload.label,
              detail: `${payload.values[0]?.series ?? ti.text('Processed', '处理量')}: ${payload.values[0]?.value ?? 0}`,
            };
          }}
        />
      </ChartContainer>
      <ProCard title={ti.text('Content Ratio', '内容流量占比')} headerBordered>
        <div class="flex justify-center">
          <DonutChart
            data={contentSlices}
            size={185}
            locale={ti.locale}
            showLegend
            showTooltip
            onSelect={(slice) => {
              selectedChartSlice = {
                title: slice.label,
                detail: `${slice.value}%`,
              };
            }}
          />
        </div>
      </ProCard>
    </div>
  {/snippet}

  {#snippet secondary()}
    <ProCard title={ti.text('Recent Activity', '近期动态')} headerBordered>
      <Timeline items={activities} />
    </ProCard>
  {/snippet}

  {#snippet shortcuts()}
    <ProCard title={ti.text('Quick Shortcuts', '快捷操作入口')} headerBordered>
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-2">
          <Button variant="outline" size="sm" class="justify-start" onclick={() => visitShortcut('step-form', 'Step Form', '分步向导')}>
            <Rocket class="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {ti.text('Launch wizard', '向导创建')}
          </Button>
          <Button variant="outline" size="sm" class="justify-start" onclick={() => visitShortcut('monitor', 'Live Monitor', '实时监控')}>
            <Gauge class="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {ti.text('Live monitor', '实时监控')}
          </Button>
          <Button variant="outline" size="sm" class="justify-start" onclick={() => visitShortcut('analysis', 'Data Analysis', '数据分析')}>
            <Layers class="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {ti.text('Analytics', '数据分析')}
          </Button>
          <Button variant="outline" size="sm" class="justify-start" onclick={() => { announcementModalOpen = true; }}>
            <Bell class="me-1.5 h-3.5 w-3.5" aria-hidden="true" />
            {ti.text('Post notice', '发布公告')}
          </Button>
        </div>
        <div class="border-t border-border/70 pt-2.5">
          <p class="mb-1.5 text-xs font-medium text-muted-foreground">{ti.text('Recently Visited', '最近访问')}</p>
          <div class="flex flex-wrap gap-1.5">
            {#each recentVisited as item (item.id)}
              <button
                type="button"
                class="rounded bg-muted px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary cursor-pointer"
                onclick={() => visitShortcut(item.id, item.labelEn, item.labelZh)}
              >
                {ti.text(item.labelEn, item.labelZh)}
              </button>
            {/each}
          </div>
        </div>
      </div>
    </ProCard>
  {/snippet}

  {#snippet media()}
    <ProCard title={ti.text('Platform Highlights', '平台动态轮播')} headerBordered>
      <Carousel count={promoSlides.length} indicatorType="dot" arrowType="hover" ariaLabel={ti.text('Highlights', '平台亮点')}>
        {#snippet children(idx)}
          {@const slide = promoSlides[idx]}
          <div class="rounded-md bg-muted/40 p-4 text-xs">
            <div class="flex items-center gap-1.5 font-semibold text-foreground">
              <ShieldCheck class="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{slide?.title}</span>
            </div>
            <p class="mt-1.5 text-muted-foreground">{slide?.desc}</p>
          </div>
        {/snippet}
      </Carousel>
    </ProCard>
  {/snippet}

  {#snippet announcements()}
    <ProCard title={ti.text('Announcements', '团队公告')} headerBordered>
      {#snippet extra()}
        <Button variant="ghost" size="sm" onclick={() => { announcementModalOpen = true; }}>
          {ti.text('+ Publish', '+ 发布')}
        </Button>
      {/snippet}
      <div class="grid gap-2 text-xs">
        {#each announcementsList as notice (notice.title)}
          <div class="flex items-center justify-between gap-2 rounded border border-border/60 p-2.5">
            <span class="font-medium text-foreground">{notice.title}</span>
            <Badge variant="secondary">{notice.tag}</Badge>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}

  {#snippet docs()}
    <ProCard title={ti.text('Runbooks & Playbooks', '帮助文档与规范')} headerBordered>
      <div class="flex flex-col gap-1.5 text-xs">
        <button type="button" class="inline-flex items-center gap-1.5 text-start text-primary hover:underline cursor-pointer" onclick={() => onNavigate?.('basic-detail')}>
          <FileText class="h-3.5 w-3.5" aria-hidden="true" />
          {ti.text('Operations onboarding guide', '运营接入与值守手册')}
        </button>
        <button type="button" class="inline-flex items-center gap-1.5 text-start text-primary hover:underline cursor-pointer" onclick={() => onNavigate?.('advanced-detail')}>
          <FileText class="h-3.5 w-3.5" aria-hidden="true" />
          {ti.text('Incident escalation matrix', '异常分级响应矩阵')}
        </button>
        <button type="button" class="inline-flex items-center gap-1.5 text-start text-primary hover:underline cursor-pointer" onclick={() => onNavigate?.('user-settings')}>
          <FileText class="h-3.5 w-3.5" aria-hidden="true" />
          {ti.text('Security & token rotation', '安全凭据与密钥轮换')}
        </button>
      </div>
    </ProCard>
  {/snippet}
</WorkplaceTemplate>

<DetailDrawer
  open={inspectedApproval !== null}
  title={inspectedApproval?.name ?? ti.text('Approval Inspection', '审批详情核验')}
  description={inspectedApproval ? `${inspectedApproval.owner} · ${inspectedApproval.region}` : ''}
  statusLabel={inspectedApproval ? statusLabelText(inspectedApproval.status) : ''}
  statusTone={inspectedApproval?.status === 'approved' ? 'success' : inspectedApproval?.status === 'rejected' ? 'danger' : 'warning'}
  onClose={() => { inspectedApproval = null; }}
>
  {#if inspectedApproval}
    <DescriptionList
      columns={1}
      bordered
      layout="horizontal"
      items={[
        { label: ti.text('Record ID', '记录编号'), value: inspectedApproval.id },
        { label: ti.text('Owner', '负责人'), value: inspectedApproval.owner },
        { label: ti.text('Budget Amount', '预算金额'), value: inspectedApproval.amount },
        { label: ti.text('Updated At', '更新时间'), value: inspectedApproval.updatedAt },
      ]}
    />
  {/if}
  {#snippet footer()}
    {#if inspectedApproval}
      <div class="flex justify-end gap-2">
        <Button variant="destructive" size="sm" onclick={() => { if (inspectedApproval) decideApproval(inspectedApproval.id, 'rejected'); }}>
          {ti.text('Reject', '驳回')}
        </Button>
        <Button size="sm" onclick={() => { if (inspectedApproval) decideApproval(inspectedApproval.id, 'approved'); }}>
          {ti.text('Approve', '批准')}
        </Button>
      </div>
    {/if}
  {/snippet}
</DetailDrawer>

<Modal.Root bind:open={announcementModalOpen}>
  <Modal.Content>
    <Modal.Header>
      <Modal.Title>{ti.text('Publish Workspace Announcement', '发布工作台公告')}</Modal.Title>
      <Modal.Description>{ti.text('Broadcast an operational update to all workspace operators.', '向全体工作台成员广播一条运营通知。')}</Modal.Description>
    </Modal.Header>
    <div class="py-3">
      <Input
        aria-label={ti.text('Announcement text', '公告内容')}
        placeholder={ti.text('Enter announcement notice...', '输入公告内容…')}
        bind:value={newAnnouncementText}
      />
    </div>
    <Modal.Footer>
      <Button variant="outline" size="sm" onclick={() => { announcementModalOpen = false; }}>
        {ti.text('Cancel', '取消')}
      </Button>
      <Button size="sm" onclick={addAnnouncement}>
        {ti.text('Publish', '发布')}
      </Button>
    </Modal.Footer>
  </Modal.Content>
</Modal.Root>
