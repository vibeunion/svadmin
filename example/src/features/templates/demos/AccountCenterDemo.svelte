<script lang="ts">
  import { AccountCenterTemplate, Button, toast } from '@svadmin/ui';
  import type {
    AccountCenterApplication,
    AccountCenterArticle,
    AccountCenterProfile,
  } from '@svadmin/ui/components/templates/AccountCenterTemplate.svelte';
  import type { ProjectSummary } from '@svadmin/ui/components/content/ProjectCard.svelte';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const profile: AccountCenterProfile = {
    name: 'Jordan Lee',
    role: 'Principal Platform Architect',
    signature: 'Designing observable, low-latency enterprise admin consoles.',
    department: 'Cloud Operations Platform',
    location: 'San Francisco, CA',
    email: 'jordan.lee@example.com',
    teams: [
      { id: 't1', name: 'Core UI', badge: 'C' },
      { id: 't2', name: 'Platform Ops', badge: 'P' },
      { id: 't3', name: 'Security Guild', badge: 'S' },
      { id: 't4', name: 'Design Tokens', badge: 'D' },
    ],
  };

  let tags = $state(['Svelte 5', 'TypeScript', 'Design Tokens', 'Multi-tenant']);
  let activeTab = $state<'articles' | 'applications' | 'projects'>('articles');

  const articles: AccountCenterArticle[] = [
    {
      id: 'art-1',
      title: 'Zero-Allocation Table Virtualization in SVAdmin',
      summary: 'Architectural notes on bounded memory rendering and sticky pinned headers for 50k+ ledger rows.',
      tags: ['Performance', 'AutoTable'],
      updatedAt: '2026-12-01',
      likes: 128,
      comments: 19,
    },
    {
      id: 'art-2',
      title: 'Semantic Token Governance Across Light & Dark Themes',
      summary: 'How clean CSS variables keep status surfaces consistent across dashboard cards and modals.',
      tags: ['Design Tokens', 'Accessibility'],
      updatedAt: '2026-11-24',
      likes: 94,
      comments: 12,
    },
  ];

  const applications: AccountCenterApplication[] = [
    {
      id: 'app-1',
      name: 'Inventory Control Plane',
      category: 'Operations',
      description: 'Real-time warehouse replenishment and SKU catalog workflows.',
      activeUsers: '18.4k',
      newUsers: '+1,240',
    },
    {
      id: 'app-2',
      name: 'Tenant Governance Hub',
      category: 'Security',
      description: 'RBAC policy matrix, audit streams, and SSO federation console.',
      activeUsers: '9.2k',
      newUsers: '+410',
    },
  ];

  const projects: ProjectSummary[] = [
    {
      id: 'p1',
      name: 'Multi-Region KeepAlive Shell',
      description: 'Tab-scoped state persistence and instant route switching.',
      status: 'active',
      members: 8,
      tasks: 34,
      progress: 86,
      tags: ['Layout', 'KeepAlive'],
    },
    {
      id: 'p2',
      name: 'Contract-First Schema Inferencer',
      description: 'TypeBox-backed forms and table projections with zero boilerplate.',
      status: 'completed',
      members: 5,
      tasks: 22,
      progress: 100,
      tags: ['Schema', 'Core'],
    },
  ];
</script>

<AccountCenterTemplate
  title="Account Center"
  description="Personal profile summary, interactive tag editor, and tabbed activity feed."
  {profile}
  bind:tags
  bind:activeTab
  {articles}
  {applications}
  {projects}
  onTagsChange={(next) => { toast.info(`Updated personal tags (${next.length})`); }}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('user-settings')}>Account settings</Button>
  {/snippet}
</AccountCenterTemplate>
