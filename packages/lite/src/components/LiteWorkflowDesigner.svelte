<script lang="ts">
  export interface LiteWorkflowDesignerNode {
    id: string;
    name: string;
    type?: string;
    approver?: string;
    mode?: string;
  }

  interface Props {
    title?: string;
    nodes?: LiteWorkflowDesignerNode[];
    emptyText?: string;
    class?: string;
  }

  let {
    title = 'Workflow designer',
    nodes = [],
    emptyText = 'No workflow nodes',
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={title} data-kind="workflow-designer">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      <p class="lite-card-subtitle">{nodes.length} nodes</p>
    </div>
  </header>
  <div class="lite-card-body">
    {#if nodes.length === 0}
      <p class="lite-muted">{emptyText}</p>
    {:else}
      <ol class="lite-timeline">
        {#each nodes as node (node.id)}
          <li class="lite-timeline__item">
            <strong>{node.name}</strong>
            <span class="lite-muted">{node.type ?? 'task'}{node.approver ? ` · ${node.approver}` : ''}{node.mode ? ` · ${node.mode}` : ''}</span>
          </li>
        {/each}
      </ol>
      <table class="lite-table">
        <thead><tr><th scope="col">Node</th><th scope="col">Type</th><th scope="col">Approver</th><th scope="col">Mode</th></tr></thead>
        <tbody>
          {#each nodes as node (node.id)}
            <tr><td>{node.name}</td><td>{node.type ?? '—'}</td><td>{node.approver ?? '—'}</td><td>{node.mode ?? '—'}</td></tr>
          {/each}
        </tbody>
      </table>
    {/if}
  </div>
</section>