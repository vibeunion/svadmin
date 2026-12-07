<script lang="ts">
  interface Props {
    title?: string;
    sourceLocale?: string;
    targetLocale?: string;
    entries?: Array<{ key: string; source: string; target: string }>;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Translation studio',
    sourceLocale = 'en',
    targetLocale = 'zh',
    entries = [],
    emptyText = 'No dictionary entries',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="i18n-studio" data-source-locale={sourceLocale} data-target-locale={targetLocale}>
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{sourceLocale} → {targetLocale}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if entries.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Key</th><th scope="col">{sourceLocale}</th><th scope="col">{targetLocale}</th></tr></thead>
          <tbody>
            {#each entries as entry (entry.key)}
              <tr><td><code>{entry.key}</code></td><td>{entry.source}</td><td>{entry.target}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>