<script lang="ts">
  export interface LiteServerNode {
    id: string;
    name: string;
    region: string;
    status: string;
    latencyMs: number;
    cpuPercent: number;
    memoryPercent: number;
    diskPercent?: number;
    activeConnections?: number;
  }

  interface Props {
    title?: string;
    nodes?: LiteServerNode[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Server status',
    nodes = [],
    emptyText = 'No server nodes',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="server-status">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if nodes.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead>
            <tr><th scope="col">Node</th><th scope="col">Region</th><th scope="col">Status</th><th scope="col">Latency</th><th scope="col">CPU</th><th scope="col">Memory</th><th scope="col">Disk</th><th scope="col">Connections</th></tr>
          </thead>
          <tbody>
            {#each nodes as node (node.id)}
              <tr>
                <td>{node.name}</td><td>{node.region}</td><td>{node.status}</td>
                <td>{node.latencyMs} ms</td><td>{node.cpuPercent}%</td><td>{node.memoryPercent}%</td>
                <td>{node.diskPercent === undefined ? '—' : `${node.diskPercent}%`}</td>
                <td>{node.activeConnections ?? '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </div>
</section>