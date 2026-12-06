<script lang="ts">
  import EditableTable, { type EditableColumn } from '../src/components/EditableTable.svelte';
  import JsonSchemaForm from '../src/components/JsonSchemaForm.svelte';
  import MultiTabKeepAlive, { type WorkspaceTab } from '../src/components/MultiTabKeepAlive.svelte';
  import ThemeSettingsDrawer from '../src/components/ThemeSettingsDrawer.svelte';

  type StoryKind = 'schema-form' | 'editable-table' | 'multi-tab' | 'theme-drawer';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  const schema = {
    type: 'object',
    properties: {
      plan: { type: 'string', enum: ['free', 'pro', 'enterprise'], default: 'pro' },
      seats: { type: 'number', default: 12 },
      unitPrice: { type: 'number', default: 29 },
      justification: { type: 'string', disabledWhen: { path: ['plan'], in: ['free'] } },
      purchaseOrder: { type: 'string', requiredWhen: { path: ['seats'], gte: 10 } },
      monthlyTotal: { type: 'number', computed: { from: ['seats', 'unitPrice'], op: 'multiply' as const } },
    },
  };

  const editableColumns: EditableColumn[] = [
    { key: 'metric', label: 'Metric', type: 'text', required: true },
    { key: 'threshold', label: 'Threshold', type: 'number' },
    { key: 'enabled', label: 'Enabled', type: 'boolean' },
  ];

  let editableRows = $state<Record<string, unknown>[]>([
    { id: '1', metric: 'p99_latency_ms', threshold: 250, enabled: true },
    { id: '2', metric: 'error_budget_pct', threshold: 1, enabled: true },
  ]);

  let workspaceTabs = $state<WorkspaceTab[]>([
    { id: 'overview', label: 'Overview', pinned: true, closable: false },
    { id: 'orders', label: 'Orders', closable: true },
    { id: 'audit', label: 'Audit Trail', closable: true },
  ]);
  let activeTabId = $state('overview');
  let drawerOpen = $state(false);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'schema-form'}
    <div class="max-w-xl">
      <JsonSchemaForm {schema} />
    </div>
  {:else if kind === 'editable-table'}
    <EditableTable
      columns={editableColumns}
      bind:data={editableRows}
      editableMode="single"
      draggableRows
      recordCreatorProps={{ position: 'bottom', text: 'Add Threshold' }}
    />
  {:else if kind === 'multi-tab'}
    <MultiTabKeepAlive
      bind:tabs={workspaceTabs}
      bind:activeTabId
      maxTabs={6}
    />
  {:else}
    <div class="flex items-center gap-3">
      <button type="button" class="svadmin-button border border-border px-3 py-1.5 rounded-sm text-xs" onclick={() => { drawerOpen = true; }}>
        Open Theme Preferences
      </button>
      <ThemeSettingsDrawer bind:open={drawerOpen} showTrigger={true} />
    </div>
  {/if}
</div>
