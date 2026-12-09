<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import {
    provideAdminContext,
    type DataProvider,
    type ResourceDefinition,
  } from '@svadmin/core';
  import {
    AbacPolicyMatrix,
    ApprovalChainBuilder,
    ApprovalTimeline,
    ConversionFunnel,
    GanttChart,
    KanbanBoard,
    PeriodComparisonCard,
    PivotTable,
    QuotaProgressBar,
    SensitiveDataMask,
    SystemHealthCheckDashboard,
    UsageCard,
    type ApprovalStep,
    type GanttTask,
    type KanbanCard,
    type KanbanColumn,
  } from '@svadmin/ui-enterprise';

  type StoryKind = 'bi-planning' | 'approval-workflows' | 'security-ops';

  let { kind = 'bi-planning' }: { kind?: StoryKind } = $props();

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const resources: ResourceDefinition[] = [
    { name: 'revenue', label: 'Revenue', fields: [{ key: 'region', label: 'Region', type: 'text' }] },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => '/api',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: 1 } }),
    create: async ({ variables }) => ({ data: { id: 1, ...variables } }),
    update: async ({ id, variables }) => ({ data: { id, ...variables } }),
    deleteOne: async ({ id }) => ({ data: { id } }),
  };

  provideAdminContext({
    dataProvider,
    resources,
    routerProvider: {
      go: () => {},
      back: () => {},
      parse: () => ({ pathname: '/enterprise', params: {} }),
    },
  });

  const pivotRows = [
    { region: 'North America', quarter: 'Q1', amount: 42000 },
    { region: 'North America', quarter: 'Q2', amount: 51000 },
    { region: 'Europe', quarter: 'Q1', amount: 28000 },
    { region: 'Europe', quarter: 'Q2', amount: 34500 },
  ];

  const funnelStages = [
    { id: 'leads', label: 'Qualified Leads', value: 1200 },
    { id: 'poc', label: 'Technical POC', value: 480 },
    { id: 'security', label: 'Security Review', value: 290 },
    { id: 'closed', label: 'Closed Won', value: 175 },
  ];

  const kanbanColumns: KanbanColumn[] = [
    { id: 'todo', title: 'Queued' },
    { id: 'doing', title: 'In Progress' },
    { id: 'done', title: 'Verified' },
  ];

  let kanbanCards = $state<KanbanCard[]>([
    { id: 'k1', title: 'SOC2 Evidence Export', columnId: 'todo', priority: 'high' },
    { id: 'k2', title: 'SSO Metadata Rotation', columnId: 'doing', priority: 'medium' },
    { id: 'k3', title: 'Audit Retention Check', columnId: 'done', priority: 'low' },
  ]);

  const ganttTasks: GanttTask[] = [
    { id: 'g1', title: 'Schema Freeze', startDay: 0, durationDays: 3, progress: 100, status: 'completed' },
    { id: 'g2', title: 'SSR Integration', startDay: 2, durationDays: 5, progress: 70, status: 'in_progress' },
    { id: 'g3', title: 'Release Cutover', startDay: 7, durationDays: 0, milestone: true, status: 'planned' },
  ];

  const approvalSteps: ApprovalStep[] = [
    { id: 's1', title: 'Request Submitted', approverName: 'Ada Lovelace', approverRole: 'Author', status: 'approved', time: '09:10' },
    { id: 's2', title: 'Security Sign-off', approverName: 'Grace Hopper', approverRole: 'Security Lead', status: 'running', time: 'Pending' },
    { id: 's3', title: 'Production Release', approverName: 'Alan Turing', approverRole: 'Release Owner', status: 'pending' },
  ];

  let chainCount = $state(4);
  let lastUpgraded = $state(false);
</script>

<QueryClientProvider client={queryClient}>
  {#if kind === 'bi-planning'}
    <div class="space-y-4" data-story="enterprise-bi-planning">
      <div class="grid gap-4 md:grid-cols-2">
        <PeriodComparisonCard
          title="Monthly Recurring Revenue"
          currentValue={184500}
          previousValue={156200}
          prefix="$"
        />
        <ConversionFunnel stages={funnelStages} height={240} />
      </div>
      <PivotTable
        data={pivotRows}
        rowField="region"
        rowLabel="Region"
        columnField="quarter"
        columnLabel="Quarter"
        valueField="amount"
        valueLabel="Revenue"
        ariaLabel="Regional revenue pivot table"
      />
      <div class="grid gap-4 lg:grid-cols-2">
        <KanbanBoard columns={kanbanColumns} bind:cards={kanbanCards} ariaLabel="Release readiness board" />
        <GanttChart tasks={ganttTasks} totalDays={10} ariaLabel="Rollout schedule" />
      </div>
    </div>
  {:else if kind === 'approval-workflows'}
    <div class="grid gap-4 lg:grid-cols-2" data-story="enterprise-approval-workflows">
      <ApprovalChainBuilder
        title="Release Approval Chain"
        description={`Active workflow nodes: ${chainCount}`}
        onChange={(nodes) => {
          chainCount = nodes.length;
        }}
      />
      <div class="rounded-lg border border-border bg-card p-4 space-y-3">
        <h3 class="text-sm font-semibold text-foreground">Approval Execution Timeline</h3>
        <ApprovalTimeline steps={approvalSteps} current={1} />
      </div>
    </div>
  {:else}
    <div class="space-y-4" data-story="enterprise-security-ops">
      <div class="grid gap-4 lg:grid-cols-2">
        <div class="rounded-lg border border-border bg-card p-4 space-y-3">
          <h2 class="text-sm font-semibold text-foreground">PII & Secret Masking</h2>
          <div class="flex flex-wrap items-center gap-4 text-sm">
            <div>
              <span class="text-xs text-muted-foreground block">Phone</span>
              <SensitiveDataMask value="13812345678" type="phone" />
            </div>
            <div>
              <span class="text-xs text-muted-foreground block">Email</span>
              <SensitiveDataMask value="security@svadmin.dev" type="email" />
            </div>
          </div>
          <QuotaProgressBar label="API Quota" used={7200} limit={10000} unit="req" />
        </div>
        <UsageCard
          title="Enterprise Plan Usage"
          tier="Enterprise"
          renewalDate="2027-01-01"
          upgradeText={lastUpgraded ? 'Upgrade Requested' : 'Upgrade Plan'}
          metrics={[
            { key: 'seats', label: 'Seats', used: 42, limit: 50 },
            { key: 'storage', label: 'Storage (GB)', used: 180, limit: 500, unit: 'GB' },
          ]}
          onupgrade={() => {
            lastUpgraded = true;
          }}
        />
      </div>
      <AbacPolicyMatrix title="ABAC Policy Matrix" />
      <SystemHealthCheckDashboard title="Cluster Health Inspector" systemVersion="v0.142" environment="staging" />
    </div>
  {/if}
</QueryClientProvider>
