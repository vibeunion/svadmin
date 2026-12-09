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
    GROUPED_LEDGER_COLUMNS,
    INITIAL_LEDGER_RECORDS,
    LEDGER_STATUS_ENUM,
    TREE_LEDGER_COLUMNS,
    VIRTUAL_LEDGER_COLUMNS,
    type TemplateLedgerRecord,
  } from './demo-data';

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
  let tableMode = $state<'flat' | 'grouped' | 'tree' | 'virtual' | 'auto'>('flat');
  let page = $state(1);
  const pageSize = 3;

  let selectedIds = $state<string[]>([]);
  let inspectedRecord = $state<TemplateLedgerRecord | null>(null);

  let tableColumns = $state<ColumnItem[]>([
    { key: 'name', label: 'Record', visible: true, required: true },
    { key: 'owner', label: 'Owner', visible: true },
    { key: 'region', label: 'Region', visible: true },
    { key: 'amount', label: 'Amount', visible: true },
    { key: 'status', label: 'Status', visible: true },
    { key: 'updatedAt', label: 'Updated', visible: false },
  ]);

  const visibleColumns = $derived(tableColumns.filter((c) => c.visible));

  const columnPresets = [
    { id: 'compact', label: 'Compact', visibleKeys: ['name', 'amount', 'status'] },
    { id: 'full', label: 'All Columns', visibleKeys: ['name', 'owner', 'region', 'amount', 'status', 'updatedAt'] },
  ];

  const modeOptions = [
    { value: 'flat' as const, label: 'Flat' },
    { value: 'grouped' as const, label: 'Grouped' },
    { value: 'tree' as const, label: 'Tree' },
    { value: 'virtual' as const, label: 'Virtual' },
    { value: 'auto' as const, label: 'Pro AutoTable' },
  ];

  const statusOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'approved' as const, label: 'Approved' },
    { value: 'review' as const, label: 'Review' },
    { value: 'draft' as const, label: 'Draft' },
  ];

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
    const q = (draftSearchQuery || searchQuery).trim().toLowerCase();
    const o = (draftOwnerQuery || ownerQuery).trim().toLowerCase();
    const reg = draftRegionFilter !== 'all' ? draftRegionFilter : regionFilter;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (reg !== 'all' && r.region !== reg) return false;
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
            name: 'Operations & Cloud',
            owner: 'Team Pool',
            status: 'Group',
            children: filtered.filter((_, idx) => idx % 2 === 0),
          },
          {
            id: 'group-west',
            name: 'Compliance & Security',
            owner: 'Team Pool',
            status: 'Group',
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
    toast.success(`Added Enterprise Workspace #${idx}`);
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
    toast.success(targetIds ? `Approved ${targetIds.size} selected record(s)` : 'Approved all records currently in review');
    selectedIds = [];
  }
</script>

<SearchTableTemplate
  title="Search & Operational Ledger"
  description="Interactive QueryFilter, ColumnSettings visibility/order sync, grouped headers, tree & virtual table views."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onStartCreate?.((draftSearchQuery || searchQuery).trim())}>Create</Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('group-form')}>Full form</Button>
    <Button size="sm" onclick={addSampleRecord}>+ Quick add</Button>
  {/snippet}

  {#snippet filters()}
    <div class="space-y-3">
      <QueryFilter
        cols={3}
        defaultCollapsed={false}
        onsubmit={applyQueryFilters}
        onreset={resetQueryFilters}
      >
        <Input placeholder="Search records..." aria-label="Search records" bind:value={draftSearchQuery} />
        <Input placeholder="Filter owner..." aria-label="Filter owner" bind:value={draftOwnerQuery} />
        <select
          aria-label="Filter region"
          bind:value={draftRegionFilter}
          class="h-9 rounded-md border border-input bg-background px-2.5 text-xs text-foreground"
        >
          <option value="all">All regions</option>
          <option value="us-east">us-east</option>
          <option value="eu-west">eu-west</option>
          <option value="ap-south">ap-south</option>
        </select>
      </QueryFilter>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl options={statusOptions} bind:value={statusFilter} ariaLabel="Status filter" />
        <span class="text-xs text-muted-foreground">
          {visibleColumns.length}/{tableColumns.length} columns visible
        </span>
      </div>
    </div>
  {/snippet}

  {#snippet bulkActions()}
    <Button variant="outline" size="sm" onclick={approveSelectedOrPending}>
      {selectedIds.length > 0 ? `Approve selected (${selectedIds.length})` : 'Approve pending'}
    </Button>
    <Button variant="outline" size="sm" onclick={resetQueryFilters}>Reset</Button>
  {/snippet}

  {#snippet metrics()}
    <Grid columns={3} gap="sm">
      <Statistic title="Matching Records" value={filtered.length} />
      <Statistic title="Approved" value={filtered.filter((r) => r.status === 'approved').length} />
      <Statistic title="Pending Review" value={filtered.filter((r) => r.status === 'review').length} />
    </Grid>
  {/snippet}

  {#snippet table()}
    <div class="space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs text-muted-foreground" role="status">
          {filtered.length === 0 ? 'No matching records' : `${filtered.length} matching records`}
        </span>
        <div class="flex flex-wrap items-center gap-2">
          <SegmentedControl options={modeOptions} bind:value={tableMode} ariaLabel="Table view mode" />
          <ColumnSettings
            bind:columns={tableColumns}
            presets={columnPresets}
            title="Columns"
          />
        </div>
      </div>

      {#if tableMode === 'flat'}
        <div class="overflow-x-auto rounded-md border border-border bg-card">
          <table class="w-full text-left text-xs" aria-label="Records">
            <thead class="bg-muted/50 text-muted-foreground">
              <tr>
                <th class="w-9 px-3 py-2.5">
                  <Checkbox
                    checked={paged.length > 0 && paged.every((row) => selectedIds.includes(row.id))}
                    onCheckedChange={(checked) => {
                      selectedIds = checked ? paged.map((row) => row.id) : [];
                    }}
                    aria-label="Select visible rows"
                  />
                </th>
                {#each visibleColumns as col (col.key)}
                  <th class="px-3 py-2.5 font-medium">{col.label}</th>
                {/each}
                <th class="px-3 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/60">
              {#each paged as row (row.id)}
                {@const enumEntry = LEDGER_STATUS_ENUM[row.status]}
                <tr>
                  <td class="px-3 py-2.5">
                    <Checkbox
                      checked={selectedIds.includes(row.id)}
                      onCheckedChange={() => toggleRowSelection(row.id)}
                      aria-label={`Select ${row.name}`}
                    />
                  </td>
                  {#each visibleColumns as col (col.key)}
                    {#if col.key === 'name'}
                      <td class="px-3 py-2.5 font-medium text-foreground">{row.name}</td>
                    {:else if col.key === 'owner'}
                      <td class="px-3 py-2.5 text-muted-foreground">{row.owner}</td>
                    {:else if col.key === 'region'}
                      <td class="px-3 py-2.5 text-muted-foreground">{row.region}</td>
                    {:else if col.key === 'amount'}
                      <td class="px-3 py-2.5 tabular-nums">{row.amount}</td>
                    {:else if col.key === 'status'}
                      <td class="px-3 py-2.5">
                        <Badge variant={row.status === 'approved' ? 'default' : row.status === 'rejected' ? 'destructive' : 'secondary'}>
                          {(typeof enumEntry === 'string' ? enumEntry : enumEntry?.text) ?? row.status}
                        </Badge>
                      </td>
                    {:else if col.key === 'updatedAt'}
                      <td class="px-3 py-2.5 text-muted-foreground tabular-nums">{row.updatedAt}</td>
                    {/if}
                  {/each}
                  <td class="px-3 py-2.5 text-right">
                    <Button variant="ghost" size="sm" onclick={() => { inspectedRecord = row; }}>Detail</Button>
                  </td>
                </tr>
              {:else}
                <tr><td colspan={visibleColumns.length + 2} class="px-3 py-8 text-center text-muted-foreground">No matching records.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if tableMode === 'grouped'}
        <GroupedTable columns={GROUPED_LEDGER_COLUMNS} rows={paged} rowKey={(r) => r.id} caption="Operational ledger" />
      {:else if tableMode === 'tree'}
        <TreeTable data={treeRows} columns={TREE_LEDGER_COLUMNS} primaryKey="id" childrenKey="children" ariaLabel="Record tree" />
      {:else if tableMode === 'auto'}
        <AutoTable resourceName="sales_orders" rendering={demoRendering('sales_orders')} />
      {:else}
        <VirtualTable items={virtualRows} columns={VIRTUAL_LEDGER_COLUMNS} rowKey="id" scopeKey={tableMode} ariaLabel="Virtual ledger" height={240} />
      {/if}
    </div>
  {/snippet}

  {#snippet pagination()}
    <ListPagination
      page={safePage}
      {totalPages}
      total={filtered.length}
      rangeStart={filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
      rangeEnd={Math.min(safePage * pageSize, filtered.length)}
      label="Records"
      onPageChange={(next) => { page = next; }}
    />
  {/snippet}
</SearchTableTemplate>

<DetailDrawer
  open={inspectedRecord !== null}
  title={inspectedRecord?.name ?? 'Record detail'}
  description={inspectedRecord ? `${inspectedRecord.owner} · ${inspectedRecord.region}` : ''}
  statusLabel={inspectedRecord?.status ?? ''}
  statusTone={inspectedRecord?.status === 'approved' ? 'success' : inspectedRecord?.status === 'rejected' ? 'danger' : 'warning'}
  onClose={() => { inspectedRecord = null; }}
>
  {#if inspectedRecord}
    <DescriptionList
      columns={1}
      bordered
      layout="horizontal"
      items={[
        { label: 'Record ID', value: inspectedRecord.id },
        { label: 'Owner', value: inspectedRecord.owner },
        { label: 'Region', value: inspectedRecord.region },
        { label: 'Amount', value: inspectedRecord.amount },
        { label: 'Updated', value: inspectedRecord.updatedAt },
      ]}
    />
  {/if}
  {#snippet footer()}
    <div class="flex justify-end gap-2">
      <Button variant="outline" size="sm" onclick={() => { inspectedRecord = null; onNavigate?.('basic-detail'); }}>Full detail page</Button>
      <Button size="sm" onclick={() => { inspectedRecord = null; }}>Close</Button>
    </div>
  {/snippet}
</DetailDrawer>
