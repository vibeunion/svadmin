<script lang="ts">
  export interface LiteImportTargetField {
    name: string;
    label: string;
    required?: boolean;
    type?: string;
    description?: string;
  }

  interface Props {
    title?: string;
    targetFields?: LiteImportTargetField[];
    initialRows?: Record<string, unknown>[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Data import pipeline',
    targetFields = [],
    initialRows = [],
    emptyText = 'No preview rows',
    class: className = '',
  }: Props = $props();

  const display = (value: unknown): string =>
    value === undefined || value === null ? '—' : typeof value === 'object' ? JSON.stringify(value) : String(value);
</script>

<section class="lite-card {className}" aria-label={title} data-kind="data-import-pipeline">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if targetFields.length === 0}
      <p class="lite-muted">No target fields</p>
    {:else}
      <table class="lite-table">
        <thead><tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">Required</th><th scope="col">Description</th></tr></thead>
        <tbody>
          {#each targetFields as field (field.name)}
            <tr><td>{field.label}</td><td>{field.type ?? 'string'}</td><td>{field.required ? 'yes' : 'no'}</td><td>{field.description ?? '—'}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
    {#if initialRows.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr>{#each targetFields as field (field.name)}<th scope="col">{field.label}</th>{/each}</tr></thead>
          <tbody>
            {#each initialRows as row, index (index)}
              <tr>{#each targetFields as field (field.name)}<td>{display(row[field.name])}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>