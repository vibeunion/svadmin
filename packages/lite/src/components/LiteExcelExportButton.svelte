<script lang="ts">
  export interface LiteExcelExportColumn {
    key: string;
    label: string;
  }

  interface Props {
    title?: string;
    columns?: LiteExcelExportColumn[];
    rowCount?: number;
    filename?: string;
    format?: 'csv' | 'tsv';
    disabled?: boolean;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Export ready',
    columns = [],
    rowCount = 0,
    filename = 'export.csv',
    format = 'csv',
    disabled = false,
    emptyText = 'No columns selected',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="excel-export">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    <dl class="lite-descriptions">
      <div><dt>File</dt><dd>{filename}</dd></div>
      <div><dt>Format</dt><dd>{format}</dd></div>
      <div><dt>Rows</dt><dd>{rowCount}</dd></div>
      <div><dt>Available</dt><dd>{disabled ? 'disabled' : 'ready'}</dd></div>
    </dl>
    {#if columns.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <table class="lite-table">
        <thead><tr>{#each columns as column (column.key)}<th scope="col">{column.label}</th>{/each}</tr></thead>
      </table>
    {/if}
  </div>
</section>