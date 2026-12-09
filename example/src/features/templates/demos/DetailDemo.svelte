<script lang="ts">
  import { useList, useUpdate } from '@svadmin/core';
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
  import type { ProDescriptionItem } from '@svadmin/ui';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import {
    DETAIL_DESCRIPTION_ITEMS,
    LEDGER_STATUS_ENUM,
    WORKSPACE_ACTIVITIES,
  } from './demo-data';

  let {
    mode = 'basic',
    onNavigate,
  }: {
    mode?: 'basic' | 'advanced';
    onNavigate?: (routeId: string) => void;
  } = $props();

  const ordersQuery = useList({ resource: demoContracts.sales_orders, pagination: { mode: 'off' } });
  const orders = $derived(demoRenderers.sales_orders.records(ordersQuery.data?.data ?? []));
  const primaryOrder = $derived(orders[0]);
  const updateOrder = useUpdate({
    resource: demoContracts.sales_orders,
    get id() { return primaryOrder?.id ?? 1; },
  });

  let items = $state<ProDescriptionItem[]>(DETAIL_DESCRIPTION_ITEMS.map((item) => ({ ...item })));

  $effect(() => {
    if (!primaryOrder) return;
    items = [
      { key: 'orderNumber', label: 'Order #', value: primaryOrder.orderNumber, copyable: true },
      { key: 'customerName', label: 'Customer', value: primaryOrder.customerName, editable: true },
      { key: 'status', label: 'Status', value: primaryOrder.status, valueEnum: LEDGER_STATUS_ENUM, editable: true },
      { key: 'totalAmount', label: 'Amount', value: primaryOrder.totalAmount, type: 'money' },
      { key: 'orderDate', label: 'Order Date', value: primaryOrder.orderDate, type: 'date' },
      { key: 'shippingDate', label: 'Shipping Date', value: primaryOrder.shippingDate, type: 'date' },
    ];
  });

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

  async function handleEdit(key: string, value: unknown): Promise<void> {
    items = items.map((item) => (item.key === key ? { ...item, value } : item));
    if (primaryOrder) {
      await updateOrder.mutation.mutateAsync({ variables: { [key]: value } });
    }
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
          {#each orders.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <div><strong class="text-foreground">{record.orderNumber}</strong><p class="text-muted-foreground">{record.customerName} · ${record.totalAmount}</p></div>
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
          {#each orders.slice(0, 3) as record (record.id)}
            <div class="flex items-center justify-between py-2">
              <span class="font-medium text-foreground">{record.customerName}</span>
              <span class="tabular-nums text-muted-foreground">${record.totalAmount}</span>
            </div>
          {/each}
        </div>
      </ProCard>
    {/snippet}
  </AdvancedDetailTemplate>
{/if}
