<script lang="ts">
  export interface LiteWorkflowStep {
    id: string;
    title: string;
    approverName?: string;
    status: string;
    time?: string;
    comment?: string;
  }

  interface Props {
    title?: string;
    ticketNo?: string;
    initiator?: string;
    status?: string;
    steps?: LiteWorkflowStep[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Workflow process',
    ticketNo = '',
    initiator = '',
    status = '',
    steps = [],
    emptyText = 'No workflow steps',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="workflow-process">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">
        {ticketNo ? `${ticketNo} · ` : ''}{initiator ? `${initiator} · ` : ''}{status || 'draft'}
      </p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if steps.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <table class="lite-table">
        <thead><tr><th scope="col">Step</th><th scope="col">Approver</th><th scope="col">Status</th><th scope="col">Time</th></tr></thead>
        <tbody>
          {#each steps as step (step.id)}
            <tr>
              <td>{step.title}</td><td>{step.approverName ?? '—'}</td>
              <td>{step.status}</td><td>{step.time ?? '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</section>