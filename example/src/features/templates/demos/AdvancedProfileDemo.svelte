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
  import { WORKSPACE_ACTIVITIES } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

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
  const sectionOptions = [
    { value: 'overview' as const, label: 'Overview & Projects' },
    { value: 'security' as const, label: 'Sessions & Permissions' },
  ];

  const users = $derived(demoRenderers.users.records(usersQuery.data?.data ?? []));

  const editableProjectItems = $derived<ProDescriptionItem[]>(
    primaryProject
      ? [
          { key: 'milestone', label: 'Active Milestone', value: primaryProject.milestone, editable: true },
          { key: 'status', label: 'Status', value: primaryProject.status, type: 'badge' },
          { key: 'dueDate', label: 'Due Date', value: primaryProject.dueDate, type: 'date' },
          { key: 'confidence', label: 'Confidence', value: primaryProject.confidence, type: 'percent' },
        ]
      : [],
  );

  async function handleProjectEdit(key: string, value: unknown): Promise<void> {
    if (!primaryProject) return;
    await updateProject.mutation.mutateAsync({
      variables: { [key]: value },
    });
    toast.success(`Updated milestone ${key}`);
  }
</script>

<AdvancedProfileTemplate
  title="Advanced Enterprise Profile"
  eyebrow="Team · Projects · Security"
  description="Multi-resource DataProvider profile combining editable milestone metadata, sessions, and KPIs."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-profile')}>Basic profile</Button>
    <Button size="sm" onclick={() => onNavigate?.('user-settings')}>Security settings</Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Team Operators" value={users.length} trend="up" trendLabel="Active directory" />
      <Statistic title="Tracked Milestones" value={projectRecords.length} trend="up" trendLabel="On schedule" />
      <Statistic title="Active Sessions" value={sessions.filter((s) => s.status === 'active').length} />
    </Grid>
  {/snippet}

  {#snippet tabs()}
    <SegmentedControl options={sectionOptions} bind:value={activeSection} ariaLabel="Profile section" />
  {/snippet}

  {#snippet profile()}
    <ProCard title="Primary Delivery Lead (Inline Editable)" headerBordered>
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
      <ProCard title="Initiative Confidence" headerBordered>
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
      <ProCard title="Authenticated Devices & Sessions" headerBordered>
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
    <ProCard title="Audit Stream" headerBordered>
      <Timeline items={WORKSPACE_ACTIVITIES} />
    </ProCard>
  {/snippet}
</AdvancedProfileTemplate>
