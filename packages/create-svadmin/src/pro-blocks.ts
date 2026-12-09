import type { BlockMaterial } from './blocks';

function blockPage(body: string, imports: string, script = ''): string {
  return `<script lang="ts">
${imports}${script ? `\n${script}\n` : ''}</script>

${body}
`;
}

const PRO_BLOCK_DEFS: Array<{
  name: string;
  fileName: string;
  title: string;
  description: string;
  componentName: string;
  requires?: readonly string[];
  buildFile: () => string;
}> = [
  {
    name: 'analysis',
    fileName: 'Analysis.svelte',
    title: 'Analysis Dashboard',
    description: 'KPI metrics strip paired with analytical charts and record summary.',
    componentName: 'Analysis',
    requires: ['@svadmin/ui', '@svadmin/charts'],
    buildFile: () => blockPage(
      `<AnalysisTemplate title="Operations Analysis" description="Review revenue velocity, funnel conversion, and channel metrics.">
  {#snippet metrics()}
    <MetricBlock label="Total Revenue" value="$128,400" trend="+12.6%" />
    <MetricBlock label="Active Accounts" value="4,210" trend="+4.2%" trendTone="positive" />
    <MetricBlock label="Avg Latency" value="42ms" trend="-8.0%" trendTone="positive" />
  {/snippet}
  {#snippet charts()}
    <ChartContainer title="Conversion & Velocity" data={chartData} showExportPng>
      <BarChart series={[{ name: 'Signups', data: chartData }]} height={220} showLegend showTooltip />
    </ChartContainer>
  {/snippet}
</AnalysisTemplate>`,
      `  import { BarChart } from '@svadmin/charts';\n  import { AnalysisTemplate, ChartContainer, MetricBlock } from '@svadmin/ui';`,
      `  const chartData = [
    { label: 'Mon', value: 120 },
    { label: 'Tue', value: 164 },
    { label: 'Wed', value: 148 },
    { label: 'Thu', value: 192 },
    { label: 'Fri', value: 215 },
  ];`,
    ),
  },
  {
    name: 'card-list',
    fileName: 'CardList.svelte',
    title: 'Card List',
    description: 'Responsive multi-column card catalog powered by CardListTemplate and ProList.',
    componentName: 'CardList',
    buildFile: () => blockPage(
      `<CardListTemplate title="Service Catalog" description="Browse modular integrations and workspace capabilities.">
  {#snippet items()}
    <ProList {items} grid={{ cols: 3 }} bordered />
  {/snippet}
</CardListTemplate>`,
      `  import { CardListTemplate, ProList, type ListItem } from '@svadmin/ui';`,
      `  const items: ListItem[] = [
    { id: 'auth', title: 'Single Sign-On', subTitle: 'OIDC', description: 'Enterprise directory federation.', tags: ['Security'] },
    { id: 'audit', title: 'Audit Log Stream', subTitle: 'Realtime', description: 'Immutable workspace activity trail.', tags: ['Compliance'] },
    { id: 'billing', title: 'Usage Metering', subTitle: 'Automated', description: 'Automated quota and invoice sync.', tags: ['Billing'] },
  ];`,
    ),
  },
  {
    name: 'basic-list',
    fileName: 'BasicList.svelte',
    title: 'Basic List',
    description: 'Clean administrative collection view using BasicListTemplate and ProList.',
    componentName: 'BasicList',
    buildFile: () => blockPage(
      `<BasicListTemplate title="Task Queue" description="Track active jobs and reviewer assignments.">
  {#snippet items()}
    <ProList {items} bordered />
  {/snippet}
</BasicListTemplate>`,
      `  import { BasicListTemplate, ProList, type ListItem } from '@svadmin/ui';`,
      `  const items: ListItem[] = [
    { id: 'job-1', title: 'Nightly Billing Export', subTitle: 'Scheduled', description: 'Exports settled invoices to storage.', tags: ['Ready'] },
    { id: 'job-2', title: 'Audit Log Compaction', subTitle: 'Running', description: 'Archives logs older than 90 days.', tags: ['Active'] },
  ];`,
    ),
  },
  {
    name: 'search-list',
    fileName: 'SearchList.svelte',
    title: 'Search List',
    description: 'Filterable list workspace powered by SearchListTemplate and ProList.',
    componentName: 'SearchList',
    buildFile: () => blockPage(
      `<SearchListTemplate title="Knowledge Base" description="Search indexed guides and release playbooks.">
  {#snippet filters()}
    <ProList {items} searchable bordered />
  {/snippet}
  {#snippet items()}
    <ProList {items} grid={{ cols: 2 }} bordered />
  {/snippet}
</SearchListTemplate>`,
      `  import { SearchListTemplate, ProList, type ListItem } from '@svadmin/ui';`,
      `  const items: ListItem[] = [
    { id: 'doc-1', title: 'Access Control Handbook', subTitle: 'Security', description: 'Role and route policy configuration guide.' },
    { id: 'doc-2', title: 'Release Checklist', subTitle: 'Ops', description: 'Pre-flight verification gates and rollback steps.' },
  ];`,
    ),
  },
  {
    name: 'basic-form',
    fileName: 'BasicForm.svelte',
    title: 'Basic Form',
    description: 'Focused single-column form page powered by BasicFormTemplate and ProFormGroup.',
    componentName: 'BasicForm',
    buildFile: () => blockPage(
      `<BasicFormTemplate title="Create Workspace Project" description="Provide basic metadata and ownership details.">
  {#snippet form()}
    <ProFormGroup title="Project Metadata">
      <div class="grid gap-3">
        <label class="grid gap-1 text-xs font-medium">
          <span>Project Name</span>
          <Input bind:value={name} placeholder="e.g. core-analytics" />
        </label>
        <label class="grid gap-1 text-xs font-medium">
          <span>Owner</span>
          <Input bind:value={owner} placeholder="Primary owner" />
        </label>
      </div>
      <div class="pt-2">
        <Button size="sm" onclick={() => { saved = Boolean(name.trim()); }}>Save Project</Button>
        {#if saved}<span class="ml-3 text-xs text-muted-foreground">Saved "{name}"</span>{/if}
      </div>
    </ProFormGroup>
  {/snippet}
</BasicFormTemplate>`,
      `  import { BasicFormTemplate, Button, Input, ProFormGroup } from '@svadmin/ui';`,
      `  let name = $state('');\n  let owner = $state('');\n  let saved = $state(false);`,
    ),
  },
  {
    name: 'step-form',
    fileName: 'StepForm.svelte',
    title: 'Step Form',
    description: 'Multi-step wizard form template with sequential step validation hooks.',
    componentName: 'StepForm',
    buildFile: () => blockPage(
      `<StepFormTemplate title="Create Workspace" description="Complete each configuration stage in order." {steps} bind:currentStep>
  {#snippet stepContent(step)}
    <div class="rounded-lg border border-border bg-card p-6 text-sm">
      Step {step + 1}: {steps[step]?.title}
    </div>
  {/snippet}
</StepFormTemplate>`,
      `  import { StepFormTemplate, type FormStep } from '@svadmin/ui';`,
      `  let currentStep = $state(0);
  const steps: FormStep[] = [
    { title: 'Basic Info', description: 'Workspace name and region' },
    { title: 'Access Policy', description: 'Default member roles' },
    { title: 'Confirm', description: 'Review and launch' },
  ];`,
    ),
  },
  {
    name: 'group-form',
    fileName: 'GroupForm.svelte',
    title: 'Group Form',
    description: 'Structured grouped form layout with contextual summary panel.',
    componentName: 'GroupForm',
    buildFile: () => blockPage(
      `<GroupFormTemplate title="Grouped Configuration" description="Organize related entity attributes into clear sections.">
  {#snippet form()}
    <ProFormGroup title="Primary Section" subTitle="Identity & region" collapsible>
      <div class="grid gap-3 md:grid-cols-2">
        <label class="grid gap-1 text-xs font-medium">
          <span>Workspace Name</span>
          <Input bind:value={workspaceName} placeholder="prod-cluster" />
        </label>
        <label class="grid gap-1 text-xs font-medium">
          <span>Region</span>
          <Input bind:value={region} />
        </label>
      </div>
    </ProFormGroup>
  {/snippet}
  {#snippet summary()}
    <ProDescriptions title="Impact Summary" bordered columns={1} items={[{ key: 'w', label: 'Workspace', value: workspaceName || 'Draft' }, { key: 'r', label: 'Region', value: region }]} />
  {/snippet}
</GroupFormTemplate>`,
      `  import { GroupFormTemplate, Input, ProDescriptions, ProFormGroup } from '@svadmin/ui';`,
      `  let workspaceName = $state('');\n  let region = $state('us-east-1');`,
    ),
  },
  {
    name: 'advanced-form',
    fileName: 'AdvancedForm.svelte',
    title: 'Advanced Form',
    description: 'Wide multi-section form layout paired with a sticky FooterToolbar action bar.',
    componentName: 'AdvancedForm',
    buildFile: () => blockPage(
      `<AdvancedFormTemplate title="Advanced Provisioning" description="Configure compute, networking, and compliance rules.">
  {#snippet form()}
    <ProFormGroup title="Compute & Schedule" collapsible>
      <div class="grid gap-3 md:grid-cols-2">
        <label class="grid gap-1 text-xs font-medium">
          <span>Cluster Name</span>
          <Input bind:value={clusterName} placeholder="primary-node" />
        </label>
        <label class="grid gap-1 text-xs font-medium">
          <span>Sync Cron</span>
          <Input bind:value={cron} />
        </label>
      </div>
    </ProFormGroup>
  {/snippet}
  {#snippet footer()}
    <FooterToolbar>
      {#snippet extra()}
        <span class="text-xs text-muted-foreground">Ready for review</span>
      {/snippet}
      <Button variant="outline" size="sm" onclick={() => { clusterName = ''; }}>Reset</Button>
      <Button size="sm">Save Configuration</Button>
    </FooterToolbar>
  {/snippet}
</AdvancedFormTemplate>`,
      `  import { AdvancedFormTemplate, Button, FooterToolbar, Input, ProFormGroup } from '@svadmin/ui';`,
      `  let clusterName = $state('primary-node');\n  let cron = $state('0 */2 * * *');`,
    ),
  },
  {
    name: 'basic-detail',
    fileName: 'BasicDetail.svelte',
    title: 'Basic Detail',
    description: 'Structured read-only detail view powered by BasicDetailTemplate and ProDescriptions.',
    componentName: 'BasicDetail',
    buildFile: () => blockPage(
      `<BasicDetailTemplate title="Order #10248" eyebrow="Fulfillment" description="Inspect customer metadata and invoice totals.">
  {#snippet details()}
    <ProDescriptions title="Summary" {data} column={2} bordered />
  {/snippet}
</BasicDetailTemplate>`,
      `  import { BasicDetailTemplate, ProDescriptions, type ProDescriptionItem } from '@svadmin/ui';`,
      `  const data: ProDescriptionItem[] = [
    { key: 'customer', label: 'Customer', value: 'Acme Corp' },
    { key: 'total', label: 'Order Total', value: 2490, type: 'currency' },
    { key: 'paid', label: 'Settled', value: true, type: 'boolean' },
    { key: 'doc', label: 'Reference URL', value: 'https://example.test/orders/10248', type: 'url', copyable: true },
  ];`,
    ),
  },
  {
    name: 'advanced-detail',
    fileName: 'AdvancedDetail.svelte',
    title: 'Advanced Detail',
    description: 'Multi-panel enterprise detail page combining metrics, structured descriptions, and activity timeline.',
    componentName: 'AdvancedDetail',
    buildFile: () => blockPage(
      `<AdvancedDetailTemplate title="Release Pipeline" eyebrow="Deployment" description="Inspect rollout metrics and audit milestones.">
  {#snippet metrics()}
    <MetricBlock label="Coverage" value="98.4%" />
    <MetricBlock label="Duration" value="2m 14s" />
  {/snippet}
  {#snippet details()}
    <ProDescriptions title="Artifact Details" {data} bordered />
  {/snippet}
</AdvancedDetailTemplate>`,
      `  import { AdvancedDetailTemplate, MetricBlock, ProDescriptions, type ProDescriptionItem } from '@svadmin/ui';`,
      `  const data: ProDescriptionItem[] = [
    { key: 'version', label: 'Version', value: 'v2.4.0' },
    { key: 'health', label: 'Canary Pass Rate', value: 0.995, type: 'percent' },
    { key: 'owner', label: 'Owner', value: 'release-bot', copyable: true },
  ];`,
    ),
  },
  {
    name: 'user-info',
    fileName: 'UserInfo.svelte',
    title: 'User Profile',
    description: 'User center overview page with profile descriptions, project feed, and team side column.',
    componentName: 'UserInfo',
    buildFile: () => blockPage(
      `<UserInfoTemplate title="Account Profile" description="Manage identity metadata, team memberships, and workspace activity.">
  {#snippet projects()}
    <ProDescriptions title="Identity" {data} column={2} />
  {/snippet}
</UserInfoTemplate>`,
      `  import { ProDescriptions, UserInfoTemplate, type ProDescriptionItem } from '@svadmin/ui';`,
      `  const data: ProDescriptionItem[] = [
    { key: 'name', label: 'Display Name', value: 'Alex Lin' },
    { key: 'email', label: 'Email', value: 'alex@example.test', type: 'email', copyable: true },
  ];`,
    ),
  },
  {
    name: 'user-settings',
    fileName: 'UserSettings.svelte',
    title: 'User Settings',
    description: 'Tabbed personal account settings for profile, security credentials, and verification rules.',
    componentName: 'UserSettings',
    buildFile: () => blockPage(
      `<UserSettingsTemplate title="Personal Settings" description="Update security preferences, verification channels, and notification rules.">
  {#snippet basic()}
    <AppearanceSettings />
  {/snippet}
  {#snippet security()}
    <SecuritySettings />
  {/snippet}
  {#snippet verification()}
    <NotificationsSettings />
  {/snippet}
</UserSettingsTemplate>`,
      `  import { AppearanceSettings, NotificationsSettings, SecuritySettings, UserSettingsTemplate } from '@svadmin/ui';`,
    ),
  },
  {
    name: 'result',
    fileName: 'ResultView.svelte',
    title: 'Operation Result',
    description: 'Confirmation and outcome feedback page using ResultTemplate.',
    componentName: 'ResultView',
    buildFile: () => blockPage(
      `<ResultTemplate status="success" title="Submission Completed" subtitle="The workflow has been queued for downstream processing.">
  {#snippet actions()}
    <Button size="sm">Back to Console</Button>
  {/snippet}
</ResultTemplate>`,
      `  import { Button, ResultTemplate } from '@svadmin/ui';`,
    ),
  },
  {
    name: 'exception',
    fileName: 'ExceptionView.svelte',
    title: 'Exception Status',
    description: 'Standardized 403 / 404 / 500 error fallback page powered by ExceptionTemplate.',
    componentName: 'ExceptionView',
    buildFile: () => blockPage(
      `<ExceptionTemplate status={404} title="Page Not Found" subtitle="The requested view could not be located or you lack permission.">
  {#snippet actions()}
    <Button size="sm">Return Home</Button>
  {/snippet}
</ExceptionTemplate>`,
      `  import { Button, ExceptionTemplate } from '@svadmin/ui';`,
    ),
  },
];

export function createProBlocks(peerRange: string): BlockMaterial[] {
  return PRO_BLOCK_DEFS.map((def) => {
    const entryPath = ['./features', def.name, def.fileName].join('/');
    return {
      name: def.name,
      version: '1.0.0',
      peerRange,
      requires: def.requires ?? ['@svadmin/ui'],
      title: def.title,
      description: def.description,
      registrationHint:
        `Mount the page from your app shell or add a route:\n  import ${def.componentName} from '${entryPath}';`,
      files: (target: string) => ({
        [`src/features/${target}/${def.fileName}`]: def.buildFile(),
      }),
    };
  });
}
