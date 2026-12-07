<script lang="ts">
  export interface LiteGraphNode {
    id: string;
    label?: string;
    group?: string;
    value?: number;
  }

  export interface LiteGraphLink {
    source: string;
    target: string;
    value?: number;
  }

  interface Props {
    title?: string;
    nodes?: LiteGraphNode[];
    links?: LiteGraphLink[];
    emptyText?: string;
    class?: string;
  }

  let { title = 'Graph chart', nodes = [], links = [], emptyText = 'No data', class: className = '' }: Props = $props();

  const labelOf = $derived((id: string) => nodes.find((node) => node.id === id)?.label ?? id);
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="graph">
  <h2>{title}</h2>
  {#if nodes.length === 0}
    <p>{emptyText}</p>
  {:else}
    <ul class="lite-chart-legend">
      {#each nodes as node (node.id)}
        <li>{node.label ?? node.id}{node.group ? ` · ${node.group}` : ''}{node.value === undefined ? '' : ` · ${node.value}`}</li>
      {/each}
    </ul>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Source</th><th>Target</th><th>Value</th></tr>
      </thead>
      <tbody>
        {#each links as link, index (link.source + link.target + index)}
          <tr>
            <td>{labelOf(link.source)}</td>
            <td>{labelOf(link.target)}</td>
            <td>{link.value ?? '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>