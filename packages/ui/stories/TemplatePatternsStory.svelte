<script lang="ts">
  import WorkplaceTemplate, { type TemplateKpiItem } from '../src/components/templates/WorkplaceTemplate.svelte';
  import SearchTableTemplate from '../src/components/templates/SearchTableTemplate.svelte';
  import AccountCenterTemplate, {
    type AccountCenterApplication,
    type AccountCenterArticle,
    type AccountCenterProfile,
  } from '../src/components/templates/AccountCenterTemplate.svelte';
  import type { ProjectSummary } from '../src/components/content/ProjectCard.svelte';
  import type { TimelineItem } from '../src/components/content/AuditTimeline.svelte';
  import type { LightFilterItem } from '../src/components/light-filter-types.js';

  export interface Props {
    templateKind?: 'workplace' | 'search-table' | 'account-center';
    width?: 'narrow' | 'default' | 'wide';
    title?: string;
    description?: string;
    activeTab?: 'articles' | 'applications' | 'projects';
    theme?: 'light' | 'dark';
  }

  let {
    templateKind = 'workplace',
    width = 'default',
    title,
    description,
    activeTab = 'articles',
    theme = 'light',
  }: Props = $props();

  const kpis: TemplateKpiItem[] = [
    { label: 'Active Deployments', value: 42, trend: '+12%', trendTone: 'success' },
    { label: 'Open Alerts', value: 2, trend: '-50%', trendTone: 'info' },
    { label: 'SLA Attainment', value: '99.96%', detail: '30d rolling', trendTone: 'success' },
  ];

  const projects: ProjectSummary[] = [
    { id: 'p1', name: 'Core Data Gateway', description: 'Unified DataProvider router', status: 'active', members: 6, progress: 84 },
    { id: 'p2', name: 'Theme Token Studio', description: 'Semantic DTCG design system', status: 'completed', members: 4, progress: 100 },
  ];

  const activities: TimelineItem[] = [
    { id: 'a1', title: 'Published @svadmin/ui v0.142', timestamp: '10m ago', actor: 'Release Bot', status: 'success' },
    { id: 'a2', title: 'Synced 15 i18n locale packs', timestamp: '1h ago', actor: 'Localization CI', status: 'info' },
  ];

  const tableColumns = [
    { key: 'service', label: 'Service' },
    { key: 'owner', label: 'Owner' },
    { key: 'region', label: 'Region' },
    { key: 'status', label: 'Status', align: 'center' as const },
  ];

  const tableRows = [
    { service: 'orders-api', owner: 'Platform Core', region: 'us-west-2', status: 'Healthy' },
    { service: 'billing-worker', owner: 'FinOps', region: 'eu-central-1', status: 'Healthy' },
    { service: 'audit-stream', owner: 'Security', region: 'ap-east-1', status: 'Degraded' },
  ];

  const filterItems: LightFilterItem[] = [
    { key: 'service', label: 'Service', type: 'input', placeholder: 'Filter by service' },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Healthy', value: 'Healthy' },
        { label: 'Degraded', value: 'Degraded' },
      ],
    },
  ];
  let filterValues = $state<Record<string, unknown>>({});

  const profile: AccountCenterProfile = {
    name: 'Lin Wei',
    role: 'Principal Platform Architect',
    signature: 'Headless admin ergonomics & deterministic verification.',
    email: 'lin.wei@example.test',
    department: 'Developer Experience',
    location: 'Shanghai',
    teams: [
      { id: 't1', name: 'Design Systems', badge: 'Core' },
      { id: 't2', name: 'Runtime DX' },
    ],
  };

  let tags = $state(['Svelte 5', 'TypeScript', 'Design Tokens']);
  let currentTab = $derived<'articles' | 'applications' | 'projects'>(activeTab);

  const articles: AccountCenterArticle[] = [
    {
      id: 'art-1',
      title: 'Zero-Hallucination Schema Generation with SVAdmin',
      summary: 'Generating ResourceDefinitions from database introspection and JSON Schema.',
      tags: ['Schema', 'DX'],
      updatedAt: '2026-12-08',
      likes: 48,
      comments: 9,
    },
  ];

  const applications: AccountCenterApplication[] = [
    {
      id: 'app-1',
      name: 'Operations Workbench',
      description: 'Unified CRUD, approvals, and self-healing diagnostics.',
      activeUsers: '1.8k',
      newUsers: '140',
      category: 'Operations',
    },
  ];
</script>

<div class="p-6 bg-background text-foreground min-h-screen" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if templateKind === 'workplace'}
    <WorkplaceTemplate
      title={title ?? 'Engineering Workplace'}
      eyebrow="Workspace"
      description={description ?? 'Live overview of active projects, KPIs, and operational activity.'}
      {width}
      {kpis}
      {projects}
      {activities}
      shortcutItems={[
        { label: 'New Resource' },
        { label: 'Open Diagnostics' },
      ]}
      announcementItems={[
        { id: 'n1', title: 'Wave R4-5 release checklist verified', tag: 'Release' },
      ]}
    />
  {:else if templateKind === 'search-table'}
    <SearchTableTemplate
      title={title ?? 'Service Inventory'}
      description={description ?? 'Searchable, filterable inventory template powered by LightFilter.'}
      {width}
      {kpis}
      columns={tableColumns}
      rows={tableRows}
      {filterItems}
      bind:filterValues
    />
  {:else}
    <AccountCenterTemplate
      title={title ?? 'Account Center'}
      description={description ?? 'Profile overview, team memberships, and activity tabs.'}
      {width}
      {profile}
      bind:tags
      {articles}
      {applications}
      {projects}
      bind:activeTab={currentTab}
    />
  {/if}
</div>
