<script lang="ts">
  export interface LiteDescriptionItem {
    label: string;
    value: string | number | null | undefined;
  }

  interface Props {
    title?: string;
    items?: LiteDescriptionItem[];
    columns?: number;
    emptyText?: string;
    class?: string;
  }

  let {
    title = '',
    items = [],
    columns = 1,
    emptyText = 'No details',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title || 'Description list'} data-kind="description-list" data-columns={columns}>
  {#if title}
    <header class="lite-card-header">
      <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
    </header>
  {/if}
  <div class="lite-card-body">
    {#if items.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <dl class="lite-descriptions">
        {#each items as item (item.label)}
          <div><dt>{item.label}</dt><dd>{item.value === null || item.value === undefined || item.value === '' ? '—' : item.value}</dd></div>
        {/each}
      </dl>
    {/if}
  </div>
</section>