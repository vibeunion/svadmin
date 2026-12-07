<script lang="ts">
  export interface LiteHotkeyEntry {
    id: string;
    name: string;
    keys: string[];
    description?: string;
    category?: string;
    scope?: string;
  }

  interface Props {
    title?: string;
    hotkeys?: LiteHotkeyEntry[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Keyboard shortcuts',
    hotkeys = [],
    emptyText = 'No shortcuts',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="hotkeys-help">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if hotkeys.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Action</th><th scope="col">Keys</th><th scope="col">Category</th><th scope="col">Scope</th></tr></thead>
          <tbody>
            {#each hotkeys as entry (entry.id)}
              <tr>
                <td>{entry.name}</td>
                <td>{#each entry.keys as key (key)}<kbd>{key}</kbd> {/each}</td>
                <td>{entry.category ?? '—'}</td><td>{entry.scope ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>