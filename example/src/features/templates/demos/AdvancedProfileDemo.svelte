<script lang="ts">
  import { useList, useUpdate } from '@svadmin/core';
  import {
    AdvancedProfileTemplate,
    Badge,
    Button,
    Grid,
    ProCard,
    ProDescriptions,
    Progress,
    SegmentedControl,
    Statistic,
    Timeline,
    toast,
  } from '@svadmin/ui';
  import type { ProDescriptionItem } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { getWorkspaceActivities } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const usersQuery = useList({ resource: demoContracts.users, pagination: { mode: 'off' } });
  const projectsQuery = useList({ resource: demoContracts.project_planning, pagination: { mode: 'off' } });
  const sessionsQuery = useList({ resource: demoContracts.security_sessions, pagination: { mode: 'off' } });
  const projectRecords = $derived(demoRenderers.project_planning.records(projectsQuery.data?.data ?? []));
  const sessions = $derived(demoRenderers.security_sessions.records(sessionsQuery.data?.data ?? []));
  const primaryProject = $derived(projectRecords[0]);
  const updateProject = useUpdate({
    resource: demoContracts.project_planning,
    get id() { return primaryProject?.id ?? 1; },
  });

  let activeSection = $state<'overview' | 'security'>('overview');
  const sectionOptions = $derived([
    { value: 'overview' as const, label: ti.text('Overview & Projects', '项目概览') },
    { value: 'security' as const, label: ti.text('Sessions & Permissions', '会话与权限') },
  ]);

  const users = $derived(demoRenderers.users.records(usersQuery.data?.data ?? []));
  const activities = $derived(getWorkspaceActivities(ti.isZh));

  const editableProjectItems = $derived<ProDescriptionItem[]>(
    primaryProject
      ? [
          { key: 'milestone', label: ti.text('Active Milestone', '当前里程碑'), value: primaryProject.milestone, editable: true },
          { key: 'status', label: ti.text('Status', '状态'), value: primaryProject.status, type: 'badge' },
          { key: 'dueDate', label: ti.text('Due Date', '截止日期'), value: primaryProject.dueDate, type: 'date' },
          { key: 'confidence', label: ti.text('Confidence', '完成信心度'), value: primaryProject.confidence, type: 'percent', scale: '100' },
        ]
      : [],
  );

  async function handleProjectEdit(key: string, value: unknown): Promise<void> {
    if (!primaryProject) return;
    await updateProject.mutation.mutateAsync({
      variables: { [key]: value },
    });
    toast.success(ti.text(`Updated milestone ${key}`, `已更新里程碑 ${key}`));
  }
</script>

<AdvancedProfileTemplate
  title={ti.text('Advanced Enterprise Profile', '高级企业资料页')}
  eyebrow={ti.text('Team · Projects · Security', '团队 · 项目 · 安全会话')}
  description={ti.text(
    'Multi-resource DataProvider profile combining editable milestone metadata, sessions, and KPIs.',
    '聚合多资源 DataProvider 查询，提供可编辑里程碑属性、设备会话与权限视图。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-profile')}>
      {ti.text('Basic profile', '基础资料页')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('user-settings')}>
      {ti.text('Security settings', '安全设置')}
    </Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title={ti.text('Team Operators', '团队成员数')} value={users.length} trend="up" trendLabel={ti.text('Active directory', '在职活跃')} />
      <Statistic title={ti.text('Tracked Milestones', '跟踪里程碑')} value={projectRecords.length} trend="up" trendLabel={ti.text('On schedule', '按计划推进')} />
      <Statistic title={ti.text('Active Sessions', '活跃设备会话')} value={sessions.filter((s) => s.status === 'active').length} />
    </Grid>
  {/snippet}

  {#snippet tabs()}
    <SegmentedControl options={sectionOptions} bind:value={activeSection} ariaLabel={ti.text('Profile section', '资料页签')} />
  {/snippet}

  {#snippet profile()}
    <ProCard title={ti.text('Primary Delivery Lead (Inline Editable)', '核心交付指标（支持行内编辑）')} headerBordered>
      <ProDescriptions
        items={editableProjectItems}
        bordered
        editable
        onedit={handleProjectEdit}
        columns={2}
      />
    </ProCard>
  {/snippet}

  {#snippet projects()}
    {#if activeSection === 'overview'}
      <ProCard title={ti.text('Initiative Confidence', '专项健康度分布')} headerBordered>
        <div class="grid gap-3 md:grid-cols-3">
          {#each projectRecords as item (item.id)}
            <div class="rounded border border-border p-3 space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-medium text-foreground truncate">{item.milestone}</span>
                <Badge variant="secondary">{item.status}</Badge>
              </div>
              <Progress value={item.confidence} max={100} />
              <div class="text-right tabular-nums text-muted-foreground">{item.confidence}%</div>
            </div>
          {/each}
        </div>
      </ProCard>
    {/if}
  {/snippet}

  {#snippet permissions()}
    {#if activeSection === 'security'}
      <ProCard title={ti.text('Authenticated Devices & Sessions', '已认证设备与会话')} headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each sessions as session (session.id)}
            <div class="flex items-center justify-between py-2">
              <div>
                <strong class="text-foreground">{session.device}</strong>
                <p class="text-muted-foreground">{session.ipAddress} · {session.location}</p>
              </div>
              <Badge variant={session.status === 'active' ? 'default' : 'secondary'}>{session.status}</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    {/if}
  {/snippet}

  {#snippet activity()}
    <ProCard title={ti.text('Audit Stream', '审计动态流')} headerBordered>
      <Timeline items={activities} />
    </ProCard>
  {/snippet}
</AdvancedProfileTemplate>
