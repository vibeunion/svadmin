<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { ArrowDown, ArrowUp, ArrowUpDown, Columns3, RotateCw } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import type { ResourceRendering } from '../../rendering/index.js';
  import AutoTable from '../AutoTable.svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import LightFilter from '../LightFilter.svelte';
  import QueryFilter from '../QueryFilter.svelte';
  import ProFormText from '../pro-form/ProFormText.svelte';
  import ProFormSelect from '../pro-form/ProFormSelect.svelte';
  import ProFormDigit from '../pro-form/ProFormDigit.svelte';
  import ProFormDatePicker from '../pro-form/ProFormDatePicker.svelte';
  import ProFormDateRangePicker from '../pro-form/ProFormDateRangePicker.svelte';
  import ProFormSwitch from '../pro-form/ProFormSwitch.svelte';
  import type { LightFilterItem } from '../light-filter-types.js';
  import ListPagination from '../ListPagination.svelte';
  import { Button } from '../ui/button/index.js';
  import { Badge } from '../ui/badge/index.js';
  import * as Popover from '../ui/popover/index.js';
  import { Checkbox } from '../ui/checkbox/index.js';
  import { filterStaticSearchRows } from './template-form-helpers.js';

  export interface SearchTableColumn {
    key: string;
    label: string;
    align?: 'left' | 'center' | 'right';
    sortable?: boolean;
  }

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    filters?: Snippet;
    bulkActions?: Snippet;
    metrics?: Snippet;
    table?: Snippet;
    pagination?: Snippet;
    footer?: Snippet;
    kpis?: Array<{ label: string; value: string | number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>;
    columns?: SearchTableColumn[];
    rows?: Array<Record<string, unknown>>;
    filterItems?: LightFilterItem[];
    filterValues?: Record<string, unknown>;
    filterMode?: 'query' | 'light';
    actionsLayout?: 'inline' | 'vertical-split';
    showToolbarOptions?: boolean;
    onRefresh?: () => void;
    resourceName?: string;
    rendering?: ResourceRendering;
    useAutoTable?: boolean;
    selectable?: boolean;
    selectedRowKeys?: string[];
    onSelectionChange?: (keys: string[]) => void;
    pageSize?: number;
    rowKey?: string;
    pageId?: string;
    width?: 'narrow' | 'default' | 'wide';
  }

  let {
    title,
    description,
    actions,
    filters,
    bulkActions,
    metrics,
    table,
    pagination,
    footer,
    kpis,
    columns,
    rows = [],
    filterItems,
    filterValues = $bindable<Record<string, unknown>>({}),
    filterMode = 'query',
    actionsLayout = 'inline',
    showToolbarOptions = true,
    onRefresh,
    resourceName,
    rendering,
    useAutoTable = false,
    selectable = false,
    selectedRowKeys = $bindable<string[]>([]),
    onSelectionChange,
    pageSize = 0,
    rowKey = 'id',
    pageId = 'search-table',
    width = 'wide',
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  const resolvedColumns = $derived<SearchTableColumn[]>(
    columns && columns.length > 0
      ? columns
      : rows[0]
        ? Object.keys(rows[0]).map((key) => ({ key, label: key }))
        : [],
  );

  let sortKey = $state<string | null>(null);
  let sortDir = $state<'asc' | 'desc'>('asc');
  let currentPage = $state(1);
  let appliedFilters = $state<Record<string, unknown>>({});
  let queryInitialValues = $state<Record<string, unknown>>(untrack(() => ({ ...filterValues })));
  let dense = $state(false);
  let hiddenColumnKeys = $state<string[]>([]);

  const visibleColumns = $derived(
    resolvedColumns.filter((col) => !hiddenColumnKeys.includes(col.key)),
  );

  function toggleColumnVisible(key: string): void {
    hiddenColumnKeys = hiddenColumnKeys.includes(key)
      ? hiddenColumnKeys.filter((k) => k !== key)
      : [...hiddenColumnKeys, key];
  }

  function handleStaticRefresh(): void {
    sortKey = null;
    currentPage = 1;
    onRefresh?.();
  }

  function toggleSort(key: string): void {
    if (sortKey === key) {
      if (sortDir === 'asc') sortDir = 'desc';
      else sortKey = null;
    } else {
      sortKey = key;
      sortDir = 'asc';
    }
    currentPage = 1;
  }

  const activeFilterSource = $derived(filterMode === 'light' ? filterValues : appliedFilters);
  const filteredRows = $derived(filterStaticSearchRows(rows, filterItems, activeFilterSource));

  const sortedRows = $derived.by(() => {
    if (!sortKey) return filteredRows;
    const key = sortKey;
    const factor = sortDir === 'asc' ? 1 : -1;
    return [...filteredRows].sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * factor;
      return String(av ?? '').localeCompare(String(bv ?? '')) * factor;
    });
  });

  const totalPages = $derived(pageSize > 0 ? Math.max(1, Math.ceil(sortedRows.length / pageSize)) : 1);
  const safePage = $derived(Math.min(currentPage, totalPages));
  const pagedRows = $derived(
    pageSize > 0
      ? sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize)
      : sortedRows,
  );

  function getRowKeyValue(row: Record<string, unknown>, idx: number): string {
    return String(row[rowKey] ?? idx);
  }

  function toggleRowSelection(id: string): void {
    const next = selectedRowKeys.includes(id)
      ? selectedRowKeys.filter((item) => item !== id)
      : [...selectedRowKeys, id];
    selectedRowKeys = next;
    onSelectionChange?.(next);
  }

  function toggleVisibleSelection(checked: boolean): void {
    const visibleKeys = pagedRows.map((row, idx) => getRowKeyValue(row, idx));
    const next = checked
      ? Array.from(new Set([...selectedRowKeys, ...visibleKeys]))
      : selectedRowKeys.filter((id) => !visibleKeys.includes(id));
    selectedRowKeys = next;
    onSelectionChange?.(next);
  }

  function alignClass(align?: 'left' | 'center' | 'right'): string {
    if (align === 'center') return 'text-center';
    if (align === 'right') return 'text-end';
    return 'text-start';
  }

  const shouldRenderAutoTable = $derived(Boolean(!table && (useAutoTable || (resourceName && !columns && rows.length === 0))));
  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasFilters = $derived(Boolean(filters || filterItems?.length));
  const hasToolbar = $derived(Boolean(hasFilters || bulkActions));
  const hasBuiltInPagination = $derived(Boolean(!pagination && !shouldRenderAutoTable && pageSize > 0 && sortedRows.length > pageSize));
  const hasFooter = $derived(Boolean(pagination || hasBuiltInPagination || footer));
</script>

{#snippet dataMetrics()}
  {#if kpis?.length}
    {#each kpis as kpi (kpi.label)}
      <MetricBlock
        label={kpi.label}
        value={kpi.value}
        {...(kpi.detail ? { detail: kpi.detail } : {})}
        {...(kpi.trend ? { trend: kpi.trend } : {})}
        {...(kpi.trendTone ? { trendTone: kpi.trendTone } : {})}
      />
    {/each}
  {/if}
{/snippet}

{#snippet toolbar()}
  <div class="svadmin-search-table-template__toolbar">
    {#if filters}
      {@render filters()}
    {:else if filterItems?.length}
      {#if filterMode === 'light'}
        <LightFilter
          items={filterItems}
          bind:values={filterValues}
          onchange={(next) => { appliedFilters = next; currentPage = 1; }}
          onreset={() => { filterValues = {}; appliedFilters = {}; currentPage = 1; }}
        />
      {:else}
        <div class="w-full">
          <QueryFilter
            cols={3}
            {actionsLayout}
            initialValues={queryInitialValues}
            syncToInitialValues={true}
            onsubmit={(_e, vals) => {
              const next = vals ?? { ...filterValues };
              filterValues = next;
              appliedFilters = next;
              currentPage = 1;
            }}
            onreset={() => {
              queryInitialValues = {};
              filterValues = {};
              appliedFilters = {};
              currentPage = 1;
            }}
          >
            {#each filterItems as item (item.key)}
              {#if item.type === 'select' || item.type === 'multiselect' || item.options?.length || item.valueEnum}
                <ProFormSelect
                  name={item.key}
                  label={item.label}
                  multiple={item.type === 'multiselect'}
                  {...(item.placeholder ? { placeholder: item.placeholder } : {})}
                  {...(item.options ? {
                    options: item.options.map((o) => ({ label: o.label, value: o.value })),
                  } : {})}
                  {...(item.valueEnum ? { valueEnum: item.valueEnum } : {})}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {:else if item.type === 'date'}
                <ProFormDatePicker
                  name={item.key}
                  label={item.label}
                  {...(item.placeholder ? { placeholder: item.placeholder } : {})}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {:else if item.type === 'daterange'}
                <ProFormDateRangePicker
                  name={item.key}
                  label={item.label}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {:else if item.type === 'number'}
                <ProFormDigit
                  name={item.key}
                  label={item.label}
                  {...(item.placeholder ? { placeholder: item.placeholder } : {})}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {:else if item.type === 'switch'}
                <ProFormSwitch
                  name={item.key}
                  label={item.label}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {:else}
                <ProFormText
                  name={item.key}
                  label={item.label}
                  {...(item.placeholder ? { placeholder: item.placeholder } : {})}
                  allowClear={item.allowClear ?? true}
                  onchange={(v) => { filterValues = { ...filterValues, [item.key]: v }; }}
                />
              {/if}
            {/each}
          </QueryFilter>
        </div>
      {/if}
    {/if}
    {#if bulkActions || (selectable && selectedRowKeys.length > 0)}
      <div class="svadmin-search-table-template__bulk">
        {#if selectable && selectedRowKeys.length > 0}
          <Badge variant="secondary">
            {isZh ? `已选 ${selectedRowKeys.length} 项` : `${selectedRowKeys.length} selected`}
          </Badge>
        {/if}
        {#if bulkActions}{@render bulkActions()}{/if}
      </div>
    {/if}
  </div>
{/snippet}

{#snippet dataTable()}
  {#if shouldRenderAutoTable && resourceName}
    <AutoTable {resourceName} {...(rendering ? { rendering } : {})} />
  {:else}
    <div class="space-y-2">
      {#if showToolbarOptions && resolvedColumns.length > 0}
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground" data-svadmin-static-table-toolbar>
          <span>
            {isZh ? `共 ${sortedRows.length} 条记录` : `${sortedRows.length} records`}
          </span>
          <div class="flex items-center gap-1.5">
            <Button type="button" variant="secondary" size="sm" onclick={() => { dense = !dense; }}>
              {dense ? (isZh ? '标准密度' : 'Default') : (isZh ? '紧凑密度' : 'Compact')}
            </Button>
            <Popover.Root>
              <Popover.Trigger>
                {#snippet child({ props })}
                  <Button {...props} type="button" variant="secondary" size="sm" class="gap-1.5" aria-label={isZh ? '列设置' : 'Columns'}>
                    <Columns3 class="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isZh ? '列设置' : 'Columns'}</span>
                  </Button>
                {/snippet}
              </Popover.Trigger>
              <Popover.Content align="end" class="w-48 p-2 space-y-1">
                {#each resolvedColumns as col (col.key)}
                  <label class="flex items-center gap-2 px-1.5 py-1 text-xs rounded hover:bg-muted cursor-pointer">
                    <Checkbox
                      checked={!hiddenColumnKeys.includes(col.key)}
                      onCheckedChange={() => toggleColumnVisible(col.key)}
                    />
                    <span class="truncate">{col.label}</span>
                  </label>
                {/each}
              </Popover.Content>
            </Popover.Root>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={isZh ? '刷新' : 'Refresh'} onclick={handleStaticRefresh}>
              <RotateCw class="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      {/if}
    <div class="overflow-x-auto rounded-lg border border-border bg-card">
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="border-b border-border bg-muted/40">
            {#if selectable}
              <th class={dense ? 'w-10 px-3 py-1.5 text-start' : 'w-10 px-3 py-2.5 text-start'}>
                <Checkbox
                  checked={pagedRows.length > 0 && pagedRows.every((row, idx) => selectedRowKeys.includes(getRowKeyValue(row, idx)))}
                  onCheckedChange={(checked) => toggleVisibleSelection(Boolean(checked))}
                  aria-label={isZh ? '全选当前页' : 'Select visible rows'}
                />
              </th>
            {/if}
            {#each visibleColumns as col (col.key)}
              <th class="{dense ? 'px-3 py-1.5' : 'px-4 py-2.5'} font-medium text-muted-foreground {alignClass(col.align)}">
                {#if col.sortable}
                  <button
                    type="button"
                    class="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
                    onclick={() => toggleSort(col.key)}
                  >
                    <span>{col.label}</span>
                    {#if sortKey === col.key && sortDir === 'asc'}
                      <ArrowUp class="h-3.5 w-3.5" aria-hidden="true" />
                    {:else if sortKey === col.key && sortDir === 'desc'}
                      <ArrowDown class="h-3.5 w-3.5" aria-hidden="true" />
                    {:else}
                      <ArrowUpDown class="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
                    {/if}
                  </button>
                {:else}
                  {col.label}
                {/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#if pagedRows.length === 0}
            <tr>
              <td colspan={Math.max(1, visibleColumns.length + (selectable ? 1 : 0))} class="px-4 py-8 text-center text-muted-foreground">
                {isZh ? '暂无记录' : 'No records'}
              </td>
            </tr>
          {:else}
            {#each pagedRows as row, rowIndex (row[rowKey] ?? rowIndex)}
              {@const rk = getRowKeyValue(row, rowIndex)}
              <tr class="hover:bg-muted/30">
                {#if selectable}
                  <td class={dense ? 'px-3 py-1.5' : 'px-3 py-2.5'}>
                    <Checkbox
                      checked={selectedRowKeys.includes(rk)}
                      onCheckedChange={() => toggleRowSelection(rk)}
                      aria-label={isZh ? `选择行 ${rk}` : `Select row ${rk}`}
                    />
                  </td>
                {/if}
                {#each visibleColumns as col (col.key)}
                  <td class="{dense ? 'px-3 py-1.5' : 'px-4 py-2.5'} text-foreground {alignClass(col.align)}">{row[col.key] ?? '—'}</td>
                {/each}
              </tr>
            {/each}
          {/if}
        </tbody>
      </table>
    </div>
    </div>
  {/if}
{/snippet}

{#snippet footerContent()}
  <div class="svadmin-search-table-template__footer">
    {#if pagination}
      {@render pagination()}
    {:else if hasBuiltInPagination}
      <ListPagination
        page={safePage}
        {totalPages}
        total={sortedRows.length}
        rangeStart={sortedRows.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
        rangeEnd={Math.min(safePage * pageSize, sortedRows.length)}
        onPageChange={(next) => { currentPage = next; }}
      />
    {/if}
    {#if footer}{@render footer()}{/if}
  </div>
{/snippet}

<TemplatePageShell
  {title}
  {...(description ? { description } : {})}
  {...(actions ? { actions } : {})}
  {...(hasToolbar ? { toolbar } : {})}
  {...(hasMetrics ? { metrics: metrics ?? dataMetrics } : {})}
  primary={table ?? dataTable}
  {...(hasFooter ? { footer: footerContent } : {})}
  {pageId}
  {width}
  primaryLabel={isZh ? '查询结果' : 'Search results'}
/>

<style>
  .svadmin-search-table-template__toolbar { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); min-width: 0; }
  .svadmin-search-table-template__bulk { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-search-table-template__footer { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); min-width: 0; }
</style>
