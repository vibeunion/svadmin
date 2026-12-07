<script lang="ts">
  export interface LiteTreemapNode {
    name: string;
    value?: number;
    color?: string;
    children?: LiteTreemapNode[];
  }

  interface Props {
    title?: string;
    data?: LiteTreemapNode | null;
    emptyText?: string;
    class?: string;
  }

  let { title = 'Treemap chart', data = null, emptyText = 'No data', class: className = '' }: Props = $props();

  interface Leaf {
    path: string;
    value: number;
    color?: string;
  }

  function leaves(node: LiteTreemapNode, prefix = ''): Leaf[] {
    const path = prefix ? `${prefix} / ${node.name}` : node.name;
    if (!node.children || node.children.length === 0) {
      return [{ path, value: node.value ?? 0, color: node.color }];
    }
    return node.children.flatMap((child) => leaves(child, path));
  }

  const items = $derived(data ? leaves(data) : []);
  const total = $derived(items.reduce((sum, item) => sum + Math.max(0, item.value), 0));
  const palette = ['#165DFF', '#FF7D00', '#00B42A', '#F53F3F', '#8B5CF6', '#06B6D4', '#F97316'];
</script>

<section class="lite-chart-widget {className}" aria-label={title} data-kind="treemap">
  <h2>{title}</h2>
  {#if items.length === 0}
    <p>{emptyText}</p>
  {:else}
    <svg viewBox="0 0 320 120" role="img" aria-label={`${title} chart`}>
      <title>{title} chart</title>
      {#each items as item, index (item.path)}
        {@const value = Math.max(0, item.value)}
        {@const share = total === 0 ? 0 : value / total}
        {@const width = Math.max(2, share * 320)}
        <rect
          x={items.slice(0, index).reduce((sum, prev) => sum + (total === 0 ? 0 : Math.max(0, prev.value) / total) * 320, 0)}
          y="0"
          width={width}
          height={Math.max(8, 40 + share * 80)}
          fill={item.color ?? palette[index % palette.length]}
          fill-opacity="0.75"
        >
          <title>{item.path}: {value}</title>
        </rect>
      {/each}
    </svg>
    <table class="lite-chart-table">
      <thead>
        <tr><th>Node</th><th>Value</th><th>Share</th></tr>
      </thead>
      <tbody>
        {#each items as item (item.path)}
          <tr>
            <td>{item.path}</td><td>{item.value}</td>
            <td>{total === 0 ? 0 : Math.round((item.value / total) * 100)}%</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}
</section>