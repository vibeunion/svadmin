<script lang="ts">
  import {
    AdvancedDetailTemplate,
    Badge,
    BasicDetailTemplate,
    Button,
    ProCard,
    ProDescriptions,
    Steps,
    Timeline,
    toast,
  } from '@svadmin/ui';
  import {
    DETAIL_DESCRIPTION_ITEMS,
    INITIAL_LEDGER_RECORDS,
    WORKSPACE_ACTIVITIES,
  } from './demo-data';

  let {
    mode = 'basic',
    onNavigate,
  }: {
    mode?: 'basic' | 'advanced';
    onNavigate?: (routeId: string) => void;
  } = $props();

  let items = $state(DETAIL_DESCRIPTION_ITEMS.map((item) => ({ ...item })));

  const approvalSteps = [
    { title: 'Submitted', description: 'By Avery Chen' },
    { title: 'Security & FinOps Review', description: 'Active sign-off' },
    { title: 'Provisioned', description: 'Scheduled rollout' },
  ];

  const comparisonRows = [
    ['Target Region', 'us-east-1 (Multi-AZ)', 'us-east-1 (Single-AZ)'],
    ['Review Quorum', '2 Approvers', '1 Approver'],
    ['Audit Retention', '365 days', '90 days'],
  ];

  function handleEdit(key: string, value: unknown): void {
    items = items.map((item) => (item.key === key ? { ...item, value } : item));
    toast.success(`Updated "${key}"`);
  }
</script>

{#if mode === 'basic'}
  <BasicDetailTemplate
    title="Request Specification Detail"
    description="Read-only record summary, approval stage indicator, and parameter diff."
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('advanced-detail')}>Advanced detail</Button>
      <Button size="sm" onclick={() => onNavigate?.('group-form')}>Clone request</Button>
    {/snippet}

    {#snippet steps()}
      <Steps current={1} items={approvalSteps} />
    {/snippet}

    {#snippet details()}
      <ProDescriptions title="Core Attributes" {items} bordered columns={2} />
    {/snippet}

    {#snippet summary()}
      <ProCard title="Approval Timeline" headerBordered>
        <Timeline items={WORKSPACE_ACTIVITIES} />
      </ProCard>
    {/snippet}

    {#snippet comparison()}
      <ProCard title="Parameter Comparison" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each comparisonRows as [label, nextVal, prevVal] (label)}
            <div class="grid grid-cols-3 gap-3 py-2">
              <span class="font-medium text-foreground">{label}</span>
              <span class="text-primary">{nextVal}</span>
              <span class="text-muted-foreground">Prev: {prevVal}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}

    {#snippet history()}
      <ProCard title="Linked Records" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each INITIAL_LEDGER_RECORDS.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <div><strong class="text-foreground">{record.name}</strong><p class="text-muted-foreground">{record.owner} · {record.amount}</p></div>
              <Badge variant="secondary">{record.status}</Badge>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </BasicDetailTemplate>
{:else}
  <AdvancedDetailTemplate
    title="Advanced Case Workbench"
    description="Inline editable ProDescriptions, real-time valueEnum badge updates, and activity log."
  >
    {#snippet actions()}
      <Button variant="outline" size="sm" onclick={() => onNavigate?.('basic-detail')}>Basic detail</Button>
      <Button size="sm" onclick={() => toast.success('Escalation dispatched to on-call')}>Escalate</Button>
    {/snippet}

    {#snippet details()}
      <ProDescriptions
        title="Editable Case Metadata (click any edit icon)"
        {items}
        bordered
        editable
        onedit={handleEdit}
        columns={2}
      />
    {/snippet}

    {#snippet activity()}
      <ProCard title="Audit Stream" headerBordered>
        <Timeline items={WORKSPACE_ACTIVITIES} />
      </ProCard>
    {/snippet}

    {#snippet related()}
      <ProCard title="Related Workspaces" headerBordered>
        <div class="divide-y divide-border/60 text-xs">
          {#each INITIAL_LEDGER_RECORDS.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <span class="font-medium text-foreground">{record.name}</span>
              <span class="tabular-nums text-muted-foreground">{record.amount}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </AdvancedDetailTemplate>
{/if}
