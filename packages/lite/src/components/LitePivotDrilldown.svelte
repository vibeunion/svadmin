<script lang="ts">
  export interface LitePivotDrilldownFilter {
    dimension: string;
    value: string | number;
  }

  export interface LitePivotDrilldownColumn {
    key: string;
    label: string;
  }

  interface Props {
    title?: string;
    filters?: LitePivotDrilldownFilter[];
    columns?: LitePivotDrilldownColumn[];
    records?: Record<string, unknown>[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Drilldown records',
    filters = [],
    columns = [],
    records = [],
    emptyText = 'No records',
    class: className = '',
  }: Props = $props();

  const display = (value: unknown): string =>
    value === null || value === undefined ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
</script>

<section class="lite-card {className}" aria-label={title} data-kind="pivot-drilldown">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if filters.length > 0}
        <p class="lite-card-subtitle">{filters.map((filter) => `${filter.dimension}=${filter.value}`).join(' · ')}</p>
      {/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if records.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr>{#each columns as column (column.key)}<th scope="col">{column.label}</th>{/each}</tr></thead>
          <tbody>
            {#each records as record, index (index)}
              <tr>{#each columns as column (column.key)}<td>{display(record[column.key])}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>