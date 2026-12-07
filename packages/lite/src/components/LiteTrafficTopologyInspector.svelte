<script lang="ts">
  export interface LiteTopologyNode {
    id: string;
    label: string;
    type?: string;
    status?: string;
    traffic?: string;
  }

  export interface LiteTopologyEdge {
    source: string;
    target: string;
    value?: number;
  }

  interface Props {
    title?: string;
    nodes?: LiteTopologyNode[];
    edges?: LiteTopologyEdge[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Traffic topology',
    nodes = [],
    edges = [],
    emptyText = 'No topology nodes',
    class: className = '',
  }: Props = $props();

  const labelOf = $derived((id: string) => nodes.find((node) => node.id === id)?.label ?? id);
</script>

<section class="lite-card {className}" aria-label={title} data-kind="traffic-topology">
  <header class="lite-card-header">
    <div class="lite-card-header-start"><h2 class="lite-card-title">{title}</h2></div>
  </header>
  <div class="lite-card-body">
    {#if nodes.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <div class="lite-table-scroll">
        <table class="lite-table">
          <thead><tr><th scope="col">Node</th><th scope="col">Type</th><th scope="col">Status</th><th scope="col">Traffic</th></tr></thead>
          <tbody>
            {#each nodes as node (node.id)}
              <tr><td>{node.label}</td><td>{node.type ?? '—'}</td><td>{node.status ?? '—'}</td><td>{node.traffic ?? '—'}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
      <table class="lite-table">
        <thead><tr><th scope="col">Source</th><th scope="col">Target</th><th scope="col">Value</th></tr></thead>
        <tbody>
          {#each edges as edge, index (edge.source + edge.target + index)}
            <tr><td>{labelOf(edge.source)}</td><td>{labelOf(edge.target)}</td><td>{edge.value ?? '—'}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</section>