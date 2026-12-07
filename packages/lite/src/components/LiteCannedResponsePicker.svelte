<script lang="ts">
  export interface LiteCannedTemplate {
    id: string;
    title: string;
    category: string;
    content: string;
    shortcut?: string;
    tags?: string[];
  }

  interface Props {
    title?: string;
    templates?: LiteCannedTemplate[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Canned responses',
    templates = [],
    emptyText = 'No templates',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="canned-response">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if templates.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Title</th><th scope="col">Category</th><th scope="col">Shortcut</th><th scope="col">Content</th></tr></thead>
          <tbody>
            {#each templates as template (template.id)}
              <tr>
                <td>{template.title}</td><td>{template.category}</td>
                <td>{template.shortcut ?? '—'}</td><td>{template.content}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>