<script lang="ts">
  import { untrack } from 'svelte';
  import { useCreate, useDeleteMany, useList } from '@svadmin/core';
  import {
    Badge,
    BasicListTemplate,
    Button,
    ItemList,
    ModalForm,
    ProFormText,
    ProFormSelect,
    ProFormDigit,
    ProFormTextArea,
    SegmentedControl,
    toast,
  } from '@svadmin/ui';
  import type { ListItem } from '@svadmin/ui/components/ItemList.svelte';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const listQuery = useList({
    resource: demoContracts.store_services,
    pagination: { mode: 'off' },
  });
  const createService = useCreate({ resource: demoContracts.store_services });
  const deleteServices = useDeleteMany({ resource: demoContracts.store_services });

  let statusFilter = $state<'all' | 'planned' | 'in_progress' | 'review'>('all');
  let createOpen = $state(false);

  const statusOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'planned' as const, label: 'Planned' },
    { value: 'in_progress' as const, label: 'In Progress' },
    { value: 'review' as const, label: 'Review' },
  ];

  const rows = $derived(demoRenderers.store_services.records(listQuery.data?.data ?? []));
  const filteredRows = $derived(
    statusFilter === 'all' ? rows : rows.filter((row) => row.status === statusFilter),
  );
  const serviceItems = $derived<ListItem[]>(
    filteredRows.map((row) => ({
      id: String(row.id),
      title: row.serviceName,
      subTitle: `${row.runtime} · ${row.latencyBudgetMs}ms`,
      description: row.notes,
      tags: [row.status, row.runtime],
      meta: { ...row },
    })),
  );

  async function handleCreate(values: Record<string, unknown>): Promise<boolean> {
    const serviceName = String(values['serviceName'] ?? '').trim();
    if (!serviceName) return false;
    await createService.mutation.mutateAsync({
      variables: {
        serviceName,
        runtime: String(values['runtime'] ?? 'edge'),
        status: String(values['status'] ?? 'planned'),
        latencyBudgetMs: Number(values['latencyBudgetMs'] ?? 150),
        notes: String(values['notes'] ?? 'Provisioned via BasicList template'),
      },
    });
    toast.success(`Added service "${serviceName}"`);
    return true;
  }

  async function handleRemove(item: ListItem): Promise<void> {
    const rawId = Number(item.id);
    if (!Number.isFinite(rawId)) return;
    await deleteServices.mutation.mutateAsync({ ids: [rawId] });
    toast.info(`Removed "${item.title}"`);
  }
</script>

<BasicListTemplate
  title="Basic Service List"
  description="Live DataProvider-backed ItemList with status segmentation, inline creation, and delete actions."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('search-list')}>Search list</Button>
    <Button size="sm" onclick={() => { createOpen = true; }}>+ Add service</Button>
  {/snippet}

  {#snippet toolbar()}
    <div class="flex flex-wrap items-center justify-between gap-2 w-full">
      <SegmentedControl options={statusOptions} bind:value={statusFilter} ariaLabel="Service status filter" />
      <Badge variant="secondary">{filteredRows.length} services</Badge>
    </div>
  {/snippet}

  {#snippet items()}
    <ItemList
      items={serviceItems}
      loading={listQuery.isLoading}
      bordered
      showActions="always"
      searchable
      searchPlaceholder="Filter services..."
      pagination={{ pageSize: 6 }}
    >
      {#snippet actions(item)}
        <Button variant="ghost" size="sm" onclick={() => onNavigate?.('basic-profile')}>Inspect</Button>
        <Button variant="ghost" size="sm" onclick={() => void handleRemove(item)}>Delete</Button>
      {/snippet}
    </ItemList>
  {/snippet}
</BasicListTemplate>

<ModalForm
  bind:open={createOpen}
  title="Register Store Service"
  initialValues={{ runtime: 'edge', status: 'planned', latencyBudgetMs: 180 }}
  onFinish={handleCreate}
>
  <div class="space-y-3">
    <ProFormText name="serviceName" label="Service Name" required placeholder="e.g. Search Indexer" />
    <ProFormSelect
      name="runtime"
      label="Runtime"
      options={[
        { label: 'Edge Worker', value: 'edge' },
        { label: 'Queue Consumer', value: 'queue' },
        { label: 'Background Worker', value: 'worker' },
      ]}
    />
    <ProFormSelect
      name="status"
      label="Status"
      options={[
        { label: 'Planned', value: 'planned' },
        { label: 'In Progress', value: 'in_progress' },
        { label: 'Review', value: 'review' },
      ]}
    />
    <ProFormDigit name="latencyBudgetMs" label="Latency Budget (ms)" min={20} max={5000} />
    <ProFormTextArea name="notes" label="Notes" placeholder="Operational scope..." />
  </div>
</ModalForm>
