<script lang="ts">
  import { AccountCenterTemplate, Button, toast } from '@svadmin/ui';
  import type {
    AccountCenterApplication,
    AccountCenterArticle,
    AccountCenterProfile,
  } from '@svadmin/ui/components/templates/AccountCenterTemplate.svelte';
  import type { ProjectSummary } from '@svadmin/ui/components/content/ProjectCard.svelte';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();

  const profile = $derived<AccountCenterProfile>({
    name: 'Jordan Lee',
    role: ti.text('Principal Platform Architect', '首席平台架构师'),
    signature: ti.text(
      'Designing observable, low-latency enterprise admin consoles.',
      '专注于构建高可用、可观测的企业级智能管理后台。',
    ),
    department: ti.text('Cloud Operations Platform', '云运营平台架构部'),
    location: ti.text('San Francisco, CA', '中国 · 上海'),
    email: 'jordan.lee@example.com',
    teams: [
      { id: 't1', name: ti.text('Core UI', '核心界面组'), badge: 'C' },
      { id: 't2', name: ti.text('Platform Ops', '平台运维组'), badge: 'P' },
      { id: 't3', name: ti.text('Security Guild', '安全治理组'), badge: 'S' },
      { id: 't4', name: ti.text('Design Tokens', '设计令牌组'), badge: 'D' },
    ],
  });

  let tags = $state(['Svelte 5', 'TypeScript', 'Design Tokens', 'Multi-tenant']);
  let activeTab = $state<'articles' | 'applications' | 'projects'>('articles');

  const articles = $derived<AccountCenterArticle[]>([
    {
      id: 'art-1',
      title: ti.text('Zero-Allocation Table Virtualization in SVAdmin', 'SVAdmin 零分配虚拟滚动表格实践'),
      summary: ti.text(
        'Architectural notes on bounded memory rendering and sticky pinned headers for 50k+ ledger rows.',
        '解析五万行以上台账数据的有界内存渲染与固定列吸顶架构设计。',
      ),
      tags: [ti.text('Performance', '性能优化'), 'AutoTable'],
      updatedAt: '2026-12-01',
      likes: 128,
      stars: 46,
      comments: 19,
      href: '#/templates/search-table',
    },
    {
      id: 'art-2',
      title: ti.text('Semantic Token Governance Across Light & Dark Themes', '明暗双色主题下的语义令牌治理'),
      summary: ti.text(
        'How clean CSS variables keep status surfaces consistent across dashboard cards and modals.',
        '使用语义 CSS 变量保证仪表盘卡片、表单与弹窗在多主题下的一致性。',
      ),
      tags: ['Design Tokens', ti.text('Accessibility', '无障碍')],
      updatedAt: '2026-11-24',
      likes: 94,
      stars: 31,
      comments: 12,
      href: '#/templates/workplace',
    },
  ]);

  const applications = $derived<AccountCenterApplication[]>([
    {
      id: 'app-1',
      name: ti.text('Inventory Control Plane', '智能库存控制中心'),
      category: ti.text('Operations', '运营域'),
      description: ti.text('Real-time warehouse replenishment and SKU catalog workflows.', '实时库存补货预警与 SKU 商品流转工作台。'),
      activeUsers: '18.4k',
      newUsers: '+1,240',
    },
    {
      id: 'app-2',
      name: ti.text('Tenant Governance Hub', '多租户治理中心'),
      category: ti.text('Security', '安全域'),
      description: ti.text('RBAC policy matrix, audit streams, and SSO federation console.', 'RBAC 权限矩阵、审计流与单点登录联邦控制台。'),
      activeUsers: '9.2k',
      newUsers: '+410',
    },
  ]);

  const projects = $derived<ProjectSummary[]>([
    {
      id: 'p1',
      name: 'Multi-Region KeepAlive Shell',
      description: ti.text('Tab-scoped state persistence and instant route switching.', '页签级状态保活与毫秒级路由切换引擎。'),
      status: 'active',
      members: 8,
      tasks: 34,
      progress: 86,
      tags: ['Layout', 'KeepAlive'],
    },
    {
      id: 'p2',
      name: 'Contract-First Schema Inferencer',
      description: ti.text('TypeBox-backed forms and table projections with zero boilerplate.', '基于 TypeBox 契约零样板推导表单与表格。'),
      status: 'completed',
      members: 5,
      tasks: 22,
      progress: 100,
      tags: ['Schema', 'Core'],
    },
  ]);
</script>

<AccountCenterTemplate
  title={ti.text('Account Center', '个人中心')}
  description={ti.text(
    'Personal profile summary, interactive tag editor, and tabbed activity feed.',
    '个人名片、交互式标签管理，以及文章、应用与项目的多标签展示。',
  )}
  {profile}
  bind:tags
  bind:activeTab
  {articles}
  {applications}
  {projects}
  onTagsChange={(next) => { toast.info(ti.text(`Updated personal tags (${next.length})`, `已更新个人标签 (${next.length})`)); }}
  onArticleAction={(action, article) => {
    toast.info(ti.text(`${action} recorded on "${article.title}"`, `已在 "${article.title}" 上记录 ${action}`));
  }}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('user-settings')}>
      {ti.text('Account settings', '账号设置')}
    </Button>
  {/snippet}
</AccountCenterTemplate>
