<script lang="ts">
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import {
    defineResource,
    provideAdminContext,
    type DataProvider,
    type ResourceDefinition,
    type RouterProvider,
  } from '@svadmin/core';
  import { Type } from 'typebox';
  import {
    AutoTable,
    BetaSchemaForm,
    CheckCard,
    DrawerForm,
    DraggableRowTable,
    EditableTable,
    ItemList,
    LightFilter,
    ModalForm,
    ProCard,
    ProDescriptions,
    ProForm,
    ProFormSelect,
    ProFormText,
    QueryFilter,
    StepsForm,
    type BetaSchemaColumn,
    type DraggableTableColumn,
    type EditableColumn,
    type LightFilterItem,
    type ListItem,
    type ProDescriptionItem,
    type StepDef,
  } from '../src/pro/index.js';
  import { Badge, Button, Input } from '../src/primitives/index.js';

  type StoryKind =
    | 'pro-tables'
    | 'pro-forms'
    | 'pro-filters-overlays'
    | 'pro-cards-display';

  let { kind = 'pro-tables' }: { kind?: StoryKind } = $props();

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  const serviceSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    tier: Type.String(),
    replicas: Type.Number(),
  });

  const serviceRows = [
    { id: 'svc-1', name: 'auth-gateway', tier: 'production', replicas: 4 },
    { id: 'svc-2', name: 'billing-worker', tier: 'staging', replicas: 2 },
  ];

  const resources: ResourceDefinition[] = [
    {
      name: 'services',
      label: 'Services',
      contract: defineResource('services', { record: serviceSchema }),
      fields: [
        { key: 'name', label: 'Service', type: 'text', required: true },
        { key: 'tier', label: 'Tier', type: 'text' },
        { key: 'replicas', label: 'Replicas', type: 'number' },
      ],
    },
  ];

  const dataProvider: DataProvider = {
    getApiUrl: () => '/api',
    getList: async () => ({ data: serviceRows as never[], total: serviceRows.length }),
    getOne: async ({ id }) => ({
      data: (serviceRows.find((r) => r.id === id) ?? serviceRows[0]) as never,
    }),
    create: async ({ variables }) => ({ data: { id: 'svc-3', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/services', params: {} }),
  };

  provideAdminContext({ dataProvider, resources, routerProvider });

  const editableColumns: EditableColumn[] = [
    { key: 'key', label: 'Config Key', type: 'text', required: true },
    { key: 'limit', label: 'Quota', type: 'number' },
  ];
  let editableRows = $state<Record<string, unknown>[]>([
    { id: 'c1', key: 'max_rps', limit: 2500 },
    { id: 'c2', key: 'burst_pool', limit: 500 },
  ]);

  const draggableColumns: DraggableTableColumn[] = [
    { key: 'stage', label: 'Pipeline Stage' },
    { key: 'owner', label: 'Owner' },
  ];
  let draggableRows = $state<Record<string, unknown>[]>([
    { id: 'd1', stage: 'Schema Lint', owner: 'Core' },
    { id: 'd2', stage: 'Canary Probe', owner: 'SRE' },
  ]);

  let proFormValues = $state<Record<string, unknown>>({
    cluster: 'us-west-2',
    plan: 'enterprise',
  });

  const stepDefs: StepDef[] = [
    { title: 'Identity', fields: [{ key: 'name', label: 'Service Name', type: 'text', required: true }] },
    { title: 'Capacity', fields: [{ key: 'replicas', label: 'Replicas', type: 'number' }] },
  ];
  let activeStep = $state(0);

  const schemaColumns: BetaSchemaColumn[] = [
    { title: 'Namespace', dataIndex: 'namespace', valueType: 'text', required: true, colProps: { span: 12 } },
    { title: 'Concurrency', dataIndex: 'concurrency', valueType: 'digit', colProps: { span: 12 } },
  ];
  let schemaFormValues = $state<Record<string, unknown>>({ namespace: 'prod-core', concurrency: 8 });

  let querySearchCount = $state(0);
  let lightFilterValues = $state<Record<string, unknown>>({});
  const lightFilterItems: LightFilterItem[] = [
    {
      key: 'tier',
      label: 'Tier',
      type: 'select',
      options: [
        { label: 'Production', value: 'production' },
        { label: 'Staging', value: 'staging' },
      ],
    },
  ];
  let modalOpen = $state(false);
  let drawerOpen = $state(false);

  let checkedEnterprise = $state(true);
  const proListItems: ListItem[] = [
    { id: 'p1', title: 'OIDC Federation', subTitle: 'Identity', description: 'Enterprise SSO connector', tags: ['Active'] },
    { id: 'p2', title: 'Audit Archiver', subTitle: 'Compliance', description: 'S3 immutable retention', tags: ['Verified'] },
  ];
  const proDescriptions: ProDescriptionItem[] = [
    { key: 'region', label: 'Primary Region', value: 'us-west-2', copyable: true },
    { key: 'uptime', label: 'Availability', value: 0.9995, type: 'percent' },
  ];
</script>

<QueryClientProvider client={queryClient}>
  {#if kind === 'pro-tables'}
    <div class="space-y-4" data-story="pro-tables-showcase">
      <ProCard title="ProTable (AutoTable), EditableTable & DraggableRowTable" headerBordered>
        <div class="space-y-4">
          <AutoTable resourceName="services" showHeader={false} />
          <EditableTable columns={editableColumns} bind:data={editableRows} editableMode="single" />
          <DraggableRowTable columns={draggableColumns} bind:items={draggableRows} />
        </div>
      </ProCard>
    </div>
  {:else if kind === 'pro-forms'}
    <div class="grid gap-4 lg:grid-cols-2" data-story="pro-forms-showcase">
      <ProCard title="ProForm & BetaSchemaForm" headerBordered>
        <div class="space-y-4">
          <ProForm bind:values={proFormValues} layout="vertical">
            <ProFormText name="cluster" label="Cluster" required />
            <ProFormSelect
              name="plan"
              label="Plan"
              options={[
                { label: 'Enterprise', value: 'enterprise' },
                { label: 'Standard', value: 'standard' },
              ]}
            />
          </ProForm>
          <BetaSchemaForm columns={schemaColumns} bind:values={schemaFormValues} grid />
        </div>
      </ProCard>
      <ProCard title="StepsForm" headerBordered>
        <StepsForm steps={stepDefs} bind:current={activeStep} bordered={false} />
      </ProCard>
    </div>
  {:else if kind === 'pro-filters-overlays'}
    <div class="space-y-4" data-story="pro-filters-overlays-showcase">
      <ProCard title="QueryFilter & LightFilter" headerBordered>
        <div class="space-y-4">
          <QueryFilter
            cols={2}
            searchText="Run Query"
            resetText="Clear"
            onsubmit={() => { querySearchCount += 1; }}
          >
            <ProFormText name="service" label="Service" placeholder="auth-gateway" />
            <ProFormSelect
              name="status"
              label="Status"
              options={[{ label: 'Healthy', value: 'healthy' }]}
            />
          </QueryFilter>
          <div class="flex flex-wrap items-center justify-between gap-2">
            <LightFilter items={lightFilterItems} bind:values={lightFilterValues} bordered />
            <span class="text-xs text-muted-foreground" data-testid="pro-query-count">
              Queries run: {querySearchCount}
            </span>
          </div>
          <div class="flex flex-wrap gap-3">
            <ModalForm bind:open={modalOpen} title="New Service" triggerText="Open ModalForm">
              <Input aria-label="Service slug" placeholder="payments-api" />
            </ModalForm>
            <DrawerForm bind:open={drawerOpen} title="Configure Routing" triggerText="Open DrawerForm">
              <Input aria-label="Upstream target" placeholder="http://127.0.0.1:8080" />
            </DrawerForm>
          </div>
        </div>
      </ProCard>
    </div>
  {:else}
    <div class="space-y-4" data-story="pro-cards-display-showcase">
      <div class="grid gap-4 md:grid-cols-2">
        <CheckCard
          title="Enterprise Governance Pack"
          description="Includes SSO, ABAC policy matrix, and audit trails."
          bind:checked={checkedEnterprise}
          onchange={(next) => { checkedEnterprise = next; }}
        >
          {#snippet extra()}
            <Badge variant="outline">{checkedEnterprise ? 'Enabled' : 'Disabled'}</Badge>
          {/snippet}
        </CheckCard>
        <ProCard title="Cluster Profile" headerBordered>
          {#snippet extra()}
            <Button type="button" size="sm" variant="outline" onclick={() => { checkedEnterprise = !checkedEnterprise; }}>
              Toggle Governance
            </Button>
          {/snippet}
          <ProDescriptions items={proDescriptions} bordered columns={1} />
        </ProCard>
      </div>
      <ProCard title="ItemList" headerBordered>
        <ItemList items={proListItems} bordered grid={{ cols: 2 }} />
      </ProCard>
    </div>
  {/if}
</QueryClientProvider>
