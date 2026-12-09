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
  import { WORKSPACE_ACTIVITIES } from './demo-data';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();

  const userQuery = useOne({ resource: demoContracts.users, id: 1 });
  const projectsQuery = useList({ resource: demoContracts.project_planning, pagination: { mode: 'off' } });

  const user = $derived.by(() => {
    const raw = userQuery.data?.data;
    if (!raw) return null;
    return demoRenderers.users.records([raw])[0] ?? null;
  });
  const projectRecords = $derived(demoRenderers.project_planning.records(projectsQuery.data?.data ?? []));

  const profileItems = $derived<ProDescriptionItem[]>(
    user
      ? [
          { key: 'name', label: 'Operator', value: user.name },
          { key: 'email', label: 'Email', value: user.email, copyable: true },
          { key: 'department', label: 'Department', value: user.department },
          { key: 'status', label: 'Account Status', value: user.status, type: 'badge' },
          { key: 'lastActiveAt', label: 'Last Active', value: user.lastActiveAt, type: 'date' },
        ]
      : [],
  );
</script>

<BasicProfileTemplate
  title="Basic Operator Profile"
  eyebrow="Identity & Ownership"
  description="Single-record user profile backed by useOne alongside active milestone cards."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-profile')}>Advanced profile</Button>
    <Button size="sm" onclick={() => onNavigate?.('user-settings')}>Settings</Button>
  {/snippet}

  {#snippet profile()}
    <ProCard title="Profile Summary" headerBordered>
      <div class="flex items-center gap-3 pb-4">
        <Avatar fallback={user?.name?.slice(0, 2).toUpperCase() ?? 'OP'} size="large" />
        <div>
          <h3 class="text-base font-semibold text-foreground">{user?.name ?? 'Loading...'}</h3>
          <p class="text-xs text-muted-foreground">{user?.department ?? 'Operations'}</p>
        </div>
      </div>
      <ProDescriptions items={profileItems} bordered columns={2} />
    </ProCard>
  {/snippet}

  {#snippet projects()}
    <ProCard title="Assigned Milestones" headerBordered>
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
    <ProCard title="Recent Activity" headerBordered>
      <Timeline items={WORKSPACE_ACTIVITIES} />
    </ProCard>
  {/snippet}
</BasicProfileTemplate>
