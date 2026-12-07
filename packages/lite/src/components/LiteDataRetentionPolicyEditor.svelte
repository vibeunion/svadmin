<script lang="ts">
  export interface LiteRetentionPolicy {
    id: string;
    name: string;
    resource: string;
    retentionDays: number;
    action: string;
    status: string;
    targetStorage?: string;
    estimatedRows?: number;
    estimatedStorageMb?: number;
    lastExecutedAt?: string;
    scheduleCron?: string;
  }

  interface Props {
    title?: string;
    policies?: LiteRetentionPolicy[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Data retention policies',
    policies = [],
    emptyText = 'No retention policies',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="data-retention">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if policies.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr><th scope="col">Policy</th><th scope="col">Resource</th><th scope="col">Retention</th><th scope="col">Action</th><th scope="col">Status</th><th scope="col">Schedule</th></tr>
          </thead>
          <tbody>
            {#each policies as policy (policy.id)}
              <tr>
                <td>{policy.name}</td><td>{policy.resource}</td><td>{policy.retentionDays} days</td>
                <td>{policy.action}</td><td>{policy.status}</td><td>{policy.scheduleCron ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>