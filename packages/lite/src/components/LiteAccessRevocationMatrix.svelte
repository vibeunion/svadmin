<script lang="ts">
  export interface LiteTargetSystemAccess {
    id: string;
    systemName: string;
    systemType: string;
    accountIdentifier: string;
    privilegeLevel: string;
    status: string;
    lastAccessedAt?: string;
    revokedAt?: string;
    failureReason?: string;
  }

  interface Props {
    title?: string;
    employeeName?: string;
    systems?: LiteTargetSystemAccess[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Access revocation matrix',
    employeeName = '',
    systems = [],
    emptyText = 'No systems',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="access-revocation">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if employeeName}<p class="lite-card-subtitle">{employeeName}</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if systems.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr>
              <th scope="col">System</th><th scope="col">Type</th><th scope="col">Account</th>
              <th scope="col">Privilege</th><th scope="col">Status</th><th scope="col">Last access</th>
            </tr>
          </thead>
          <tbody>
            {#each systems as system (system.id)}
              <tr>
                <td>{system.systemName}</td><td>{system.systemType}</td>
                <td>{system.accountIdentifier}</td><td>{system.privilegeLevel}</td>
                <td>{system.status}</td><td>{system.lastAccessedAt ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>