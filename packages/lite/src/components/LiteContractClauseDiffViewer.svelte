<script lang="ts">
  export interface LiteContractClause {
    id: string;
    clauseNumber: string;
    title: string;
    changeType: string;
    riskLevel?: string;
    originalContent?: string;
    proposedContent?: string;
    decision?: string;
  }

  interface Props {
    title?: string;
    clauses?: LiteContractClause[];
    originalVersionLabel?: string;
    proposedVersionLabel?: string;
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Contract clause diff',
    clauses = [],
    originalVersionLabel = 'Baseline',
    proposedVersionLabel = 'Proposed',
    emptyText = 'No clauses',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="contract-clause-diff">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{originalVersionLabel} → {proposedVersionLabel}</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if clauses.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr><th scope="col">Clause</th><th scope="col">Change</th><th scope="col">Risk</th><th scope="col">Original</th><th scope="col">Proposed</th><th scope="col">Decision</th></tr>
          </thead>
          <tbody>
            {#each clauses as clause (clause.id)}
              <tr>
                <td>{clause.clauseNumber} {clause.title}</td>
                <td>{clause.changeType}</td><td>{clause.riskLevel ?? '—'}</td>
                <td>{clause.originalContent ?? '—'}</td><td>{clause.proposedContent ?? '—'}</td>
                <td>{clause.decision ?? 'pending'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>