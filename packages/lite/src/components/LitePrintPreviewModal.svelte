<script lang="ts">
  interface Props {
    title?: string;
    configName?: string;
    companyName?: string;
    subTitle?: string;
    paperSize?: string;
    data?: Record<string, unknown>;
    items?: Array<Record<string, unknown>>;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Print preview',
    configName = '',
    companyName = '',
    subTitle = '',
    paperSize = 'A4',
    data = {},
    items = [],
    emptyText = 'No line items',
    class: className = '',
  }: Props = $props();

  const columns = $derived.by(() => {
    const first = items[0];
    return first ? Object.keys(first) : [];
  });
</script>

<section class="lite-card {className}" aria-label={title} data-kind="print-preview">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{configName || title}</h2>
      <p class="lite-card-subtitle">{companyName}{subTitle ? ` · ${subTitle}` : ''} · {paperSize}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if Object.keys(data).length > 0}
      <dl class="lite-descriptions">
        {#each Object.entries(data) as [key, value] (key)}
          <div><dt>{key}</dt><dd>{value === null || value === undefined ? '—' : String(value)}</dd></div>
        {/each}
      </dl>
    {/if}
    {#if items.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr>{#each columns as column (column)}<th scope="col">{column}</th>{/each}</tr></thead>
          <tbody>
            {#each items as item, index (index)}
              <tr>{#each columns as column (column)}<td>{item[column] === null || item[column] === undefined ? '—' : String(item[column])}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>