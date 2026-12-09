<script lang="ts">
  import { useList, useOne } from '@svadmin/core';
  import {
    Avatar,
    Badge,
    BasicProfileTemplate,
    Button,
    ProCard,
    ProDescriptions,
    Timeline,
  } from '@svadmin/ui';
  import type { ProDescriptionItem } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { getWorkspaceActivities } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const ti = useTemplateI18n();
  const userQuery = useOne({ resource: demoContracts.users, id: 1 });
  const projectsQuery = useList({ resource: demoContracts.project_planning, pagination: { mode: 'off' } });

  const user = $derived.by(() => {
    const raw = userQuery.data?.data;
    if (!raw) return null;
    return demoRenderers.users.records([raw])[0] ?? null;
  });
  const projectRecords = $derived(demoRenderers.project_planning.records(projectsQuery.data?.data ?? []));
  const activities = $derived(getWorkspaceActivities(ti.isZh));

  const profileItems = $derived<ProDescriptionItem[]>(
    user
      ? [
          { key: 'name', label: ti.text('Operator', '成员姓名'), value: user.name },
          { key: 'email', label: ti.text('Email', '邮箱地址'), value: user.email, copyable: true },
          { key: 'department', label: ti.text('Department', '所属部门'), value: user.department },
          { key: 'status', label: ti.text('Account Status', '账号状态'), value: user.status, type: 'badge' },
          { key: 'lastActiveAt', label: ti.text('Last Active', '最近活跃'), value: user.lastActiveAt, type: 'date' },
        ]
      : [],
  );
</script>

<BasicProfileTemplate
  title={ti.text('Basic Operator Profile', '基础成员资料页')}
  eyebrow={ti.text('Identity & Ownership', '身份信息与责任归属')}
  description={ti.text(
    'Single-record user profile backed by useOne alongside active milestone cards.',
    '基于 useOne 加载单条成员资料，联动展示其负责的项目里程碑与近期动态。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-profile')}>
      {ti.text('Advanced profile', '高级资料页')}
    </Button>
    <Button size="sm" onclick={() => onNavigate?.('user-settings')}>
      {ti.text('Settings', '账号设置')}
    </Button>
  {/snippet}

  {#snippet profile()}
    <ProCard title={ti.text('Profile Summary', '个人资料概览')} headerBordered>
      <div class="flex items-center gap-3 pb-4">
        <Avatar fallback={user?.name?.slice(0, 2).toUpperCase() ?? 'OP'} size="large" />
        <div>
          <h3 class="text-base font-semibold text-foreground">{user?.name ?? ti.text('Loading...', '加载中…')}</h3>
          <p class="text-xs text-muted-foreground">{user?.department ?? ti.text('Operations', '平台运营部')}</p>
        </div>
      </div>
      <ProDescriptions items={profileItems} bordered columns={2} />
    </ProCard>
  {/snippet}

  {#snippet projects()}
    <ProCard title={ti.text('Assigned Milestones', '名下里程碑')} headerBordered>
      <div class="grid gap-3 md:grid-cols-3">
        {#each projectRecords as item (item.id)}
          <div class="rounded-md border border-border bg-background p-3 space-y-1.5 text-xs">
            <div class="flex items-center justify-between gap-2">
              <strong class="text-foreground truncate">{item.milestone}</strong>
              <Badge variant="outline">{item.confidence}%</Badge>
            </div>
            <p class="text-muted-foreground">{item.notes}</p>
          </div>
        {/each}
      </div>
    </ProCard>
  {/snippet}

  {#snippet activity()}
    <ProCard title={ti.text('Recent Activity', '近期动态')} headerBordered>
      <Timeline items={activities} />
    </ProCard>
  {/snippet}
</BasicProfileTemplate>
