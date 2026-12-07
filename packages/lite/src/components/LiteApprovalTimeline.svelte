<script lang="ts">
  export interface LiteApprovalStep {
    id: string;
    title: string;
    approverName?: string;
    approverRole?: string;
    status: 'approved' | 'rejected' | 'pending' | 'running' | string;
    time?: string;
    comment?: string;
  }

  interface Props {
    title?: string;
    steps?: LiteApprovalStep[];
    current?: number;
    cardMode?: boolean;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Approval timeline',
    steps = [],
    current = 0,
    cardMode = false,
    emptyText = 'No approval steps',
    class: className = '',
  }: Props = $props();
</script>

<section
  class="lite-card {className}"
  aria-label={title}
  data-kind="approval-timeline"
  data-card-mode={cardMode ? 'true' : 'false'}
>
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if steps.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ol class="lite-timeline">
        {#each steps as step, index (step.id)}
          <li class="lite-timeline__item" data-status={step.status} data-current={index === current ? 'true' : 'false'}>
            <strong>{step.title}</strong>
            <span class="lite-muted">
              {step.approverName ?? 'Unassigned'}{step.approverRole ? ` · ${step.approverRole}` : ''} · {step.status}
            </span>
            {#if step.time}<span class="lite-muted"> · {step.time}</span>{/if}
            {#if step.comment}<p>{step.comment}</p>{/if}
          </li>
        {/each}
      </ol>
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr><th scope="col">Step</th><th scope="col">Approver</th><th scope="col">Status</th><th scope="col">Time</th></tr>
          </thead>
          <tbody>
            {#each steps as step (step.id)}
              <tr>
                <td>{step.title}</td><td>{step.approverName ?? '—'}</td>
                <td>{step.status}</td><td>{step.time ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>