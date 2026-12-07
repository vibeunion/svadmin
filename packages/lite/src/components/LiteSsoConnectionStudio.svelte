<script lang="ts">
  export interface LiteSsoConnection {
    id: string;
    name: string;
    protocol: string;
    status: string;
    domains?: string[];
    isDefault?: boolean;
    entityId?: string;
    ssoUrl?: string;
    clientId?: string;
    discoveryUrl?: string;
    scopes?: string[];
  }

  interface Props {
    title?: string;
    connections?: LiteSsoConnection[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'SSO connections',
    connections = [],
    emptyText = 'No SSO connections',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="sso-studio">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if connections.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Connection</th><th scope="col">Protocol</th><th scope="col">Status</th><th scope="col">Domains</th><th scope="col">Default</th></tr></thead>
          <tbody>
            {#each connections as connection (connection.id)}
              <tr>
                <td>{connection.name}</td><td>{connection.protocol}</td><td>{connection.status}</td>
                <td>{(connection.domains ?? []).join(', ') || '—'}</td><td>{connection.isDefault ? 'yes' : 'no'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>