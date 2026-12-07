<script lang="ts">
  export interface LiteOffboardingItem {
    id: string;
    category: string;
    title: string;
    status: string;
    assignee?: string;
    updatedAt?: string;
    blockedReason?: string;
  }

  interface Props {
    title?: string;
    employeeName?: string;
    department?: string;
    lastWorkingDate?: string;
    items?: LiteOffboardingItem[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Offboarding checklist',
    employeeName = '',
    department = '',
    lastWorkingDate = '',
    items = [],
    emptyText = 'No checklist items',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="offboarding-auditor">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{employeeName || title}</h2>
      <p class="lite-card-subtitle">{department}{lastWorkingDate ? ` · last day ${lastWorkingDate}` : ''}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if items.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Category</th><th scope="col">Item</th><th scope="col">Status</th><th scope="col">Assignee</th><th scope="col">Updated</th></tr></thead>
          <tbody>
            {#each items as item (item.id)}
              <tr>
                <td>{item.category}</td><td>{item.title}</td><td>{item.status}</td>
                <td>{item.assignee ?? '—'}</td><td>{item.updatedAt ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>