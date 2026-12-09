<script lang="ts">
  import { untrack } from 'svelte';
  import { useCreate, useDeleteMany, useList, useUpdate } from '@svadmin/core';
  import {
    Badge,
    BasicListTemplate,
    Button,
    Grid,
    ItemList,
    ModalForm,
    ProFormDigit,
    ProFormSelect,
    ProFormText,
    ProFormTextArea,
    Progress,
    SegmentedControl,
    Statistic,
    toast,
  } from '@svadmin/ui';
  import type { ListItem } from '@svadmin/ui/components/ItemList.svelte';
  import { demoContracts } from '../../../resource-contracts';
  import { demoRenderers } from '../../../resource-rendering';
  import { useTemplateI18n } from './template-i18n';

  let { onNavigate }: { onNavigate?: (routeId: string) => void } = $props();
  void untrack(() => onNavigate);

  const ti = useTemplateI18n();
  const listQuery = useList({
    resource: demoContracts.store_services,
    pagination: { mode: 'off' },
  });
  const createService = useCreate({ resource: demoContracts.store_services });
  const deleteServices = useDeleteMany({ resource: demoContracts.store_services });

  let statusFilter = $state<'all' | 'planned' | 'in_progress' | 'review'>('all');
  let createOpen = $state(false);
  let editingServiceId = $state<number | null>(null);
  let editInitialValues = $state<Record<string, unknown>>({});
  let editOpen = $state(false);

  const updateService = useUpdate({
    resource: demoContracts.store_services,
    get id() { return editingServiceId ?? 1; },
  });

  const statusOptions = $derived([
    { value: 'all' as const, label: ti.text('All', '全部') },
    { value: 'planned' as const, label: ti.text('Planned', '已规划') },
    { value: 'in_progress' as const, label: ti.text('In Progress', '进行中') },
    { value: 'review' as const, label: ti.text('Review', '审核中') },
  ]);

  const rows = $derived(demoRenderers.store_services.records(listQuery.data?.data ?? []));
  const filteredRows = $derived(
    statusFilter === 'all' ? rows : rows.filter((row) => row.status === statusFilter),
  );
  const avgLatency = $derived(
    rows.length > 0 ? Math.round(rows.reduce((sum, r) => sum + r.latencyBudgetMs, 0) / rows.length) : 0,
  );
  const serviceItems = $derived<ListItem[]>(
    filteredRows.map((row, idx) => {
      const progress = row.status === 'review' ? 88 : row.status === 'in_progress' ? 62 : 28;
      const owner = idx % 2 === 0 ? 'Avery Chen' : 'Mina Park';
      const startedAt = `2026-12-0${(idx % 5) + 1} 09:${String(15 + idx * 10).padStart(2, '0')}`;
      return {
        id: String(row.id),
        title: row.serviceName,
        subTitle: `${row.runtime} · ${row.latencyBudgetMs}ms · ${owner} · ${startedAt}`,
        description: row.notes,
        tags: [row.status, row.runtime],
        meta: { ...row, progress, owner, startedAt },
      };
    }),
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
        notes: String(values['notes'] ?? ti.text('Provisioned via BasicList template', '通过标准列表模板创建')),
      },
    });
    toast.success(ti.text(`Added service "${serviceName}"`, `已新增服务 "${serviceName}"`));
    return true;
  }

  function openEditModal(item: ListItem): void {
    const rawId = Number(item.id);
    if (!Number.isFinite(rawId)) return;
    const matched = rows.find((r) => r.id === rawId);
    if (!matched) return;
    editingServiceId = rawId;
    editInitialValues = {
      serviceName: matched.serviceName,
      runtime: matched.runtime,
      status: matched.status,
      latencyBudgetMs: matched.latencyBudgetMs,
      notes: matched.notes,
    };
    editOpen = true;
  }

  async function handleEdit(values: Record<string, unknown>): Promise<boolean> {
    const serviceName = String(values['serviceName'] ?? '').trim();
    if (!serviceName || editingServiceId === null) return false;
    await updateService.mutation.mutateAsync({
      variables: {
        serviceName,
        runtime: String(values['runtime'] ?? 'edge'),
        status: String(values['status'] ?? 'planned'),
        latencyBudgetMs: Number(values['latencyBudgetMs'] ?? 150),
        notes: String(values['notes'] ?? ''),
      },
    });
    toast.success(ti.text(`Updated service "${serviceName}"`, `已更新服务 "${serviceName}"`));
    editOpen = false;
    return true;
  }

  async function handleRemove(item: ListItem): Promise<void> {
    const rawId = Number(item.id);
    if (!Number.isFinite(rawId)) return;
    await deleteServices.mutation.mutateAsync({ ids: [rawId] });
    toast.info(ti.text(`Removed "${item.title}"`, `已删除 "${item.title}"`));
  }
</script>

<BasicListTemplate
  title={ti.text('Basic Service List', '标准服务列表')}
  description={ti.text(
    '3-metric summary card, DataProvider-backed ItemList with progress bars, owner/start time, and inline Edit modal.',
    '包含顶部三列指标汇总、进度条与负责人/启动时间列，支持行内编辑弹窗与删除操作。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('search-list')}>
      {ti.text('Search list', '搜索列表')}
    </Button>
    <Button size="sm" onclick={() => { createOpen = true; }}>
      {ti.text('+ Add service', '+ 新增服务')}
    </Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title={ti.text('Registered Services', '已登记服务数')} value={rows.length} />
      <Statistic title={ti.text('Active / In Progress', '运行及推进中')} value={rows.filter((r) => r.status !== 'planned').length} />
      <Statistic title={ti.text('Avg Latency Budget', '平均延迟预算')} value={avgLatency} suffix="ms" />
    </Grid>
  {/snippet}

  {#snippet toolbar()}
    <div class="flex flex-wrap items-center justify-between gap-2 w-full">
      <SegmentedControl options={statusOptions} bind:value={statusFilter} ariaLabel={ti.text('Service status filter', '服务状态筛选')} />
      <Badge variant="secondary">{ti.text(`${filteredRows.length} services`, `${filteredRows.length} 个服务`)}</Badge>
    </div>
  {/snippet}

  {#snippet items()}
    <ItemList
      items={serviceItems}
      loading={listQuery.isLoading}
      bordered
      showActions="always"
      searchable
      searchPlaceholder={ti.text('Filter services...', '搜索服务名称或运行时…')}
      pagination={{ pageSize: 6 }}
    >
      {#snippet extraSlot(item)}
        {@const pct = Number(item.meta?.['progress'] ?? 50)}
        <div class="w-28 space-y-1">
          <div class="flex justify-between text-xs tabular-nums text-muted-foreground">
            <span>{ti.text('Progress', '进度')}</span>
            <span>{pct}%</span>
          </div>
          <Progress value={pct} max={100} class="h-1.5" />
        </div>
      {/snippet}
      {#snippet actions(item)}
        <Button variant="ghost" size="sm" onclick={() => openEditModal(item)}>
          {ti.text('Edit', '编辑')}
        </Button>
        <Button variant="ghost" size="sm" onclick={() => void handleRemove(item)}>
          {ti.text('Delete', '删除')}
        </Button>
      {/snippet}
    </ItemList>
  {/snippet}
</BasicListTemplate>

<ModalForm
  bind:open={createOpen}
  title={ti.text('Register Store Service', '注册新服务')}
  initialValues={{ runtime: 'edge', status: 'planned', latencyBudgetMs: 180 }}
  onFinish={handleCreate}
>
  <div class="space-y-3">
    <ProFormText name="serviceName" label={ti.text('Service Name', '服务名称')} required placeholder={ti.text('e.g. Search Indexer', '例如：全文索引服务')} />
    <ProFormSelect
      name="runtime"
      label={ti.text('Runtime', '运行环境')}
      options={[
        { label: ti.text('Edge Worker', '边缘节点'), value: 'edge' },
        { label: ti.text('Queue Consumer', '消息队列'), value: 'queue' },
        { label: ti.text('Background Worker', '后台任务'), value: 'worker' },
      ]}
    />
    <ProFormSelect
      name="status"
      label={ti.text('Status', '状态')}
      options={[
        { label: ti.text('Planned', '已规划'), value: 'planned' },
        { label: ti.text('In Progress', '进行中'), value: 'in_progress' },
        { label: ti.text('Review', '审核中'), value: 'review' },
      ]}
    />
    <ProFormDigit name="latencyBudgetMs" label={ti.text('Latency Budget (ms)', '延迟预算 (ms)')} min={20} max={5000} />
    <ProFormTextArea name="notes" label={ti.text('Notes', '备注说明')} placeholder={ti.text('Operational scope...', '填写运行范围与说明…')} />
  </div>
</ModalForm>

<ModalForm
  bind:open={editOpen}
  title={ti.text('Edit Service Configuration', '编辑服务配置')}
  initialValues={editInitialValues}
  onFinish={handleEdit}
>
  <div class="space-y-3">
    <ProFormText name="serviceName" label={ti.text('Service Name', '服务名称')} required />
    <ProFormSelect
      name="runtime"
      label={ti.text('Runtime', '运行环境')}
      options={[
        { label: ti.text('Edge Worker', '边缘节点'), value: 'edge' },
        { label: ti.text('Queue Consumer', '消息队列'), value: 'queue' },
        { label: ti.text('Background Worker', '后台任务'), value: 'worker' },
      ]}
    />
    <ProFormSelect
      name="status"
      label={ti.text('Status', '状态')}
      options={[
        { label: ti.text('Planned', '已规划'), value: 'planned' },
        { label: ti.text('In Progress', '进行中'), value: 'in_progress' },
        { label: ti.text('Review', '审核中'), value: 'review' },
      ]}
    />
    <ProFormDigit name="latencyBudgetMs" label={ti.text('Latency Budget (ms)', '延迟预算 (ms)')} min={20} max={5000} />
    <ProFormTextArea name="notes" label={ti.text('Notes', '备注说明')} />
  </div>
</ModalForm>
