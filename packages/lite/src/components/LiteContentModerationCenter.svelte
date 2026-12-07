<script lang="ts">
  export interface LiteModerationTicket {
    id: string;
    title: string;
    sourceModule: string;
    author: string;
    submittedAt: string;
    rawContent: string;
    status: string;
    riskScore: number;
  }

  interface Props {
    title?: string;
    tickets?: LiteModerationTicket[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Content moderation',
    tickets = [],
    emptyText = 'No tickets',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="content-moderation">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if tickets.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr><th scope="col">Title</th><th scope="col">Module</th><th scope="col">Author</th><th scope="col">Risk</th><th scope="col">Status</th></tr>
          </thead>
          <tbody>
            {#each tickets as ticket (ticket.id)}
              <tr>
                <td>{ticket.title}</td><td>{ticket.sourceModule}</td><td>{ticket.author}</td>
                <td>{ticket.riskScore}</td><td>{ticket.status}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>