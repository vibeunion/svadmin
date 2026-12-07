<script lang="ts">
  export interface LiteFileEntry {
    id?: string | number;
    name: string;
    size?: string;
    type?: string;
    href?: string;
    updatedAt?: string;
  }

  interface Props {
    title?: string;
    files?: LiteFileEntry[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Files',
    files = [],
    emptyText = 'No files',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="file-list">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if files.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Size</th><th scope="col">Updated</th></tr></thead>
          <tbody>
            {#each files as file, index (file.id ?? file.name + index)}
              <tr>
                <td>{#if file.href}<a href={file.href}>{file.name}</a>{:else}{file.name}{/if}</td>
                <td>{file.type ?? '—'}</td><td>{file.size ?? '—'}</td><td>{file.updatedAt ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>