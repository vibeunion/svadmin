<script lang="ts">
  export interface LiteSensitiveWord {
    id: string;
    word: string;
    category?: string;
    severity?: string;
    enabled?: boolean;
  }

  interface Props {
    title?: string;
    words?: LiteSensitiveWord[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Sensitive words',
    words = [],
    emptyText = 'No sensitive words',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="sensitive-word-auditor">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{words.length} entries</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if words.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Word</th><th scope="col">Category</th><th scope="col">Severity</th><th scope="col">Enabled</th></tr></thead>
          <tbody>
            {#each words as word (word.id)}
              <tr><td>{word.word}</td><td>{word.category ?? '—'}</td><td>{word.severity ?? '—'}</td><td>{word.enabled === false ? 'no' : 'yes'}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>