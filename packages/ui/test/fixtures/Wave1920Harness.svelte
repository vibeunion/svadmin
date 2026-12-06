<script lang="ts">
  import { defineResource, type DataProvider, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
  import { Type } from 'typebox';
  import AdminApp from '../../src/components/AdminApp.svelte';
  import AutoTable from '../../src/components/AutoTable.svelte';
  import ColorPicker from '../../src/components/ColorPicker.svelte';
  import ConfigProvider from '../../src/components/ConfigProvider.svelte';
  import JsonSchemaForm from '../../src/components/JsonSchemaForm.svelte';
  import NumberInput from '../../src/components/NumberInput.svelte';
  import ThemeSettingsDrawer from '../../src/components/ThemeSettingsDrawer.svelte';
  import type { AutoTableToolbarTab } from '../../src/components/auto-table-enhancements.js';
  import { useAdminFeedback, type AdminFeedback } from '../../src/admin-feedback.svelte.js';

  interface Props {
    mode: 'auto-table' | 'schema-form' | 'number-input' | 'color-picker' | 'feedback' | 'theme-drawer';
    onSchemaSubmit?: (data: Record<string, unknown>) => void;
    onFeedbackReady?: (feedback: AdminFeedback) => void;
  }

  let { mode, onSchemaSubmit, onFeedbackReady }: Props = $props();

  const feedback = useAdminFeedback();
  $effect(() => {
    if (mode === 'feedback') {
      onFeedbackReady?.(feedback);
    }
  });

  const userSchema = Type.Object({
    id: Type.String(),
    name: Type.String(),
    amount: Type.Number(),
    status: Type.String(),
  });

  const rows = [
    { id: '1', name: 'Alice Engineering Long Display Name', amount: 1200, status: 'active' },
    { id: '2', name: 'Bob Operations', amount: 850, status: 'archived' },
    { id: '3', name: 'Cara Design', amount: 2400, status: 'active' },
  ];

  const resources: ResourceDefinition[] = [{
    name: 'users',
    label: 'Users',
    contract: defineResource('users', { record: userSchema }),
    fields: [
      { key: 'name', label: 'Name', type: 'text', ellipsis: true, copyable: true, tooltip: 'Full member name' },
      { key: 'amount', label: 'Amount', type: 'number', align: 'right' },
      { key: 'status', label: 'Status', type: 'text', align: 'center' },
    ],
  }];

  const dataProvider: DataProvider = {
    getApiUrl: () => 'https://example.test',
    getList: async ({ filters }) => {
      const statusEntry = filters?.find((item) => 'field' in item && item.field === 'status');
      const statusFilter = statusEntry && 'value' in statusEntry ? statusEntry.value : undefined;
      const filtered = statusFilter ? rows.filter((row) => row.status === statusFilter) : rows;
      return { data: filtered as never[], total: filtered.length };
    },
    getOne: async ({ id }) => ({ data: (rows.find((row) => row.id === id) ?? rows[0]) as never }),
    create: async ({ variables }) => ({ data: { id: '99', ...(variables as Record<string, unknown>) } as never }),
    update: async ({ id, variables }) => ({ data: { id, ...(variables as Record<string, unknown>) } as never }),
    deleteOne: async ({ id }) => ({ data: { id } as never }),
  };

  const routerProvider: RouterProvider = {
    go: () => {},
    back: () => {},
    parse: () => ({ pathname: '/', params: {} }),
  };

  const toolbarTabs: AutoTableToolbarTab[] = [
    { key: 'all', label: 'All', count: 3 },
    { key: 'active', label: 'Active', count: 2, filter: { field: 'status', operator: 'eq', value: 'active' } },
    { key: 'archived', label: 'Archived', count: 1, filter: { field: 'status', operator: 'eq', value: 'archived' } },
  ];

  const formSchema = {
    type: 'object',
    properties: {
      tier: { type: 'string', enum: ['free', 'pro', 'enterprise'], default: 'free' },
      qty: { type: 'number', default: 2 },
      price: { type: 'number', default: 50 },
      note: { type: 'string', disabledWhen: { path: ['tier'], in: ['free'] } },
      approvalCode: { type: 'string', requiredWhen: { path: ['qty'], gte: 10 } },
      total: { type: 'number', computed: { from: ['qty', 'price'], op: 'multiply' as const } },
    },
  };

  let numVal = $state<number | null>(12);
  let preciseNum = $state<number | null>(10);
  let preciseStr = $state<string | null>('9007199254740993.123456');
  let gradColor = $state('linear-gradient(90deg, #165DFF 0%, #722ED1 100%)');
  let colorMode = $state<'single' | 'gradient'>('gradient');
</script>

{#if mode === 'auto-table'}
  {#snippet tableShell()}
    <AutoTable
      resourceName="users"
      stickyHeader={true}
      {toolbarTabs}
      activeToolbarTab="all"
    />
  {/snippet}
  <AdminApp {dataProvider} {resources} {routerProvider} dashboard={tableShell} />
{:else if mode === 'schema-form'}
  <JsonSchemaForm schema={formSchema} onsubmit={onSchemaSubmit} />
{:else if mode === 'number-input'}
  <div class="space-y-3" data-number-harness>
    <div data-embed-wrap>
      <NumberInput
        bind:value={numVal}
        controls={true}
        controlsMode="embed"
        step={2}
        prefix="$"
        suffix="USD"
        formatter={(raw: string) => (raw ? `$ ${raw}` : '')}
        parser={(raw: string) => raw.replace(/[^0-9.-]/g, '')}
      />
      <span data-embed-readout>{numVal}</span>
    </div>
    <div data-button-wrap>
      <NumberInput
        bind:value={preciseNum}
        bind:stringValue={preciseStr}
        controls={true}
        controlsMode="button"
        stringMode={true}
      />
      <span data-string-readout>{preciseStr}</span>
    </div>
  </div>
{:else if mode === 'color-picker'}
  <div data-color-harness>
    <ColorPicker bind:value={gradColor} bind:mode={colorMode} allowModeSwitch={true} showText={true} />
    <span data-color-readout>{gradColor}</span>
  </div>
{:else if mode === 'feedback'}
  <ConfigProvider componentSize="sm">
    <button
      type="button"
      data-trigger-message
      onclick={() => feedback.message.success('Saved via hook')}
    >Notify</button>
  </ConfigProvider>
{:else if mode === 'theme-drawer'}
  <ThemeSettingsDrawer open={true} showTrigger={false} />
{/if}
