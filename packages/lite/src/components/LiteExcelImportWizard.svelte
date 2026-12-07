<script lang="ts">
  export interface LiteExcelImportField {
    name: string;
    label: string;
    required?: boolean;
    type?: string;
  }

  interface Props {
    title?: string;
    description?: string;
    fields?: LiteExcelImportField[];
    templateUrl?: string;
    accept?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Excel import',
    description = '',
    fields = [],
    templateUrl = '',
    accept = '.xlsx,.xls,.csv',
    emptyText = 'No import fields',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="excel-import-wizard">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if description}<p class="lite-card-subtitle">{description}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if fields.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Field</th><th scope="col">Type</th><th scope="col">Required</th></tr></thead>
          <tbody>
            {#each fields as field (field.name)}
              <tr><td>{field.label}</td><td>{field.type ?? 'string'}</td><td>{field.required ? 'yes' : 'no'}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      <form method="post" enctype="multipart/form-data">
        <input type="file" name="file" {accept} class="lite-input" />
        <button type="submit" class="lite-btn lite-btn-primary">Upload</button>
      </form>
      {#if templateUrl}<a href={templateUrl}>Download template</a>{/if}
    {/if}
  </div>
</section>