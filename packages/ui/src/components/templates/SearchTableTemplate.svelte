<script lang="ts">
  import type { Snippet } from 'svelte';
  import TemplatePageShell from './TemplatePageShell.svelte';
  import MetricBlock, { type MetricTrendTone } from '../content/MetricBlock.svelte';
  import LightFilter from '../LightFilter.svelte';
  import type { LightFilterItem } from '../light-filter-types.js';

  interface TableCol {
    key: string;
    label: string;
    align?: 'left' | 'center' | 'right';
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
    columns?: TableCol[];
    rows?: Array<Record<string, unknown>>;
    filterItems?: LightFilterItem[];
    filterValues?: Record<string, unknown>;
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
    pageId = 'search-table',
    width = 'wide',
  }: Props = $props();

  const resolvedColumns = $derived<TableCol[]>(
    columns && columns.length > 0
      ? columns
      : rows[0]
        ? Object.keys(rows[0]).map((key) => ({ key, label: key }))
        : [],
  );

  const hasMetrics = $derived(Boolean(metrics || kpis?.length));
  const hasFilters = $derived(Boolean(filters || filterItems?.length));
  const hasToolbar = $derived(Boolean(hasFilters || bulkActions));
  const hasFooter = $derived(Boolean(pagination || footer));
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
      <LightFilter items={filterItems} bind:values={filterValues} />
    {/if}
    {#if bulkActions}<div class="svadmin-search-table-template__bulk">{@render bulkActions()}</div>{/if}
  </div>
{/snippet}

{#snippet dataTable()}
  <div class="overflow-x-auto rounded-lg border border-border bg-card">
    <table class="w-full border-collapse text-sm">
      <thead>
        <tr class="border-b border-border bg-muted/40">
          {#each resolvedColumns as col (col.key)}
            <th class="px-4 py-2.5 text-start font-medium text-muted-foreground">{col.label}</th>
          {/each}
        </tr>
      </thead>
      <tbody class="divide-y divide-border">
        {#if rows.length === 0}
          <tr>
            <td colspan={Math.max(1, resolvedColumns.length)} class="px-4 py-8 text-center text-muted-foreground">
              No records
            </td>
          </tr>
        {:else}
          {#each rows as row, rowIndex (row['id'] ?? rowIndex)}
            <tr class="hover:bg-muted/30">
              {#each resolvedColumns as col (col.key)}
                <td class="px-4 py-2.5 text-foreground">{row[col.key] ?? '—'}</td>
              {/each}
            </tr>
          {/each}
        {/if}
      </tbody>
    </table>
  </div>
{/snippet}

{#snippet footerContent()}
  <div class="svadmin-search-table-template__footer">
    {#if pagination}{@render pagination()}{/if}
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
  primaryLabel="Search results"
/>

<style>
  .svadmin-search-table-template__toolbar { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); min-width: 0; }
  .svadmin-search-table-template__bulk { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-search-table-template__footer { display: flex; flex: 1; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--svadmin-space-3); min-width: 0; }
</style>
