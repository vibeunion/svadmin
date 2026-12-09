<script lang="ts">
  import { defineResource, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../src/components/AdminApp.svelte';
  import AutoTable from '../src/components/AutoTable.svelte';
  import DrawerForm from '../src/components/DrawerForm.svelte';
  import LightFilter from '../src/components/LightFilter.svelte';
  import ModalForm from '../src/components/ModalForm.svelte';
  import ProDescriptions, { type ProDescriptionItem } from '../src/components/ProDescriptions.svelte';
  import Input from '../src/components/ui/input/input.svelte';
  import type { AutoTableToolbarTab } from '../src/components/auto-table-enhancements.js';
  import type { LightFilterItem } from '../src/components/light-filter-types.js';

  type StoryKind = 'auto-table' | 'light-filter' | 'modal-drawer' | 'descriptions';

  export interface Props {
    kind?: StoryKind;
    theme?: 'light' | 'dark';
    stickyHeader?: boolean;
    activeToolbarTab?: 'all' | 'active' | 'pending';
    density?: 'compact' | 'default' | 'comfortable';
    bordered?: boolean;
  }

  let {
    kind = 'auto-table',
    theme = 'light',
    stickyHeader = true,
    activeToolbarTab = 'all',
    density = 'default',
    bordered = true,
  }: Props = $props();

  const orderSchema = Type.Object({
    id: Type.String(),
    title: Type.String(),
    amount: Type.Number(),
    status: Type.String(),
  });

  const rows = [
    { id: '101', title: 'Global Enterprise Renewal Contract Q4', amount: 18500, status: 'active' },
    { id: '102', title: 'APAC Cloud Sandbox Provisioning', amount: 4200, status: 'pending' },
    { id: '103', title: 'Legacy Seat Consolidation Plan', amount: 9600, status: 'archived' },
  ];

  const resources: ResourceDefinition[] = [{
    name: 'orders',
    label: 'Orders',
    contract: defineResource('orders', { record: orderSchema }),
    fields: [
      { key: 'title', label: 'Order', type: 'text', ellipsis: true, copyable: true, tooltip: 'Contract title' },
      { key: 'amount', label: 'Amount', type: 'number', align: 'right' },
      { key: 'status', label: 'Status', type: 'text', align: 'center' },
    ],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async ({ filters }) => {
      const statusEntry = filters?.find((entry) => 'field' in entry && entry.field === 'status');
      const status = statusEntry && 'value' in statusEntry ? statusEntry.value : undefined;
      const filtered = status ? rows.filter((row) => row.status === status) : rows;
      return { data: filtered as never[], total: filtered.length };
    },
    getOne: async ({ id }) => ({ data: (rows.find((row) => row.id === id) ?? rows[0]) as never }),
    create: async ({ variables }) => ({ data: { id: '201', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  const toolbarTabs: AutoTableToolbarTab[] = [
    { key: 'all', label: 'All Orders', count: 3 },
    { key: 'active', label: 'Active', count: 1, filter: { field: 'status', operator: 'eq', value: 'active' } },
    { key: 'pending', label: 'Pending', count: 1, filter: { field: 'status', operator: 'eq', value: 'pending' } },
  ];

  const filterItems: LightFilterItem[] = [
    { key: 'keyword', label: 'Keyword', type: 'input', placeholder: 'Filter order' },
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { label: 'Active', value: 'active' },
        { label: 'Pending', value: 'pending' },
      ],
    },
  ];
  let filterValues = $state<Record<string, unknown>>({});

  let modalOpen = $state(false);
  let drawerOpen = $state(false);

  let descriptionItems = $state<ProDescriptionItem[]>([
    { key: 'code', label: 'Contract ID', value: 'ORD-2026-101', copyable: true },
    { key: 'amount', label: 'Total', value: 18500, type: 'currency', currency: 'USD' },
    { key: 'rate', label: 'Discount', value: 0.125, type: 'percent' },
    { key: 'approved', label: 'Approved', value: true, type: 'boolean' },
  ]);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'auto-table'}
    {#snippet orderTable()}
      <AutoTable resourceName="orders" {stickyHeader} {toolbarTabs} {activeToolbarTab} {density} />
    {/snippet}
    <AdminApp {dataProvider} {resources} {routerProvider} dashboard={orderTable} />
  {:else if kind === 'light-filter'}
    <LightFilter items={filterItems} bind:values={filterValues} {bordered} />
    <p class="text-xs text-muted-foreground">Active filters: {JSON.stringify(filterValues)}</p>
  {:else if kind === 'modal-drawer'}
    <div class="flex flex-wrap gap-3">
      <ModalForm bind:open={modalOpen} title="Create Order" triggerText="Open ModalForm" showSaveAndContinue>
        <Input aria-label="Order title" placeholder="Q4 License" />
      </ModalForm>
      <DrawerForm bind:open={drawerOpen} title="Edit Allocation" triggerText="Open DrawerForm" showSaveAndContinue>
        <Input aria-label="Region" placeholder="us-west-2" />
      </DrawerForm>
    </div>
  {:else}
    <ProDescriptions title="Order Summary" bind:items={descriptionItems} {bordered} editable />
  {/if}
</div>
