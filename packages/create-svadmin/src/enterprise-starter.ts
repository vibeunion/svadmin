export interface EnterpriseStarterFile {
  path: string;
  content: string;
}

/**
 * Generates a runnable multi-page enterprise starter module (`EnterpriseStarterPage.svelte` + `enterprise-routes.ts`)
 * wired with `@svadmin/ui/pro` templates and grouped sidebar navigation for `--preset enterprise`.
 */
export function buildEnterpriseStarterFiles(projectName: string): EnterpriseStarterFile[] {
  const starterPage = `<script lang="ts">
  import { AreaChart, GaugeChart } from '@svadmin/charts';
  import {
    BasicDetailTemplate,
    ChartContainer,
    ExceptionTemplate,
    MonitorTemplate,
    ProCard,
    ProDescriptions,
    Progress,
    ResultTemplate,
    SearchTableTemplate,
    StepFormTemplate,
    UserSettingsTemplate,
    WorkplaceTemplate,
  } from '@svadmin/ui/pro';
  import { Button, Input } from '@svadmin/ui/primitives';

  interface Props {
    route: string;
    params?: Record<string, string | undefined>;
  }

  let { route }: Props = $props();
  let currentStep = $state(0);
  let profileName = $state('${projectName.replace(/'/g, "\\'")} Operator');
  let searchFilter = $state('');

  const telemetrySeries = [
    { label: '09:00', value: 1180 },
    { label: '10:00', value: 1340 },
    { label: '11:00', value: 1420 },
    { label: '12:00', value: 1390 },
  ];
  const ledgerRows = [
    { id: '1', name: 'Zero-Trust SSO Migration', owner: 'Platform', status: 'Active' },
    { id: '2', name: 'Quota Billing Sync', owner: 'FinOps', status: 'Review' },
  ];

  const steps = [
    { title: 'Scope', description: 'Select target resource and tenant policy' },
    { title: 'Parameters', description: 'Configure thresholds and notifications' },
    { title: 'Review', description: 'Verify configuration before submitting' },
  ];
</script>

{#if route === '/starter/workplace'}
  <WorkplaceTemplate title="Executive Workplace" description="Daily operational summary for ${projectName.replace(/"/g, '\\"')}">
    {#snippet metrics()}
      <div class="grid gap-3 md:grid-cols-3">
        <div class="rounded-md border border-border bg-card p-3"><strong>99.95%</strong><div class="text-xs text-muted-foreground">SLA Availability</div></div>
        <div class="rounded-md border border-border bg-card p-3"><strong>42 ms</strong><div class="text-xs text-muted-foreground">Median Latency</div></div>
        <div class="rounded-md border border-border bg-card p-3"><strong>18</strong><div class="text-xs text-muted-foreground">Pending Approvals</div></div>
      </div>
    {/snippet}
    {#snippet primary()}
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
      <ChartContainer title="Cluster Throughput" data={telemetrySeries}>
        <AreaChart series={[{ name: 'RPS', data: telemetrySeries }]} height={200} smooth showTooltip />
      </ChartContainer>
    {/snippet}
  </MonitorTemplate>
{:else if route === '/starter/search-table'}
  <SearchTableTemplate title="Directory & Ledger" description="Filterable operational records">
    {#snippet filters()}
      <Input class="max-w-xs" placeholder="Filter records..." bind:value={searchFilter} />
    {/snippet}
    {#snippet table()}
      <div class="overflow-x-auto rounded-md border border-border bg-card">
        <table class="w-full text-left text-xs">
          <thead class="bg-muted/50 text-muted-foreground"><tr><th class="px-3 py-2">Record</th><th class="px-3 py-2">Owner</th><th class="px-3 py-2">Status</th></tr></thead>
          <tbody class="divide-y divide-border/60">
            {#each ledgerRows.filter((r) => !searchFilter || r.name.toLowerCase().includes(searchFilter.toLowerCase())) as row (row.id)}
              <tr><td class="px-3 py-2 font-medium">{row.name}</td><td class="px-3 py-2 text-muted-foreground">{row.owner}</td><td class="px-3 py-2">{row.status}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/snippet}
  </SearchTableTemplate>
{:else if route === '/starter/step-form'}
  <StepFormTemplate title="Provisioning Workflow" {steps} bind:currentStep>
    {#snippet stepContent(step: number)}
      <div class="rounded-md border border-border bg-card p-4 text-sm">
        Step {step + 1}: {steps[step]?.title} — {steps[step]?.description}
      </div>
    {/snippet}
  </StepFormTemplate>
{:else if route === '/starter/detail'}
  <BasicDetailTemplate title="Deployment Specification" description="Immutable snapshot overview">
    {#snippet details()}
      <ProDescriptions
        bordered
        items={[
          { key: 'workspace', label: 'Workspace', value: '${projectName.replace(/'/g, "\\'")}', copyable: true },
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
          <Input bind:value={profileName} />
        </label>
        <Button type="button" size="sm">Save Profile</Button>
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

  const routesModule = `import type { MenuItem } from '@svadmin/core';
import type { AdminPageRoute } from '@svadmin/ui';
import EnterpriseStarterPage from '../pages/EnterpriseStarterPage.svelte';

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
  { path: '/starter/workplace', title: 'Workplace', component: EnterpriseStarterPage },
  { path: '/starter/monitor', title: 'Monitor', component: EnterpriseStarterPage },
  { path: '/starter/search-table', title: 'Search Table', component: EnterpriseStarterPage },
  { path: '/starter/step-form', title: 'Step Form', component: EnterpriseStarterPage },
  { path: '/starter/detail', title: 'Basic Detail', component: EnterpriseStarterPage },
  { path: '/starter/settings', title: 'User Settings', component: EnterpriseStarterPage },
  { path: '/starter/result', title: 'Result', component: EnterpriseStarterPage },
  { path: '/starter/exception', title: 'Exception', component: EnterpriseStarterPage },
];
`;

  return [
    { path: 'src/pages/EnterpriseStarterPage.svelte', content: starterPage },
    { path: 'src/lib/enterprise-routes.ts', content: routesModule },
  ];
}
