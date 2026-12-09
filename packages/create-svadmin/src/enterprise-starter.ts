export interface EnterpriseStarterFile {
  path: string;
  content: string;
}

/**
 * Generates a runnable multi-page enterprise starter module (`EnterpriseStarterPage.svelte`,
 * `src/lib/enterprise-fixtures.ts` with deterministic mock `DataProvider` fixtures + `defineCommand`,
 * dedicated route wrappers under `src/pages/enterprise/`, and `src/lib/enterprise-routes.ts`)
 * wired with `@svadmin/core` `DataProvider` hooks (`useList` / `useCustom`), `@svadmin/ui/pro`,
 * and `@svadmin/charts` array datasets.
 */
export function buildEnterpriseStarterFiles(projectName: string): EnterpriseStarterFile[] {
  const safeJsName = projectName.replace(/'/g, "\\'");
  const safeAttrName = projectName.replace(/"/g, '\\"');

  const fixturesModule = `import { Type } from 'typebox';
import { defineCommand, type DataProvider } from '@svadmin/core';

export interface TelemetryPoint {
  label: string;
  value: number;
}

export interface InitiativeRecord {
  id: string;
  name: string;
  owner: string;
  status: 'Active' | 'Review';
}

export interface EnterpriseTelemetryPayload {
  series: TelemetryPoint[];
  regions: TelemetryPoint[];
}

export const enterpriseTelemetryCommand = defineCommand('enterprise.telemetry', {
  url: '/starter/telemetry',
  method: 'get',
  input: Type.Object({
    timeframe: Type.Union([Type.Literal('24h'), Type.Literal('7d')]),
  }),
  output: Type.Object({
    series: Type.Array(Type.Object({ label: Type.String(), value: Type.Number() })),
    regions: Type.Array(Type.Object({ label: Type.String(), value: Type.Number() })),
  }),
});

const TELEMETRY_BY_TIMEFRAME: Record<'24h' | '7d', TelemetryPoint[]> = {
  '24h': [
    { label: '09:00', value: 1180 },
    { label: '10:00', value: 1340 },
    { label: '11:00', value: 1420 },
    { label: '12:00', value: 1390 },
  ],
  '7d': [
    { label: 'Mon', value: 980 },
    { label: 'Wed', value: 1290 },
    { label: 'Fri', value: 1510 },
    { label: 'Sun', value: 1440 },
  ],
};

const REGION_THROUGHPUT_FIXTURE: TelemetryPoint[] = [
  { label: 'US-East', value: 480 },
  { label: 'EU-West', value: 360 },
  { label: 'AP-SG', value: 290 },
  { label: 'CN-East', value: 410 },
];

const INITIATIVE_FIXTURES: InitiativeRecord[] = [
  { id: '1', name: 'Zero-Trust SSO Migration', owner: 'Platform', status: 'Active' },
  { id: '2', name: 'Quota Billing Sync', owner: 'FinOps', status: 'Review' },
  { id: '3', name: 'Audit Log Retention Policy', owner: 'Security', status: 'Active' },
];

export function resolveEnterpriseTelemetryFixture(
  timeframe: '24h' | '7d',
): EnterpriseTelemetryPayload {
  return {
    series: TELEMETRY_BY_TIMEFRAME[timeframe].map((point) => ({ ...point })),
    regions: REGION_THROUGHPUT_FIXTURE.map((point) => ({ ...point })),
  };
}

export function resolveEnterpriseInitiativeFixtures(): InitiativeRecord[] {
  return INITIATIVE_FIXTURES.map((row) => ({ ...row }));
}

export function createEnterpriseMockDataProvider(): DataProvider {
  const store: Array<Record<string, unknown>> = INITIATIVE_FIXTURES.map((item, index) => ({
    id: index + 1,
    userId: index + 1,
    title: item.name,
    body: \`\${item.owner} · \${item.status}\`,
    owner: item.owner,
    status: item.status,
  }));

  return {
    getApiUrl: () => '/api',
    async getList({ pagination }) {
      const current = pagination?.current ?? 1;
      const pageSize = pagination?.pageSize ?? 20;
      const start = (current - 1) * pageSize;
      return {
        data: store.slice(start, start + pageSize),
        total: store.length,
      };
    },
    async getOne({ id }) {
      const found = store.find((entry) => String(entry['id']) === String(id));
      return { data: found ?? store[0] ?? {} };
    },
    async create({ variables }) {
      const created = { id: store.length + 1, ...variables };
      store.push(created);
      return { data: created };
    },
    async update({ id, variables }) {
      const idx = store.findIndex((entry) => String(entry['id']) === String(id));
      if (idx >= 0) {
        store[idx] = { ...store[idx], ...variables };
        return { data: store[idx] as Record<string, unknown> };
      }
      return { data: { id, ...variables } };
    },
    async deleteOne({ id }) {
      const idx = store.findIndex((entry) => String(entry['id']) === String(id));
      if (idx >= 0) {
        const [removed] = store.splice(idx, 1);
        return { data: removed as Record<string, unknown> };
      }
      return { data: { id } };
    },
    async custom({ url, query }) {
      if (url === '/starter/telemetry') {
        const tf = query?.['timeframe'] === '7d' ? '7d' : '24h';
        return { data: resolveEnterpriseTelemetryFixture(tf) };
      }
      return { data: {} };
    },
  };
}
`;

  const starterPage = `<script lang="ts">
  import { AreaChart, BarChart, GaugeChart } from '@svadmin/charts';
  import { useCustom, useList } from '@svadmin/core';
  import {
    BasicDetailTemplate,
    ChartContainer,
    ExceptionTemplate,
    MonitorTemplate,
    ProCard,
    ProDescriptions,
    ResultTemplate,
    SearchTableTemplate,
    StepFormTemplate,
    UserSettingsTemplate,
    WorkplaceTemplate,
  } from '@svadmin/ui/pro';
  import { Button, Input, Progress } from '@svadmin/ui/primitives';
  import { posts } from '../resource-contracts';
  import {
    enterpriseTelemetryCommand,
    resolveEnterpriseInitiativeFixtures,
    resolveEnterpriseTelemetryFixture,
    type InitiativeRecord,
  } from '../lib/enterprise-fixtures';

  interface Props {
    route: string;
    params?: Record<string, string | undefined>;
  }

  let { route }: Props = $props();
  let currentStep = $state(0);
  let submittedWorkflow = $state(false);
  let profileName = $state('${safeJsName} Operator');
  let profileEmail = $state('operator@svadmin.local');
  let profileSaved = $state(false);
  let searchFilter = $state('');
  let statusFilter = $state<'all' | 'Active' | 'Review'>('all');
  let timeframe = $state<'24h' | '7d'>('24h');
  let selectedRecordId = $state<string | null>(null);

  // Query live resource records and telemetry via @svadmin/core DataProvider hooks.
  const initiativesQuery = useList({
    resource: posts,
    pagination: { current: 1, pageSize: 6 },
    queryOptions: { retry: false },
  });

  const telemetryQuery = useCustom({
    command: enterpriseTelemetryCommand,
    get input() {
      return { timeframe };
    },
    queryOptions: { staleTime: 30_000 },
  });

  const fallbackTelemetry = $derived(resolveEnterpriseTelemetryFixture(timeframe));
  const telemetrySeries = $derived(
    telemetryQuery.query.data?.data.series ?? fallbackTelemetry.series,
  );
  const regionThroughput = $derived(
    telemetryQuery.query.data?.data.regions ?? fallbackTelemetry.regions,
  );

  const ledgerRows = $derived.by<InitiativeRecord[]>(() => {
    const providerRows = initiativesQuery.data?.data ?? [];
    if (providerRows.length === 0) {
      return resolveEnterpriseInitiativeFixtures();
    }
    return providerRows.map((row, idx) => ({
      id: String(row.id ?? idx + 1),
      name: String(row.title ?? \`Initiative #\${idx + 1}\`),
      owner: \`Team #\${String(row.userId ?? 1)}\`,
      status: Number(row.id ?? idx + 1) % 2 === 0 ? 'Review' : 'Active',
    }));
  });

  const filteredRows = $derived(
    ledgerRows.filter((r) => {
      const matchesQuery =
        !searchFilter ||
        r.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
        r.owner.toLowerCase().includes(searchFilter.toLowerCase());
      const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
      return matchesQuery && matchesStatus;
    }),
  );

  const steps = [
    { title: 'Scope', description: 'Select target resource and tenant policy' },
    { title: 'Parameters', description: 'Configure thresholds and notifications' },
    { title: 'Review', description: 'Verify configuration before submitting' },
  ];
</script>

{#if route === '/starter/workplace'}
  <WorkplaceTemplate title="Executive Workplace" description="Daily operational summary for ${safeAttrName}">
    {#snippet metrics()}
      <div class="grid gap-3 md:grid-cols-3">
        <div class="rounded-md border border-border bg-card p-3"><strong>99.95%</strong><div class="text-xs text-muted-foreground">SLA Availability</div></div>
        <div class="rounded-md border border-border bg-card p-3"><strong>42 ms</strong><div class="text-xs text-muted-foreground">Median Latency</div></div>
        <div class="rounded-md border border-border bg-card p-3"><strong>{filteredRows.length}</strong><div class="text-xs text-muted-foreground">Tracked Initiatives</div></div>
      </div>
    {/snippet}
    {#snippet primary()}
      <div class="grid gap-4 lg:grid-cols-2">
        <ProCard title="Active Delivery Tracks" headerBordered>
          <div class="space-y-3">
            {#each ledgerRows as item (item.id)}
              <div class="space-y-1">
                <div class="flex justify-between text-xs"><span class="font-medium">{item.name}</span><span class="text-muted-foreground">{item.status}</span></div>
                <Progress value={item.status === 'Active' ? 82 : 55} max={100} />
              </div>
            {/each}
          </div>
        </ProCard>
        <ChartContainer title="Regional Capacity" data={regionThroughput}>
          <BarChart data={regionThroughput} height={200} showTooltip />
        </ChartContainer>
      </div>
    {/snippet}
  </WorkplaceTemplate>
{:else if route === '/starter/monitor'}
  <MonitorTemplate title="Live Operations Monitor" description="Real-time throughput, health probes, and incident channels">
    {#snippet metrics()}
      <div class="grid gap-3 md:grid-cols-3">
        <GaugeChart value={68} max={100} unit="%" label="CPU Load" size="sm" />
        <GaugeChart value={74} max={100} unit="%" label="Memory Pool" size="sm" />
        <GaugeChart value={99.9} min={90} max={100} unit="%" label="Cluster SLA" size="sm" />
      </div>
    {/snippet}
    {#snippet chart()}
      <div class="space-y-3">
        <div class="flex gap-2">
          <Button type="button" size="sm" variant={timeframe === '24h' ? 'default' : 'outline'} onclick={() => { timeframe = '24h'; }}>Last 24h</Button>
          <Button type="button" size="sm" variant={timeframe === '7d' ? 'default' : 'outline'} onclick={() => { timeframe = '7d'; }}>Last 7d</Button>
        </div>
        <ChartContainer title="Cluster Throughput" data={telemetrySeries}>
          <AreaChart data={telemetrySeries} height={200} smooth showTooltip />
        </ChartContainer>
      </div>
    {/snippet}
  </MonitorTemplate>
{:else if route === '/starter/search-table'}
  <SearchTableTemplate title="Directory & Ledger" description="Filterable operational records">
    {#snippet filters()}
      <div class="flex flex-wrap items-center gap-2">
        <Input class="max-w-xs" placeholder="Filter records..." bind:value={searchFilter} />
        <select
          aria-label="Filter status"
          class="h-9 rounded-md border border-input bg-background px-3 text-xs"
          bind:value={statusFilter}
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Review">Review</option>
        </select>
        <Button type="button" size="sm" variant="outline" onclick={() => { searchFilter = ''; statusFilter = 'all'; selectedRecordId = null; }}>
          Reset
        </Button>
      </div>
    {/snippet}
    {#snippet table()}
      <div class="space-y-3">
        <div class="overflow-x-auto rounded-md border border-border bg-card">
          <table class="w-full text-left text-xs">
            <thead class="bg-muted/50 text-muted-foreground"><tr><th class="px-3 py-2">Record</th><th class="px-3 py-2">Owner</th><th class="px-3 py-2">Status</th><th class="px-3 py-2">Action</th></tr></thead>
            <tbody class="divide-y divide-border/60">
              {#each filteredRows as row (row.id)}
                <tr class={selectedRecordId === row.id ? 'bg-muted/40' : ''}>
                  <td class="px-3 py-2 font-medium">{row.name}</td>
                  <td class="px-3 py-2 text-muted-foreground">{row.owner}</td>
                  <td class="px-3 py-2">{row.status}</td>
                  <td class="px-3 py-2">
                    <Button type="button" size="sm" variant="ghost" onclick={() => { selectedRecordId = row.id; }}>Inspect</Button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if selectedRecordId}
          {@const chosen = ledgerRows.find((r) => r.id === selectedRecordId)}
          {#if chosen}
            <div class="rounded-md border border-border bg-muted/20 p-3 text-xs">
              Selected: <strong>{chosen.name}</strong> ({chosen.owner} · {chosen.status})
            </div>
          {/if}
        {/if}
      </div>
    {/snippet}
  </SearchTableTemplate>
{:else if route === '/starter/step-form'}
  <StepFormTemplate title="Provisioning Workflow" {steps} bind:currentStep>
    {#snippet stepContent(step: number)}
      <div class="space-y-4 rounded-md border border-border bg-card p-4 text-sm">
        <div>Step {step + 1}: {steps[step]?.title} — {steps[step]?.description}</div>
        {#if submittedWorkflow}
          <div class="rounded border border-border bg-muted/30 p-3 text-xs text-foreground">
            Provisioning request submitted for ${safeAttrName}.
          </div>
        {/if}
        <div class="flex gap-2">
          <Button type="button" size="sm" variant="outline" disabled={currentStep <= 0} onclick={() => { currentStep = Math.max(0, currentStep - 1); }}>Previous</Button>
          {#if currentStep < steps.length - 1}
            <Button type="button" size="sm" onclick={() => { currentStep = Math.min(steps.length - 1, currentStep + 1); }}>Next</Button>
          {:else}
            <Button type="button" size="sm" onclick={() => { submittedWorkflow = true; }}>Submit Provisioning</Button>
          {/if}
        </div>
      </div>
    {/snippet}
  </StepFormTemplate>
{:else if route === '/starter/detail'}
  <BasicDetailTemplate title="Deployment Specification" description="Immutable snapshot overview">
    {#snippet details()}
      <ProDescriptions
        bordered
        items={[
          { key: 'workspace', label: 'Workspace', value: '${safeJsName}', copyable: true },
          { key: 'tier', label: 'Tier', value: 'Enterprise' },
          { key: 'sla', label: 'SLA Target', value: 0.9995, type: 'percent' },
        ]}
      />
    {/snippet}
  </BasicDetailTemplate>
{:else if route === '/starter/settings'}
  <UserSettingsTemplate title="Account & Security Settings">
    {#snippet basic()}
      <div class="max-w-md space-y-3">
        <label class="grid gap-1 text-xs font-medium">
          <span>Display Name</span>
          <Input bind:value={profileName} oninput={() => { profileSaved = false; }} />
        </label>
        <label class="grid gap-1 text-xs font-medium">
          <span>Notification Email</span>
          <Input bind:value={profileEmail} oninput={() => { profileSaved = false; }} />
        </label>
        <div class="flex items-center gap-3">
          <Button type="button" size="sm" onclick={() => { profileSaved = true; }}>Save Profile</Button>
          {#if profileSaved}
            <span class="text-xs text-muted-foreground">Saved for {profileName}</span>
          {/if}
        </div>
      </div>
    {/snippet}
    {#snippet security()}
      <p class="text-sm text-muted-foreground">MFA hardware keys and session timeout rules active.</p>
    {/snippet}
    {#snippet verification()}
      <p class="text-sm text-muted-foreground">Organization domain verified.</p>
    {/snippet}
  </UserSettingsTemplate>
{:else if route === '/starter/result'}
  <ResultTemplate status="success" title="Deployment Verified" subtitle="All enterprise modules are provisioned and healthy." />
{:else}
  <ExceptionTemplate status={403} />
{/if}
`;

  function makeRoutePageWrapper(fixedRoute: string): string {
    return `<script lang="ts">
  import EnterpriseStarterPage from '../EnterpriseStarterPage.svelte';

  interface Props {
    params?: Record<string, string | undefined>;
  }

  let { params }: Props = $props();
</script>

<EnterpriseStarterPage route="${fixedRoute}" {params} />
`;
  }

  const routesModule = `import type { MenuItem } from '@svadmin/core';
import type { AdminPageRoute } from '@svadmin/ui';
import WorkplacePage from '../pages/enterprise/WorkplacePage.svelte';
import MonitorPage from '../pages/enterprise/MonitorPage.svelte';
import SearchTablePage from '../pages/enterprise/SearchTablePage.svelte';
import StepFormPage from '../pages/enterprise/StepFormPage.svelte';
import DetailPage from '../pages/enterprise/DetailPage.svelte';
import SettingsPage from '../pages/enterprise/SettingsPage.svelte';
import ResultPage from '../pages/enterprise/ResultPage.svelte';
import ExceptionPage from '../pages/enterprise/ExceptionPage.svelte';

export const enterpriseMenu: MenuItem[] = [
  {
    name: 'starter-dashboard',
    label: 'Dashboards',
    icon: 'dashboard',
    children: [
      { name: 'workplace', label: 'Workplace', href: '/starter/workplace' },
      { name: 'monitor', label: 'Monitor', href: '/starter/monitor' },
    ],
  },
  {
    name: 'starter-workflows',
    label: 'Pro Workflows',
    icon: 'list',
    children: [
      { name: 'search-table', label: 'Search Table', href: '/starter/search-table' },
      { name: 'step-form', label: 'Step Form', href: '/starter/step-form' },
      { name: 'detail', label: 'Basic Detail', href: '/starter/detail' },
    ],
  },
  {
    name: 'starter-account',
    label: 'Account & Status',
    icon: 'settings',
    children: [
      { name: 'user-settings', label: 'User Settings', href: '/starter/settings' },
      { name: 'result', label: 'Result Success', href: '/starter/result' },
      { name: 'exception', label: 'Exception 403', href: '/starter/exception' },
    ],
  },
];

export const enterpriseCustomRoutes: AdminPageRoute[] = [
  { path: '/starter/workplace', title: 'Workplace', component: WorkplacePage },
  { path: '/starter/monitor', title: 'Monitor', component: MonitorPage },
  { path: '/starter/search-table', title: 'Search Table', component: SearchTablePage },
  { path: '/starter/step-form', title: 'Step Form', component: StepFormPage },
  { path: '/starter/detail', title: 'Basic Detail', component: DetailPage },
  { path: '/starter/settings', title: 'User Settings', component: SettingsPage },
  { path: '/starter/result', title: 'Result', component: ResultPage },
  { path: '/starter/exception', title: 'Exception', component: ExceptionPage },
];
`;

  return [
    { path: 'src/lib/enterprise-fixtures.ts', content: fixturesModule },
    { path: 'src/pages/EnterpriseStarterPage.svelte', content: starterPage },
    { path: 'src/pages/enterprise/WorkplacePage.svelte', content: makeRoutePageWrapper('/starter/workplace') },
    { path: 'src/pages/enterprise/MonitorPage.svelte', content: makeRoutePageWrapper('/starter/monitor') },
    { path: 'src/pages/enterprise/SearchTablePage.svelte', content: makeRoutePageWrapper('/starter/search-table') },
    { path: 'src/pages/enterprise/StepFormPage.svelte', content: makeRoutePageWrapper('/starter/step-form') },
    { path: 'src/pages/enterprise/DetailPage.svelte', content: makeRoutePageWrapper('/starter/detail') },
    { path: 'src/pages/enterprise/SettingsPage.svelte', content: makeRoutePageWrapper('/starter/settings') },
    { path: 'src/pages/enterprise/ResultPage.svelte', content: makeRoutePageWrapper('/starter/result') },
    { path: 'src/pages/enterprise/ExceptionPage.svelte', content: makeRoutePageWrapper('/starter/exception') },
    { path: 'src/lib/enterprise-routes.ts', content: routesModule },
  ];
}
