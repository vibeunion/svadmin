<script lang="ts">
  export interface LiteServiceTicket {
    ticketId: string;
    title: string;
    description?: string;
    priority?: string;
    status?: string;
    categoryTags?: string[];
    reporterName?: string;
    assigneeName?: string;
    slaLabel?: string;
    slaDueAt?: string;
    slaBreached?: boolean;
  }

  interface Props {
    title?: string;
    ticket?: LiteServiceTicket | null;
    class?: string;
  }

  let { title = 'Service desk ticket', ticket = null, class: className = '' }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="service-desk-ticket">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{ticket?.title ?? title}</h2>
      {#if ticket}<p class="lite-card-subtitle">{ticket.ticketId}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if !ticket}
      <p class="lite-muted">No ticket</p>
    {:else}
      <dl class="lite-descriptions">
        <div><dt>Priority</dt><dd>{ticket.priority ?? '—'}</dd></div>
        <div><dt>Status</dt><dd>{ticket.status ?? '—'}</dd></div>
        <div><dt>Categories</dt><dd>{(ticket.categoryTags ?? []).join(', ') || '—'}</dd></div>
        <div><dt>Reporter</dt><dd>{ticket.reporterName ?? '—'}</dd></div>
        <div><dt>Assignee</dt><dd>{ticket.assigneeName ?? '—'}</dd></div>
        <div><dt>SLA</dt><dd>{ticket.slaLabel ?? '—'}{ticket.slaDueAt ? ` · ${ticket.slaDueAt}` : ''}{ticket.slaBreached ? ' · breached' : ''}</dd></div>
      </dl>
      {#if ticket.description}<p>{ticket.description}</p>{/if}
    {/if}
  </div>
</section>