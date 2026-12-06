<script lang="ts">
  import {
    Badge,
    Button,
    Grid,
    GroupedTable,
    Input,
    ListPagination,
    SearchTableTemplate,
    SegmentedControl,
    Statistic,
    TreeTable,
    VirtualTable,
    toast,
  } from '@svadmin/ui';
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

  let searchQuery = $state('');
  let ownerQuery = $state('');
  let statusFilter = $state<'all' | TemplateLedgerRecord['status']>('all');
  let tableMode = $state<'flat' | 'grouped' | 'tree' | 'virtual'>('flat');
  let page = $state(1);
  const pageSize = 3;

  const modeOptions = [
    { value: 'flat' as const, label: 'Flat' },
    { value: 'grouped' as const, label: 'Grouped' },
    { value: 'tree' as const, label: 'Tree' },
    { value: 'virtual' as const, label: 'Virtual' },
  ];

  const statusOptions = [
    { value: 'all' as const, label: 'All' },
    { value: 'approved' as const, label: 'Approved' },
    { value: 'review' as const, label: 'Review' },
    { value: 'draft' as const, label: 'Draft' },
  ];

  const filtered = $derived(records.filter((r) => {
    const q = searchQuery.trim().toLowerCase();
    const o = ownerQuery.trim().toLowerCase();
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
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

  function approveAllPending(): void {
    setRecords(records.map((r) => (r.status === 'review' ? { ...r, status: 'approved' } : r)));
    toast.success('Approved all records currently in review');
  }
</script>

<SearchTableTemplate
  title="Search & Operational Ledger"
  description="Multi-facet filters, valueEnum status pills, grouped headers, tree & virtual table views."
>
  {#snippet actions()}
    <Button variant="outline" size="sm" onclick={() => onStartCreate?.(searchQuery.trim())}>Create</Button>
    <Button variant="outline" size="sm" onclick={() => onNavigate?.('group-form')}>Full form</Button>
    <Button size="sm" onclick={addSampleRecord}>+ Quick add</Button>
  {/snippet}

  {#snippet filters()}
    <div class="flex flex-wrap items-center gap-2">
      <Input class="w-48" placeholder="Search records..." aria-label="Search records" bind:value={searchQuery} />
      <Input class="w-40" placeholder="Filter owner..." aria-label="Filter owner" bind:value={ownerQuery} />
      <SegmentedControl options={statusOptions} bind:value={statusFilter} ariaLabel="Status filter" />
    </div>
  {/snippet}

  {#snippet bulkActions()}
    <Button variant="outline" size="sm" onclick={approveAllPending}>Approve pending</Button>
    <Button variant="outline" size="sm" onclick={() => { searchQuery = ''; ownerQuery = ''; statusFilter = 'all'; }}>Reset</Button>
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
        <SegmentedControl options={modeOptions} bind:value={tableMode} ariaLabel="Table view mode" />
      </div>

      {#if tableMode === 'flat'}
        <div class="overflow-x-auto rounded-md border border-border bg-card">
          <table class="w-full text-left text-xs" aria-label="Records">
            <thead class="bg-muted/50 text-muted-foreground">
              <tr>
                <th class="px-3 py-2.5 font-medium">Record</th>
                <th class="px-3 py-2.5 font-medium">Owner</th>
                <th class="px-3 py-2.5 font-medium">Region</th>
                <th class="px-3 py-2.5 font-medium">Amount</th>
                <th class="px-3 py-2.5 font-medium">Status</th>
                <th class="px-3 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-border/60">
              {#each paged as row (row.id)}
                {@const enumEntry = LEDGER_STATUS_ENUM[row.status]}
                <tr>
                  <td class="px-3 py-2.5 font-medium text-foreground">{row.name}</td>
                  <td class="px-3 py-2.5 text-muted-foreground">{row.owner}</td>
                  <td class="px-3 py-2.5 text-muted-foreground">{row.region}</td>
                  <td class="px-3 py-2.5 tabular-nums">{row.amount}</td>
                  <td class="px-3 py-2.5">
                    <Badge variant={row.status === 'approved' ? 'default' : row.status === 'rejected' ? 'destructive' : 'secondary'}>
                      {(typeof enumEntry === 'string' ? enumEntry : enumEntry?.text) ?? row.status}
                    </Badge>
                  </td>
                  <td class="px-3 py-2.5 text-right">
                    <Button variant="ghost" size="sm" onclick={() => onNavigate?.('basic-detail')}>Detail</Button>
                  </td>
                </tr>
              {:else}
                <tr><td colspan="6" class="px-3 py-8 text-center text-muted-foreground">No matching records.</td></tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else if tableMode === 'grouped'}
        <GroupedTable columns={GROUPED_LEDGER_COLUMNS} rows={paged} rowKey={(r) => r.id} caption="Operational ledger" />
      {:else if tableMode === 'tree'}
        <TreeTable data={treeRows} columns={TREE_LEDGER_COLUMNS} primaryKey="id" childrenKey="children" ariaLabel="Record tree" />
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
