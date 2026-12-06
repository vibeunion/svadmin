<script lang="ts">
  import ItemList, { type ListItem } from '../src/components/ItemList.svelte';
  import ProDescriptions, { type ProDescriptionItem } from '../src/components/ProDescriptions.svelte';
  import EditableTable, { type EditableColumn } from '../src/components/EditableTable.svelte';
  import FooterToolbar from '../src/components/FooterToolbar.svelte';
  import Button from '../src/components/ui/button/button.svelte';

  type StoryKind = 'pro-list' | 'pro-descriptions' | 'editable-table' | 'footer-toolbar';

  let { kind, theme = 'light' }: { kind: StoryKind; theme?: 'light' | 'dark' } = $props();

  const listItems: ListItem[] = [
    { id: '1', title: 'Primary Gateway', subTitle: 'v2.4', description: 'Handles ingress routing and auth middleware.', tags: ['Prod', 'Critical'] },
    { id: '2', title: 'Analytics Worker', subTitle: 'v1.9', description: 'Aggregates audit logs into summary cubes.', tags: ['Async'] },
    { id: '3', title: 'Webhook Relay', subTitle: 'v1.2', description: 'Delivers signed outbound event payloads.', tags: ['Queue'] },
  ];

  let descriptionItems = $state<ProDescriptionItem[]>([
    { key: 'service', label: 'Service', value: 'Core Ledger', copyable: true },
    { key: 'budget', label: 'Monthly Quota', value: 12500, type: 'currency' },
    { key: 'sla', label: 'Availability', value: 0.999, type: 'percent' },
    { key: 'enabled', label: 'Enforced', value: true, type: 'boolean' },
    { key: 'docs', label: 'Runbook', value: 'https://example.test/runbook', type: 'url' },
  ]);

  const editableColumns: EditableColumn[] = [
    { key: 'name', label: 'Parameter', type: 'text', required: true },
    { key: 'limit', label: 'Limit', type: 'number' },
    { key: 'enabled', label: 'Enabled', type: 'boolean' },
  ];

  let editableRows = $state<Record<string, unknown>[]>([
    { id: 'r1', name: 'max_concurrency', limit: 64, enabled: true },
    { id: 'r2', name: 'retry_window', limit: 30, enabled: false },
  ]);
</script>

<div class="p-6 bg-background text-foreground space-y-4" class:dark={theme === 'dark'} data-theme="indigo" data-design-theme={theme}>
  {#if kind === 'pro-list'}
    <ItemList
      items={listItems}
      bordered
      selectable
      expandable
      grid={{ cols: 2 }}
      pagination={{ pageSize: 2 }}
    />
  {:else if kind === 'pro-descriptions'}
    <ProDescriptions title="Cluster Profile" bind:items={descriptionItems} bordered editable />
  {:else if kind === 'editable-table'}
    <EditableTable
      columns={editableColumns}
      bind:data={editableRows}
      editableMode="single"
      draggableRows
      recordCreatorProps={{ position: 'top', text: 'Add Parameter' }}
    />
  {:else}
    <div class="relative min-h-32 rounded-lg border border-border bg-card p-4">
      <p class="text-sm text-muted-foreground">Form body content above sticky footer toolbar.</p>
      <FooterToolbar>
        {#snippet extra()}
          <span class="text-xs text-muted-foreground">2 pending changes</span>
        {/snippet}
        <Button type="button" variant="outline" size="sm">Reset</Button>
        <Button type="button" size="sm">Submit</Button>
      </FooterToolbar>
    </div>
  {/if}
</div>
