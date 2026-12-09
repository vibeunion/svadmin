<script lang="ts">
  import { untrack } from 'svelte';
  import {
    Badge,
    JsonSchemaForm,
    PageHeader,
    ProCard,
    SegmentedControl,
    toast,
    type JsonSchemaFormSchema,
  } from '@svadmin/ui';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const orderSchema: JsonSchemaFormSchema = {
    type: 'object',
    required: ['kind', 'tier', 'basePrice', 'serviceFee', 'shippingFee', 'limit'],
    properties: {
      kind: { enum: ['standard', 'priority'], default: 'standard', title: 'Order kind', layout: { type: 'section', title: 'Order' } },
      tier: { enum: ['gold', 'silver'], default: 'gold', title: 'Customer tier', layout: { type: 'section', title: 'Order' } },
      prepaid: { type: 'boolean', default: false, title: 'Prepaid', layout: { type: 'section', title: 'Order' } },
      basePrice: { type: 'number', default: 120, minimum: 0, title: 'Base price', valueType: 'money', layout: { type: 'section', title: 'Pricing' } },
      serviceFee: { type: 'number', default: 8, minimum: 0, title: 'Service fee', layout: { type: 'section', title: 'Pricing' } },
      shippingFee: { type: 'number', default: 12, minimum: 0, title: 'Shipping fee', layout: { type: 'section', title: 'Pricing' } },
      limit: { type: 'number', default: 140, minimum: 0, title: 'Approval limit', layout: { type: 'section', title: 'Pricing' } },
      confidenceRating: { type: 'number', default: 4, minimum: 0, maximum: 5, title: 'Confidence rating', valueType: 'rate', layout: { type: 'section', title: 'Pricing' } },
      priorityDependency: {
        type: 'string',
        valueType: 'dependency',
        title: 'Escalation dependency',
        columns: (vals: Record<string, unknown>) => vals['kind'] === 'priority'
          ? [{ key: 'escalationOwner', type: 'string', title: 'Escalation owner', placeholder: 'e.g. Ops On-Call' }]
          : [],
        layout: { type: 'section', title: 'Derived' },
      },
      amount: { type: 'number', title: 'Order amount', layout: { type: 'section', title: 'Derived' }, computed: { from: ['basePrice', 'serviceFee', 'shippingFee'], op: 'sum' } },
      summary: { type: 'string', title: 'Summary', layout: { type: 'section', title: 'Derived' }, computed: { from: ['kind', 'tier'], op: 'concat', separator: ' / ' } },
      atLimit: { type: 'string', default: 'Matches the approval limit', title: 'Limit check', layout: { type: 'section', title: 'Derived' }, visibleWhen: { path: ['amount'], equalsField: ['limit'] } },
      priorityNote: {
        type: 'string',
        title: 'Priority note',
        layout: { type: 'section', title: 'Derived' },
        visibleWhen: { all: [{ path: ['kind'], equals: 'priority' }, { not: { path: ['prepaid'], equals: true } }] },
      },
    },
  };

  let viewTab = $state<'form' | 'schema' | 'payload'>('form');
  let lastPayload = $state<Record<string, unknown> | null>(null);
  const tabOptions = [
    { value: 'form' as const, label: 'Interactive Form' },
    { value: 'schema' as const, label: 'JSON Schema' },
    { value: 'payload' as const, label: 'Submitted Payload' },
  ];
</script>

<div class="space-y-4">
  <PageHeader
    title="JSON Schema Order Form"
    description="Derived totals, cross-field equality checks, and conditional sections driven from one schema."
  >
    {#snippet actions()}
      <SegmentedControl options={tabOptions} bind:value={viewTab} ariaLabel="Schema view" />
    {/snippet}
  </PageHeader>

  {#if viewTab === 'form'}
    <ProCard title="Order Configuration" headerBordered>
      <JsonSchemaForm
        schema={orderSchema}
        submitText="Review request"
        onsubmit={(payload) => {
          lastPayload = payload;
          toast.success('Order schema validated cleanly');
        }}
      />
    </ProCard>
  {:else if viewTab === 'schema'}
    <ProCard title="Schema Definition" headerBordered>
      <pre class="overflow-x-auto rounded bg-muted/50 p-3 text-xs font-mono text-foreground">{JSON.stringify(orderSchema, null, 2)}</pre>
    </ProCard>
  {:else}
    <ProCard title="Latest Validated Output" headerBordered>
      {#snippet extra()}
        <Badge variant="secondary">{lastPayload ? 'Submitted' : 'Waiting'}</Badge>
      {/snippet}
      <pre class="overflow-x-auto rounded bg-muted/50 p-3 text-xs font-mono text-foreground">{JSON.stringify(lastPayload ?? { hint: 'Submit the form to inspect computed values' }, null, 2)}</pre>
    </ProCard>
  {/if}
</div>
