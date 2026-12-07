<script lang="ts">
  export interface LiteGatewayRoute {
    id: string;
    name: string;
    pathPattern: string;
    methods: string[];
    upstreamUrl: string;
    enabled: boolean;
    canaryEnabled?: boolean;
  }

  interface Props {
    title?: string;
    routes?: LiteGatewayRoute[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Gateway routes',
    routes = [],
    emptyText = 'No routes',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="gateway-route-editor">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if routes.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Route</th><th scope="col">Path</th><th scope="col">Methods</th><th scope="col">Upstream</th><th scope="col">Enabled</th></tr></thead>
          <tbody>
            {#each routes as route (route.id)}
              <tr>
                <td>{route.name}</td><td>{route.pathPattern}</td><td>{route.methods.join(', ')}</td>
                <td>{route.upstreamUrl}</td><td>{route.enabled ? 'on' : 'off'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>