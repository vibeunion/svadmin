<script lang="ts">
  interface ClusterNode {
    id: string;
    role: string;
    status?: 'healthy' | 'degraded' | 'down';
  }

  let {
    title = 'Cluster Topology (SSR)',
    nodes = [],
    class: className = '',
  }: {
    title?: string;
    nodes?: ClusterNode[];
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-cluster-topology {className}" data-svadmin-component="LiteClusterTopologyGraph" style="padding: 16px;">
  <h3 style="margin:0 0 10px;font-size:14px;">{title}</h3>
  <div style="display:block;">
    {#each nodes as node (node.id)}
      <div style="display:inline-block;vertical-align:top;min-width:140px;border:1px solid #E5E6EB;border-radius:4px;padding:8px;margin-right:8px;margin-bottom:8px;">
        <strong>{node.id}</strong>
        <div class="lite-muted" style="font-size:12px;">{node.role} · {node.status ?? 'healthy'}</div>
      </div>
    {/each}
  </div>
</section>
