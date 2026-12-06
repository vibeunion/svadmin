<script lang="ts">
  import { createProviderBundle, provideAdminContext } from '@svadmin/core';
  import { DashboardPage, DataPanel, MetricBlock, ProjectCard } from '../../../packages/ui/src/components/content/index.js';
  import StatusTabs, { type StatusTabItem } from '../../../packages/ui/src/components/content/StatusTabs.svelte';
  import { Button } from '../../../packages/ui/src/components/ui/button/index.js';

  let { locale = 'zh-CN' }: { locale?: 'zh-CN' | 'en' } = $props();

  const bundle = createProviderBundle({
    dataProvider: {
      getApiUrl: () => '/fixture',
      getList: async () => ({ data: [], total: 0 }),
      getOne: async () => ({ data: {} }),
      create: async () => ({ data: {} }),
      update: async () => ({ data: {} }),
      deleteOne: async () => ({ data: {} }),
    },
  });
  provideAdminContext({ providerBundle: bundle });

  let tab = $state('all');
  const tabs: StatusTabItem[] = [
    { key: 'all', label: '综合概览' },
    { key: 'dev', label: '应用开发' },
    { key: 'ops', label: '平台运维', count: 1, tone: 'warning' },
  ];
</script>

<DashboardPage
  eyebrow="SUPACLOUD WORKSPACE"
  title={locale === 'zh-CN' ? '项目概览与工作区状态' : 'Project Overview'}
  description="DashboardPage forwards eyebrow, toolbar, and secondaryWidth; ProjectCard localizes status and progress."
  secondaryWidth="22rem"
>
  {#snippet actions()}
    <Button variant="outline" size="sm">刷新数据</Button>
  {/snippet}

  {#snippet metrics()}
    <MetricBlock label="数据库体积" value="1420 MB" detail="42 张表" trend="命中率 99.4%" trendTone="positive" />
    <MetricBlock label="活跃连接数" value={18} detail="上限 18 / 100" trend="18%" trendTone="neutral" />
    <MetricBlock label="边缘函数" value={12} detail="已预热运行" trend="健康" trendTone="positive" />
  {/snippet}

  {#snippet toolbar()}
    <StatusTabs items={tabs} bind:value={tab} variant="segmented" />
  {/snippet}

  <DataPanel title="项目卡片本地化验证">
    <div class="grid gap-4 md:grid-cols-2">
      <ProjectCard
        project={{ id: 'demo-app', name: 'Demo SaaS App', description: 'PostgreSQL 18 · Postrust · GoTrue', status: 'active', members: 6, tasks: 12, progress: 84, tags: ['prod', 'cn-shanghai'] }}
      />
      <ProjectCard
        project={{ id: 'analytics-staging', name: 'Analytics Staging', description: 'Scheduled ETL & pgvector index warmup', status: 'on-hold', members: 3, tasks: 4, progress: 45, tags: ['staging'] }}
      />
    </div>
  </DataPanel>

  {#snippet secondary()}
    <DataPanel title="运行时状态" padding="compact">
      <p class="text-xs text-muted-foreground">Selected view: {tab}</p>
    </DataPanel>
  {/snippet}
</DashboardPage>
