<script lang="ts">
  import {
    AutoTable,
    Badge,
    Button,
    Checkbox,
    ColumnSettings,
    DescriptionList,
    DetailDrawer,
    Grid,
    GroupedTable,
    Input,
    ListPagination,
    QueryFilter,
    SearchTableTemplate,
    SegmentedControl,
    Statistic,
    TreeTable,
    VirtualTable,
    toast,
    type ColumnItem,
  } from '@svadmin/ui';
  import { demoRendering } from '../../../resource-rendering';
  import {
    INITIAL_LEDGER_RECORDS,
    getGroupedLedgerColumns,
    getLedgerStatusEnum,
    getTreeLedgerColumns,
    getVirtualLedgerColumns,
    type TemplateLedgerRecord,
  } from './demo-data';
  import { useTemplateI18n } from './template-i18n';

  let {
    onNavigate,
    records: externalRecords,
    onRecordsChange,
    onStartCreate,
  }: {
    onNavigate?: (routeId: string) => void;
    records?: TemplateLedgerRecord[];
    onRecordsChange?: (next: TemplateLedgerRecord[]) => void;
    onStartCreate?: (name: string) => void;
  } = $props();

  const ti = useTemplateI18n();
  let localRecords = $state<TemplateLedgerRecord[]>(INITIAL_LEDGER_RECORDS.map((r) => ({ ...r })));
  const records = $derived(externalRecords ?? localRecords);

  function setRecords(next: TemplateLedgerRecord[]): void {
    if (onRecordsChange) onRecordsChange(next);
    else localRecords = next;
  }

  let draftSearchQuery = $state('');
  let draftOwnerQuery = $state('');
  let draftRegionFilter = $state<'all' | 'us-east' | 'eu-west' | 'ap-south'>('all');
  let searchQuery = $state('');
  let ownerQuery = $state('');
  let regionFilter = $state<'all' | 'us-east' | 'eu-west' | 'ap-south'>('all');
  let statusFilter = $state<'all' | TemplateLedgerRecord['status']>('all');
  let tableMode = $state<'auto' | 'flat' | 'grouped' | 'tree' | 'virtual'>('auto');
  let page = $state(1);
  const pageSize = 3;

  let selectedIds = $state<string[]>([]);
  let inspectedRecord = $state<TemplateLedgerRecord | null>(null);

  let columnVisibility = $state<Record<string, boolean>>({
    name: true,
    owner: true,
    region: true,
    amount: true,
    status: true,
    updatedAt: false,
  });

  let tableColumns = $derived<ColumnItem[]>([
    { key: 'name', label: ti.text('Record', '记录名称'), visible: columnVisibility['name'] ?? true, required: true },
    { key: 'owner', label: ti.text('Owner', '负责人'), visible: columnVisibility['owner'] ?? true },
    { key: 'region', label: ti.text('Region', '区域'), visible: columnVisibility['region'] ?? true },
    { key: 'amount', label: ti.text('Amount', '金额'), visible: columnVisibility['amount'] ?? true },
    { key: 'status', label: ti.text('Status', '状态'), visible: columnVisibility['status'] ?? true },
    { key: 'updatedAt', label: ti.text('Updated', '更新时间'), visible: columnVisibility['updatedAt'] ?? false },
  ]);

  function handleColumnsChange(next: ColumnItem[]): void {
    const map: Record<string, boolean> = {};
    for (const col of next) map[col.key] = col.visible;
    columnVisibility = map;
  }

  const visibleColumns = $derived(tableColumns.filter((c) => c.visible));
  const statusEnum = $derived(getLedgerStatusEnum(ti.isZh));
  const groupedColumns = $derived(getGroupedLedgerColumns(ti.isZh));
  const treeColumns = $derived(getTreeLedgerColumns(ti.isZh));
  const virtualColumns = $derived(getVirtualLedgerColumns(ti.isZh));

  const columnPresets = $derived([
    { id: 'compact', label: ti.text('Compact', '精简列'), visibleKeys: ['name', 'amount', 'status'] },
    { id: 'full', label: ti.text('All Columns', '全部列'), visibleKeys: ['name', 'owner', 'region', 'amount', 'status', 'updatedAt'] },
  ]);

  const modeOptions = $derived([
    { value: 'auto' as const, label: ti.text('Pro AutoTable', 'Pro 智能表格') },
    { value: 'flat' as const, label: ti.text('Flat', '标准表格') },
    { value: 'grouped' as const, label: ti.text('Grouped', '分组表头') },
    { value: 'tree' as const, label: ti.text('Tree', '树形结构') },
    { value: 'virtual' as const, label: ti.text('Virtual', '虚拟滚动') },
  ]);

  const statusOptions = $derived([
    { value: 'all' as const, label: ti.text('All', '全部') },
    { value: 'approved' as const, label: ti.text('Approved', '已批准') },
    { value: 'review' as const, label: ti.text('Review', '审核中') },
    { value: 'draft' as const, label: ti.text('Draft', '草稿') },
  ]);

  function applyQueryFilters(): void {
    searchQuery = draftSearchQuery;
    ownerQuery = draftOwnerQuery;
    regionFilter = draftRegionFilter;
    page = 1;
  }

  function resetQueryFilters(): void {
    draftSearchQuery = '';
    draftOwnerQuery = '';
    draftRegionFilter = 'all';
    searchQuery = '';
    ownerQuery = '';
    regionFilter = 'all';
    statusFilter = 'all';
    page = 1;
  }

  const filtered = $derived(records.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    const o = ownerQuery.trim().toLowerCase();
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (regionFilter !== 'all' && r.region !== regionFilter) return false;
    if (q && !`${r.name} ${r.owner} ${r.amount} ${r.status}`.toLowerCase().includes(q)) return false;
    if (o && !r.owner.toLowerCase().includes(o)) return false;
    return true;
  }));

  const totalPages = $derived(Math.max(1, Math.ceil(filtered.length / pageSize)));
  const safePage = $derived(Math.min(page, totalPages));
  const paged = $derived(filtered.slice((safePage - 1) * pageSize, safePage * pageSize));

  const treeRows = $derived<Record<string, unknown>[]>(
    filtered.length === 0
      ? []
      : [
          {
            id: 'group-east',
            name: ti.text('Operations & Cloud', '云服务与运营'),
            owner: ti.text('Team Pool', '公共池'),
            status: ti.text('Group', '分组'),
            children: filtered.filter((_, idx) => idx % 2 === 0),
          },
          {
            id: 'group-west',
            name: ti.text('Compliance & Security', '安全与合规'),
            owner: ti.text('Team Pool', '公共池'),
            status: ti.text('Group', '分组'),
            children: filtered.filter((_, idx) => idx % 2 === 1),
          },
        ].filter((g) => Array.isArray(g.children) && g.children.length > 0),
  );

  const virtualRows = $derived<Record<string, unknown>[]>(
    filtered.flatMap((row) =>
      Array.from({ length: 6 }, (_, i) => ({
        ...row,
        id: `virt-${row.id}-${i + 1}`,
        name: `${row.name} #${i + 1}`,
      })),
    ),
  );

  function toggleRowSelection(id: string): void {
    selectedIds = selectedIds.includes(id)
      ? selectedIds.filter((entry) => entry !== id)
      : [...selectedIds, id];
  }

  function addSampleRecord(): void {
    const idx = records.length + 1;
    setRecords([
      {
        id: `r-new-${idx}`,
        name: `Enterprise Workspace #${idx}`,
        owner: 'Avery Chen',
        region: 'us-east',
        status: 'review',
        amount: `$${(idx * 2400).toLocaleString()}`,
        numericAmount: idx * 2400,
        updatedAt: '2026-12-06 12:00',
      },
      ...records,
    ]);
    toast.success(ti.text(`Added Enterprise Workspace #${idx}`, `已新增 Enterprise Workspace #${idx}`));
  }

  function approveSelectedOrPending(): void {
    const targetIds = selectedIds.length > 0 ? new Set(selectedIds) : null;
    setRecords(
      records.map((r) => {
        if (targetIds ? targetIds.has(r.id) : r.status === 'review') {
          return { ...r, status: 'approved' };
        }
        return r;
      }),
    );
    toast.success(
      targetIds
        ? ti.text(`Approved ${targetIds.size} selected record(s)`, `已批量批准 ${targetIds.size} 条记录`)
        : ti.text('Approved all records currently in review', '已批准全部审核中记录'),
    );
    selectedIds = [];
  }

  function statusLabelText(status: TemplateLedgerRecord['status']): string {
    const entry = statusEnum[status];
    return (typeof entry === 'string' ? entry : entry?.text) ?? status;
  }

  function exportFilteredCsv(): void {
    const cols = visibleColumns;
    const header = cols.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',');
    const rows = filtered.map((r) =>
      cols
        .map((c) => `"${String(r[c.key as keyof TemplateLedgerRecord] ?? '').replace(/"/g, '""')}"`)
        .join(','),
    );
    const csv = [header, ...rows].join('\n');
    if (typeof document !== 'undefined' && typeof URL.createObjectURL === 'function') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const href = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = href;
      link.download = 'operational-ledger.csv';
      link.click();
      URL.revokeObjectURL(href);
    }
    toast.success(ti.text(`Exported ${filtered.length} record(s) to CSV`, `已导出 ${filtered.length} 条记录至 CSV`));
  }
</script>

<SearchTableTemplate
  title={ti.text('Search & Operational Ledger', '查询表格与运营台账')}
  description={ti.text(
    'Pro AutoTable default view, submit-driven QueryFilter, ColumnSettings visibility sync, grouped headers, tree & virtual tables.',
    '默认展示基于契约的 Pro AutoTable，支持点击查询过滤、列设置同步、分组表头、树形与虚拟表格切换。',
  )}
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onStartCreate?.((draftSearchQuery || searchQuery).trim())}>
      {ti.text('Create', '新建')}
    </Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('group-form')}>
      {ti.text('Full form', '完整表单')}
    </Button>
    <Button size="sm" onclick={addSampleRecord}>{ti.text('+ Quick add', '+ 快速新增')}</Button>
  {/snippet}

  {#snippet filters()}
    <div class="space-y-3 w-full">
      <QueryFilter
        cols={3}
        actionsLayout="vertical-split"
        defaultCollapsed={false}
        onsubmit={applyQueryFilters}
        onreset={resetQueryFilters}
      >
        <Input
          placeholder={ti.text('Search records...', '搜索记录名称或关键词…')}
          aria-label={ti.text('Search records', '搜索记录')}
          bind:value={draftSearchQuery}
        />
        <Input
          placeholder={ti.text('Filter owner...', '按负责人筛选…')}
          aria-label={ti.text('Filter owner', '筛选负责人')}
          bind:value={draftOwnerQuery}
        />
        <select
          aria-label={ti.text('Filter region', '筛选区域')}
          bind:value={draftRegionFilter}
          class="svadmin-select w-full"
        >
          <option value="all">{ti.text('All regions', '全部区域')}</option>
          <option value="us-east">us-east</option>
          <option value="eu-west">eu-west</option>
          <option value="ap-south">ap-south</option>
        </select>
      </QueryFilter>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl options={statusOptions} bind:value={statusFilter} ariaLabel={ti.text('Status filter', '状态筛选')} />
        <span class="text-xs text-muted-foreground">
          {ti.text(`${visibleColumns.length}/${tableColumns.length} columns visible`, `已展示 ${visibleColumns.length}/${tableColumns.length} 列`)}
        </span>
      </div>
    </div>
  {/snippet}

  {#snippet bulkActions()}
    <Button variant="outline" size="sm" onclick={approveSelectedOrPending}>
      {selectedIds.length > 0
        ? ti.text(`Approve selected (${selectedIds.length})`, `批准选中 (${selectedIds.length})`)
        : ti.text('Approve pending', '一键批准待审')}
    </Button>
    <Button variant="outline" size="sm" onclick={exportFilteredCsv}>
      {ti.text('Export CSV', '导出 CSV')}
    </Button>
    <Button variant="outline" size="sm" onclick={resetQueryFilters}>
      {ti.text('Reset', '重置')}
    </Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('Matching Records', '匹配记录数')} value={filtered.length} />
      </div>
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('Approved', '已批准')} value={filtered.filter((r) => r.status === 'approved').length} trend="up" trendLabel={ti.text('Active', '生效中')} />
      </div>
      <div class="rounded-md border border-border bg-card p-3.5">
        <Statistic title={ti.text('Pending Review', '待审核')} value={filtered.filter((r) => r.status === 'review').length} />
      </div>
    </Grid>
  {/snippet}

  {#snippet table()}
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-muted-foreground" role="status">
          {filtered.length === 0
            ? ti.text('No matching records', '暂无匹配记录')
            : ti.text(`${filtered.length} matching records`, `共 ${filtered.length} 条匹配记录`)}
        </span>
        <div class="flex flex-wrap items-center gap-2">
          <SegmentedControl options={modeOptions} bind:value={tableMode} ariaLabel={ti.text('Table view mode', '表格视图模式')} />
          <ColumnSettings
            columns={tableColumns}
            onchange={handleColumnsChange}
            presets={columnPresets}
            title={ti.text('Columns', '列设置')}
          />
        </div>
      </div>

      {#if tableMode === 'auto'}
        <AutoTable resourceName="sales_orders" rendering={demoRendering('sales_orders')} syncWithLocation={false} />
      {:else if tableMode === 'flat'}
        <div class="overflow-x-auto rounded-md border border-border bg-card">
          <table class="w-full text-start text-sm" aria-label={ti.text('Records', '台账记录')}>
            <thead class="bg-muted text-foreground">
              <tr class="h-10 border-b border-border">
                <th class="w-10 px-4 py-2">
                  <Checkbox
                    checked={paged.length > 0 && paged.every((row) => selectedIds.includes(row.id))}
                    onCheckedChange={(checked) => {
                      selectedIds = checked ? paged.map((row) => row.id) : [];
                    }}
                    aria-label={ti.text('Select visible rows', '全选当前页')}
                  />
                </th>
                {#each visibleColumns as col (col.key)}
                  <th class="px-4 py-2 font-medium text-start">{col.label}</th>
                {/each}
                <th class="px-4 py-2 font-medium text-end">{ti.text('Actions', '操作')}</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/70">
              {#each paged as row (row.id)}
                <tr class="h-10 transition-colors hover:bg-muted/40">
                  <td class="px-4 py-2">
                    <Checkbox
                      checked={selectedIds.includes(row.id)}
                      onCheckedChange={() => toggleRowSelection(row.id)}
                      aria-label={ti.text(`Select ${row.name}`, `选择 ${row.name}`)}
                    />
                  </td>
                  {#each visibleColumns as col (col.key)}
                    {#if col.key === 'name'}
                      <td class="px-4 py-2 font-medium text-foreground">{row.name}</td>
                    {:else if col.key === 'owner'}
                      <td class="px-4 py-2 text-muted-foreground">{row.owner}</td>
                    {:else if col.key === 'region'}
                      <td class="px-4 py-2 text-muted-foreground">{row.region}</td>
                    {:else if col.key === 'amount'}
                      <td class="px-4 py-2 tabular-nums text-foreground">{row.amount}</td>
                    {:else if col.key === 'status'}
                      <td class="px-4 py-2">
                        <Badge variant={row.status === 'approved' ? 'subtle-success' : row.status === 'rejected' ? 'subtle-destructive' : row.status === 'review' ? 'subtle-warning' : 'secondary'}>
                          {statusLabelText(row.status)}
                        </Badge>
                      </td>
                    {:else if col.key === 'updatedAt'}
                      <td class="px-4 py-2 text-muted-foreground tabular-nums">{row.updatedAt}</td>
                    {/if}
                  {/each}
                  <td class="px-4 py-2 text-end">
                    <Button variant="ghost" size="sm" onclick={() => { inspectedRecord = row; }}>
                      {ti.text('Detail', '详情')}
                    </Button>
                  </td>
                </tr>
              {:else}
                <tr>
                  <td colspan={visibleColumns.length + 2} class="px-4 py-8 text-center text-muted-foreground">
                    {ti.text('No matching records.', '暂无匹配记录。')}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if tableMode === 'grouped'}
        <GroupedTable columns={groupedColumns} rows={paged} rowKey={(r) => r.id} caption={ti.text('Operational ledger', '运营台账')} />
      {:else if tableMode === 'tree'}
        <TreeTable data={treeRows} columns={treeColumns} primaryKey="id" childrenKey="children" ariaLabel={ti.text('Record tree', '树形记录')} />
      {:else}
        <VirtualTable items={virtualRows} columns={virtualColumns} rowKey="id" scopeKey={tableMode} ariaLabel={ti.text('Virtual ledger', '虚拟台账')} height={240} />
      {/if}
    </div>
  {/snippet}

  {#snippet pagination()}
    {#if tableMode !== 'auto'}
      <ListPagination
        page={safePage}
        {totalPages}
        total={filtered.length}
        rangeStart={filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
        rangeEnd={Math.min(safePage * pageSize, filtered.length)}
        label={ti.text('Records', '台账记录')}
        onPageChange={(next) => { page = next; }}
      />
    {/if}
  {/snippet}
</SearchTableTemplate>

<DetailDrawer
  open={inspectedRecord !== null}
  title={inspectedRecord?.name ?? ti.text('Record detail', '记录详情')}
  description={inspectedRecord ? `${inspectedRecord.owner} · ${inspectedRecord.region}` : ''}
  statusLabel={inspectedRecord ? statusLabelText(inspectedRecord.status) : ''}
  statusTone={inspectedRecord?.status === 'approved' ? 'success' : inspectedRecord?.status === 'rejected' ? 'danger' : 'warning'}
  onClose={() => { inspectedRecord = null; }}
>
  {#if inspectedRecord}
    <DescriptionList
      columns={1}
      bordered
      layout="horizontal"
      items={[
        { label: ti.text('Record ID', '记录编号'), value: inspectedRecord.id },
        { label: ti.text('Owner', '负责人'), value: inspectedRecord.owner },
        { label: ti.text('Region', '所属区域'), value: inspectedRecord.region },
        { label: ti.text('Amount', '金额'), value: inspectedRecord.amount },
        { label: ti.text('Updated', '更新时间'), value: inspectedRecord.updatedAt },
      ]}
    />
  {/if}
  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="outline" size="sm" onclick={() => { inspectedRecord = null; onNavigate?.('basic-detail'); }}>
        {ti.text('Full detail page', '查看完整详情页')}
      </Button>
      <Button size="sm" onclick={() => { inspectedRecord = null; }}>
        {ti.text('Close', '关闭')}
      </Button>
    </div>
  {/snippet}
</DetailDrawer>
